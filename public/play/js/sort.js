/* Color Sort: drag each shape into the bin with the same color. */
const SortGame = (() => {
  const LEVELS = [{ colors: 2, items: 6 }, { colors: 3, items: 9 }, { colors: 4, items: 12 }];
  const KINDS = ['circle', 'square', 'triangle', 'star', 'heart'];
  const NEAR = [['red', 'orange'], ['blue', 'purple'], ['yellow', 'orange'], ['green', 'blue']];   // look-alikes for the hard level
  const shade = (hex, k) => '#' + hex.slice(1).match(/../g).map(v => Math.round(parseInt(v, 16) * k).toString(16).padStart(2, '0')).join('');

  function play(level) {
    const L = LEVELS[level];
    App.play('Color Sort', () => {
      const body = App.body();
      body.innerHTML = '<div class="race kit kit-sort"><div class="kit-stage"></div><div class="race-msg" aria-live="polite"></div></div>';
      const root = $('.kit', body), msgEl = $('.race-msg', root);
      let alive = true, sorted = 0;

      // pick the colors: the hard level always has two look-alike colors
      let names = shuffle(Object.keys(SORT_COLORS)).slice(0, L.colors);
      if (level === 2) { const pair = pick(NEAR); names = shuffle([...pair, ...shuffle(Object.keys(SORT_COLORS).filter(c => !pair.includes(c))).slice(0, 2)]); }
      const items = shuffle(Array.from({ length: L.items }, (_, i) => ({ color: names[i % names.length], kind: pick(KINDS), jx: Math.random() * 2 - 1, jy: Math.random() * 2 - 1, bin: -1 })));
      const bins = names.map(color => ({ color, n: 0 }));

      const st = Kit.stage($('.kit-stage', root), layout);
      const svg = st.svg;
      const backL = Kit.el('g', {}, svg), inL = Kit.el('g', {}, svg), frontL = Kit.el('g', {}, svg), looseL = Kit.el('g', {}, svg);
      let geo = null;

      // bins: back rim behind the shapes, body in front of them
      bins.forEach(b => {
        const c = SORT_COLORS[b.color];
        b.back = Kit.group(backL);
        b.front = Kit.group(frontL);
        b.paint = () => {
          const w = geo.bw, h = geo.bh;
          b.back.innerHTML = `<ellipse cx="0" cy="0" rx="${w / 2}" ry="${w * .12}" fill="${shade(c, .62)}"/>`;
          b.front.innerHTML = `<path d="M${-w / 2},0 L${w / 2},0 L${w * .4},${h} Q0,${h + 10} ${-w * .4},${h} Z" fill="${c}" stroke="${shade(c, .7)}" stroke-width="5" stroke-linejoin="round"/>
            <path d="M${-w * .44},${h * .32} L${w * .44},${h * .32}" stroke="#fff" stroke-opacity=".35" stroke-width="7" stroke-linecap="round"/>
            <ellipse cx="0" cy="0" rx="${w / 2}" ry="${w * .06}" fill="none" stroke="${shade(c, .8)}" stroke-width="7"/>
            <text x="0" y="${h * .7}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="${Math.min(30, w * .2)}" fill="#fff" stroke="${shade(c, .6)}" stroke-width="4" paint-order="stroke">${b.color}</text>`;
        };
      });

      // shapes
      items.forEach(it => {
        it.g = Kit.group(looseL);
        Kit.drag(svg, it.g, { start: () => it.bin < 0 && alive, drop: (x, y, moved) => drop(it, x, y, moved) });
      });
      const paintItem = it => {
        const c = SORT_COLORS[it.color];
        it.g.innerHTML = `<path d="${Kit.shapePath(it.kind, geo.r)}" fill="${c}" stroke="${shade(c, .72)}" stroke-width="5" stroke-linejoin="round"/>
          <path d="${Kit.shapePath(it.kind, geo.r * .45)}" transform="translate(${-geo.r * .22} ${-geo.r * .25})" fill="#fff" fill-opacity=".28"/>`;
      };

      function layout(W, H) {
        const n = bins.length, wide = W > H * 1.3;
        const bw = Math.min(190, (W - 30) / n - 16), bh = Math.min(150, H * (wide ? .2 : .24)), top = H - bh - 18;
        const areaTop = wide ? 60 : 84, areaH = top - 44 - areaTop;
        // the biggest shapes that still fit above the bins
        const colsFor = r => Math.max(3, Math.floor((W - 40) / (2 * r + 30)));
        let r = Math.min(58, W / 10.5), cols = colsFor(r);
        while (Math.ceil(items.length / cols) * (2 * r + 16) > areaH && r > 24) { r -= 2; cols = colsFor(r); }
        geo = { W, H, bw, bh, top, r, cols, areaTop, areaH };
        bins.forEach((b, i) => {
          b.x = W / 2 + (i - (n - 1) / 2) * (bw + 16);
          b.paint();
          Kit.place(b.back, b.x, top); Kit.place(b.front, b.x, top);
        });
        const rows = Math.ceil(items.length / cols), cw = (W - 40) / cols, rh = areaH / rows;
        items.forEach((it, i) => {
          paintItem(it);
          const row = Math.floor(i / cols), inRow = Math.min(cols, items.length - row * cols), col = i % cols;
          it.hx = W / 2 + (col - (inRow - 1) / 2) * cw + it.jx * Math.max(0, cw / 2 - r - 6) * .6;
          it.hy = areaTop + rh * (row + .5) + it.jy * Math.max(0, rh / 2 - r - 4) * .6;
          if (it.bin >= 0) Kit.place(it.g, ...slot(bins[it.bin], it.slot), .55);
          else Kit.place(it.g, it.hx, it.hy, 1);
        });
      }
      const slot = (b, k) => [b.x + ((k % 4) - 1.5) * geo.bw * .2, geo.top - geo.r * .22 - Math.floor(k / 4) * geo.r * .42];

      function msg(text, ms = 1500) {
        msgEl.textContent = text;
        msgEl.className = 'race-msg show';
        clearTimeout(msg.tm);
        msg.tm = setTimeout(() => msgEl.classList.remove('show'), ms);
      }
      function wiggle(g) {
        const x = g._x;
        return Adventures.tween(380, k => Kit.place(g, x + Math.sin(k * Math.PI * 4) * 8 * (1 - k), g._y));
      }

      async function drop(it, x, y, moved) {
        if (moved < 12) {                      // a tap: name the color
          Sound.play('tap');
          Sound.say(V.colorName(it.color));
          wiggle(it.g);
          return;
        }
        const b = bins.find(b => Math.abs(x - b.x) < geo.bw / 2 + 24 && y > geo.top - geo.r * 1.8);
        if (!b) { Kit.glide(it.g, it.hx, it.hy, 300); return; }
        if (b.color !== it.color) {
          Sound.play('boing');
          msg(`That one is ${it.color}!`);
          Sound.say(V.sortWrong(it.color));
          await Kit.glide(it.g, it.hx, it.hy, 420, 1, 0, Adventures.EASE.back);
          return;
        }
        it.bin = bins.indexOf(b);
        it.slot = b.n++;
        sorted++;
        App.setRounds(items.length, sorted);
        Sound.play('pop');
        Sound.play('ding');
        Sound.say(V.colorName(it.color));
        await Kit.glide(it.g, ...slot(b, it.slot), 260, .55);
        inL.appendChild(it.g);
        const y0 = b.front._y;
        Adventures.tween(300, k => Kit.place(b.front, b.x, y0 + Math.sin(k * Math.PI) * 8));
        if (sorted === items.length) finish();
      }
      async function finish() {
        await sleep(600);
        if (!alive) return;
        Sound.play('win');
        App.confettiAt(root, 160);
        App.markDone('Asort');
        msg('All sorted!', 3000);
        await Adventures.talk(V.sort.done, 5000);
        await sleep(400);
        if (alive) Levels.finish({ stars: 2 });
      }

      // show how to drag when the child waits
      const coach = Kit.coach(svg, () => {
        const it = items.find(x => x.bin < 0 && !x.g.classList.contains('lift'));
        if (!alive || !it) return null;
        const b = bins.find(x => x.color === it.color);
        return { from: [it.g._x, it.g._y], to: [b.x, geo.top + 10], s: 1 };
      }, 6000);

      App.setRounds(items.length, 0);
      App.setRepeat(() => Sound.say(V.sort.intro));
      App.setCleanup(() => { alive = false; st.stop(); coach.stop(); clearTimeout(msg.tm); });
      st.fit();
      Sound.say(V.sort.intro);
    });
  }
  return { play };
})();
