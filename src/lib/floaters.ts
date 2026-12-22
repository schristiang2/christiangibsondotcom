// Floating home photos: drift, drag, throw, bounce off the edges and each other.
// A quick click (no drag) calls onOpen with the photo's index.
import type { Photo } from '../content';

type Body = { x: number; y: number; w: number; h: number; vx: number; vy: number; held?: boolean };
type Fl = HTMLDivElement & { _p?: Body };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export function startFloaters(home: HTMLElement, photos: Photo[], onOpen: (i: number, from: HTMLElement) => void) {
  const pick = [...photos].sort(() => Math.random() - 0.5).slice(0, 12);
  const fls: Fl[] = pick.map((p, i) => {
    const e = document.createElement('div') as Fl;
    e.className = 'fl';
    const img = document.createElement('img');
    img.src = p.src;
    img.alt = '';
    img.draggable = false;
    img.decoding = 'async';
    e.appendChild(img);
    e.dataset.ar = String(p.wide ? 339 / 480 : 480 / 338);
    e.dataset.i = String(photos.indexOf(p));
    e.tabIndex = 0;
    e.setAttribute('role', 'button');
    e.setAttribute('aria-label', 'open photo: ' + p.cap);
    e.addEventListener('keydown', (k) => {
      if (k.key === 'Enter' || k.key === ' ') {
        k.preventDefault();
        onOpen(+e.dataset.i!, e);
      }
    });
    e.style.setProperty('--d', rnd(5, 9).toFixed(2) + 's');
    e.style.setProperty('--dl', (-rnd(0, 8)).toFixed(2) + 's');
    e.style.setProperty('--dx', rnd(-18, 18).toFixed(0) + 'px');
    e.style.setProperty('--dy', rnd(-22, 22).toFixed(0) + 'px');
    e.dataset.a = (i / pick.length * Math.PI * 2 + rnd(-0.22, 0.22)).toFixed(3);
    e.dataset.k = rnd(0.8, 1.02).toFixed(3);
    e.dataset.s = rnd(0.8, 1.2).toFixed(3);
    home.appendChild(e);
    return e;
  });

  const place = () => {
    const W = home.clientWidth, H = home.clientHeight;
    const base = Math.max(76, Math.min(170, Math.min(W, H) * 0.19));
    fls.forEach((e) => {
      if (e.dataset.moved) {
        const p = e._p;
        if (p) {
          p.x = Math.max(0, Math.min(W - p.w, p.x));
          p.y = Math.max(0, Math.min(H - p.h, p.y));
          e.style.left = p.x + 'px';
          e.style.top = p.y + 'px';
        }
        return;
      }
      const w = base * +e.dataset.s!, h = w * +e.dataset.ar!, a = +e.dataset.a!, k = +e.dataset.k!;
      let x = W / 2 + Math.cos(a) * (W / 2 - w * 0.55) * k - w / 2;
      let y = H / 2 + Math.sin(a) * (H / 2 - h * 0.6) * k - h / 2;
      x = Math.max(8, Math.min(W - w - 8, x));
      y = Math.max(8, Math.min(H - h - 100, y));
      Object.assign(e.style, { width: w + 'px', left: x + 'px', top: y + 'px' });
      if (e._p) Object.assign(e._p, { x, y, w, h });
    });
  };
  place();
  const ro = new ResizeObserver(place);
  ro.observe(home);

  let z = 7, raf = 0, last = 0;
  const st = (e: Fl): Body =>
    e._p || (e._p = { x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetWidth * +e.dataset.ar!, vx: 0, vy: 0 });

  const step = (t: number) => {
    const k = Math.min(3, (t - (last || t)) / 16.67 || 1);
    last = t;
    const W = home.clientWidth, H = home.clientHeight;
    let busy = false;
    for (const e of fls) {
      const p = st(e);
      if (p.held) { busy = true; continue; }
      p.x += p.vx * k; p.y += p.vy * k;
      const f = Math.pow(0.975, k);
      p.vx *= f; p.vy *= f;
      if (p.x < 0) { p.x = 0; p.vx = Math.abs(p.vx) * 0.7; } else if (p.x > W - p.w) { p.x = W - p.w; p.vx = -Math.abs(p.vx) * 0.7; }
      if (p.y < 0) { p.y = 0; p.vy = Math.abs(p.vy) * 0.7; } else if (p.y > H - p.h) { p.y = H - p.h; p.vy = -Math.abs(p.vy) * 0.7; }
      if (Math.abs(p.vx) + Math.abs(p.vy) < 0.06) { p.vx = p.vy = 0; } else busy = true;
    }
    for (let i = 0; i < fls.length; i++) for (let j = i + 1; j < fls.length; j++) {
      const A = st(fls[i]), B = st(fls[j]);
      const dx = (B.x + B.w / 2) - (A.x + A.w / 2), dy = (B.y + B.h / 2) - (A.y + A.h / 2);
      const d = Math.hypot(dx, dy), R = (Math.min(A.w, A.h) + Math.min(B.w, B.h)) * 0.45;
      if (d >= R || d === 0) continue;
      const nx = dx / d, ny = dy / d, o = R - d, vr = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
      if (A.held && B.held) continue;
      if (A.held || B.held) {
        const m = A.held ? B : A, s = A.held ? 1 : -1;
        m.x += nx * o * s; m.y += ny * o * s;
        if (vr < 0) {
          const imp = -1.8 * vr;
          if (A.held) { B.vx += imp * nx; B.vy += imp * ny; } else { A.vx -= imp * nx; A.vy -= imp * ny; }
        }
        busy = true;
      } else {
        A.x -= nx * o / 2; A.y -= ny * o / 2; B.x += nx * o / 2; B.y += ny * o / 2;
        if (vr < 0) {
          const imp = -0.9 * vr;
          A.vx -= imp * nx; A.vy -= imp * ny; B.vx += imp * nx; B.vy += imp * ny;
          busy = true;
        }
      }
      fls[i].dataset.moved = fls[j].dataset.moved = '1';
    }
    for (const e of fls) { const p = st(e); e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; }
    raf = busy ? requestAnimationFrame(step) : 0;
    if (!busy) last = 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(step); };

  fls.forEach((e) => e.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    e.setPointerCapture(ev.pointerId);
    e.classList.add('drag');
    e.style.zIndex = String(z++);
    const p = st(e);
    p.held = true; p.vx = p.vy = 0;
    e.dataset.moved = '1';
    const ox = ev.clientX - p.x, oy = ev.clientY - p.y;
    const S = [{ t: ev.timeStamp, x: ev.clientX, y: ev.clientY }];
    const mv = (m: PointerEvent) => {
      const now = m.timeStamp;
      S.push({ t: now, x: m.clientX, y: m.clientY });
      while (S.length > 2 && now - S[0].t > 90) S.shift();
      const s0 = S[0], dt = Math.max(8, now - s0.t);
      p.vx = (m.clientX - s0.x) / dt * 16.67;
      p.vy = (m.clientY - s0.y) / dt * 16.67;
      p.x = m.clientX - ox; p.y = m.clientY - oy;
      kick();
    };
    const up = (m: PointerEvent) => {
      p.held = false;
      e.classList.remove('drag');
      if (m.type === 'pointerup' && Math.hypot(m.clientX - ev.clientX, m.clientY - ev.clientY) < 6 && m.timeStamp - ev.timeStamp < 350) {
        p.vx = p.vy = 0;
        onOpen(+e.dataset.i!, e);
      }
      if (m.timeStamp - S[S.length - 1].t > 90) p.vx = p.vy = 0;
      const sp = Math.hypot(p.vx, p.vy), cap = 70;
      if (sp > cap) { p.vx *= cap / sp; p.vy *= cap / sp; }
      kick();
      e.removeEventListener('pointermove', mv);
      e.removeEventListener('pointerup', up);
      e.removeEventListener('pointercancel', up);
    };
    e.addEventListener('pointermove', mv);
    e.addEventListener('pointerup', up);
    e.addEventListener('pointercancel', up);
  }));

  return () => {
    ro.disconnect();
    if (raf) cancelAnimationFrame(raf);
    fls.forEach((e) => e.remove());
  };
}
