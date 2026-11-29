/* Finger tracing: letters, numbers, shapes and step-by-step drawings. */
const FONT = fs => `600 ${fs}px Fredoka, "Arial Rounded MT Bold", "Comic Sans MS", sans-serif`;

class Tracer {
  constructor(card, { onProgress, onDone }) {
    this.card = card;
    this.onProgress = onProgress;
    this.onDone = onDone;
    this.guide = document.createElement('canvas');
    this.ink = document.createElement('canvas');
    card.append(this.guide, this.ink);
    this.gctx = this.guide.getContext('2d');
    this.ictx = this.ink.getContext('2d');
    this.mask = document.createElement('canvas');
    this.mctx = this.mask.getContext('2d', { willReadFrequently: true });
    this.last = new Map();
    this.hue = rand(360);
    this.size = [0, 0];

    this.pts = null;
    this.down = e => {
      if (this.finished || !this.pts) return;
      e.preventDefault();
      try { this.ink.setPointerCapture(e.pointerId); } catch (err) {}
      this.removeHint();
      const p = this.pos(e);
      this.last.set(e.pointerId, p);
      this.stroke(p, p);
    };
    this.move = e => {
      if (!this.last.has(e.pointerId) || this.finished) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of (evs.length ? evs : [e])) {
        const p = this.pos(ev);
        this.stroke(this.last.get(e.pointerId), p);
        this.last.set(e.pointerId, p);
      }
    };
    this.up = e => this.last.delete(e.pointerId);
    this.ink.addEventListener('pointerdown', this.down);
    this.ink.addEventListener('pointermove', this.move);
    this.ink.addEventListener('pointerup', this.up);
    this.ink.addEventListener('pointercancel', this.up);

    this.ro = new ResizeObserver(() => {
      const w = card.clientWidth, h = card.clientHeight;
      if (Math.abs(w - this.size[0]) > 2 || Math.abs(h - this.size[1]) > 2) { this.size = [w, h]; if (this.spec) this.layout(); }
    });
    this.ro.observe(card);
  }

  pos(e) {
    const r = this.ink.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  set(spec) {
    this.spec = spec;
    this.layout();
  }

  layout() {
    const W = this.card.clientWidth, H = this.card.clientHeight;
    if (!W || !H) return;
    this.size = [W, H];
    const dpr = this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [this.guide, this.ink]) { c.width = W * dpr; c.height = H * dpr; }
    this.mask.width = W; this.mask.height = H;
    const spec = this.spec;
    const m = this.mctx;
    m.clearRect(0, 0, W, H);

    if (spec.type === 'text') {
      m.font = FONT(100);
      const t = m.measureText(spec.text);
      const w100 = t.actualBoundingBoxLeft + t.actualBoundingBoxRight;
      const h100 = t.actualBoundingBoxAscent + t.actualBoundingBoxDescent;
      const fs = Math.min(0.74 * H * 100 / h100, 0.8 * W * 100 / w100);
      m.font = FONT(fs);
      const t2 = m.measureText(spec.text);
      const x = W / 2 - (t2.actualBoundingBoxRight - t2.actualBoundingBoxLeft) / 2;
      const y = H / 2 + (t2.actualBoundingBoxAscent - t2.actualBoundingBoxDescent) / 2;
      this.brush = Math.max(20, Math.min(80, fs * 0.15));
      this.draw = (ctx) => { ctx.font = FONT(fs); ctx.textBaseline = 'alphabetic'; ctx.fillText(spec.text, x, y); };
      this.drawOutline = (ctx) => { ctx.font = FONT(fs); ctx.strokeText(spec.text, x, y); };
      m.fillStyle = '#000';
      this.draw(m);
    } else {
      const size = Math.min(W, H) * 0.84;
      const ox = (W - size) / 2, oy = (H - size) / 2, s = size / 100;
      this.box = { ox, oy, s };
      this.brush = Math.max(18, Math.min(60, size * 0.075));
      this.targets = spec.targets.map(d => new Path2D(d));
      this.bases = (spec.base || []).map(d => new Path2D(d));
      m.save(); m.translate(ox, oy); m.scale(s, s);
      m.lineWidth = this.brush * 0.7 / s; m.lineCap = m.lineJoin = 'round'; m.strokeStyle = '#000';
      this.targets.forEach(p => m.stroke(p));
      m.restore();
      const mt = /M\s*([-\d.]+)[ ,]+([-\d.]+)/.exec(spec.targets[0]);
      this.start = mt ? { x: ox + mt[1] * s, y: oy + mt[2] * s } : null;
    }

    // Sample checkpoints inside the target area.
    const data = m.getImageData(0, 0, W, H).data;
    // "Near the line" zone: target grown by about one brush width.
    m.save();
    m.lineCap = m.lineJoin = 'round';
    m.strokeStyle = '#000';
    if (spec.type === 'text') {
      m.lineWidth = this.brush * 1.6;
      this.drawOutline(m);
    } else {
      const { ox, oy, s } = this.box;
      m.translate(ox, oy); m.scale(s, s);
      m.lineWidth = this.brush * 2.2 / s;
      this.targets.forEach(p => m.stroke(p));
    }
    m.restore();
    this.near = m.getImageData(0, 0, W, H).data;
    this.outLen = 0;
    const step = Math.max(6, this.brush * 0.35);
    this.pts = [];
    for (let y = step / 2; y < H; y += step) {
      for (let x = step / 2; x < W; x += step) {
        if (data[((y | 0) * W + (x | 0)) * 4 + 3] > 128) this.pts.push({ x, y, hit: false });
      }
    }
    this.hits = 0;
    this.finished = false;
    this.lastTick = 0;
    this.hitR = this.brush * [0.75, 0.62, 0.55][App.level()];
    this.need = [0.8, 0.86, 0.9][App.level()];
    this.renderGuide();
    this.ictx.setTransform(1, 0, 0, 1, 0, 0);
    this.ictx.clearRect(0, 0, this.ink.width, this.ink.height);
    this.onProgress(0);
    this.showHint();
  }

  renderGuide(doneColor) {
    const g = this.gctx, dpr = this.dpr, spec = this.spec;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.guide.width, this.guide.height);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (spec.type === 'text') {
      g.fillStyle = doneColor || '#EEF2FA';
      this.draw(g);
      g.lineWidth = 4; g.strokeStyle = doneColor ? 'rgba(0,0,0,.15)' : '#9AA8C7';
      g.setLineDash(doneColor ? [] : [12, 10]); g.lineJoin = 'round';
      this.drawOutline(g);
      g.setLineDash([]);
    } else {
      const { ox, oy, s } = this.box;
      g.save(); g.translate(ox, oy); g.scale(s, s);
      g.lineCap = g.lineJoin = 'round';
      g.strokeStyle = '#B9C2D8'; g.lineWidth = 5 / s;
      this.bases.forEach(p => g.stroke(p));
      if (doneColor) {
        if (spec.fill) { g.fillStyle = doneColor; this.targets.forEach(p => g.fill(p)); }
        g.strokeStyle = spec.fill ? 'rgba(0,0,0,.18)' : doneColor; g.lineWidth = (spec.fill ? 4 : 6) / s;
        this.targets.forEach(p => g.stroke(p));
      } else {
        g.strokeStyle = '#FFF0DF'; g.lineWidth = this.brush * 0.8 / s;
        this.targets.forEach(p => g.stroke(p));
        g.strokeStyle = spec.dotColor || '#FF7A1A'; g.lineWidth = this.brush * 0.22 / s;
        g.setLineDash([0.01, this.brush * 0.45 / s]);
        this.targets.forEach(p => g.stroke(p));
        g.setLineDash([]);
      }
      g.restore();
      if (this.start && !doneColor) {
        g.fillStyle = '#4CC66B'; g.strokeStyle = '#fff'; g.lineWidth = 4;
        g.beginPath(); g.arc(this.start.x, this.start.y, Math.max(14, this.brush * 0.42), 0, Math.PI * 2); g.fill(); g.stroke();
      }
    }
  }

  stroke(a, b) {
    const c = this.ictx, dpr = this.dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.hue = (this.hue + 1.5) % 360;
    c.strokeStyle = `hsl(${this.hue} 90% 55%)`;
    c.lineWidth = this.brush * 0.85; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x + 0.01, b.y); c.stroke();

    // Too much scribbling off the guide: wipe and try again.
    const mx = ((a.x + b.x) / 2) | 0, my = ((a.y + b.y) / 2) | 0;
    if ((this.near[(my * this.size[0] + mx) * 4 + 3] || 0) < 20) {
      this.outLen += Math.hypot(b.x - a.x, b.y - a.y) + 1;
      if (this.outLen > (this.size[0] + this.size[1]) * [2.5, 1.6, 1.2][App.level()]) { this.wipe(); return; }
    }

    // Mark checkpoints near this segment.
    const r2 = this.hitR * this.hitR, dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy || 1;
    let newHits = 0;
    for (const p of this.pts) {
      if (p.hit) continue;
      let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = a.x + t * dx - p.x, ey = a.y + t * dy - p.y;
      if (ex * ex + ey * ey <= r2) { p.hit = true; newHits++; }
    }
    if (!newHits) return;
    this.hits += newHits;
    const prog = Math.min(1, this.hits / this.pts.length / this.need);
    this.onProgress(prog);
    const tick = Math.floor(prog * 8);
    if (tick > this.lastTick) { this.lastTick = tick; Sound.progress(prog); }
    if (prog >= 1) this.complete();
  }

  wipe() {
    this.last.clear();
    this.pts.forEach(p => p.hit = false);
    this.hits = 0; this.outLen = 0; this.lastTick = 0;
    this.ictx.setTransform(1, 0, 0, 1, 0, 0);
    this.ictx.clearRect(0, 0, this.ink.width, this.ink.height);
    this.onProgress(0);
    Sound.play('wrong');
    App.popup('Stay on the lines!', 1500);
    Sound.say(V.stayOnLines);
    this.showHint();
  }

  complete() {
    this.finished = true;
    this.last.clear();
    const color = this.spec.doneColor || '#F5455C';
    let a = 1;
    const fade = () => {
      a -= 0.08;
      this.ink.style.opacity = Math.max(0, a);
      if (a > 0) requestAnimationFrame(fade);
      else { this.ictx.setTransform(1, 0, 0, 1, 0, 0); this.ictx.clearRect(0, 0, this.ink.width, this.ink.height); this.ink.style.opacity = 1; }
    };
    this.renderGuide(color);
    requestAnimationFrame(fade);
    this.onDone();
  }

  showHint() {
    this.removeHint();
    let p = this.start;
    if (!p && this.pts.length) p = this.pts.reduce((best, q) => (q.y < best.y - 4 || (Math.abs(q.y - best.y) <= 4 && q.x < best.x)) ? q : best, this.pts[0]);
    if (!p) return;
    const h = document.createElement('div');
    h.className = 'hint-hand'; h.textContent = '👆';
    h.style.left = (p.x - 14) + 'px'; h.style.top = (p.y + 6) + 'px';
    this.card.appendChild(h);
    this.hint = h;
    this.hintTimer = setTimeout(() => this.removeHint(), 3500);
  }
  removeHint() { clearTimeout(this.hintTimer); if (this.hint) { this.hint.remove(); this.hint = null; } }

  destroy() { this.ro.disconnect(); this.removeHint(); }
}

const Trace = (() => {
  // Generic tracing session with one or more steps.
  function session({ title, steps, chip, chipLabel, intro, stepSay, onAllDone, prev, next, chipClick }) {
    App.play(title, () => {
      const body = App.body();
      body.innerHTML = `
        <div class="trace">
          <div class="card trace-card" aria-label="Tracing area">
            <button class="trace-restart" data-nav="again" aria-label="Start over">${App.ICON.again}</button>
          </div>
          <div class="trace-dock">
            <button class="round-btn ${prev ? '' : 'hide'}" data-nav="prev" aria-label="Previous">${App.ICON.prev}</button>
            <div class="trace-info">
              <button class="word-chip" aria-label="${chipLabel}">${chip}</button>
              <div class="trace-meter">
                <div class="trace-steps">${steps.length > 1 ? steps.map((_, i) => `<i>${i + 1}</i>`).join('') : ''}</div>
                <div class="progress" role="progressbar" aria-label="Tracing progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
              </div>
            </div>
            <button class="round-btn ${next ? '' : 'hide'}" data-nav="next" aria-label="Next">${App.ICON.next}</button>
          </div>
        </div>`;
      const meter = $('.progress', body), bar = $('.progress i', body);
      const dots = $$('.trace-steps i', body);
      let idx = 0, alive = true;
      // Letters and numbers use stroke-order tracing; shapes and drawings use the path tracer.
      const Engine = steps[0].type === 'text' ? StrokeTracer : Tracer;
      const tracer = new Engine($('.trace-card', body), {
        onProgress: p => { bar.style.setProperty('--p', p); meter.setAttribute('aria-valuenow', Math.round(p * 100)); },
        onDone: () => {
          Sound.play('correct');
          App.confettiAt($('.trace-card', body), 50);
          if (dots[idx]) dots[idx].className = 'done';
          if (idx < steps.length - 1) {
            const msg = pick(PRAISE);
            App.popup(msg, 1200);
            Sound.say(msg);
            setTimeout(() => { if (alive) { idx++; go(); } }, 1400);
          } else {
            setTimeout(() => alive && onAllDone(), 700);
          }
        },
      });
      function go() {
        if (!alive || idx >= steps.length) return;
        dots.forEach((d, i) => { if (i === idx) d.className = 'on'; });
        tracer.set(steps[idx]);
        const s = idx === 0 ? intro : (stepSay ? stepSay(idx) : '');
        if (s) Sound.say(s);
        if (stepSay && idx + 1 < steps.length) Sound.preload(stepSay(idx + 1));
      }
      App.setRepeat(() => Sound.say(idx === 0 ? intro : (stepSay ? stepSay(idx) : intro)));
      App.setCleanup(() => { alive = false; tracer.destroy(); });
      body.querySelector('.trace').addEventListener('click', e => {
        const b = e.target.closest('[data-nav]');
        if (b) {
          Sound.play('tap');
          if (b.dataset.nav === 'prev') prev();
          else if (b.dataset.nav === 'next') next();
          else { dots.forEach(d => d.className = ''); idx = 0; go(); }
          return;
        }
        if (chipClick && e.target.closest('.word-chip')) chipClick();
      });
      // Wait for the font so the letter shape is right.
      const ready = document.fonts && document.fonts.load ? document.fonts.load(FONT(100)).catch(() => {}) : Promise.resolve();
      Promise.race([ready, sleep(1500)]).then(() => setTimeout(go, 30));
    });
  }

  function letter(i) {
    const x = LETTERS[i], L = x.l, low = L.toLowerCase();
    const wordHTML = x.inWord ? x.word.replace(low, `<b>${low}</b>`) : `<b>${x.word[0]}</b>${x.word.slice(1)}`;
    const phrase = V.letterPhrase(x);
    session({
      title: `${L}${low}`,
      chip: `<span class="pic">${picHTML(x.word, x.pic)}</span><span class="word">${wordHTML}</span>`,
      chipLabel: phrase,
      steps: [
        { type: 'text', text: L, doneColor: '#F5455C' },
        { type: 'text', text: low, doneColor: '#3B8BF5' },
      ],
      intro: [V.letterIntro(x), V.startDot],
      stepSay: () => V.letterSmall(L),
      chipClick: () => { Sound.play('sparkle'); Sound.say(phrase); },
      onAllDone: () => {
        App.markDone('L' + L);
        App.finish({ speak: phrase, onAgain: () => letter(i), onNext: i < 25 ? () => letter(i + 1) : null });
      },
      prev: i > 0 ? () => letter(i - 1) : null,
      next: i < 25 ? () => letter(i + 1) : null,
    });
  }

  function number(n) {
    const x = NUMBERS[n];
    session({
      title: `${n} ${x.word}`,
      chip: `<span class="pic">${x.pic}</span><span class="word"><b>${n}</b> ${x.word}</span>`,
      chipLabel: `Count to ${n}`,
      steps: [{ type: 'text', text: String(n), doneColor: '#8B5CF6' }],
      intro: [V.numIntro(n), V.startDot],
      chipClick: () => { Sound.play('sparkle'); Sound.say(n > 1 ? V.countAlong(n) : V.num(n)); },
      onAllDone: () => {
        App.markDone('N' + n);
        App.finish({ speak: n > 1 ? [V.num(n), V.countAlong(n)] : V.num(n), onAgain: () => number(n), onNext: n < 10 ? () => number(n + 1) : null });
      },
      prev: n > 1 ? () => number(n - 1) : null,
      next: n < 10 ? () => number(n + 1) : null,
    });
  }

  function shape(i) {
    const s = SHAPES[i];
    session({
      title: s.name,
      chip: `<span class="pic">${shapeSVG(s)}</span><span class="word"><b>${s.name}</b></span>`,
      chipLabel: V.shapeAbout(s),
      steps: [{ type: 'path', targets: [s.d], fill: true, doneColor: s.color, dotColor: '#7D8BB0' }],
      intro: V.shapeIntro(s),
      chipClick: () => { Sound.play('sparkle'); Sound.say(V.shapeAbout(s)); },
      onAllDone: () => {
        App.markDone('S' + s.id);
        App.finish({ speak: V.shapeDone(s), onAgain: () => shape(i), onNext: i < SHAPES.length - 1 ? () => shape(i + 1) : null });
      },
      prev: i > 0 ? () => shape(i - 1) : null,
      next: i < SHAPES.length - 1 ? () => shape(i + 1) : null,
    });
  }

  function drawing(i) {
    const d = DRAWINGS[i];
    session({
      title: `Draw a ${d.name}`,
      chip: `<span class="pic">${d.pic}</span><span class="word">${d.name}</span>`,
      chipLabel: `Draw a ${d.name}`,
      steps: d.steps.map((group, k) => ({ type: 'path', targets: group, base: d.steps.slice(0, k).flat(), doneColor: INK })),
      intro: V.drawIntro(d),
      stepSay: k => k === d.steps.length - 1 ? V.lastStep : V.step(k + 1),
      chipClick: () => { Sound.play('sparkle'); Sound.say(V.drawIntro(d)); },
      onAllDone: () => {
        App.markDone('D' + d.id);
        App.finish({ text: V.drawDone(d), speak: V.colorIt, onAgain: () => drawing(i), onNext: () => Draw.open({ drawing: d }) });
      },
      prev: i > 0 ? () => drawing(i - 1) : null,
      next: i < DRAWINGS.length - 1 ? () => drawing(i + 1) : null,
    });
  }

  return { letter, number, shape, drawing };
})();
