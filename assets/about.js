// About: stat numbers count up when they come into view, and the background circles drift with the scroll.
(() => {
  const about = document.querySelector('#about');
  if (!about) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // count-up (ease-out over 1.6 s)
  const nums = [...about.querySelectorAll('[data-count]')];
  const run = el => {
    const end = Number(el.dataset.count) || 0;
    if (reduced || !end) { el.textContent = end; return; }
    const t0 = performance.now(), dur = 1600;
    const step = t => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { run(e.target); io.unobserve(e.target); }
  }), { threshold: 0.6 });
  nums.forEach(n => io.observe(n));

  // parallax circles
  if (reduced) return;
  const circles = [...about.querySelectorAll('[data-parallax]')];
  let ticking = false;
  const move = () => {
    const r = about.getBoundingClientRect();
    const mid = r.top + r.height / 2 - innerHeight / 2; // 0 when the section is centred
    circles.forEach((c, i) => {
      const k = Number(c.dataset.parallax);
      c.style.transform = `translateY(${(mid * k).toFixed(1)}px) rotate(${(mid * k * 0.2 + i * 40).toFixed(1)}deg)`;
    });
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(move); } }, { passive: true });
  move();
})();
