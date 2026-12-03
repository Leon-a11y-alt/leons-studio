// Achievements: a 3D coverflow of small cards. Plain-JS rebuild of the "3D Coverflow Carousel" component.
// The centre card faces you and shows its details; the neighbours turn away and dim.
// Arrows, dots, swipe, clicking a side card or the Left/Right keys (while the carousel has focus) move it.
// It plays by itself every 5 s while on screen, and pauses on hover, on focus, or if the visitor prefers less motion.
// The cards come from the <ul class="cf-data"> list in index.html.
(() => {
  const root = document.querySelector('[data-coverflow]');
  const items = [...document.querySelectorAll('.cf-data li')];
  if (!root || !items.length) return;

  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const data = items.map(li => ({
    kind: li.dataset.kind || 'Award',
    title: li.dataset.title || 'Untitled',
    issuer: li.dataset.issuer || '',
    date: li.dataset.date || '',
    image: li.dataset.image || '',
    link: li.dataset.link || '',
    desc: li.textContent.trim(),
  }));
  const tints = ['rgba(165,180,252,.35)', 'rgba(110,231,183,.3)', 'rgba(252,211,77,.3)', 'rgba(249,168,212,.3)', 'rgba(125,211,252,.32)', 'rgba(196,181,253,.34)'];
  // lucide "trophy" and "award" outlines
  const trophy = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>';
  const badge = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>';
  const arrow = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';

  const stage = root.querySelector('.cf-stage');
  const dotsBox = root.querySelector('.cf-dots');
  const status = root.querySelector('.cf-status');
  const glow = root.querySelector('.cf-glow');
  const total = data.length;
  let current = 0;

  const cards = data.map((d, i) => {
    const el = document.createElement('article');
    el.className = 'cf-card';
    el.style.setProperty('--tint', tints[i % tints.length]);
    el.innerHTML = `
      <div class="cf-art">${d.image ? `<img src="${esc(d.image)}" alt="" loading="lazy" draggable="false">` : (/cert/i.test(d.kind) ? badge : trophy)}</div>
      <div class="cf-shade"></div>
      <div class="cf-body">
        <span class="cf-kind">${esc(d.kind)}</span>
        <div class="cf-info">
          <h3>${esc(d.title)}</h3>
          <span class="cf-meta">${esc([d.issuer, d.date].filter(Boolean).join(' · '))}</span>
          <span class="cf-rule"></span>
          ${d.desc ? `<p class="cf-desc">${esc(d.desc)}</p>` : ''}
          ${d.link ? `<a class="cf-cta" href="${esc(d.link)}" target="_blank" rel="noopener">View ${/cert/i.test(d.kind) ? 'certificate' : 'award'} ${arrow}</a>` : ''}
        </div>
      </div>`;
    el.addEventListener('click', () => { if (i !== current) go(i); });
    stage.appendChild(el);
    return el;
  });

  const dots = data.map((d, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Show ' + d.title);
    b.addEventListener('click', () => go(i));
    dotsBox.appendChild(b);
    return b;
  });

  // where each offset from the centre sits; distances are in card widths so small screens scale down
  const POSES = {
    0: { x: 0, s: 1, r: 0, o: 1, z: 30, f: 'brightness(1)' },
    1: { x: 0.86, s: 0.84, r: -24, o: 0.65, z: 20, f: 'brightness(.7)' },
    2: { x: 1.55, s: 0.68, r: -38, o: 0.35, z: 10, f: 'brightness(.5) blur(1px)' },
  };

  function render() {
    const w = cards[0].offsetWidth || 240;
    cards.forEach((el, i) => {
      let off = (i - current + total) % total;
      if (off > total / 2) off -= total; // -2..2 around the centre
      const p = POSES[Math.abs(off)];
      const side = Math.sign(off);
      if (p) {
        el.style.transform = `translateX(${side * p.x * w}px) scale(${p.s}) rotateY(${side * p.r}deg)`;
        el.style.opacity = p.o;
        el.style.zIndex = p.z;
        el.style.filter = p.f;
      } else {
        el.style.transform = 'scale(.4)';
        el.style.opacity = 0;
        el.style.zIndex = 0;
        el.style.filter = 'brightness(.4)';
      }
      el.classList.toggle('is-center', off === 0);
      el.setAttribute('aria-hidden', String(off !== 0));
      el.querySelectorAll('a').forEach(a => (a.tabIndex = off === 0 ? 0 : -1));
    });
    dots.forEach((b, i) => b.setAttribute('aria-current', String(i === current)));
    status.textContent = `${current + 1} / ${total} · ${data[current].kind}`;
    glow.style.setProperty('--cf-glow', tints[current % tints.length]);
  }

  const go = i => { current = ((i % total) + total) % total; render(); restart(); };
  root.querySelector('.cf-prev').addEventListener('click', () => go(current - 1));
  root.querySelector('.cf-next').addEventListener('click', () => go(current + 1));
  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
  });

  // swipe sideways (a vertical swipe still scrolls the page)
  let startX = null, startY = 0;
  stage.addEventListener('touchstart', e => { startX = e.touches[0].clientX; startY = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX, dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(current + (dx < 0 ? 1 : -1));
    startX = null;
  });

  // autoplay: only while on screen, not while hovered or focused, never with reduced motion
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer = 0, onScreen = false, held = false;
  function restart() {
    clearInterval(timer);
    if (!reduced && onScreen && !held && total > 1) timer = setInterval(() => { current = (current + 1) % total; render(); }, 5000);
  }
  const hold = v => { held = v; restart(); };
  root.addEventListener('mouseenter', () => hold(true));
  root.addEventListener('mouseleave', () => hold(root.contains(document.activeElement)));
  root.addEventListener('focusin', () => hold(true));
  root.addEventListener('focusout', e => { if (!root.contains(e.relatedTarget)) hold(root.matches(':hover')); });
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; restart(); }, { threshold: 0.4 }).observe(root);

  addEventListener('resize', render);
  render();
})();
