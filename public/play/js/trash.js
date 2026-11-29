/* Garbage Truck: answer to drive to each stop, then use the claw to lift each trash can and dump it into the truck. */
const TrashGame = (() => {
  // Easy / medium / hard: cans at each stop.
  const LEVELS = [{ stops: [1, 1, 1] }, { stops: [1, 2, 1, 2] }, { stops: [2, 2, 2, 2] }];
  const CAN_COLORS = [['#2BA44C', '#1E7F37'], ['#3B8BF5', '#2565C4'], ['#9B5DE5', '#7340B8'], ['#FF8A1F', '#C25E00']];
  const TRUCK = `<rect x="70" y="-150" width="230" height="122" rx="14" fill="#2BA44C"/><rect x="70" y="-150" width="230" height="16" rx="8" fill="#1E7F37"/>
    <path d="M0,-28 v-80 q0,-14 14,-14 h56 v94z" fill="#FFC93C"/><path d="M12,-104 h44 v34 h-50z" fill="#BFE6FF"/>
    <rect x="96" y="-118" width="120" height="14" rx="7" fill="#1E7F37" opacity=".5"/><rect x="96" y="-90" width="120" height="14" rx="7" fill="#1E7F37" opacity=".5"/>
    <rect x="0" y="-40" width="310" height="14" rx="7" fill="#5F6485"/>
    <g fill="#2D2A4A"><circle cx="54" cy="-22" r="24"/><circle cx="246" cy="-22" r="24"/></g><g fill="#C9D3E6"><circle cx="54" cy="-22" r="10"/><circle cx="246" cy="-22" r="10"/></g>
    <path d="M232,-150 h74 l10,-28 h-94z" fill="#1E7F37"/><rect x="228" y="-184" width="94" height="10" rx="5" fill="#5F6485"/>`;
  const CLAW = '<circle r="40" fill="#fff" fill-opacity=".001"/><rect x="-22" y="-10" width="44" height="16" rx="6" fill="#5F6485"/><path d="M-18,6 q-14,18 -2,34 M18,6 q14,18 2,34" stroke="#5F6485" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="0" cy="-2" r="7" fill="#FFC93C"/>';

  function play(level) {
    const L = LEVELS[level];
    App.play('Garbage Truck', () => {
      const body = App.body();
      body.innerHTML = `<div class="race kit kit-trash"><div class="kit-stage"></div><div class="race-msg" aria-live="polite"></div>
        <div class="race-q" hidden><div class="card adv-prompt" aria-live="polite"></div><div class="choices adv-choices" role="group" aria-label="Answers"></div></div></div>`;
      const root = $('.kit', body), msgEl = $('.race-msg', root);
      let alive = true, geo = null, cans = [], held = null, stopN = 0, working = false, scroll = 0;

      const st = Kit.stage($('.kit-stage', root), layout);
      const svg = st.svg;
      const bg = Kit.group(svg), houses = Kit.group(svg), truck = Kit.group(svg, TRUCK), canL = Kit.el('g', {}, svg);
      const armBack = Kit.el('path', { fill: 'none', stroke: '#B07A00', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
      const arm = Kit.el('path', { fill: 'none', stroke: '#FFC93C', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
      armBack.style.pointerEvents = 'none';
      const claw = Kit.group(svg, CLAW), fx = Kit.el('g', {}, svg);
      arm.style.pointerEvents = 'none'; fx.style.pointerEvents = 'none';

      function layout(W, H) {
        const gy = H > W * 1.2 ? Math.round(H * .72) : H - 40, ts = Math.max(.6, Math.min(1.15, W / 720, H / 460));   // tall phones: street higher, lawn below
        const tx = 14;
        geo = { W, H, gy, ts, tx, piv: [tx + 300 * ts, gy - 120 * ts], hop: [tx + 275 * ts, gy - 182 * ts], reach: Math.min(W - tx - 300 * ts - 30, 330 * ts) + 60 };
        bg.innerHTML = `<circle cx="${W - 70}" cy="70" r="34" fill="#FFD54F"/><rect x="0" y="${gy - 6}" width="${W}" height="${H - gy + 6}" fill="#7CC95A"/><rect x="0" y="${gy - 6}" width="${W}" height="46" fill="#8A93AD"/><rect x="0" y="${gy - 14}" width="${W}" height="12" fill="#C9D3E6"/>
          <g fill="#fff" opacity=".7">${Array.from({ length: Math.ceil(W / 160) + 1 }, (_, i) => `<rect x="${i * 160 + 20}" y="${gy + 16}" width="70" height="6" rx="3"/>`).join('')}</g>`;
        Kit.place(truck, tx, gy, ts);
        paintHouses();
        cans.forEach(c => { if (c !== held && !c.busy) Kit.place(c.g, canHome(c), gy - 8, ts); });
        if (!clawBusy) restClaw();
        drawArm();
      }
      function paintHouses() {
        const { W, gy } = geo, cols = ['#FFE2B8', '#D8F0FF', '#FFD6E0', '#E2F7D8'];
        let h = '';
        for (let i = -1; i < Math.ceil(W / 260) + 2; i++) {
          const x = i * 260 - (scroll % 260), c = cols[(i + 100 + Math.floor(scroll / 260)) % 4];
          h += `<g transform="translate(${x} ${gy - 14})"><rect x="20" y="-170" width="180" height="170" rx="6" fill="${c}"/><path d="M6,-166 L110,-236 L214,-166Z" fill="#B5532E"/><rect x="40" y="-130" width="44" height="40" rx="4" fill="#BFE6FF"/><rect x="136" y="-130" width="44" height="40" rx="4" fill="#BFE6FF"/><rect x="90" y="-70" width="40" height="70" rx="4" fill="#7A4A23"/></g>`;
        }
        houses.innerHTML = h;
      }
      const canHome = c => geo.piv[0] + (120 + c.i * 110) * geo.ts;
      const restPos = () => [geo.piv[0] + 40 * geo.ts, geo.piv[1] - 120 * geo.ts];
      function restClaw() { Kit.place(claw, ...restPos(), geo.ts); }
      function drawArm() {
        const [px, py] = geo.piv, cx = claw._x, cy = claw._y - 8 * geo.ts;
        const ex = (px + cx) / 2, ey = Math.min(py, cy) - 70 * geo.ts;
        const d = `M${px},${py} L${ex},${ey} L${cx},${cy}`;
        arm.setAttribute('d', d); armBack.setAttribute('d', d);
        arm.setAttribute('stroke-width', 16 * geo.ts); armBack.setAttribute('stroke-width', 24 * geo.ts);
      }

      function msg(text, ms = 1800) {
        msgEl.textContent = text;
        msgEl.className = 'race-msg show';
        clearTimeout(msg.tm);
        msg.tm = setTimeout(() => msgEl.classList.remove('show'), ms);
      }

      /* ---------- trash cans ---------- */
      function canArt(c) {
        const [a, b] = c.col;
        return `<path d="M-30,-96 h60 l-6,96 h-48z" fill="${a}" stroke="${b}" stroke-width="4" stroke-linejoin="round"/>
          <path d="M-20,-80 v66 M0,-80 v66 M20,-80 v66" stroke="${b}" stroke-width="3" opacity=".5"/>
          ${c.full ? '<path d="M-24,-96 q10,-22 22,-6 q12,-20 26,6z" fill="#8A6A1E"/><rect x="-12" y="-112" width="12" height="16" rx="3" fill="#F5455C" transform="rotate(-20)"/>' : ''}
          <rect x="-34" y="-100" width="68" height="10" rx="5" fill="${b}"/>`;
      }
      function makeCans(n) {
        canL.innerHTML = '';
        cans = Array.from({ length: n }, (_, i) => ({ i, col: CAN_COLORS[(stopN + i) % CAN_COLORS.length], full: true, done: false }));
        cans.forEach(c => { c.g = Kit.group(canL, canArt(c)); Kit.place(c.g, canHome(c), geo.gy - 8, geo.ts); });
      }

      /* ---------- the claw ---------- */
      let clawBusy = false;
      Kit.drag(svg, claw, {
        start: () => alive && working && !clawBusy,
        move: (x, y) => {
          const [px, py] = geo.piv, dx = x - px, dy = y - py, d = Math.hypot(dx, dy), R = geo.reach;
          let cx = x, cy = Math.min(y, geo.gy - 60 * geo.ts);
          if (d > R) { cx = px + dx / d * R; cy = Math.min(py + dy / d * R, geo.gy - 60 * geo.ts); }
          Kit.place(claw, cx, cy, geo.ts);
          if (!held) {
            const c = cans.find(k => !k.done && Math.hypot(cx - k.g._x, cy - (k.g._y - 100 * geo.ts)) < 70 * geo.ts);
            if (c) { held = c; Sound.sfx('claw', .6); Sound.play('pop'); msg('Up to the truck!', 1800); Sound.say(V.trash.lift); }
          }
          if (held) Kit.place(held.g, cx, cy + 128 * geo.ts, geo.ts);
          drawArm();
        },
        drop: async () => {
          if (!held) { clawBusy = true; await Kit.glide(claw, ...restPos(), 300, geo.ts); clawBusy = false; drawArm(); return; }
          const c = held, [hx, hy] = geo.hop;
          if (Math.abs(claw._x - hx) < 110 * geo.ts && claw._y < hy + 70 * geo.ts) await dump(c);
          else {                              // not over the truck: put the can back down
            held = null;
            clawBusy = true;
            Sound.play('boing');
            await Promise.all([Kit.glide(c.g, canHome(c), geo.gy - 8, 400, geo.ts), Kit.glide(claw, ...restPos(), 400, geo.ts)]);
            clawBusy = false;
          }
          drawArm();
        },
      });
      // drawArm while the claw glides
      const armTick = () => { if (!alive) return; drawArm(); requestAnimationFrame(armTick); };
      requestAnimationFrame(armTick);

      async function dump(c) {
        clawBusy = true;
        const [hx, hy] = geo.hop, s = geo.ts;
        await Promise.all([Kit.glide(claw, hx, hy - 150 * s, 250, s), Kit.glide(c.g, hx, hy - 22 * s, 250, s)]);
        await Kit.glide(c.g, hx, hy - 22 * s, 300, s, 150);
        Sound.sfx('trash_dump', .8);
        for (let i = 0; i < 12; i++) {
          const bit = Kit.group(fx, `<rect x="-6" y="-6" width="12" height="12" rx="3" fill="${pick(['#8A6A1E', '#F5455C', '#BFE6FF', '#FFC93C', '#7FD97A'])}"/>`, hx + (Math.random() - .5) * 40 * s, hy - 40 * s);
          Kit.glide(bit, hx + (Math.random() - .5) * 60 * s, hy + 30 * s, 400 + Math.random() * 300, s, Math.random() * 180).then(() => bit.remove());
        }
        c.full = false;
        c.g.innerHTML = canArt(c);
        await sleep(500);
        await Kit.glide(c.g, hx, hy - 22 * s, 250, s, 0);
        held = null;
        await Promise.all([Kit.glide(c.g, canHome(c), geo.gy - 8, 500, s), Kit.glide(claw, ...restPos(), 500, s)]);
        c.done = true;
        clawBusy = false;
        Sound.play('correct');
        msg('Into the truck!', 1500);
        if (cans.every(k => k.done)) { working = false; stopDone(); }
        else { Sound.say(V.trash.grab); coach.arm(); }
      }

      /* ---------- driving between stops ---------- */
      async function driveOn() {
        Sound.sfx('truck_horn', .6);
        Sound.engine(true); Sound.engineSpeed(.6);
        const s0 = scroll;
        await Adventures.tween(1600, k => {
          scroll = s0 + 520 * k;
          paintHouses();
          cans.forEach(c => Kit.place(c.g, canHome(c) - 520 * k, geo.gy - 8, geo.ts));
          truck.setAttribute('transform', `translate(${geo.tx} ${geo.gy - Math.abs(Math.sin(k * 30)) * 3}) scale(${geo.ts})`);
        }, Adventures.EASE.inOut);
        Sound.engine(false);
        Kit.place(truck, geo.tx, geo.gy, geo.ts);
      }

      let next = null, stopDone = () => {};
      const panel = Adventures.quizPanel($('.race-q', root), () => { root.classList.remove('asking'); next && next(); });
      const ask = () => new Promise(res => { next = res; root.classList.add('asking'); panel.ask(); });

      async function run() {
        await Adventures.talk(V.trash.intro, 5000);
        for (const n of L.stops) {
          if (!alive) return;
          await ask();
          if (!alive) return;
          await driveOn();
          if (!alive) return;
          makeCans(n);
          cans.forEach((c, i) => { const y = c.g._y; Kit.place(c.g, c.g._x, y - 300, geo.ts); Kit.glide(c.g, canHome(c), geo.gy - 8, 500 + i * 120, geo.ts, 0, Adventures.EASE.out); });
          Sound.say(V.trash.grab);
          msg('Grab the trash can!', 2200);
          working = true;
          coach.arm();
          await new Promise(res => { stopDone = res; });
          if (!alive) return;
          stopN++;
          App.setRounds(L.stops.length, stopN);
          if (stopN < L.stops.length) { Sound.say(V.trash.next); await sleep(900); }
        }
        await driveOn();
        Sound.play('win');
        App.confettiAt(root, 160);
        App.markDone('Atrash');
        await Adventures.talk(V.trash.done, 4000);
        await sleep(300);
        if (alive) Levels.finish({ stars: 2 });
      }

      // show how to use the claw when the child waits
      const coach = Kit.coach(svg, () => {
        if (!alive || !working || clawBusy) return null;
        if (held) return { from: [claw._x, claw._y], to: [geo.hop[0], geo.hop[1] - 60 * geo.ts], s: 1.1 };
        const c = cans.find(k => !k.done);
        return c ? { from: [claw._x, claw._y], to: [c.g._x, c.g._y - 100 * geo.ts], s: 1.1 } : null;
      }, 4500);

      App.setRounds(L.stops.length, 0);
      App.setRepeat(() => Sound.say(panel.q ? panel.q.say : held ? V.trash.lift : working ? V.trash.grab : V.trash.intro));
      App.setCleanup(() => { alive = false; st.stop(); coach.stop(); clearTimeout(msg.tm); Sound.engine(false); });
      Sound.preloadSfx(['claw', 'trash_dump', 'truck_horn']);
      st.fit();
      run();
    });
  }
  return { play };
})();
