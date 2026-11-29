/* Count Jar: drag just the right number of things into the jar, then tap Done. */
const JarGame = (() => {
  // Easy / medium / hard: rounds, target range, and (hard) a jar that already has some inside.
  const LEVELS = [
    { rounds: 3, min: 1, max: 5, start: 0 },
    { rounds: 4, min: 3, max: 10, start: 0 },
    { rounds: 5, min: 4, max: 12, start: 1 },
  ];
  const JW = 250, JH = 300, CELL = 58;

  function play(level) {
    const L = LEVELS[level];
    App.play('Count Jar', () => {
      const body = App.body();
      body.innerHTML = `<div class="race kit kit-jar"><div class="kit-stage"></div><div class="race-msg" aria-live="polite"></div>
        <button class="kit-done" hidden>${TOOL_ICONS.done}<span>Done!</span></button></div>`;
      const root = $('.kit', body), msgEl = $('.race-msg', root), doneBtn = $('.kit-done', root);
      let alive = true, round = 0, target = 0, start = 0, item = null, busy = false, geo = null;
      let inJar = [], pile = [];

      const st = Kit.stage($('.kit-stage', root), layout);
      const svg = st.svg;
      const jarBack = Kit.group(svg), itemsL = Kit.el('g', {}, svg), jarFront = Kit.group(svg), card = Kit.group(svg), counter = Kit.group(svg);
      const trayG = Kit.group(svg, '', 0, 0);
      svg.insertBefore(trayG, itemsL);

      jarBack.innerHTML = `<rect x="${-JW / 2}" y="${-JH}" width="${JW}" height="${JH}" rx="46" fill="#EAF7FF" fill-opacity=".55"/>`;
      jarFront.innerHTML = `<rect x="${-JW / 2}" y="${-JH}" width="${JW}" height="${JH}" rx="46" fill="none" stroke="#8EC3E6" stroke-width="7"/>
        <path d="M${-JW / 2 + 22},${-JH + 60} v150" stroke="#fff" stroke-opacity=".8" stroke-width="12" stroke-linecap="round"/>
        <rect x="${-JW / 2 + 18}" y="${-JH - 26}" width="${JW - 36}" height="34" rx="12" fill="#B9DDF3" stroke="#8EC3E6" stroke-width="6"/>`;
      jarFront.style.pointerEvents = 'none';

      function layout(W, H) {
        const wide = W > H * 1.15;
        const s = Math.min(1.25, wide ? (H - 50) / (JH + 120) : (H * .55 - 60) / (JH + 120));
        const jx = wide ? W * .3 : W / 2, jy = wide ? H - 40 : H * .58;
        const px = wide ? W * .72 : W / 2, py = wide ? H * .55 : H * .82, pw = wide ? W * .44 : W - 50, ph = wide ? H * .62 : H * .26;
        geo = { W, H, s, jx, jy, px, py, pw, ph };
        Kit.place(jarBack, jx, jy, s); Kit.place(jarFront, jx, jy, s);
        Kit.place(card, jx, jy - (JH + 70) * s, s);
        Kit.place(counter, jx + (JW / 2 + 46) * s, jy - JH * s * .55, s);
        trayG.innerHTML = `<rect x="${px - pw / 2}" y="${py - ph / 2}" width="${pw}" height="${ph}" rx="36" fill="#F3D9A8" stroke="#D9B26F" stroke-width="6"/>`;
        inJar.forEach((it, i) => Kit.place(it.g, ...slot(i), s));
        homes();
        pile.forEach(it => Kit.place(it.g, it.hx, it.hy, s));
      }
      // spot for the i-th thing inside the jar (4 per row, filling from the bottom)
      const slot = i => [geo.jx + ((i % 4) - 1.5) * CELL * geo.s, geo.jy - (40 + Math.floor(i / 4) * CELL) * geo.s];
      function homes() {
        const n = pile.length, cell = CELL * geo.s * 1.12;
        const cols = Math.max(1, Math.min(n, Math.floor((geo.pw - 20) / cell))), rows = Math.ceil(n / cols);
        pile.forEach((it, i) => {
          const r = Math.floor(i / cols), c = i % cols, inRow = Math.min(cols, n - r * cols);
          it.hx = geo.px + (c - (inRow - 1) / 2) * cell;
          it.hy = geo.py + (r - (rows - 1) / 2) * cell * .95;
        });
      }

      function makeThing(where) {
        const it = { g: Kit.group(itemsL, `<circle r="27" fill="#fff" fill-opacity=".001"/><text y="2" text-anchor="middle" dominant-baseline="central" font-size="50">${item.pic}</text>`) };
        Kit.drag(svg, it.g, { start: () => alive && !busy, drop: (x, y, moved) => dropped(it, x, y, moved) });
        (where === 'jar' ? inJar : pile).push(it);
        return it;
      }
      const overJar = (x, y) => Math.abs(x - geo.jx) < (JW / 2 + 40) * geo.s && y > geo.jy - (JH + 90) * geo.s && y < geo.jy + 20;
      function showCount() {
        counter.innerHTML = `<circle r="38" fill="#fff" stroke="#E5A100" stroke-width="6"/><text y="3" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="700" font-size="44" fill="#2D2A4A">${inJar.length}</text>`;
        if (level === 0) doneBtn.classList.toggle('hint', inJar.length === target);
      }
      function relayoutJar() { inJar.forEach((t, i) => Kit.glide(t.g, ...slot(i), 220, geo.s)); }
      async function dropped(it, x, y, moved) {
        const inside = inJar.includes(it);
        if (inside) {
          if (moved < 12 || !overJar(x, y)) {           // tap or pull out: back to the pile
            inJar.splice(inJar.indexOf(it), 1);
            pile.push(it);
            homes();
            Sound.play('whoosh');
            Kit.glide(it.g, it.hx, it.hy, 300, geo.s);
            relayoutJar();
            showCount();
            if (inJar.length) Sound.say(V.num(inJar.length));
          } else Kit.glide(it.g, ...slot(inJar.indexOf(it)), 220, geo.s);
          return;
        }
        if (moved < 12 || overJar(x, y)) {              // tap or drop on the jar: put it in
          if (inJar.length >= 12) { Kit.glide(it.g, it.hx, it.hy, 300); return; }
          pile.splice(pile.indexOf(it), 1);
          inJar.push(it);
          Sound.play('plop');
          showCount();
          Sound.say(V.num(inJar.length));
          await Kit.glide(it.g, ...slot(inJar.length - 1), 260, geo.s, 0, Adventures.EASE.out);
          if (inJar.includes(it)) Kit.place(it.g, ...slot(inJar.indexOf(it)), geo.s);
        } else Kit.glide(it.g, it.hx, it.hy, 300, geo.s);
      }

      function msg(text, ms = 1600) {
        msgEl.textContent = text;
        msgEl.className = 'race-msg show';
        clearTimeout(msg.tm);
        msg.tm = setTimeout(() => msgEl.classList.remove('show'), ms);
      }
      const ask = () => (start ? [V.jarHas(start), V.jarMake(target)] : V.jarPut(target, item));

      async function newRound() {
        [...inJar, ...pile].forEach(t => t.g.remove());
        inJar = []; pile = [];
        item = JAR_ITEMS[round % JAR_ITEMS.length];
        if (L.start) {
          start = 1 + rand(5);
          target = Math.min(L.max, start + 2 + rand(5));
        } else {
          start = 0;
          let n; do { n = L.min + rand(L.max - L.min + 1); } while (n === target);
          target = n;
        }
        for (let i = 0; i < start; i++) makeThing('jar');
        for (let i = 0; i < Math.min(15 - start, target - start + 3); i++) makeThing('pile');
        layout(st.W, st.H);
        pile.forEach((t, i) => {             // drop in from above; land on the newest home if the screen changed meanwhile
          Kit.place(t.g, t.hx, t.hy - 400, geo.s);
          Kit.glide(t.g, t.hx, t.hy, 400 + i * 40, geo.s, 0, Adventures.EASE.out).then(() => { if (pile.includes(t)) Kit.place(t.g, t.hx, t.hy, geo.s); });
        });
        card.innerHTML = `<rect x="-95" y="-48" width="190" height="96" rx="26" fill="#fff" stroke="#9B5DE5" stroke-width="7"/>
          <text x="-34" y="4" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="700" font-size="64" fill="#9B5DE5">${target}</text>
          <text x="40" y="4" text-anchor="middle" dominant-baseline="central" font-size="50">${item.pic}</text>`;
        showCount();
        App.setRounds(L.rounds, round);
        doneBtn.hidden = false;
        busy = false;
        Sound.say(ask());
      }
      doneBtn.addEventListener('click', async () => {
        if (busy) return;
        const n = inJar.length;
        if (n !== target) {
          Sound.play('wrong');
          msg(n < target ? 'Put in more!' : 'Too many!');
          Sound.say(n < target ? V.jar.more : V.jar.less);
          return;
        }
        busy = true;
        doneBtn.hidden = true;
        Sound.play('correct');
        App.confettiAt(doneBtn, 40);
        msg(`${target}! ${pick(PRAISE)}`, 1800);
        for (const t of inJar) {           // each one hops as they are counted
          const x = t.g._x, y = t.g._y;
          Adventures.tween(300, k => Kit.place(t.g, x, y - Math.sin(k * Math.PI) * 14, geo.s));
          await sleep(70);
        }
        await Adventures.talk([V.num(target), pick(PRAISE)], 3500);
        if (!alive) return;
        round++;
        App.setRounds(L.rounds, round);
        if (round < L.rounds) { newRound(); return; }
        Sound.play('win');
        App.confettiAt(root, 160);
        App.markDone('Ajar');
        await Adventures.talk(V.jar.done, 4000);
        await sleep(400);
        if (alive) Levels.finish({ stars: 2 });
      });

      // show how to drag when the child has not started yet
      const coach = Kit.coach(svg, () => (alive && !busy && item && pile.length && inJar.length === start
        ? { from: [pile[0].g._x, pile[0].g._y], to: [geo.jx, geo.jy - JH * geo.s * .45], s: 1 } : null), 6000);

      App.setRepeat(() => Sound.say(ask()));
      App.setCleanup(() => { alive = false; st.stop(); coach.stop(); clearTimeout(msg.tm); });
      st.fit();
      Adventures.talk(V.jar.intro, 5000).then(() => { if (alive) newRound(); });
    });
  }
  return { play };
})();
