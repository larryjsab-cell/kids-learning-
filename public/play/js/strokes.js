/* Stroke-order tracing for letters and numbers.
   Each glyph is drawn the way it is taught in school (ball-and-stick manuscript):
   strokes in order, each path pointing the way the pencil moves.
   Design grid: top line y=0, midline y=50, baseline y=100, descender y=140. */

const GLYPHS = (() => {
  const O = 'M44,0 C20,0 4,22 4,50 C4,78 20,100 44,100 C68,100 84,78 84,50 C84,22 68,0 44,0';
  const A_BOWL = 'M56,62 C50,54 42,50 32,50 C16,50 6,62 6,75 C6,88 16,100 32,100 C42,100 50,96 56,88';
  const ARCH = 'M10,66 C16,56 24,50 34,50 C48,50 56,58 56,72 L56,100';
  const B_BOWL = 'M10,66 C16,56 24,50 34,50 C50,50 60,62 60,75 C60,88 50,100 34,100 C24,100 16,96 10,88';
  return {
    // ---------- Capitals ----------
    A: { w: 80, s: ['M40,0 L6,100', 'M40,0 L74,100', 'M19,64 L61,64'] },
    B: { w: 70, s: ['M12,0 L12,100', 'M12,0 L38,0 C66,0 66,48 38,48 L12,48', 'M12,48 L42,48 C72,48 72,100 42,100 L12,100'] },
    C: { w: 76, s: ['M70,18 C62,4 48,0 40,0 C16,0 4,24 4,50 C4,76 16,100 40,100 C48,100 62,96 70,82'] },
    D: { w: 76, s: ['M12,0 L12,100', 'M12,0 L32,0 C62,0 72,24 72,50 C72,76 62,100 32,100 L12,100'] },
    E: { w: 64, s: ['M12,0 L12,100', 'M12,0 L60,0', 'M12,50 L52,50', 'M12,100 L60,100'] },
    F: { w: 62, s: ['M12,0 L12,100', 'M12,0 L58,0', 'M12,50 L50,50'] },
    G: { w: 80, s: ['M72,18 C64,4 50,0 42,0 C18,0 4,24 4,50 C4,76 18,100 42,100 C58,100 72,92 76,80 L76,56 L50,56'] },
    H: { w: 74, s: ['M12,0 L12,100', 'M62,0 L62,100', 'M12,50 L62,50'] },
    I: { w: 44, s: ['M22,0 L22,100', 'M4,0 L40,0', 'M4,100 L40,100'] },
    J: { w: 60, s: ['M50,0 L50,72 C50,92 40,100 28,100 C16,100 8,94 4,84'] },
    K: { w: 70, s: ['M12,0 L12,100', 'M62,0 L12,58', 'M30,37 L64,100'] },
    L: { w: 60, s: ['M12,0 L12,100', 'M12,100 L56,100'] },
    M: { w: 92, s: ['M10,0 L10,100', 'M10,0 L46,74 L82,0', 'M82,0 L82,100'] },
    N: { w: 76, s: ['M12,0 L12,100', 'M12,0 L64,100', 'M64,100 L64,0'] },
    O: { w: 88, s: [O] },
    P: { w: 66, s: ['M12,0 L12,100', 'M12,0 L36,0 C64,0 64,54 36,54 L12,54'] },
    Q: { w: 88, s: [O, 'M52,72 L80,102'] },
    R: { w: 70, s: ['M12,0 L12,100', 'M12,0 L36,0 C64,0 64,54 36,54 L12,54', 'M34,54 L64,100'] },
    S: { w: 70, s: ['M64,16 C58,4 46,0 34,0 C16,0 6,10 6,24 C6,40 20,46 34,50 C52,55 64,62 64,77 C64,92 52,100 34,100 C20,100 8,94 4,84'] },
    T: { w: 72, s: ['M36,0 L36,100', 'M4,0 L68,0'] },
    U: { w: 76, s: ['M12,0 L12,64 C12,88 24,100 38,100 C52,100 64,88 64,64 L64,0'] },
    V: { w: 78, s: ['M4,0 L39,100 L74,0'] },
    W: { w: 104, s: ['M4,0 L26,100 L52,24 L78,100 L100,0'] },
    X: { w: 72, s: ['M6,0 L66,100', 'M66,0 L6,100'] },
    Y: { w: 74, s: ['M6,0 L37,50', 'M68,0 L37,50 L37,100'] },
    Z: { w: 70, s: ['M6,0 L64,0 L6,100 L66,100'] },

    // ---------- Lowercase ----------
    a: { w: 66, s: [A_BOWL, 'M58,50 L58,100'] },
    b: { w: 66, s: ['M10,0 L10,100', B_BOWL] },
    c: { w: 60, s: ['M56,60 C50,54 42,50 34,50 C18,50 6,62 6,75 C6,88 18,100 34,100 C42,100 50,96 56,90'] },
    d: { w: 66, s: [A_BOWL, 'M58,0 L58,100'] },
    e: { w: 62, slot: 13, s: ['M10,74 L56,74 C56,59 46,48 33,48 C18,48 7,60 7,74 C7,89 18,100 33,100 C41,100 48,98 52,95'] },
    f: { w: 50, s: ['M46,8 C42,3 36,0 30,0 C20,0 16,8 16,20 L16,100', 'M4,50 L40,50'] },
    g: { w: 66, s: [A_BOWL, 'M58,50 L58,122 C58,134 50,140 38,140 C26,140 16,136 10,128'] },
    h: { w: 64, s: ['M10,0 L10,100', ARCH] },
    i: { w: 24, s: ['M12,50 L12,100', { dot: [12, 28] }] },
    j: { w: 40, s: ['M28,50 L28,124 C28,134 22,140 14,140 C8,140 4,138 1,134', { dot: [28, 28] }] },
    k: { w: 60, s: ['M10,0 L10,100', 'M52,50 L10,80', 'M24,70 L56,100'] },
    l: { w: 24, s: ['M12,0 L12,100'] },
    m: { w: 92, s: ['M10,50 L10,100', 'M10,64 C14,55 20,50 29,50 C40,50 46,57 46,68 L46,100', 'M46,64 C50,55 56,50 65,50 C76,50 82,57 82,68 L82,100'] },
    n: { w: 64, s: ['M10,50 L10,100', ARCH] },
    o: { w: 68, s: ['M34,50 C18,50 6,62 6,75 C6,88 18,100 34,100 C50,100 62,88 62,75 C62,62 50,50 34,50'] },
    p: { w: 66, s: ['M10,50 L10,140', B_BOWL] },
    q: { w: 66, s: [A_BOWL, 'M58,50 L58,140'] },
    r: { w: 52, s: ['M10,50 L10,100', 'M10,68 C16,57 26,50 38,50 C42,50 46,51 50,53'] },
    s: { w: 56, slot: 13, s: ['M50,57 C45,52 38,50 30,50 C18,50 10,56 10,64 C10,72 18,75 28,77 C42,79 50,83 50,91 C50,97 42,100 30,100 C20,100 11,97 6,92'] },
    t: { w: 50, s: ['M24,14 L24,100', 'M6,50 L44,50'] },
    u: { w: 66, s: ['M10,50 L10,76 C10,90 20,100 33,100 C46,100 56,90 56,76 L56,50', 'M56,50 L56,100'] },
    v: { w: 64, s: ['M4,50 L32,100 L60,50'] },
    w: { w: 88, s: ['M4,50 L22,100 L44,62 L66,100 L84,50'] },
    x: { w: 60, s: ['M6,50 L54,100', 'M54,50 L6,100'] },
    y: { w: 62, s: ['M6,50 L35,100', 'M56,50 L18,140'] },
    z: { w: 58, s: ['M6,50 L52,50 L6,100 L54,100'] },

    // ---------- Numbers ----------
    0: { w: 64, s: ['M32,0 C14,0 4,22 4,50 C4,78 14,100 32,100 C50,100 60,78 60,50 C60,22 50,0 32,0'] },
    1: { w: 30, s: ['M15,0 L15,100'] },
    2: { w: 64, s: ['M6,22 C8,8 20,0 32,0 C48,0 58,10 58,24 C58,40 44,54 6,100 L60,100'] },
    3: { w: 62, s: ['M8,12 C14,4 24,0 32,0 C48,0 56,10 56,22 C56,36 44,46 30,46 C46,46 58,56 58,72 C58,90 46,100 30,100 C20,100 10,96 4,88'] },
    4: { w: 64, s: ['M8,0 L8,58 L60,58', 'M46,0 L46,100'] },
    5: { w: 60, s: ['M12,0 L12,44 C18,40 26,38 32,38 C48,38 58,52 58,68 C58,86 46,100 30,100 C20,100 10,96 4,88', 'M12,0 L54,0'] },
    6: { w: 62, s: ['M52,6 C46,2 40,0 34,0 C16,0 6,22 6,56 C6,84 18,100 33,100 C48,100 58,88 58,74 C58,60 48,50 34,50 C20,50 8,58 6,70'] },
    7: { w: 62, s: ['M4,0 L58,0 L22,100'] },
    8: { w: 62, s: ['M52,14 C48,6 40,0 31,0 C18,0 9,8 9,22 C9,36 22,42 31,47 C42,52 55,58 55,74 C55,90 44,100 31,100 C18,100 7,90 7,74 C7,58 20,52 31,47 C40,42 53,36 53,22 C53,18 53,16 52,14'] },
    9: { w: 62, s: ['M54,22 C50,8 42,0 31,0 C17,0 7,10 7,25 C7,40 18,50 31,50 C44,50 54,42 56,30 L56,100'] },
  };
})();

// Sample an SVG path into points about `step` units apart, using the browser's own path math.
// How forgiving tracing is. Sizes are in "slot widths" (the width of the letter's channel).
const TRACE_LEEWAY = {
  tol: [1.05, .92, .78],   // how far from the center line a finger may be (PreK, K, 1st)
  grab: 1.35,              // touch area for the start dot / the end of the paint (x tol)
  dotTap: 1.9,             // touch area for dots on i and j (x tol)
  stay: 1.45,              // how far a finger may drift before it counts as off the path (x tol)
  finish: .75,             // a stroke counts as done when the paint is this close to the end
  liftFinish: 1.15,        // ...or when the finger lifts this close to the end
  back: 1.3,               // how far a finger may move backwards before it must restart at the paint
  jump: 3,                 // a single move bigger than this is ignored (a scribble)
  wiggle: 1.3,             // average turn (radians) over the last moves that counts as scribbling
  step: 12,                // most samples the paint may move in one finger step
};

const samplePath = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const cache = new Map();
  let svg = null, path = null;
  return (d, step = 1.5) => {
    const key = d + '|' + step;
    if (cache.has(key)) return cache.get(key);
    if (!svg) {
      svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none';
      path = document.createElementNS(NS, 'path');
      svg.appendChild(path);
      document.body.appendChild(svg);
    }
    path.setAttribute('d', d);
    const len = path.getTotalLength();
    const n = Math.max(2, Math.ceil(len / step));
    const pts = [];
    for (let i = 0; i <= n; i++) { const p = path.getPointAtLength(len * i / n); pts.push({ x: p.x, y: p.y }); }
    cache.set(key, pts);
    return pts;
  };
})();

class StrokeTracer {
  constructor(card, { onProgress, onDone }) {
    this.card = card;
    this.onProgress = onProgress;
    this.onDone = onDone;
    this.cv = document.createElement('canvas');
    this.cv.className = 'stroke-canvas';
    card.append(this.cv);
    this.ctx = this.cv.getContext('2d');
    this.size = [0, 0];
    this.pointer = null;      // active pointer id
    this.last = null;         // last finger point (screen px)
    this.idleSince = performance.now();
    this.nag = { start: 0, follow: 0, off: 0 };

    this.down = e => {
      if (this.finished || !this.strokes || this.pointer !== null) return;
      e.preventDefault();
      try { this.cv.setPointerCapture(e.pointerId); } catch (err) {}
      this.pointer = e.pointerId;
      const p = this.pos(e);
      this.last = this.anchor = p;
      this.chunk = null;
      this.back = 0;
      this.turns = [];
      this.wiggly = false;
      this.nag.off = 0;
      const st = this.strokes[this.cur];
      if (st.dot) {
        if (this.dist2(p, st.pts[0]) <= (this.tol * TRACE_LEEWAY.dotTap) ** 2) this.completeStroke();
        else this.wrongStart();
        return;
      }
      // Must begin where the paint stopped (the green dot at first).
      this.attached = false;
      this.follow(p);
      if (!this.attached) this.wrongStart();
    };
    this.move = e => {
      if (e.pointerId !== this.pointer || this.finished) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const ev of (evs.length ? evs : [e])) {
        const p = this.pos(ev);
        const dx = p.x - this.last.x, dy = p.y - this.last.y, dm = Math.hypot(dx, dy);
        // A jump far bigger than a finger moves in one frame is a scribble, not a trace.
        if (dm > this.unit * TRACE_LEEWAY.jump) { this.last = this.anchor = p; this.attached = false; this.chunk = null; continue; }
        // Judge direction over every few pixels of real movement, so slow, shaky tracing still works.
        const ax = p.x - this.anchor.x, ay = p.y - this.anchor.y, ad = Math.hypot(ax, ay);
        if (ad >= 6) { this.track(ax, ay, ad); this.anchor = p; }
        // Walk the gap between events in small steps so quick strokes still count.
        const steps = Math.max(1, Math.ceil(dm / (this.unit * .2)));
        for (let i = 1; i <= steps && !this.finished; i++) this.follow({ x: this.last.x + dx * i / steps, y: this.last.y + dy * i / steps });
        this.last = p;
      }
    };
    this.up = e => {
      if (e.pointerId !== this.pointer) return;
      this.pointer = null;
      this.idleSince = performance.now();
      const st = this.strokes && this.strokes[this.cur];
      if (st && !st.dot && !this.finished && this.prog > 0 &&
          st.len[st.len.length - 1] - st.len[this.prog] <= this.unit * TRACE_LEEWAY.liftFinish) this.completeStroke();
    };
    this.cv.addEventListener('pointerdown', this.down);
    this.cv.addEventListener('pointermove', this.move);
    this.cv.addEventListener('pointerup', this.up);
    this.cv.addEventListener('pointercancel', this.up);

    this.ro = new ResizeObserver(() => {
      const w = card.clientWidth, h = card.clientHeight;
      if (Math.abs(w - this.size[0]) > 2 || Math.abs(h - this.size[1]) > 2) { if (this.strokes) this.layout(); }
    });
    this.ro.observe(card);
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  pos(e) { const r = this.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  dist2(a, b) { const dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy; }

  set(spec) {
    this.spec = spec;
    // Build strokes in design units, glyph by glyph.
    const chars = [...spec.text].filter(ch => GLYPHS[ch]);
    const glyphs = chars.map(ch => GLYPHS[ch]);
    // Channel width: capitals and numbers 17, lowercase 15, a few crowded letters slimmer still.
    this.slotUnits = Math.min(...chars.map(ch => GLYPHS[ch].slot || (/[a-z]/.test(ch) ? 15 : 17)));
    const GAP = 18;
    let x = 0, bottom = 100;
    this.strokes = [];
    glyphs.forEach(g => {
      g.s.forEach(s => {
        if (typeof s === 'object' && s.dot) {
          this.strokes.push({ dot: true, gx: x, design: [{ x: s.dot[0] + x, y: s.dot[1] }] });
        } else {
          const pts = samplePath(s).map(p => ({ x: p.x + x, y: p.y }));
          if (pts.some(p => p.y > 104)) bottom = 140;
          this.strokes.push({ d: s, gx: x, path: new Path2D(s), design: pts });
        }
      });
      x += g.w + GAP;
    });
    this.box = { w: x - GAP, h: bottom };
    this.cur = 0;
    this.prog = 0;
    this.finished = false;
    this.pointer = null;
    this.idleSince = performance.now();
    this.layout();
  }

  layout() {
    const W = this.card.clientWidth, H = this.card.clientHeight;
    if (!W || !H || !this.strokes) return;
    this.size = [W, H];
    const dpr = this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr);
    const BASE = 17, SLOT = this.slotUnits || BASE;  // channel width in design units
    const padX = 24, padTop = 30, padBottom = 30;
    const s = Math.min((W - padX * 2) / (this.box.w + BASE), (H - padTop - padBottom) / (this.box.h + BASE));
    this.s = s;
    this.ox = (W - this.box.w * s) / 2;
    this.oy = padTop + (H - padTop - padBottom - this.box.h * s) / 2;
    this.slot = SLOT * s;     // drawn channel width (px)
    this.unit = BASE * s;     // finger tolerances are measured in this, whatever the channel width
    const lv = App.level();
    this.tol = this.unit * TRACE_LEEWAY.tol[lv];
    this.win = Math.ceil(BASE * 1.4 / 1.5);         // samples near the head that still count as on the path
    this.maxStep = TRACE_LEEWAY.step;               // most samples the paint may move in one finger step
    this.strokes.forEach(st => {
      st.pts = st.design.map(p => ({ x: this.ox + p.x * s, y: this.oy + p.y * s }));
      // Running length, for arrows and progress.
      st.len = [0];
      for (let i = 1; i < st.pts.length; i++) st.len.push(st.len[i - 1] + Math.sqrt(this.dist2(st.pts[i], st.pts[i - 1])));
      st.total = st.dot ? this.unit : st.len[st.len.length - 1];
    });
    this.totalLen = this.strokes.reduce((a, st) => a + st.total, 0);
    this.reportProgress();
  }

  // Direction of the path around sample j (from j-k to j+k, or forward only when k is negative).
  tangent(st, j, k = 2) {
    const last = st.pts.length - 1;
    const a = st.pts[k < 0 ? j : Math.max(0, j - k)], b = st.pts[Math.min(last, j + Math.abs(k))];
    const tx = b.x - a.x, ty = b.y - a.y, t = Math.hypot(tx, ty);
    return t ? { x: tx / t, y: ty / t } : null;
  }

  // Record a chunk of finger movement (a few pixels at a time, so shaky fingers still read clearly).
  // Real tracing turns smoothly (one sharp turn at a corner); scribbling changes direction all the time.
  track(ax, ay, ad) {
    const c = { x: ax / ad, y: ay / ad };
    if (this.chunk) {
      const turn = Math.acos(Math.max(-1, Math.min(1, c.x * this.chunk.x + c.y * this.chunk.y)));
      this.turns.push(turn);
      if (this.turns.length > 5) this.turns.shift();
      this.wiggly = this.turns.length >= 3 && this.turns.reduce((a2, t) => a2 + t, 0) / this.turns.length > TRACE_LEEWAY.wiggle;
    }
    this.chunk = c;
    const st = this.strokes[this.cur];
    if (!st || st.dot || !this.attached) return;
    // Going the wrong way: after a short distance the finger must start again at the paint.
    const t = this.tangent(st, this.prog, -4);
    const dir = t ? c.x * t.x + c.y * t.y : 0;
    this.back = dir < -.45 ? this.back + ad : 0;
    if (this.back > this.unit * TRACE_LEEWAY.back) { this.back = 0; this.attached = false; this.countOff(); }
  }

  // The paint only moves forward while the finger stays on the path, moving the way the arrows point.
  // A finger that leaves the path must come back to the paint head to carry on.
  follow(p) {
    const st = this.strokes[this.cur];
    if (!st || st.dot) return;
    const last = st.pts.length - 1, t2 = this.tol * this.tol;
    if (!this.attached) {
      const lo = Math.max(0, this.prog - 4), hi = Math.min(last, this.prog + 8), g2 = (this.tol * TRACE_LEEWAY.grab) ** 2;
      for (let j = lo; j <= hi; j++) if (this.dist2(p, st.pts[j]) <= g2) { this.attached = true; break; }
      if (!this.attached) { this.countOff(); return; }
    }
    // Paint up to the point just ahead on the path that is nearest the finger.
    // (Moving across the line, or behind the paint, does not count.)
    let best = -1, bestD = Infinity;
    for (let j = this.prog; j <= Math.min(last, this.prog + this.maxStep); j++) {
      const d2 = this.dist2(p, st.pts[j]);
      if (d2 < bestD) { bestD = d2; best = j; }
    }
    // The finger must be moving the way the path goes at that spot.
    const t = this.tangent(st, best);
    const along = !this.chunk || !t || (this.chunk.x * t.x + this.chunk.y * t.y > 0 && !this.wiggly);
    if (bestD <= t2 && best > this.prog && along) {
      this.prog = best;
      this.nag.off = 0;
      this.reportProgress();
      // Done when the paint reaches the end of the stroke.
      if (st.len[last] - st.len[this.prog] <= this.unit * TRACE_LEEWAY.finish) this.completeStroke();
      return;
    }
    // Still touching the path near the head? Then wait. Otherwise the finger has left the path.
    let near = false;
    const s2 = (this.tol * TRACE_LEEWAY.stay) ** 2;
    for (let j = Math.max(0, this.prog - this.win); j <= Math.min(last, this.prog + this.win); j++) if (this.dist2(p, st.pts[j]) <= s2) { near = true; break; }
    if (!near) { this.attached = false; this.countOff(); }
  }

  countOff() {
    if (this.pointer === null) return;
    if (++this.nag.off > 14) { this.nag.off = 0; this.offTrack(); }
  }

  completeStroke() {
    const st = this.strokes[this.cur];
    if (!st.dot) this.prog = st.pts.length - 1;
    st.done = true;
    this.cur++;
    this.prog = 0;
    const next = this.strokes[this.cur];
    const flowsOn = next && !next.dot && this.last && this.pointer !== null && this.dist2(this.last, next.pts[0]) <= (this.tol * TRACE_LEEWAY.grab) ** 2;
    if (!flowsOn) { this.pointer = null; this.idleSince = performance.now(); }
    if (this.cur >= this.strokes.length) {
      this.finished = true;
      this.reportProgress(1);
      this.onDone();
    } else {
      Sound.progress(this.cur / this.strokes.length);
      this.reportProgress();
    }
  }

  reportProgress(force) {
    if (force != null) { this.onProgress(force); return; }
    let done = 0;
    this.strokes.forEach((st, i) => {
      if (i < this.cur) done += st.total;
      else if (i === this.cur && !st.dot) done += st.len[this.prog];
    });
    this.onProgress(Math.min(1, done / this.totalLen));
  }

  wrongStart() {
    const now = performance.now();
    if (now - this.nag.start < 3500) return;
    this.nag.start = now;
    Sound.play('wrong');
    App.popup('Start at the green dot!', 1500);
    Sound.say(V.startDot);
  }

  offTrack() {
    const now = performance.now();
    if (now - this.nag.follow < 4000) return;
    this.nag.follow = now;
    Sound.play('wrong');
    App.popup('Follow the arrows!', 1500);
    Sound.say(V.followArrows);
  }

  /* ---------- Drawing ---------- */
  loop(now) {
    this.raf = requestAnimationFrame(this.loop);
    if (!this.strokes || !this.size[0]) return;
    this.draw(now);
  }

  pathTransform(st) {
    const d = this.dpr, s = this.s;
    this.ctx.setTransform(d * s, 0, 0, d * s, d * (this.ox + st.gx * s), d * this.oy);
  }

  draw(now) {
    const c = this.ctx, d = this.dpr, s = this.s, [W] = this.size;
    const spec = this.spec, color = spec.doneColor || '#F5455C';
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.cv.width, this.cv.height);
    c.lineCap = c.lineJoin = 'round';

    // Writing lines like the workbook: blue top line, dashed midline, red baseline.
    c.setTransform(d, 0, 0, d, 0, 0);
    const lineY = y => this.oy + y * s;
    const L = 14, R = W - 14;
    c.lineWidth = 2.5;
    c.strokeStyle = '#A9CBF6'; c.beginPath(); c.moveTo(L, lineY(0)); c.lineTo(R, lineY(0)); c.stroke();
    c.strokeStyle = '#CDD6E8'; c.setLineDash([10, 9]); c.beginPath(); c.moveTo(L, lineY(50)); c.lineTo(R, lineY(50)); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#F4A6B3'; c.lineWidth = 3; c.beginPath(); c.moveTo(L, lineY(100)); c.lineTo(R, lineY(100)); c.stroke();

    // The letter slot: an outlined channel.
    const slotUnits = this.slot / s;
    const strokeAll = (lw, style) => {
      this.strokes.forEach(st => {
        if (st.dot) {
          c.setTransform(d, 0, 0, d, 0, 0);
          c.fillStyle = style; c.beginPath(); c.arc(st.pts[0].x, st.pts[0].y, lw * s / 2, 0, Math.PI * 2); c.fill();
          return;
        }
        this.pathTransform(st); c.lineWidth = lw; c.strokeStyle = style; c.stroke(st.path);
      });
    };
    strokeAll(slotUnits + 6 / s, '#C3CEE3');
    strokeAll(slotUnits, '#F4F7FD');

    // Dotted centerlines for strokes still to do.
    this.strokes.forEach((st, i) => {
      if (st.done || st.dot) return;
      const isCur = i === this.cur;
      this.pathTransform(st);
      c.setLineDash([0.01, (isCur ? 10 : 12) / s]);
      c.lineWidth = (isCur ? 5 : 4) / s;
      c.strokeStyle = isCur ? '#8C98BA' : '#B5C0D8';
      c.stroke(st.path);
      c.setLineDash([]);
    });

    // Paint: finished strokes, then the current stroke up to the finger.
    const paintW = this.slot * .96;
    this.strokes.forEach((st, i) => {
      if (!st.done) return;
      if (st.dot) { c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = color; c.beginPath(); c.arc(st.pts[0].x, st.pts[0].y, paintW / 2, 0, Math.PI * 2); c.fill(); return; }
      this.pathTransform(st); c.lineWidth = paintW / s; c.strokeStyle = color; c.stroke(st.path);
    });
    const st = this.strokes[this.cur];
    c.setTransform(d, 0, 0, d, 0, 0);
    if (st && !st.dot && this.prog > 0) {
      c.lineWidth = paintW; c.strokeStyle = color;
      c.beginPath(); c.moveTo(st.pts[0].x, st.pts[0].y);
      for (let j = 1; j <= this.prog; j++) c.lineTo(st.pts[j].x, st.pts[j].y);
      c.stroke();
    }
    if (this.finished) return;

    // Arrows along the rest of the current stroke show the way to go.
    if (st && !st.dot) {
      const gap = Math.max(this.slot * 1.7, 42), size = Math.max(7, this.slot * .26);
      let next = st.len[this.prog] + Math.max(this.slot * .9, 24);
      c.fillStyle = '#F07C12';
      for (let j = this.prog; j < st.pts.length - 2; j++) {
        if (st.len[j] < next) continue;
        if (st.len[st.len.length - 1] - st.len[j] < this.slot * .6) break;
        const a = st.pts[Math.max(0, j - 2)], b = st.pts[Math.min(st.pts.length - 1, j + 2)];
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        c.save(); c.translate(st.pts[j].x, st.pts[j].y); c.rotate(ang);
        c.beginPath(); c.moveTo(size * .9, 0); c.lineTo(-size * .6, -size * .8); c.lineTo(-size * .2, 0); c.lineTo(-size * .6, size * .8); c.closePath(); c.fill();
        c.restore();
        next = st.len[j] + gap;
      }
    }

    // Numbered start dots: big green one for this stroke, small grey ones for the next strokes.
    const order = this.strokes.map((s2, i) => i).filter(i => i >= this.cur && !this.strokes[i].done).sort((a, b) => b - a);
    order.forEach(i => {
      const s2 = this.strokes[i];
      const isCur = i === this.cur;
      const p = isCur && !s2.dot ? s2.pts[this.prog] : s2.pts[0];
      const pulse = isCur ? 1 + .08 * Math.sin(now / 220) : 1;
      const r = (isCur ? Math.max(15, this.unit * .48) : Math.max(10, this.unit * .3)) * pulse;
      if (isCur && this.prog > 0) {
        // "Keep going from here" ring at the end of the paint.
        c.fillStyle = 'rgba(255, 255, 255, .92)'; c.strokeStyle = '#2BA44C'; c.lineWidth = 5;
        c.beginPath(); c.arc(p.x, p.y, r * .78, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#2BA44C'; c.beginPath(); c.arc(p.x, p.y, r * .3, 0, Math.PI * 2); c.fill();
        return;
      }
      c.fillStyle = isCur ? '#2BA44C' : '#B5C0D8';
      c.strokeStyle = '#fff'; c.lineWidth = 3;
      c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.fill(); c.stroke();
      {
        c.fillStyle = '#fff';
        c.font = `700 ${Math.round(r * 1.15)}px Fredoka, sans-serif`;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(String(i + 1), p.x, p.y + r * .06);
      }
    });

    // Show-me ball: rolls along the stroke from the paint to the end while the child is not tracing.
    if (st && !st.dot && this.pointer === null && now - this.idleSince > 600) {
      const from = st.len[this.prog], to = st.len[st.len.length - 1];
      const dur = Math.max(700, (to - from) / 0.32) , pause = 700;
      const t = ((now - this.idleSince - 600) % (dur + pause)) / dur;
      if (t <= 1) {
        const target = from + (to - from) * (1 - Math.pow(1 - t, 1.6));
        let j = this.prog; while (j < st.pts.length - 1 && st.len[j] < target) j++;
        const p = st.pts[j], r = Math.max(9, this.unit * .28);
        c.fillStyle = 'rgba(255, 201, 60, .35)'; c.beginPath(); c.arc(p.x, p.y, r * 1.9, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#FFC93C'; c.strokeStyle = '#fff'; c.lineWidth = 3;
        c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.fill(); c.stroke();
      }
    }
  }

  destroy() { cancelAnimationFrame(this.raf); this.ro.disconnect(); }
}
