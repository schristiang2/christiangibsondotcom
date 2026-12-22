import { useCallback, useEffect, useRef, useState } from 'react';
import { GROUPS, PHOTOS, PORTRAIT } from '../content';
import { startFloaters } from '../lib/floaters';
import '../onepage.css';

type Section = 'home' | 'works' | 'about';
const SECTIONS: Section[] = ['home', 'works', 'about'];

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const go = (id: Section, smooth = true) =>
  document.getElementById(id)?.scrollIntoView({ behavior: smooth && !reduceMotion() ? 'smooth' : 'auto' });

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" /></svg>
);

export function OnePage({ initial = 'home' }: { initial?: Section }) {
  const homeRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const [active, setActive] = useState<Section>(initial);
  const [openWork, setOpenWork] = useState<string | null>(null);
  const [photo, setPhoto] = useState<number | null>(null);

  const openPhoto = useCallback((i: number, from: HTMLElement) => {
    openerRef.current = from;
    setPhoto(i);
  }, []);
  const closePhoto = useCallback(() => {
    setPhoto(null);
    openerRef.current?.focus();
  }, []);
  const step = useCallback((d: number) => setPhoto((p) => (p === null ? p : (p + d + PHOTOS.length) % PHOTOS.length)), []);

  // floating photos
  useEffect(() => {
    if (!homeRef.current) return;
    return startFloaters(homeRef.current, PHOTOS, openPhoto);
  }, [openPhoto]);

  // start at the section the URL asked for (/works, /about)
  useEffect(() => {
    if (initial !== 'home') go(initial, false);
  }, [initial]);

  // highlight the section in view
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((x) => x.isIntersecting && setActive(x.target.id as Section)),
      { rootMargin: '-50% 0px -50% 0px' } // the section crossing the middle of the screen
    );
    SECTIONS.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);

  // photo popup: lock scroll, keys, focus
  useEffect(() => {
    if (photo === null) return;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePhoto();
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [photo === null, closePhoto, step]); // eslint-disable-line react-hooks/exhaustive-deps

  let k = 0;
  const shown = photo === null ? null : PHOTOS[photo];

  return (
    <>
      <section id="home" ref={homeRef}>
        <div className="mid">
          <h1>christian gibson</h1>
          <p className="sub">design + development</p>
        </div>
      </section>

      <section id="works">
        <div className="wrap">
          <header className="head">
            <div>
              <h2>works</h2>
              <p>client sites, product work and things i make for fun.</p>
            </div>
          </header>
          <div id="groups">
            {GROUPS.map((g) => (
              <div className="group" key={g.l}>
                <h3>{g.l}</h3>
                <ul>
                  {g.w.map(([t, r, y, d, tg, ls]) => {
                    const id = 'w' + ++k;
                    const open = openWork === id;
                    return (
                      <li key={id} className={open ? 'open' : undefined}>
                        <button className="row" type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpenWork(open ? null : id)}>
                          <span className="t">{t}</span>
                          <span className="rl">{r}</span>
                          <span className="yr">{y}</span>
                          <svg className="pl" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                        </button>
                        <div className="panel" id={id}>
                          <div>
                            <div className="body">
                              <p className="role">{r}</p>
                              <p>{d}</p>
                              <ul className="tags" aria-label="tools">{tg.map((x) => <li key={x}>{x}</li>)}</ul>
                              {ls.length > 0 && (
                                <div className="lk">
                                  {ls.map(([a, u]) => (
                                    <a key={u} href={u} target="_blank" rel="noopener noreferrer">{a}<Arrow /></a>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
          <p className="cta">
            got a site that looks like a robot made it?{' '}
            <a href="#about" onClick={(e) => { e.preventDefault(); go('about'); }}>let's talk</a>.
          </p>
        </div>
      </section>

      <section id="about">
        <div className="card">
          <div className="top">
            <img src={PORTRAIT} alt="christian gibson" width={256} height={256} />
            <div>
              <h2>christian gibson</h2>
              <div className="info">
                <p>B.S. Computing in the Arts, Digital Media</p>
                <p>Synergy Creative Group</p>
                <p><a href="mailto:hello@christiangibson.com">hello@christiangibson.com</a></p>
              </div>
              <div className="soc">
                <a href="https://www.instagram.com/scg_2/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></svg>
                </a>
                <a href="https://www.linkedin.com/in/christian-gibson2" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" /><rect x="2" y="9" width="4" height="12" /><circle cx="4" cy="4" r="2" /></svg>
                </a>
                <a href="/christian-gibson-resume.pdf" download aria-label="Download resume">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" /><path d="M12 15V3" /></svg>
                </a>
              </div>
            </div>
          </div>
          <div className="bio">
            <p>built with intention. a mix of design, code, and curiosity.<br />i make things that feel alive on the web: small details, thoughtful motion, clean structure.</p>
            <p className="quote">When I was 15, just before I walked into my first interview at Chick-fil-A, my mom told me that in anything I do, I will always represent something bigger than myself. When I put on the uniform, I would represent Chick-fil-A. But most importantly, whatever I do, I represent Jesus Christ.</p>
          </div>
        </div>
      </section>

      <div
        className={'lb' + (shown ? ' open' : '')}
        role="dialog"
        aria-modal="true"
        aria-label="photo"
        aria-hidden={!shown}
        onClick={(e) => { const t = e.target as HTMLElement; if (t === e.currentTarget || t.tagName === 'FIGURE') closePhoto(); }}
      >
        <button className="x" type="button" ref={closeRef} onClick={closePhoto}>close</button>
        <button className="pv" type="button" aria-label="previous photo" onClick={() => step(-1)}>&larr;</button>
        {shown && (
          <figure>
            <img src={shown.src} alt={shown.cap} />
            <figcaption>
              <span>{shown.cap}</span>
              <span>{String(photo! + 1).padStart(2, '0')} / {PHOTOS.length}</span>
            </figcaption>
          </figure>
        )}
        <button className="nx" type="button" aria-label="next photo" onClick={() => step(1)}>&rarr;</button>
      </div>

      <nav aria-label="Sections" style={shown ? { visibility: 'hidden' } : undefined}>
        {SECTIONS.map((id) => (
          <a key={id} href={'#' + id} className={active === id ? 'on' : undefined} onClick={(e) => { e.preventDefault(); go(id); }}>
            {id}
          </a>
        ))}
      </nav>
    </>
  );
}
