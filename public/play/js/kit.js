/* Shared kit for the drag-and-drop adventure games: a full-screen SVG stage, dragging and shapes. */
const Kit = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs = {}, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  // A group with SVG markup inside, placed at x, y.
  function group(parent, html = '', x = 0, y = 0) {
    const g = el('g', {}, parent);
    g.innerHTML = html;
    place(g, x, y);
    return g;
  }

  // Full-screen SVG stage at least 600 x 450 units. onLayout(W, H) runs on every size change.
  function stage(holder, onLayout) {
    const svg = el('svg', { class: 'kit-svg' }, holder);
    const st = { svg, W: 600, H: 450 };
    st.fit = () => {
      const r = svg.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const u = Math.min(r.width / 600, r.height / 450);
      st.W = r.width / u; st.H = r.height / u;
      svg.setAttribute('viewBox', `0 0 ${st.W} ${st.H}`);
      onLayout(st.W, st.H);
    };
    const ro = new ResizeObserver(() => st.fit());
    ro.observe(svg);
    st.stop = () => ro.disconnect();
    return st;
  }
  // Finger position in stage units. Uses the box on screen (not getScreenCTM, which some Safari versions get wrong).
  function point(svg, e) {
    const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
    const k = vb && vb.width && r.width ? vb.width / r.width : 1;
    return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
  }
  function place(g, x, y, s = g._s || 1, r = g._r || 0) {
    g._x = x; g._y = y; g._s = s; g._r = r;
    g.setAttribute('transform', `translate(${x} ${y})${r ? ` rotate(${r})` : ''}${s !== 1 ? ` scale(${s})` : ''}`);
  }
  // Drag an SVG group. opts.start(e) returning false cancels; opts.move(x, y); opts.drop(x, y, moved).
  // opts.grip() gives where the group sits from the finger when it snaps to the finger (snap: true or opts.snap).
  // Moves are followed on the whole window, so a fast finger that slips off the picture keeps dragging.
  function drag(svg, g, opts) {
    g.classList.add('kit-drag');
    function begin(e, snap = !!opts.snap) {
      if (opts.start && opts.start(e) === false) return false;
      e.preventDefault();
      e.stopPropagation();
      const p = point(svg, e), id = e.pointerId;
      const off = snap && opts.grip ? opts.grip() : snap ? [0, 0] : [g._x - p.x, g._y - p.y];
      let moved = 0, lx = p.x, ly = p.y;
      try { g.setPointerCapture(id); } catch (err) {}
      if (!opts.keepOrder) g.parentNode.appendChild(g);
      g.classList.add('lift');
      if (snap) { place(g, p.x + off[0], p.y + off[1]); if (opts.move) opts.move(g._x, g._y); }
      const mv = ev => {
        if (ev.pointerId !== id) return;
        const q = point(svg, ev);
        moved += Math.hypot(q.x - lx, q.y - ly); lx = q.x; ly = q.y;
        place(g, q.x + off[0], q.y + off[1]);
        if (opts.move) opts.move(g._x, g._y);
      };
      const up = ev => {
        if (ev.pointerId !== id) return;
        window.removeEventListener('pointermove', mv, true);
        window.removeEventListener('pointerup', up, true);
        window.removeEventListener('pointercancel', up, true);
        g.classList.remove('lift');
        opts.drop(g._x, g._y, moved);
      };
      window.addEventListener('pointermove', mv, true);
      window.addEventListener('pointerup', up, true);
      window.addEventListener('pointercancel', up, true);
      return true;
    }
    g.addEventListener('pointerdown', e => begin(e));
    return { begin };
  }
  // Glide a group to x, y (optionally to a new scale / rotation).
  function glide(g, x, y, ms = 300, s = g._s || 1, r = g._r || 0, ease) {
    const x0 = g._x, y0 = g._y, s0 = g._s || 1, r0 = g._r || 0;
    return Adventures.tween(ms, k => place(g, x0 + (x - x0) * k, y0 + (y - y0) * k, s0 + (s - s0) * k, r0 + (r - r0) * k), ease);
  }

  // A see-through hand that shows how to drag: from -> to, then (optionally) scrub back and forth. Returns stop().
  const HAND = '<g transform="translate(-8 4)"><path d="M0,0 L0,34 Q0,42 7,42 L7,42 M0,0 Q0,-9 8,-9 Q16,-9 16,0 L16,24 L19,22 Q27,19 29,27 L30,29 Q38,27 40,35 L41,37 Q49,36 49,45 L49,62 Q49,82 30,86 L16,86 Q5,84 -1,73 L-13,52 Q-17,43 -9,40 Q-3,38 0,44 Z" fill="#fff" stroke="#2D2A4A" stroke-width="4" stroke-linejoin="round"/></g>';
  function hand(svg, p) {
    const g = group(svg, HAND);
    g.style.pointerEvents = 'none';
    let on = true;
    const fade = (a, b) => Adventures.tween(260, k => g.setAttribute('opacity', (a + (b - a) * k).toFixed(2)));
    (async () => {
      while (on) {
        place(g, p.from[0], p.from[1], p.s || 1);
        g.setAttribute('opacity', 0);
        await fade(0, .95);
        if (!on) break;
        await sleep(200);
        if (!on) break;
        await glide(g, p.to[0], p.to[1], 1000, p.s || 1, 0, Adventures.EASE.inOut);
        for (let i = 0; on && i < (p.scrub ? 6 : 0); i++) await glide(g, p.to[0] + (i % 2 ? -1 : 1) * p.scrub, p.to[1], 220, p.s || 1);
        if (!on) break;
        await sleep(250);
        await fade(.95, 0);
        await sleep(700);
      }
    })();
    return () => { on = false; g.remove(); };
  }
  // Show the hand after `delay` ms without a touch; path() gives {from, to, s, scrub} or null for "not now".
  function coach(svg, path, delay = 5000) {
    let tm = 0, stopHand = null, dead = false;
    const hide = () => { clearTimeout(tm); if (stopHand) { stopHand(); stopHand = null; } };
    const arm = () => {
      hide();
      if (dead) return;
      tm = setTimeout(() => {
        const p = !dead && path();
        if (p) { stopHand = hand(svg, p); svg.appendChild(svg.lastElementChild); } else arm();
      }, delay);
    };
    const down = () => hide();
    svg.addEventListener('pointerdown', down, true);
    window.addEventListener('pointerup', arm, true);
    arm();
    return { arm, hide, stop() { dead = true; hide(); svg.removeEventListener('pointerdown', down, true); window.removeEventListener('pointerup', arm, true); } };
  }

  // Shape outline centered on 0, 0 with radius r.
  function shapePath(kind, r) {
    const pts = (n, rot, rr = () => r) => Array.from({ length: n }, (_, i) => {
      const a = rot + i * 2 * Math.PI / n, d = rr(i);
      return `${(Math.cos(a) * d).toFixed(1)},${(Math.sin(a) * d).toFixed(1)}`;
    });
    if (kind === 'circle') return `M${-r},0a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0z`;
    if (kind === 'square') { const q = r * .86; return `M${-q},${-q}h${2 * q}v${2 * q}h${-2 * q}z`; }
    if (kind === 'triangle') return `M${pts(3, -Math.PI / 2).join('L')}z`;
    if (kind === 'star') return `M${pts(10, -Math.PI / 2, i => (i % 2 ? r * .45 : r * 1.08)).join('L')}z`;
    if (kind === 'heart') return `M0,${r * .9}C${-r * 1.3},${r * .05} ${-r * .95},${-r * 1.05} 0,${-r * .4}C${r * .95},${-r * 1.05} ${r * 1.3},${r * .05} 0,${r * .9}z`;
    return '';
  }
  return { NS, el, group, stage, point, place, drag, glide, hand, coach, shapePath };
})();
