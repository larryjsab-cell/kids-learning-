/* Draw & color: crayon, paint bucket, eraser, stickers. */
const Draw = (() => {
  const STICKERS = ['⭐', '❤️', '🌈', '🦋', '🌸', '🐞', '🎈', '✨', '🍎', '🐱', '☀️', '🌙'];
  const COLOR_NAMES = ['Red', 'Orange', 'Yellow', 'Green', 'Teal', 'Blue', 'Purple', 'Pink', 'Brown', 'Black', 'White', 'Sky blue'];
  const TOOLS = [
    { id: 'crayon', label: 'Crayon' },
    { id: 'fill', label: 'Paint bucket' },
    { id: 'sticker', label: 'Stickers' },
    { id: 'eraser', label: 'Eraser' },
  ];

  function open(page) {
    page = page || {};
    const title = page.drawing ? `Color the ${page.drawing.name}` : page.shape ? `Color the ${page.shape.name}` : 'Free Draw';
    App.play(title, () => {
      const body = App.body();
      body.innerHTML = `
        <div class="draw">
          <div class="card draw-card" aria-label="Drawing area"><canvas class="paint"></canvas><canvas class="lines" style="pointer-events:none"></canvas></div>
          <div class="card draw-dock" style="--cur:${CRAYONS[0]}">
            <div class="tool-grid" role="toolbar" aria-label="Tools">
              ${TOOLS.map((t, i) => `<button class="tool ${i === 0 ? 'on' : ''}" data-tool="${t.id}" aria-label="${t.label}" aria-pressed="${i === 0}">${TOOL_ICONS[t.id]}</button>`).join('')}
              <button class="tool" data-act="clear" aria-label="Clear the page">${TOOL_ICONS.clear}</button>
              <button class="tool done" data-act="done" aria-label="I'm done">${TOOL_ICONS.done}</button>
            </div>
            <div class="color-grid" role="radiogroup" aria-label="Colors">
              ${CRAYONS.map((c, i) => `<button class="swatch ${i === 0 ? 'on' : ''}" style="--sw:${c}" data-color="${c}" role="radio" aria-checked="${i === 0}" aria-label="${COLOR_NAMES[i]}"></button>`).join('')}
            </div>
          </div>
        </div>`;
      const card = $('.draw-card', body), dock = $('.draw-dock', body);
      const paint = $('canvas.paint', body), lines = $('canvas.lines', body);
      const pctx = paint.getContext('2d', { willReadFrequently: true }), lctx = lines.getContext('2d', { willReadFrequently: true });
      let tool = 'crayon', color = CRAYONS[0], dpr = 1, W = 0, H = 0, lw = 5;
      const last = new Map();
      let rewarded = false, sticker = 0;

      function outline() {
        lctx.setTransform(1, 0, 0, 1, 0, 0);
        lctx.clearRect(0, 0, lines.width, lines.height);
        const paths = page.drawing ? page.drawing.steps.flat() : page.shape ? [page.shape.d] : [];
        if (!paths.length) return;
        const size = Math.min(W, H) * 0.88, s = size / 100;
        lctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (W - size) / 2, dpr * (H - size) / 2);
        lctx.lineWidth = Math.max(4, size * 0.012) / s;
        lctx.lineCap = lctx.lineJoin = 'round';
        lctx.strokeStyle = INK;
        paths.forEach(d => lctx.stroke(new Path2D(d)));
      }
      function resize() {
        const w = card.clientWidth, h = card.clientHeight;
        if (!w || !h || (Math.abs(w - W) < 3 && Math.abs(h - H) < 3)) return;
        // Keep existing painting when the size changes.
        const old = W ? (() => { const c = document.createElement('canvas'); c.width = paint.width; c.height = paint.height; c.getContext('2d').drawImage(paint, 0, 0); return c; })() : null;
        W = w; H = h; dpr = Math.min(window.devicePixelRatio || 1, 2);
        for (const c of [paint, lines]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
        pctx.fillStyle = '#fff'; pctx.fillRect(0, 0, paint.width, paint.height);
        if (old) pctx.drawImage(old, 0, 0, paint.width, paint.height);
        lw = Math.max(10, Math.min(W, H) * 0.03);
        outline();
      }
      const ro = new ResizeObserver(resize);
      ro.observe(card);
      App.setCleanup(() => ro.disconnect());
      requestAnimationFrame(resize);

      const pos = e => { const r = paint.getBoundingClientRect(); return { x: (e.clientX - r.left) * dpr, y: (e.clientY - r.top) * dpr }; };

      function line(a, b) {
        pctx.globalCompositeOperation = 'source-over';
        pctx.strokeStyle = tool === 'eraser' ? '#fff' : color;
        pctx.lineWidth = (tool === 'eraser' ? lw * 2.2 : lw) * dpr;
        pctx.lineCap = pctx.lineJoin = 'round';
        pctx.beginPath(); pctx.moveTo(a.x, a.y); pctx.lineTo(b.x + 0.01, b.y); pctx.stroke();
      }

      // Scanline flood fill. The outline layer is the boundary.
      function fill(p) {
        const w = paint.width, h = paint.height;
        const x0 = Math.floor(p.x), y0 = Math.floor(p.y);
        if (x0 < 0 || y0 < 0 || x0 >= w || y0 >= h) return;
        const img = pctx.getImageData(0, 0, w, h), d = img.data;
        const ln = lctx.getImageData(0, 0, w, h).data;
        if (ln[(y0 * w + x0) * 4 + 3] > 100) return;
        const i0 = (y0 * w + x0) * 4;
        const tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2];
        const fc = hex(color);
        if (Math.abs(tr - fc[0]) + Math.abs(tg - fc[1]) + Math.abs(tb - fc[2]) < 10) return;
        const seen = new Uint8Array(w * h);
        const match = i => { const k = i * 4; return !seen[i] && ln[k + 3] < 100 && Math.abs(d[k] - tr) + Math.abs(d[k + 1] - tg) + Math.abs(d[k + 2] - tb) < 90; };
        let minX = x0, maxX = x0, minY = y0, maxY = y0;
        const stack = [x0, y0];
        while (stack.length) {
          const y = stack.pop(), x = stack.pop();
          let l = x; while (l > 0 && match(y * w + l - 1)) l--;
          let r = x; while (r < w - 1 && match(y * w + r + 1)) r++;
          if (l < minX) minX = l; if (r > maxX) maxX = r; if (y < minY) minY = y; if (y > maxY) maxY = y;
          let upOpen = false, downOpen = false;
          for (let i = l; i <= r; i++) {
            const idx = y * w + i;
            if (seen[idx]) continue;
            seen[idx] = 1;
            if (y > 0) { const m = match(idx - w); if (m && !upOpen) { stack.push(i, y - 1); upOpen = true; } else if (!m) upOpen = false; }
            if (y < h - 1) { const m = match(idx + w); if (m && !downOpen) { stack.push(i, y + 1); downOpen = true; } else if (!m) downOpen = false; }
          }
        }
        // Grow the fill by 2px inside its bounding box so no white seam shows under the lines.
        const bx0 = Math.max(1, minX - 2), bx1 = Math.min(w - 2, maxX + 2), by0 = Math.max(1, minY - 2), by1 = Math.min(h - 2, maxY + 2);
        for (let pass = 0; pass < 2; pass++) {
          const add = [];
          for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
            const i = y * w + x;
            if (!seen[i] && (seen[i - 1] || seen[i + 1] || seen[i - w] || seen[i + w])) add.push(i);
          }
          for (const i of add) seen[i] = 1;
        }
        for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
          const i = y * w + x;
          if (seen[i]) { const k = i * 4; d[k] = fc[0]; d[k + 1] = fc[1]; d[k + 2] = fc[2]; d[k + 3] = 255; }
        }
        pctx.putImageData(img, 0, 0, bx0, by0, bx1 - bx0 + 1, by1 - by0 + 1);
        Sound.play('sparkle');
      }
      const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

      function stamp(p) {
        const s = STICKERS[sticker++ % STICKERS.length];
        const size = Math.min(W, H) * 0.13 * dpr;
        pctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        pctx.textAlign = 'center'; pctx.textBaseline = 'middle';
        pctx.fillText(s, p.x, p.y);
        Sound.play('pop');
      }

      paint.addEventListener('pointerdown', e => {
        e.preventDefault();
        const p = pos(e);
        if (tool === 'fill') return fill(p);
        if (tool === 'sticker') return stamp(p);
        try { paint.setPointerCapture(e.pointerId); } catch (err) {}
        last.set(e.pointerId, p);
        line(p, p);
      });
      paint.addEventListener('pointermove', e => {
        if (!last.has(e.pointerId)) return;
        const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
        for (const ev of (evs.length ? evs : [e])) { const p = pos(ev); line(last.get(e.pointerId), p); last.set(e.pointerId, p); }
      });
      const up = e => last.delete(e.pointerId);
      paint.addEventListener('pointerup', up);
      paint.addEventListener('pointercancel', up);

      function setTool(id) {
        tool = id;
        $$('[data-tool]', dock).forEach(x => { const on = x.dataset.tool === id; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      }
      dock.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        Sound.play('tap');
        if (b.dataset.tool) {
          setTool(b.dataset.tool);
          Sound.say(V.tools[tool]);
        } else if (b.dataset.color) {
          color = b.dataset.color;
          dock.style.setProperty('--cur', color);
          if (tool === 'eraser' || tool === 'sticker') setTool('crayon');
          $$('.swatch', dock).forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
        } else if (b.dataset.act === 'clear') {
          Sound.play('whoosh');
          pctx.setTransform(1, 0, 0, 1, 0, 0);
          pctx.fillStyle = '#fff'; pctx.fillRect(0, 0, paint.width, paint.height);
        } else if (b.dataset.act === 'done') {
          App.confettiAt(card, 120);
          Sound.play('win');
          if (!rewarded) { rewarded = true; App.addStars(1); }
          App.praise(pick(ART_PRAISE));
        }
      });

      const intro = page.drawing || page.shape ? V.colorIntro : V.freeDraw;
      App.setRepeat(() => Sound.say(intro));
      Sound.say(intro);
    });
  }
  return { open };
})();
