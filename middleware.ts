// Vercel Routing Middleware — password-protects private previews:
//   /projectsmashburger (pages, images, scripts) plus its form API
//   /golfmonkeyredesign (pages, scripts, styles)
//   /gmdashboard (The GOLFMonkey YouTube channel dashboard)
//   /burdenedhope (BurdenedHope redesign concept for the client)
//   /briefs/burdenedhope (the BurdenedHope website brief, same password)
// Runs on Vercel's edge before any static file is served.
import { next, rewrite } from '@vercel/functions';

// Helpers are inlined (no local imports) so Vercel's Node ESM
// runtime doesn't need to resolve extra modules.

type Site = {
  base: string; // URL prefix this site lives under
  envVar: string; // env var holding the password
  cookie: string;
  salt: string;
  api?: string[]; // API routes that share this site's password
  spa?: boolean; // served by the React app: rewrite to /index.html once unlocked
  open?: string[]; // path prefixes served without the password (icons the unlock page shows)
  unlockPage: (unlockPath: string, returnTo: string, wrong: boolean) => string;
};

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const SITES: Site[] = [
  {
    base: '/projectsmashburger',
    envVar: 'PROJECTSMASHBURGER_PASSWORD',
    cookie: 'ps_access',
    salt: 'project-smashburger',
    api: ['/api/projectsmashburger-form'],
    unlockPage: smashburgerUnlockPage,
  },
  {
    base: '/golfmonkeyredesign',
    envVar: 'GOLFMONKEYREDESIGN_PASSWORD',
    cookie: 'gmr_access',
    salt: 'golf-monkey-redesign',
    unlockPage: golfMonkeyUnlockPage,
  },
  {
    base: '/gmdashboard',
    envVar: 'GMDASHBOARD_PASSWORD',
    cookie: 'gmd_access',
    salt: 'gm-dashboard',
    open: ['/gmdashboard/img/'],
    unlockPage: gmDashboardUnlockPage,
  },
  {
    base: '/burdenedhope',
    envVar: 'BURDENEDHOPE_PASSWORD',
    cookie: 'bh_access',
    salt: 'burdenedhope-concept',
    open: ['/burdenedhope/images/logo-bone.png'],
    unlockPage: burdenedHopeUnlockPage,
  },
  {
    base: '/briefs/burdenedhope',
    envVar: 'BURDENEDHOPE_PASSWORD',
    cookie: 'bhbrief_access',
    salt: 'burdenedhope-brief',
    unlockPage: (unlockPath, returnTo, wrong) =>
      burdenedHopeUnlockPage(unlockPath, returnTo, wrong).replace('Redesign preview', 'Website brief'),
  },
];

export const config = {
  matcher: [
    '/projectsmashburger',
    '/projectsmashburger/:path*',
    '/api/projectsmashburger-form',
    '/golfmonkeyredesign',
    '/golfmonkeyredesign/:path*',
    '/gmdashboard',
    '/gmdashboard/:path*',
    '/burdenedhope',
    '/burdenedhope/:path*',
    '/briefs/burdenedhope',
    '/briefs/burdenedhope/:path*',
    '/music/rana',
    '/music/rana/',
  ],
};

async function accessToken(site: Site): Promise<string | null> {
  const password = process.env[site.envVar];
  if (!password) return null;
  const data = new TextEncoder().encode(`${site.salt}:${password}`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get('cookie') ?? '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return undefined;
}

async function hasAccess(site: Site, request: Request): Promise<boolean> {
  const token = await accessToken(site);
  return !!token && readCookie(request, site.cookie) === token;
}

function siteFor(pathname: string): Site | undefined {
  return SITES.find(
    (s) => pathname === s.base || pathname.startsWith(s.base + '/') || (s.api ?? []).includes(pathname),
  );
}

export default async function middleware(request: Request) {
  const url = new URL(request.url);
  // Lowercase alias for the RANA single page. Compared exactly, so /music/RANA
  // (which the matcher may also catch, case-insensitively) passes straight through.
  if (url.pathname === '/music/rana' || url.pathname === '/music/rana/') {
    return Response.redirect(new URL('/music/RANA', url), 308);
  }
  const site = siteFor(url.pathname);
  if (!site) return next();
  if ((site.open ?? []).some((p) => url.pathname.startsWith(p))) return next();

  const unlockPath = `${site.base}/unlock`;

  if (url.pathname === unlockPath && request.method === 'POST') {
    return handleUnlock(site, request);
  }

  if (await hasAccess(site, request)) {
    if (url.pathname === unlockPath) {
      return Response.redirect(new URL(site.base, url), 303);
    }
    // No file exists at an SPA route, so hand the request straight to the app shell.
    if (site.spa) return rewrite(new URL('/', url));
    return next();
  }

  if (url.pathname.startsWith('/api/')) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!(await accessToken(site))) {
    return new Response(`${site.envVar} is not set for this deployment.`, { status: 500 });
  }

  const returnTo = url.pathname === unlockPath ? site.base : url.pathname + url.search;
  return unlockResponse(site, returnTo, false);
}

async function handleUnlock(site: Site, request: Request) {
  const form = await request.formData().catch(() => null);
  const password = String(form?.get('password') ?? '');
  const returnTo = safeReturnPath(site, String(form?.get('next') ?? ''));
  const expected = process.env[site.envVar];

  if (!expected || password !== expected) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return unlockResponse(site, returnTo, true);
  }

  const token = (await accessToken(site))!;
  const headers = new Headers({ Location: returnTo });
  headers.append(
    'Set-Cookie',
    `${site.cookie}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`,
  );
  return new Response(null, { status: 303, headers });
}

function safeReturnPath(site: Site, p: string) {
  return p.startsWith(site.base) && !p.startsWith('//') ? p : site.base;
}

function unlockResponse(site: Site, returnTo: string, wrong: boolean) {
  return new Response(site.unlockPage(`${site.base}/unlock`, returnTo, wrong), {
    status: 401,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function smashburgerUnlockPage(unlockPath: string, returnTo: string, wrong: boolean) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Project Smashburger — Password</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,500;125,700&display=swap" rel="stylesheet">
<style>
  body{margin:0;background:#000;color:#DCDCDC;font-family:Archivo,'Helvetica Neue',Arial,sans-serif;font-stretch:125%;font-weight:500;text-transform:uppercase;color-scheme:dark}
  main{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px 16px;box-sizing:border-box}
  .box{width:100%;max-width:440px}
  h1{margin:0;font-weight:700;font-size:clamp(32px,6vw,48px);line-height:1.1;letter-spacing:.01em}
  p{margin:14px 0 0;font-size:14.68px;line-height:1.6}
  form{margin-top:32px;display:flex;flex-direction:column;gap:14px}
  label{font-size:14.68px}
  input{height:46px;padding:0 16px;box-sizing:border-box;border:1px solid #6B6B6B;border-radius:12px;background:#000;color:#DCDCDC;font:inherit;font-size:15px;text-transform:none}
  input:focus-visible{outline:2px solid #23D822;outline-offset:1px}
  button{align-self:flex-start;height:50px;padding:0 28px;border:0;border-radius:0;background:#23D822;color:#000;font-family:'Helvetica Neue',Arial,sans-serif;font-weight:700;font-size:17.2px;cursor:pointer}
  .err{color:#ff8a80;text-transform:none}
</style>
</head>
<body>
<main>
<div class="box">
<h1>Project Smashburger</h1>
<p>This preview is password protected.</p>
<form method="post" action="${unlockPath}">
<input type="hidden" name="next" value="${esc(returnTo)}">
<label for="pw">Password</label>
<input id="pw" name="password" type="password" autocomplete="current-password" required autofocus>
${wrong ? '<p class="err" role="alert">Incorrect password. Try again.</p>' : ''}
<button type="submit">Enter</button>
</form>
</div>
</main>
</body>
</html>`;
}

function golfMonkeyUnlockPage(unlockPath: string, returnTo: string, wrong: boolean) {
  // The OG tags live here too: link previews (iMessage, Slack) only ever see this page.
  const og = 'https://christiangibson.com/og/golfmonkeyredesign.jpg';
  const desc = 'A preview of the Golf Monkey website redesign. Prepared by Christian Gibson.';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Golf Monkey Redesign — Password</title>
<meta name="description" content="${desc}">
<meta property="og:type" content="website">
<meta property="og:title" content="Golf Monkey — Redesign Preview">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="https://christiangibson.com/golfmonkeyredesign">
<meta property="og:image" content="${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="619">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Golf Monkey — Redesign Preview">
<meta name="twitter:image" content="${og}">
<meta name="theme-color" content="#0B1F33">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@900&family=Lato:wght@400;900&family=Libre+Caslon+Text:ital@1&display=swap" rel="stylesheet">
<style>
  body{margin:0;background:#0B1F33;color:#FDFCF8;font-family:Lato,'Helvetica Neue',Arial,sans-serif;color-scheme:dark}
  main{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px 16px;box-sizing:border-box}
  .box{width:100%;max-width:440px}
  .eyebrow{margin:0;font-weight:900;font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:#F0A9CF}
  h1{margin:12px 0 0;font-family:'Big Shoulders Display',Impact,sans-serif;font-weight:900;font-size:clamp(64px,14vw,96px);line-height:.86;text-transform:uppercase}
  .tag{margin:16px 0 0;font-family:'Libre Caslon Text',Georgia,serif;font-style:italic;font-size:19px;line-height:1.4;color:#D5E2EC}
  form{margin-top:32px;display:flex;flex-direction:column;gap:12px}
  label{font-weight:900;font-size:13px;letter-spacing:.1em;text-transform:uppercase}
  input{height:52px;padding:0 16px;box-sizing:border-box;border:2px solid #FDFCF8;border-radius:3px;background:transparent;color:#FDFCF8;font:inherit;font-size:16px}
  input:focus-visible{outline:3px solid #F0A9CF;outline-offset:2px}
  button{height:52px;padding:0 28px;border:0;border-radius:3px;background:#C52E83;color:#fff;font:inherit;font-weight:900;font-size:15px;letter-spacing:.06em;text-transform:uppercase;cursor:pointer}
  button:hover{background:#AE246D}
  .err{margin:0;color:#F0A9CF}
</style>
</head>
<body>
<main>
<div class="box">
<p class="eyebrow">Redesign preview</p>
<h1>Golf<br>Monkey</h1>
<p class="tag">This preview is password protected.</p>
<form method="post" action="${unlockPath}">
<input type="hidden" name="next" value="${esc(returnTo)}">
<label for="pw">Password</label>
<input id="pw" name="password" type="password" autocomplete="current-password" required autofocus>
${wrong ? '<p class="err" role="alert">Incorrect password. Try again.</p>' : ''}
<button type="submit">Tee off</button>
</form>
</div>
</main>
</body>
</html>`;
}

function gmDashboardUnlockPage(unlockPath: string, returnTo: string, wrong: boolean) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>GOLFMonkey Dashboard — Password</title>
<meta property="og:title" content="The GOLFMonkey — Channel Dashboard">
<meta property="og:description" content="YouTube channel numbers for The GOLFMonkey. Password protected.">
<meta name="theme-color" content="#0B1F33">
<link rel="icon" type="image/svg+xml" href="/gmdashboard/img/icon.svg">
<link rel="icon" type="image/png" sizes="32x32" href="/gmdashboard/img/favicon-32.png">
<link rel="apple-touch-icon" href="/gmdashboard/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@900&family=Courier+Prime:wght@700&family=Lato:wght@400;900&family=Libre+Caslon+Text:ital@1&display=swap" rel="stylesheet">
<style>
  body{margin:0;background:#0B1F33;color:#FDFCF8;font-family:Lato,'Helvetica Neue',Arial,sans-serif;color-scheme:dark}
  main{min-height:100vh;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px 20px;box-sizing:border-box}
  .box{width:100%;max-width:420px}
  .icon{width:76px;height:76px;border-radius:18px;display:block;box-shadow:0 0 0 1px #1B405D}
  .eyebrow{margin:24px 0 0;font-family:'Courier Prime',ui-monospace,monospace;font-weight:700;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#F0A9CF}
  h1{margin:10px 0 0;font-family:'Big Shoulders Display',Impact,sans-serif;font-weight:900;font-size:clamp(56px,15vw,88px);line-height:.86;text-transform:uppercase}
  .tag{margin:14px 0 0;font-family:'Libre Caslon Text',Georgia,serif;font-style:italic;font-size:18px;line-height:1.4;color:#D5E2EC}
  form{margin-top:28px;display:flex;flex-direction:column;gap:12px}
  label{font-weight:900;font-size:13px;letter-spacing:.1em;text-transform:uppercase}
  input{height:52px;padding:0 16px;box-sizing:border-box;border:2px solid #FDFCF8;border-radius:3px;background:transparent;color:#FDFCF8;font:inherit;font-size:16px}
  input:focus-visible{outline:3px solid #F0A9CF;outline-offset:2px}
  button{height:52px;padding:0 28px;border:0;border-radius:3px;background:#C52E83;color:#fff;font:inherit;font-weight:900;font-size:15px;letter-spacing:.06em;text-transform:uppercase;cursor:pointer}
  button:hover{background:#AE246D}
  .err{margin:0;color:#F0A9CF}
</style>
</head>
<body>
<main>
<div class="box">
<img class="icon" src="/gmdashboard/img/icon-512.png" alt="">
<p class="eyebrow">Channel dashboard</p>
<h1>The GOLF<br>Monkey</h1>
<p class="tag">These numbers are for the crew only.</p>
<form method="post" action="${unlockPath}">
<input type="hidden" name="next" value="${esc(returnTo)}">
<label for="pw">Password</label>
<input id="pw" name="password" type="password" autocomplete="current-password" required autofocus>
${wrong ? '<p class="err" role="alert">Incorrect password. Try again.</p>' : ''}
<button type="submit">Tee off</button>
</form>
</div>
</main>
</body>
</html>`;
}

function burdenedHopeUnlockPage(unlockPath: string, returnTo: string, wrong: boolean) {
  const desc = 'A preview of the BurdenedHope website redesign. Prepared by Christian Gibson.';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>BurdenedHope Redesign — Password</title>
<meta name="description" content="${desc}">
<meta property="og:type" content="website">
<meta property="og:title" content="BurdenedHope — Redesign Preview">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="https://christiangibson.com/burdenedhope">
<meta name="theme-color" content="#121110">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300&family=EB+Garamond:wght@400;600&display=swap" rel="stylesheet">
<style>
  body{margin:0;background:#121110;color:#ECE5D8;font-family:'EB Garamond',Georgia,serif;color-scheme:dark}
  main{min-height:100vh;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px 20px;box-sizing:border-box}
  .box{width:100%;max-width:420px}
  .logo{display:block;width:240px;max-width:80%;height:auto}
  .eyebrow{margin:28px 0 0;font-size:13px;letter-spacing:.22em;text-transform:uppercase;color:#C9B48A}
  .tag{margin:10px 0 0;font-family:'Cormorant Garamond',Georgia,serif;font-weight:300;font-size:26px;line-height:1.25}
  form{margin-top:28px;display:flex;flex-direction:column;gap:12px}
  label{font-weight:600;font-size:13px;letter-spacing:.14em;text-transform:uppercase}
  input{height:52px;padding:0 16px;box-sizing:border-box;border:1px solid #ECE5D8;border-radius:0;background:transparent;color:#ECE5D8;font:inherit;font-size:16px}
  input:focus-visible{outline:2px solid #C9B48A;outline-offset:2px}
  button{align-self:flex-start;height:52px;padding:0 28px;border:0;border-radius:0;background:#ECE5D8;color:#121110;font:inherit;font-weight:600;font-size:14px;letter-spacing:.14em;text-transform:uppercase;cursor:pointer}
  button:hover{background:#C9B48A}
  .err{margin:0;color:#E8B4A0}
</style>
</head>
<body>
<main>
<div class="box">
<img class="logo" src="/burdenedhope/images/logo-bone.png" alt="BurdenedHope">
<p class="eyebrow">Redesign preview</p>
<p class="tag">This preview is password protected.</p>
<form method="post" action="${unlockPath}">
<input type="hidden" name="next" value="${esc(returnTo)}">
<label for="pw">Password</label>
<input id="pw" name="password" type="password" autocomplete="current-password" required autofocus>
${wrong ? '<p class="err" role="alert">Incorrect password. Try again.</p>' : ''}
<button type="submit">Enter</button>
</form>
</div>
</main>
</body>
</html>`;
}
