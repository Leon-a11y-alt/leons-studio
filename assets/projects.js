// Projects: a stack of site cards filed up and back like folders in a drawer.
// Plain-JS rebuild of the "Case Stack Scroll" component.
// Wheel, drag (swipe sideways on a phone), the arrow keys or the buttons roll the stack;
// hovering (or the first tap on) a card lifts it to face you, and a click opens it.
// The filter chips also filter the stack: cards outside the category sink and fade,
// and the rest close up into a new stack.
// The cards come from the <ul class="cs-data"> list in index.html.
(() => {
  const root = document.querySelector('[data-case-stack]');
  const items = [...document.querySelectorAll('.cs-data li')];
  if (!root || !items.length) return;

  const cards = items.map(li => ({
    title: li.dataset.title || 'Untitled',
    category: li.dataset.category || '',
    cat: li.dataset.cat || 'others',
    face: li.dataset.face || 'landing',
    href: li.dataset.href || '',
    tags: (li.dataset.tags || '').split(',').map(t => t.trim()).filter(Boolean),
    status: li.dataset.status || '',
    tpl: li.querySelector('template'),
  }));
  const accents = ['#a5b4fc', '#6ee7b7', '#fcd34d', '#f9a8d4', '#7dd3fc', '#c4b5fd'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---- the mini-site drawn on each card ----
  function face(c) {
    const t = esc(c.title);
    const tags = `<span class="pf-tags">${c.tags.map(x => `<span>${esc(x)}</span>`).join('')}</span>`;
    const nav = (cta = 'Open') => `<span class="pf-nav"><b>${t}</b><i></i><i></i><i></i><em>${cta}</em></span>`;
    const lines = (...w) => w.map(x => `<span class="pf-line" style="width:${x}%"></span>`).join('');
    const rep = (n, s) => s.repeat(n);
    switch (c.face) {
      case 'dashboard':
        return nav('Sign in') + `<span class="pf-side">${rep(7, '<i></i>')}</span>
          <span class="pf-main"><b>${t}</b><span class="pf-stats">${rep(4, '<i></i>')}</span>
          <span class="pf-bars">${[40, 65, 50, 85, 60, 75, 45, 90, 70, 55, 80, 62].map(h => `<i style="height:${h}%"></i>`).join('')}</span></span>`;
      case 'phone':
        return `<span class="pf-title"><b>${t}</b>${lines(90, 70)}${tags}</span>
          <span class="pf-dev d1">${rep(5, '<i></i>')}</span><span class="pf-dev d2">${rep(5, '<i></i>')}</span>`;
      case 'chat':
        return nav('Try it') + `<span class="pf-thread"><b>${t}</b>
          <span class="pf-msg me"><i style="width:80%"></i></span>
          <span class="pf-msg"><i></i><i style="width:85%"></i><i style="width:55%"></i></span>
          <span class="pf-msg me"><i style="width:60%"></i></span>
          <span class="pf-msg"><i style="width:90%"></i><i style="width:40%"></i></span></span><span class="pf-input"></span>`;
      case 'shop':
        return nav('Cart (2)') + `<span class="pf-head"><b>${t}</b></span><span class="pf-grid">${rep(8, '<i></i>')}</span>`;
      case 'article':
        return nav('Read') + `<span class="pf-head"><b>${t}</b>${lines(100)}</span><span class="pf-img"></span>`;
      default: // landing
        return nav('Get started') + `<span class="pf-copy"><b>${t}</b>${lines(95, 80, 60)}
          <span class="pf-btns"><i></i><i></i></span>${tags}</span><span class="pf-art"></span>`;
    }
  }

  // ---- stack maths (same poses as the original component) ----
  let vis = cards.map((_, k) => k); // indexes of the cards in the current filter, in stack order
  const m = () => vis.length;
  const fall = () => (m() >= 4 ? 1.6 : 0.5); // a short stack needs a shorter fall past the front
  const fade = () => (m() >= 4 ? 1.5 : 0.5);
  const slotOf = (j, roll) => { const n = m(), F = fall(); return ((((j - roll + F) % n) + n) % n) - F; };

  function pose(j, roll, hoverJ, lift) {
    const s = slotOf(j, roll), F = fall();
    let y, z, rot;
    if (s >= 0) { y = -s * 0.15 - s * s * 0.003; z = -s * 0.15; rot = Math.min(s, 1) * 13; }
    else { y = -s * 0.75; z = -s * 0.04; rot = 0; }
    if (hoverJ >= 0 && lift > 0) {
      if (j === hoverJ) { rot *= 1 - lift; y -= lift * 0.1; z += lift * 0.08; }
      else if (s < slotOf(hoverJ, roll)) y += lift * 0.62;
      else y -= lift * 0.05;
    }
    const back = Math.min(13, m() - F);
    // a card dropping out past the front is gone before it settles, so it never lingers under the stack
    const opacity = s < 0 ? Math.max(0, 1 + s / (F * 0.5)) : s > back - fade() ? Math.max(0, (back - s) / fade()) : 1;
    return { y, z, rot, opacity, slot: s };
  }

  // ---- build the cards ----
  const stage = root.querySelector('.cs-stage');
  const els = cards.map((c, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cs-card';
    b.setAttribute('aria-label', c.title + ', ' + c.category);
    b.innerHTML = `<span class="pf pf-${esc(c.face)}" style="--a:${accents[k % accents.length]}">${face(c)}</span>`;
    stage.appendChild(b);
    return b;
  });
  const empty = document.createElement('p');
  empty.className = 'cs-empty';
  empty.textContent = 'No projects in this category yet.';
  empty.hidden = true;
  stage.appendChild(empty);

  const labelSmall = root.querySelector('.cs-small');
  const labelBig = root.querySelector('.cs-left .cs-big');
  const count = root.querySelector('.cs-count');
  const prevBtn = root.querySelector('.cs-prev'), nextBtn = root.querySelector('.cs-next');
  const shown = cards.map(() => ({ y: 0, z: 0, rot: 0, opacity: 0, slot: 0 })); // drawn now; glides toward the target pose
  const st = { roll: 0, target: 0, hover: -1, lifts: cards.map(() => 0), ch: 300, front: -1, first: true };

  function size() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const cw = Math.min(w < 720 ? w * 0.86 : w * 0.46, h * 0.62 * 1.6);
    st.ch = cw / 1.6;
    root.style.setProperty('--cs-cw', cw + 'px');
    root.style.setProperty('--cs-ch', st.ch + 'px');
    root.style.setProperty('--cs-k', String(cw / 1280));
  }
  function label() {
    count.textContent = m() + (m() === 1 ? ' project' : ' projects');
    if (!m()) { labelSmall.textContent = '0 / 0'; labelBig.textContent = 'Empty'; return; }
    const fi = st.front >= 0 && st.front < m() ? st.front : 0;
    const k = st.hover >= 0 ? st.hover : vis[fi];
    const c = cards[k];
    labelSmall.textContent = st.hover >= 0 ? c.category + (c.status ? ' · ' + c.status : '') : (fi + 1) + ' / ' + m();
    labelBig.textContent = st.hover >= 0 ? c.title : c.category;
  }

  function targets() {
    const hoverJ = st.hover >= 0 ? vis.indexOf(st.hover) : -1;
    const lift = hoverJ >= 0 ? st.lifts[st.hover] : 0;
    return cards.map((_, k) => {
      const j = vis.indexOf(k);
      if (j >= 0) return pose(j, st.roll, hoverJ, lift);
      const s = shown[k]; // filtered out: sink and fade
      return { y: s.y + 0.04, z: s.z, rot: s.rot, opacity: 0, slot: s.slot };
    });
  }

  function place(snapAll) {
    const t = targets();
    const a = reduced || snapAll ? 1 : 0.22;
    els.forEach((el, k) => {
      const s = shown[k], g = t[k];
      // a card wrapping from the front to the back jumps (it is invisible there)
      if (snapAll || Math.abs(g.slot - s.slot) > m() / 2) { s.y = g.y; s.z = g.z; s.rot = g.rot; }
      else { s.y += (g.y - s.y) * a; s.z += (g.z - s.z) * a; s.rot += (g.rot - s.rot) * a; }
      s.opacity += (g.opacity - s.opacity) * a;
      if (s.opacity < 0.003 && g.opacity === 0) s.opacity = 0;
      s.slot = g.slot;
      el.style.transform = `translate3d(-50%,${(s.y * st.ch).toFixed(2)}px,${(s.z * st.ch).toFixed(2)}px) rotateX(${(-s.rot).toFixed(2)}deg)`;
      el.style.opacity = s.opacity.toFixed(3);
      el.style.zIndex = String(vis.includes(k) ? Math.round(1000 - g.slot * 10) : 1);
      el.style.visibility = s.opacity <= 0 ? 'hidden' : 'visible';
      el.style.setProperty('--cs-shade', Math.min(0.35, Math.max(0, (g.slot - 2) * 0.05)).toFixed(3));
    });
  }

  function tick() {
    const ease = reduced ? 1 : 0.085;
    st.roll += (st.target - st.roll) * ease;
    if (Math.abs(st.target - st.roll) < 0.0005) st.roll = st.target;
    st.lifts = st.lifts.map((v, k) => v + ((k === st.hover ? 1 : 0) - v) * (reduced ? 1 : 0.12));
    if (m()) {
      const f = ((Math.round(st.roll) % m()) + m()) % m();
      if (f !== st.front) {
        st.front = f;
        els.forEach((el, k) => (el.tabIndex = k === vis[f] ? 0 : -1));
        label();
      }
    }
    place(st.first);
    st.first = false;
    requestAnimationFrame(tick);
  }
  const setLift = k => { st.hover = k; els.forEach((el, i) => el.classList.toggle('cs-on', i === k)); root.classList.toggle('cs-lifting', k >= 0); label(); };
  const go = d => { if (m() > 1) st.target = Math.round(st.target) + d; };

  function setFilter(cat) {
    const next = cards.map((_, k) => k).filter(k => cat === 'all' || cards[k].cat === cat);
    if (next.join() === vis.join()) return;
    const was = new Set(vis);
    vis = next;
    setLift(-1);
    st.roll = st.target = 0;
    st.front = -1;
    const t = targets(); // cards coming back start just below their new place and rise into it
    vis.forEach(k => { if (!was.has(k)) Object.assign(shown[k], t[k], { y: t[k].y + 0.5, opacity: 0 }); });
    els.forEach((el, k) => {
      const on = vis.includes(k);
      el.setAttribute('aria-hidden', String(!on));
      if (!on) el.tabIndex = -1;
    });
    empty.hidden = m() > 0;
    prevBtn.disabled = nextBtn.disabled = m() < 2;
    label();
  }

  els.forEach((el, k) => {
    el.addEventListener('pointerenter', e => e.pointerType === 'mouse' && vis.includes(k) && setLift(k));
    el.addEventListener('pointerleave', e => e.pointerType === 'mouse' && st.hover === k && setLift(-1));
    el.addEventListener('focus', () => setLift(k));
    el.addEventListener('blur', () => setLift(-1));
    el.addEventListener('click', () => {
      if (!vis.includes(k)) return;
      if (st.hover !== k) return setLift(k); // touch: first tap lifts, second opens
      if (cards[k].tpl) openDetail(k);
      else if (cards[k].href) location.href = cards[k].href;
    });
  });

  // Wheel rolls the stack from the first card to the last, then lets go so the page
  // keeps scrolling to the next section (this is a one-page site, so it must never trap the wheel).
  let snap = 0;
  stage.addEventListener('wheel', e => {
    if (m() < 2) return;
    const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    // shift roll and target by whole loops (invisible) so the target sits in 0..m-1
    const shift = Math.floor(Math.round(st.target) / m()) * m();
    st.target -= shift; st.roll -= shift;
    const max = m() - 1;
    if ((d > 0 && st.target >= max - 0.01) || (d < 0 && st.target <= 0.01)) return;
    e.preventDefault();
    st.target = Math.min(max, Math.max(0, st.target + (e.deltaMode === 1 ? d * 32 : d) / 420));
    clearTimeout(snap);
    snap = setTimeout(() => (st.target = Math.round(st.target)), 160);
  }, { passive: false });

  // Drag: up/down with a mouse; sideways swipe on touch, so a vertical swipe still scrolls the page.
  let drag = null;
  stage.addEventListener('pointerdown', e => {
    if (m() < 2 || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: st.target, moved: false, touch: e.pointerType !== 'mouse' };
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag.touch ? drag.x - e.clientX : drag.y - e.clientY;
    if (!drag.moved && Math.abs(d) > 8) { drag.moved = true; try { stage.setPointerCapture(e.pointerId); } catch (_) {} }
    if (drag.moved) st.target = drag.t + d / (st.ch * (drag.touch ? 0.6 : 0.42));
  });
  const up = e => {
    if (!drag || drag.id !== e.pointerId) return;
    if (drag.moved) {
      st.target = Math.round(st.target);
      // swallow the click that ends a drag, but only that one (a swipe may not fire a click at all)
      const stop = c => c.stopPropagation();
      stage.addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => stage.removeEventListener('click', stop, { capture: true }), 80);
    }
    drag = null;
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);

  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(-1); }
  });
  prevBtn.addEventListener('click', () => go(-1));
  nextBtn.addEventListener('click', () => go(1));

  const filterBtns = [...document.querySelectorAll('#projects .filters button')];
  filterBtns.forEach(b => b.addEventListener('click', () => {
    filterBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    setFilter(b.dataset.filter);
  }));

  // ---- project write-up dialog ----
  const dlg = document.querySelector('dialog.pd');
  let opener = null;
  function openDetail(k) {
    if (!dlg) return;
    const c = cards[k];
    opener = els[k];
    dlg.querySelector('.pd-kind').textContent = c.category + (c.status ? ' · ' + c.status : '');
    dlg.querySelector('#pd-title').textContent = c.title;
    dlg.querySelector('.pd-tags').innerHTML = c.tags.map(t => `<span>${esc(t)}</span>`).join('');
    dlg.querySelector('.pd-body').replaceChildren(c.tpl.content.cloneNode(true));
    dlg.showModal();
    dlg.scrollTop = 0;
  }
  if (dlg) {
    dlg.querySelector('.pd-close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); // click outside the panel
    dlg.addEventListener('close', () => { if (opener) opener.focus({ preventScroll: true }); });
  }

  // the "View project" disc follows the mouse while a card is lifted
  const cursor = root.querySelector('.cs-cursor');
  root.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = root.getBoundingClientRect();
    cursor.style.transform = `translate(${e.clientX - r.left}px,${e.clientY - r.top}px)`;
  });

  size();
  label();
  new ResizeObserver(() => { size(); place(true); }).observe(stage);
  requestAnimationFrame(tick);
})();
