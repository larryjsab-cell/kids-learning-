/* Firefighter: answer to drive to each call, then spray the fires out and save the kitty from the tree. */
const FireGame = (() => {
  // Easy / medium / hard: the calls, and how long each flame must be sprayed (seconds).
  const LEVELS = [
    { calls: ['house', 'cat'], hp: 0.9 },
    { calls: ['house', 'cat', 'car'], hp: 1.3 },
    { calls: ['house', 'car', 'cat', 'grill'], hp: 1.7 },
  ];
  // Where the flames sit on each burning thing (units from its bottom center), by level.
  const FLAMES = {
    house: [[[-62, -132], [62, -132]], [[-62, -132], [62, -132], [0, -238]], [[-62, -132], [62, -132], [0, -238], [0, -48]]],
    car: [[[-50, -70], [40, -88]], [[-50, -70], [40, -88]], [[-62, -66], [10, -96], [70, -64]]],
    grill: [[[0, -110]], [[-30, -110], [30, -110]], [[-36, -110], [0, -124], [36, -110]]],
  };
  const SAY = { house: 'house', car: 'car', grill: 'grill', cat: 'cat' };
  const TRUCK = `<rect x="0" y="-104" width="170" height="78" rx="10" fill="#E23A52"/><path d="M170,-104 h44 q20,0 30,24 l12,30 v24 h-86z" fill="#E23A52"/>
    <path d="M182,-96 h30 q10,0 16,14 l8,20 h-54z" fill="#BFE6FF"/><rect x="0" y="-36" width="256" height="12" rx="6" fill="#B8243A"/>
    <rect x="8" y="-124" width="150" height="10" rx="5" fill="#C9D3E6"/><rect x="18" y="-92" width="60" height="34" rx="6" fill="#fff" fill-opacity=".85"/>
    <circle cx="48" cy="-75" r="12" fill="#C9D3E6" stroke="#8A93AD" stroke-width="4"/><rect x="96" y="-90" width="56" height="10" rx="5" fill="#FFC93C"/>
    <rect x="196" y="-118" width="26" height="12" rx="6" fill="#3B8BF5" class="fire-light"/>
    <g fill="#2D2A4A"><circle cx="52" cy="-20" r="24"/><circle cx="206" cy="-20" r="24"/></g><g fill="#C9D3E6"><circle cx="52" cy="-20" r="10"/><circle cx="206" cy="-20" r="10"/></g>`;
  const FIREFIGHTER = `<rect x="-16" y="-58" width="32" height="44" rx="10" fill="#FFC93C"/><rect x="-16" y="-34" width="32" height="6" fill="#E8ECF5"/>
    <rect x="-14" y="-16" width="11" height="16" rx="4" fill="#2D2A4A"/><rect x="3" y="-16" width="11" height="16" rx="4" fill="#2D2A4A"/>
    <circle cx="0" cy="-74" r="16" fill="#F2C9A5"/><path d="M-20,-78 q20,-26 40,0 l4,6 h-48z" fill="#E23A52"/><rect x="-6" y="-92" width="12" height="8" rx="3" fill="#FFC93C"/>
    <circle cx="-5" cy="-73" r="2.2" fill="#2D2A4A"/><circle cx="6" cy="-73" r="2.2" fill="#2D2A4A"/><path d="M-5,-66 q5,4 10,0" stroke="#2D2A4A" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  const FLAME = '<g class="flame"><path d="M0,0 C-34,0 -38,-34 -20,-58 C-14,-40 -6,-44 -6,-56 C-6,-74 6,-86 14,-98 C14,-74 38,-62 34,-28 C32,-8 18,0 0,0Z" fill="#FF7A1A"/><path d="M0,0 C-18,0 -20,-18 -10,-32 C-6,-22 0,-26 0,-34 C6,-26 18,-20 16,-8 C14,-2 8,0 0,0Z" fill="#FFE066"/></g>';
  const CAT = '<ellipse cx="0" cy="-14" rx="22" ry="16" fill="#FF9F43"/><circle cx="-16" cy="-30" r="14" fill="#FF9F43"/><path d="M-28,-38 l2,-14 9,9z M-12,-40 l6,-12 4,12z" fill="#FF9F43"/><circle cx="-20" cy="-32" r="2.4" fill="#2D2A4A"/><circle cx="-11" cy="-32" r="2.4" fill="#2D2A4A"/><path d="M-17,-26 l2,2 2,-2" stroke="#2D2A4A" stroke-width="1.8" fill="none"/><path d="M20,-12 q20,-6 16,-26" stroke="#FF9F43" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-6,-14 h10 M6,-14 h10" stroke="#E07B1A" stroke-width="3" stroke-linecap="round"/>';

  function play(level) {
    const L = LEVELS[level];
    App.play('Firefighter', () => {
      const body = App.body();
      body.innerHTML = `<div class="race kit kit-fire"><div class="kit-stage"></div><div class="race-msg" aria-live="polite"></div>
        <div class="race-q" hidden><div class="card adv-prompt" aria-live="polite"></div><div class="choices adv-choices" role="group" aria-label="Answers"></div></div></div>`;
      const root = $('.kit', body), msgEl = $('.race-msg', root);
      let alive = true, raf = 0, last = 0, geo = null, call = null, flames = [], spray = null, done = 0, mode = 'idle';
      const drops = [];

      const st = Kit.stage($('.kit-stage', root), layout);
      const svg = st.svg;
      const bg = Kit.group(svg), scene = Kit.group(svg), flameL = Kit.el('g', {}, svg), truck = Kit.group(svg, TRUCK), hero = Kit.group(svg, FIREFIGHTER);
      const stream = Kit.el('path', { fill: 'none', stroke: '#7FD3FF', 'stroke-width': 12, 'stroke-linecap': 'round', opacity: 0 }, svg);
      const dropL = Kit.el('g', {}, svg), topL = Kit.el('g', {}, svg);
      [stream, dropL].forEach(x => { x.style.pointerEvents = 'none'; });

      function layout(W, H) {
        const gy = H > W * 1.2 ? Math.round(H * .72) : H - 46, ts = Math.max(.6, Math.min(1.1, W / 760, H / 470));   // tall phones: street higher, lawn below
        geo = { W, H, gy, ts, tx: 14, ox: Math.max(W * .66, 14 + 270 * ts + 150) };
        geo.ox = Math.min(geo.ox, W - 150);
        bg.innerHTML = `<rect x="0" y="${gy}" width="${W}" height="${H - gy}" fill="#7CC95A"/><rect x="0" y="${gy}" width="${W}" height="46" fill="#8A93AD"/>
          ${H > W * 1.2 ? `<g transform="translate(${W * .5} ${gy + 130})"><rect x="-14" y="-46" width="28" height="46" rx="8" fill="#E23A52"/><rect x="-22" y="-34" width="44" height="10" rx="5" fill="#C92A42"/><circle cx="0" cy="-48" r="12" fill="#E23A52"/></g>` : ''}<rect x="0" y="${gy}" width="${W}" height="8" fill="#C9D3E6"/>
          <g fill="#fff" opacity=".7">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${i * 160 + 30}" y="${gy + 22}" width="70" height="6" rx="3"/>`).join('')}</g>
          <circle cx="${W - 70}" cy="70" r="34" fill="#FFD54F"/>
          <g fill="#fff" opacity=".9">${[[W * .2, 110], [W * .55, 70], [W * .4, Math.max(170, H * .3)]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="48" ry="16"/><circle cx="${x - 16}" cy="${y - 10}" r="18"/><circle cx="${x + 14}" cy="${y - 14}" r="22"/>`).join('')}</g>
          <g fill="#A9C8E8">${[[W * .1, 120, 80], [W * .38, 160, 60], [W * .9, 140, 70]].map(([x, h, w]) => `<rect x="${x}" y="${gy - h}" width="${w}" height="${h}" rx="6"/>`).join('')}</g>`;
        Kit.place(truck, geo.tx, gy - 4, ts);
        Kit.place(hero, geo.tx + 262 * ts, gy, ts * 1.3);
        if (call) paintScene();
      }
      const nozzle = () => [hero._x + 14 * hero._s, hero._y - 50 * hero._s];

      function msg(text, ms = 1800) {
        msgEl.textContent = text;
        msgEl.className = 'race-msg show';
        clearTimeout(msg.tm);
        if (ms) msg.tm = setTimeout(() => msgEl.classList.remove('show'), ms);
      }

      /* ---------- the burning things ---------- */
      function paintScene() {
        const { ox, gy } = geo, k = call;
        let art = '';
        if (k === 'house') art = `<rect x="-120" y="-200" width="240" height="200" rx="8" fill="#FFE2B8" stroke="#D9B26F" stroke-width="5"/><path d="M-142,-196 L0,-290 L142,-196Z" fill="#B5532E"/>
          <rect x="-90" y="-160" width="56" height="50" rx="6" fill="#3B2210"/><rect x="34" y="-160" width="56" height="50" rx="6" fill="#3B2210"/><rect x="-24" y="-88" width="48" height="88" rx="6" fill="#7A4A23"/>`;
        else if (k === 'car') art = `<path d="M-110,-30 q0,-34 30,-38 l26,-34 q6,-8 18,-8 h70 q12,0 18,8 l24,32 q34,4 34,40 v6 h-220z" fill="#3B8BF5"/><path d="M-46,-98 h46 v30 h-66z M10,-98 h40 l20,30 h-60z" fill="#BFE6FF"/>
          <g fill="#2D2A4A"><circle cx="-60" cy="-14" r="20"/><circle cx="64" cy="-14" r="20"/></g>`;
        else if (k === 'grill') art = `<path d="M-60,-100 h120 q0,46 -60,52 q-60,-6 -60,-52z" fill="#2D2A4A"/><rect x="-66" y="-108" width="132" height="10" rx="5" fill="#5F6485"/>
          <path d="M-40,-48 L-56,0 M40,-48 L56,0 M0,-48 V0" stroke="#5F6485" stroke-width="7" stroke-linecap="round"/>`;
        else art = `<rect x="-22" y="-300" width="44" height="300" rx="12" fill="#8A5A33"/><path d="M0,-250 L120,-292" stroke="#8A5A33" stroke-width="18" stroke-linecap="round"/>
          <circle cx="-30" cy="-330" r="90" fill="#3FA85B"/><circle cx="60" cy="-360" r="80" fill="#4CBB68"/><circle cx="-90" cy="-290" r="60" fill="#3FA85B"/>`;
        scene.innerHTML = art;
        Kit.place(scene, ox, gy);
        flames.forEach(f => Kit.place(f.g, ox + f.x, gy + f.y, Math.max(.05, f.hp / f.max) * 1.1));
        if (cat) placeCatBits();
      }

      /* ---------- spraying water ---------- */
      function sprayAt(e) {
        if (mode !== 'fire' || !alive) return;
        const p = Kit.point(svg, e);
        spray = { x: p.x, y: p.y, id: e.pointerId };
        Sound.sfxLoop('hose', true, .5);
        coach.hide();
      }
      svg.addEventListener('pointerdown', e => { if (mode === 'fire') { e.preventDefault(); sprayAt(e); } });
      window.addEventListener('pointermove', onMove, true);
      window.addEventListener('pointerup', onUp, true);
      window.addEventListener('pointercancel', onUp, true);
      function onMove(e) { if (spray && e.pointerId === spray.id) { const p = Kit.point(svg, e); spray.x = p.x; spray.y = p.y; } }
      function onUp(e) { if (spray && e.pointerId === spray.id) { spray = null; Sound.sfxLoop('hose', false); stream.setAttribute('opacity', 0); } }

      function frame(now) {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(.05, last ? (now - last) / 1000 : 0);
        last = now;
        if (spray && mode === 'fire') {
          const [nx, ny] = nozzle(), mx = (nx + spray.x) / 2, my = Math.min(ny, spray.y) - 70;
          stream.setAttribute('d', `M${nx},${ny} Q${mx},${my} ${spray.x},${spray.y}`);
          stream.setAttribute('opacity', .85);
          if (Math.random() < .8) {
            const c = Kit.el('circle', { r: 4 + Math.random() * 5, fill: '#BDE8FF' }, dropL);
            drops.push({ c, x: spray.x, y: spray.y, vx: (Math.random() - .5) * 160, vy: -Math.random() * 120, life: .5 });
          }
          for (const f of flames) {
            if (f.hp <= 0) continue;
            const fx = geo.ox + f.x, fy = geo.gy + f.y - 40;
            if (Math.hypot(spray.x - fx, spray.y - fy) < 90) {
              f.hp -= dt;
              if (Math.random() < .3) { const c = Kit.el('circle', { r: 10 + Math.random() * 10, fill: '#fff', opacity: .7 }, dropL); drops.push({ c, x: fx, y: fy - 30, vx: (Math.random() - .5) * 40, vy: -90, life: .9, grow: 1 }); }
              if (f.hp <= 0) flameOut(f);
            }
            Kit.place(f.g, fx, geo.gy + f.y, Math.max(.05, f.hp / f.max) * 1.1);
          }
        }
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.life -= dt; d.vy += (d.grow ? -20 : 600) * dt; d.x += d.vx * dt; d.y += d.vy * dt;
          if (d.life <= 0) { d.c.remove(); drops.splice(i, 1); continue; }
          d.c.setAttribute('cx', d.x.toFixed(1)); d.c.setAttribute('cy', d.y.toFixed(1)); d.c.setAttribute('opacity', Math.min(.8, d.life * 1.5).toFixed(2));
        }
      }
      function flameOut(f) {
        Sound.sfx('sizzle', .7);
        Sound.play('sparkle');
        f.g.remove();
        if (flames.every(x => x.hp <= 0)) callDone();
      }

      /* ---------- the kitty in the tree ---------- */
      let cat = null;
      function placeCatBits() {
        const { ox, gy } = geo;
        if (!cat.saved) Kit.place(cat.g, ox + 96, gy - 296, 1.2);
        if (!cat.up) { if (!cat.ladder.classList.contains('lift')) Kit.place(cat.ladder, geo.tx + 90 * geo.ts, geo.gy - 136 * geo.ts, 1); }
        else cat.ladder.innerHTML = ladderArt([ox - 90, gy], [ox + 70, gy - 280]);
        cat.ring.innerHTML = cat.up ? '' : `<ellipse cx="${ox - 70}" cy="${gy - 6}" rx="60" ry="18" fill="#FFC93C" fill-opacity=".25" stroke="#FFC93C" stroke-width="5" stroke-dasharray="10 8" class="doc-ring"/>`;
      }
      function ladderArt(a, b) {
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, px = -uy * 22, py = ux * 22;
        let rungs = '';
        for (let t = 30; t < len; t += 34) rungs += `M${a[0] + ux * t - px},${a[1] + uy * t - py} L${a[0] + ux * t + px},${a[1] + uy * t + py} `;
        return `<path d="M${a[0] - px},${a[1] - py} L${b[0] - px},${b[1] - py} M${a[0] + px},${a[1] + py} L${b[0] + px},${b[1] + py}" stroke="#C9D3E6" stroke-width="9" stroke-linecap="round"/><path d="${rungs}" stroke="#C9D3E6" stroke-width="6" stroke-linecap="round"/>`;
      }
      function startCat() {
        return new Promise(res => {
          const ring = Kit.group(svg), g = Kit.group(topL, `<g class="cat-shake">${CAT}</g>`), ladder = Kit.group(svg, `<rect x="-90" y="-26" width="180" height="52" rx="16" fill="#fff" fill-opacity=".001"/><path d="M-80,-12 H80 M-80,12 H80" stroke="#C9D3E6" stroke-width="9" stroke-linecap="round"/><path d="M-60,-12 v24 M-30,-12 v24 M0,-12 v24 M30,-12 v24 M60,-12 v24" stroke="#C9D3E6" stroke-width="6" stroke-linecap="round"/>`);
          ring.style.pointerEvents = 'none';
          cat = { g, ladder, ring, up: false, saved: false };
          placeCatBits();
          Kit.drag(svg, ladder, {
            start: () => alive && !cat.up,
            drop: x => {
              if (Math.abs(x - (geo.ox - 70)) > 150) { Sound.play('boing'); placeCatBits(); return; }
              cat.up = true;
              ladder.classList.remove('kit-drag');
              Kit.place(ladder, 0, 0, 1);
              Sound.play('thud');
              placeCatBits();
              msg('Tap the kitty!', 2200);
              Sound.say(V.fire.catTap);
              coach.arm();
            },
          });
          g.addEventListener('pointerdown', async e => {
            if (!cat.up || cat.saved || !alive) return;
            e.stopPropagation();
            cat.saved = true;
            g.firstElementChild.classList.remove('cat-shake');   // the wiggle lives on an inner group so it never fights the position
            Sound.sfx('meow_happy');
            const { ox, gy } = geo;
            await Kit.glide(g, ox + 70, gy - 280, 300, 1.2);
            await Kit.glide(g, ox - 80, gy - 20, 1300, 1.2, 0, Adventures.EASE.inOut);
            for (let i = 0; i < 6; i++) { const h = Kit.group(topL, '<path d="M0,6 C-14,-4 -8,-16 0,-8 C8,-16 14,-4 0,6Z" fill="#F5455C"/>', ox - 80 + (Math.random() - .5) * 60, gy - 60); Kit.glide(h, h._x, h._y - 80, 900).then(() => h.remove()); }
            msg('Saved!', 2000);
            await Adventures.talk(V.fire.catSaved, 3000);
            res();
          });
        });
      }

      /* ---------- a call ---------- */
      let callDone = () => {};
      function startFire(k) {
        return new Promise(res => {
          flames = (FLAMES[k][level] || FLAMES[k][0]).map(([x, y]) => ({ x, y, hp: L.hp, max: L.hp, g: Kit.group(flameL, FLAME) }));
          paintScene();
          mode = 'fire';
          coach.arm();
          callDone = async () => {
            mode = 'idle';
            spray = null;
            Sound.sfxLoop('hose', false);
            stream.setAttribute('opacity', 0);
            msg('Fire out!', 2000);
            Sound.play('correct');
            App.confettiAt(svg, 50);
            await Adventures.talk(V.fire.out, 3500);
            res();
          };
        });
      }

      let next = null;
      const panel = Adventures.quizPanel($('.race-q', root), () => { root.classList.remove('asking'); next && next(); });
      const ask = () => new Promise(res => { next = res; root.classList.add('asking'); panel.ask(); });

      async function run() {
        await Adventures.talk(V.fire.intro, 5000);
        for (const k of L.calls) {
          if (!alive) return;
          await ask();
          if (!alive) return;
          call = null; scene.innerHTML = ''; flameL.innerHTML = ''; topL.innerHTML = '';
          if (cat) { cat.ladder.remove(); cat.ring.remove(); cat = null; }
          Sound.sfx('siren', .6);
          Kit.place(truck, -300, geo.gy - 4, geo.ts); Kit.place(hero, -100, geo.gy, geo.ts * 1.3);
          await sleep(350);                      // let the question card finish closing so the road is in its final place
          await Promise.all([Kit.glide(truck, geo.tx, geo.gy - 4, 1100, geo.ts, 0, Adventures.EASE.out), Kit.glide(hero, geo.tx + 262 * geo.ts, geo.gy, 1100, geo.ts * 1.3, 0, Adventures.EASE.out)]);
          if (!alive) return;
          Kit.place(truck, geo.tx, geo.gy - 4, geo.ts); Kit.place(hero, geo.tx + 262 * geo.ts, geo.gy, geo.ts * 1.3);
          call = k;
          Sound.say(V.fire[SAY[k]]);
          msg(k === 'cat' ? 'Kitty is stuck!' : 'Fire!', 2400);
          if (k === 'cat') { paintScene(); await startCat(); } else await startFire(k);
          if (!alive) return;
          done++;
          App.setRounds(L.calls.length, done);
        }
        Sound.play('win');
        App.confettiAt(root, 160);
        App.markDone('Afire');
        await Adventures.talk(V.fire.done, 4000);
        await sleep(300);
        if (alive) Levels.finish({ stars: 2 });
      }

      // show what to do when the child waits
      const coach = Kit.coach(svg, () => {
        if (!alive || !call) return null;
        if (mode === 'fire') { const f = flames.find(x => x.hp > 0); if (!f) return null; const [nx, ny] = nozzle(); return { from: [nx + 40, ny], to: [geo.ox + f.x, geo.gy + f.y - 40], s: 1.1 }; }
        if (cat && !cat.up) return { from: [cat.ladder._x, cat.ladder._y], to: [geo.ox - 70, geo.gy - 10], s: 1.1 };
        if (cat && !cat.saved) return { from: [cat.g._x - 40, cat.g._y + 60], to: [cat.g._x - 10, cat.g._y - 10], s: 1.1 };
        return null;
      }, 4500);

      App.setRounds(L.calls.length, 0);
      App.setRepeat(() => Sound.say(panel.q ? panel.q.say : call ? (call === 'cat' && cat && cat.up ? V.fire.catTap : V.fire[SAY[call]]) : V.fire.intro));
      App.setCleanup(() => {
        alive = false; cancelAnimationFrame(raf); st.stop(); coach.stop(); clearTimeout(msg.tm); Sound.sfxLoop('hose', false);
        window.removeEventListener('pointermove', onMove, true); window.removeEventListener('pointerup', onUp, true); window.removeEventListener('pointercancel', onUp, true);
      });
      Sound.preloadSfx(['siren', 'hose', 'sizzle', 'meow_happy']);
      st.fit();
      raf = requestAnimationFrame(frame);
      run();
    });
  }
  return { play };
})();
