/*
  BANDENSPOREN-OVERGANG TUSSEN PAGINA'S
  Zet dit bestand als transition.js in dezelfde map als index.html en laad het
  bovenaan de <head> van elke pagina:  <script src="transition.js"></script>

  Klik op een link naar een andere pagina: bandensporen schieten één voor één van
  links naar rechts over het scherm tot alles zwart is. Op de nieuwe pagina
  slippen de sporen weer weg en komt de pagina tevoorschijn.
  Geen overgang voor een link? Geef hem het attribuut data-no-skid.
*/
(() => {
  'use strict';

  const KEY    = 'skid-transition';
  const root   = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  const clamp  = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const rng    = seed => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

  const T_DUR  = 380;                    // hoe lang één spoor over het scherm doet (ms)
  const SPREAD = 320;                    // sporen starten verspreid binnen deze tijd (ms)
  const TOTAL  = T_DUR + SPREAD + 30;
  const STEP   = 5;                      // afstand tussen punten van een spoor (px)
  const E      = 40;                     // lengte van het afgeronde uiteinde (px)

  let cv, ctx, W, H, dpr, N_PTS, bands = [], busy = false;

  /* ── Pagina binnenkomen: meteen zwart, zodat je geen flits van de pagina ziet ── */
  let incoming = false;
  try {
    const t = +sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    incoming = !!t && Date.now() - t < 5000 && !reduce.matches;
  } catch (e) {}

  if (incoming) {
    root.classList.add('skid-cover');
    const st = document.createElement('style');
    st.id = 'skid-cover-style';
    st.textContent = 'html.skid-cover::before{content:"";position:fixed;inset:0;background:#000;z-index:2147483646}';
    (document.head || root).appendChild(st);
    setTimeout(dropCover, 6000);          // vangnet
  }

  function dropCover() {
    root.classList.remove('skid-cover');
    const st = document.getElementById('skid-cover-style');
    if (st) st.remove();
  }

  /* ── Canvas en sporen opbouwen ─────────────────────────────────── */
  function setup() {
    cleanup();
    W   = innerWidth;
    H   = innerHeight;
    dpr = Math.min(2, devicePixelRatio || 1);

    cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:2147483647;pointer-events:auto';
    cv.width  = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    document.body.appendChild(cv);
    ctx = cv.getContext('2d');

    const N     = Math.max(12, Math.round(H / 36));   // aantal sporen over de hoogte
    const pitch = H / N;
    N_PTS = Math.ceil((W + 2 * E) / STEP) + 1;

    const R = rng(2026);
    bands = [];
    for (let i = 0; i < N; i++) {
      const th = pitch * 1.45;                        // overlappen elkaar, dus alles wordt zwart
      bands.push({
        y0: (i + .5) * pitch,
        th,
        A: pitch * .12,                               // lichte slinger
        lam: W * (.8 + R() * .8),
        ph: R() * 6.283,
        dOut: R() * SPREAD,                           // willekeurige volgorde
        dIn:  R() * SPREAD,
        eT: Float32Array.from({ length: N_PTS }, () => (R() - .5) * th * .12),   // ruwe randen
        eB: Float32Array.from({ length: N_PTS }, () => (R() - .5) * th * .12),
        dash: [30 + R() * 40, 12 + R() * 20, 10 + R() * 20, 24 + R() * 30]
      });
    }
  }

  function cleanup() {
    if (cv) { cv.remove(); cv = null; }
    busy = false;
  }

  /* ── Tekenen ───────────────────────────────────────────────────── */
  const yAt = (b, x) => b.y0 + b.A * Math.sin(x / b.lam * 6.2832 + b.ph);

  function drawBand(b, tail, head) {
    const kA = Math.max(0, Math.ceil((tail + E) / STEP));
    const kB = Math.min(N_PTS - 1, Math.floor((head + E) / STEP));
    if (kB - kA < 1) return;

    const pts = [];
    for (let k = kA; k <= kB; k++) {
      const x = -E + k * STEP;
      const e = Math.sqrt(clamp(Math.min((head - x) / E, (x - tail) / E)));   // afgerond uiteinde
      pts.push([x, yAt(b, x), b.th * e / 2, k]);
    }

    // het rubber
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1] - pts[0][2] + b.eT[pts[0][3]]);
    for (const p of pts) ctx.lineTo(p[0], p[1] - p[2] + b.eT[p[3]]);
    for (let k = pts.length - 1; k >= 0; k--) {
      const p = pts[k];
      ctx.lineTo(p[0], p[1] + p[2] + b.eB[p[3]]);
    }
    ctx.closePath();
    ctx.fill();

    // het profiel van de band: onderbroken groeven in het rubber
    ctx.strokeStyle = '#262626';
    ctx.lineWidth = 1.6;
    ctx.setLineDash(b.dash);
    for (const off of [-.5, .5]) {
      ctx.beginPath();
      pts.forEach((p, i) => {
        const y = p[1] + off * p[2];
        if (i) ctx.lineTo(p[0], y); else ctx.moveTo(p[0], y);
      });
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // rubberdeeltjes die voor de kop van een spoor uit spatten
  function spray(b, head) {
    if (head < 0 || head > W) return;
    ctx.fillStyle = '#000';
    for (let k = 0; k < 7; k++) {
      const s = 1 + Math.random() * 2.6;
      ctx.fillRect(head + 4 + Math.random() * 46, b.y0 + (Math.random() - .5) * b.th * 1.1, s, s);
    }
  }

  function frame(mode, t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const out = mode === 'out';
    const span = W + 2 * E;

    let all = true;
    const st = bands.map(b => {
      const p = clamp((t - (out ? b.dOut : b.dIn)) / T_DUR);
      const m = -E + span * Math.pow(p, 1.5);                 // versnelt: eerst grip, dan weg
      const tail = out ? -E : m;
      const head = out ? m : W + E;
      if (!(tail <= -E && head >= W + E)) all = false;
      return { tail, head };
    });

    if (all) {                                                // alles bedekt: egaal zwart
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      return;
    }
    bands.forEach((b, i) => {
      drawBand(b, st[i].tail, st[i].head);
      if (out) spray(b, st[i].head);
    });
  }

  function run(mode, done) {
    const t0 = performance.now();
    const step = now => {
      const t = Math.max(0, Math.min(TOTAL, now - t0));
      frame(mode, t);
      if (t < TOTAL) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  }

  /* ── Weggaan: link onderscheppen, sporen laten komen, dan pas navigeren ── */
  function leave(href) {
    setup();
    busy = true;
    setTimeout(() => { if (cv) cleanup(); }, 8000);           // vangnet als navigeren niet lukt
    run('out', () => {
      try { sessionStorage.setItem(KEY, String(Date.now())); } catch (e) {}
      location.href = href;
    });
  }

  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.hasAttribute('data-no-skid')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname) return;
    if (reduce.matches) return;

    e.preventDefault();
    e.stopPropagation();                           // het menu hoeft dan niet ook nog te sluiten
    if (!busy) leave(url.href);
  }, true);

  /* ── Binnenkomen: sporen slippen weg en onthullen de pagina ── */
  function enter() {
    setup();
    busy = true;
    frame('in', 0);                                // egaal zwart, net als het einde van de vorige pagina
    dropCover();
    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fonts, new Promise(r => setTimeout(r, 700))])
      .then(() => run('in', cleanup));
  }

  if (incoming) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enter);
    else enter();
  }

  // Terug met de terugknop (pagina uit het geheugen): geen zwart scherm laten staan
  addEventListener('pageshow', e => { if (e.persisted) { cleanup(); dropCover(); } });

  /* ── Letters en afbeeldingen zachtjes laten bewegen onder de cursor ── */
  function initCursorWiggle() {
    if (reduce.matches) return;

    const objects = 'img, svg, video, canvas, iframe, button, input, select, textarea, [role="img"]';
    const style = document.createElement('style');
    style.textContent = '.cursor-wiggle-letter,.cursor-wiggle-object{transition:translate 180ms cubic-bezier(.2,.8,.2,1),rotate 180ms cubic-bezier(.2,.8,.2,1)}.cursor-wiggle-active{translate:var(--wiggle-x,0px) var(--wiggle-y,0px);rotate:var(--wiggle-rotate,0deg)}';
    (document.head || root).appendChild(style);

    const blocked = 'script,style,noscript,textarea,input,select,option,[contenteditable],[aria-hidden="true"]';
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || parent.closest(blocked) || parent.namespaceURI === 'http://www.w3.org/2000/svg') return NodeFilter.FILTER_REJECT;
        return /^\\s+$/.test(node.nodeValue) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
    for (const node of textNodes) {
      const text = node.nodeValue;
      const parts = segmenter ? [...segmenter.segment(text)].map(part => part.segment) : Array.from(text);
      const fragment = document.createDocumentFragment();
      for (const part of parts) {
        if (/^\\s+$/.test(part)) fragment.appendChild(document.createTextNode(part));
        else {
          const letter = document.createElement('span');
          letter.className = 'cursor-wiggle-letter';
          letter.textContent = part;
          fragment.appendChild(letter);
        }
      }
      node.parentNode.replaceChild(fragment, node);
    }

    document.querySelectorAll(objects).forEach(el => el.classList.add('cursor-wiggle-object'));
    let active = null;
    const clearActive = () => {
      if (!active) return;
      active.classList.remove('cursor-wiggle-active');
      active.style.removeProperty('--wiggle-x');
      active.style.removeProperty('--wiggle-y');
      active.style.removeProperty('--wiggle-rotate');
      active = null;
    };

    document.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || reduce.matches) { clearActive(); return; }
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      const target = hit && hit.closest('.cursor-wiggle-letter,.cursor-wiggle-object');
      if (target === active) return;
      clearActive();
      if (!target) return;
      active = target;
      active.style.setProperty('--wiggle-x', `${(Math.random() * 4 - 2).toFixed(1)}px`);
      active.style.setProperty('--wiggle-y', `${(Math.random() * 4 - 2).toFixed(1)}px`);
      active.style.setProperty('--wiggle-rotate', `${(Math.random() * 5 - 2.5).toFixed(1)}deg`);
      active.classList.add('cursor-wiggle-active');
    });
    document.addEventListener('pointerout', e => { if (!e.relatedTarget) clearActive(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initCursorWiggle);
  else initCursorWiggle();
})();
