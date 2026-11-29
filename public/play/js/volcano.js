/* Volcano Lab: answer questions to get each ingredient, pour them in, then watch the volcano erupt. */
const VolcanoGame = (() => {
  const STEPS = [['soda', 'color', 'vinegar'], ['soda', 'soap', 'color', 'vinegar'], ['water', 'soda', 'soap', 'color', 'vinegar']];
  const TXT = (x, y, size, fill, t, rot = 0) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="700" font-size="${size}" fill="${fill}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}>${t}</text>`;
  // Each ingredient: its picture (centered on 0, 0), what pours out, and the color it leaves in the crater.
  const ING = {
    water: { drop: '#6EC6FF', pool: '#7FCBFF', art: `<path d="M-38,-58 L38,-58 L30,58 L-30,58 Z" fill="#fff" fill-opacity=".6" stroke="#9CC9E6" stroke-width="6" stroke-linejoin="round"/><path d="M-34,-18 L34,-18 L30,54 L-30,54 Z" fill="#6EC6FF" fill-opacity=".85"/>${TXT(0, 18, 18, '#fff', 'WATER')}` },
    soda: { drop: '#FFFFFF', pool: '#F4F1EA', art: `<rect x="-44" y="-62" width="88" height="124" rx="10" fill="#FF8A1F" stroke="#C25E00" stroke-width="6"/><rect x="-44" y="-62" width="88" height="22" rx="8" fill="#FFB25E"/><circle cx="0" cy="-6" r="22" fill="#fff"/>${TXT(0, -6, 15, '#C25E00', 'SODA')}${TXT(0, 38, 15, '#fff', 'BAKING')}` },
    soap: { drop: '#9BE37B', pool: '#BDF0A4', art: `<rect x="-10" y="-82" width="20" height="26" rx="5" fill="#2BA44C"/><path d="M-36,-56 Q0,-70 36,-56 L40,58 Q0,68 -40,58 Z" fill="#7FD97A" stroke="#2BA44C" stroke-width="6" stroke-linejoin="round"/><circle cx="-12" cy="-18" r="9" fill="#fff" fill-opacity=".8"/><circle cx="8" cy="-30" r="6" fill="#fff" fill-opacity=".8"/>${TXT(0, 22, 18, '#1E7F37', 'SOAP')}` },
    color: { drop: '#F5455C', pool: '#F5455C', art: `<rect x="-12" y="-80" width="24" height="30" rx="10" fill="#2D2A4A"/><rect x="-30" y="-52" width="60" height="100" rx="16" fill="#F5455C" stroke="#C92A42" stroke-width="6"/><circle cx="-10" cy="-26" r="8" fill="#fff" fill-opacity=".6"/>${TXT(0, 14, 15, '#fff', 'RED')}` },
    vinegar: { drop: '#F2F7FF', pool: '#F7D6DA', art: `<rect x="-12" y="-96" width="24" height="22" rx="5" fill="#F5455C"/><path d="M-12,-74 L12,-74 L12,-56 Q36,-44 36,-20 L36,64 Q0,74 -36,64 L-36,-20 Q-36,-44 -12,-56 Z" fill="#EAF7FF" fill-opacity=".85" stroke="#9CC9E6" stroke-width="6" stroke-linejoin="round"/><rect x="-32" y="0" width="64" height="40" rx="6" fill="#fff" stroke="#9CC9E6" stroke-width="3"/>${TXT(0, 20, 12, '#5F6485', 'VINEGAR')}` },
  };
  const NAMES = { water: 'Warm water', soda: 'Baking soda', soap: 'Dish soap', color: 'Red color', vinegar: 'Vinegar' };

  function play(level) {
    const steps = STEPS[level];
    App.play('Volcano Lab', () => {
      const body = App.body();
      body.innerHTML = `<div class="race kit kit-lab"><div class="kit-stage"></div><div class="race-msg" aria-live="polite"></div>
        <div class="race-q" hidden><div class="card adv-prompt" aria-live="polite"></div><div class="choices adv-choices" role="group" aria-label="Answers"></div></div></div>`;
      const root = $('.kit', body), msgEl = $('.race-msg', root);
      let alive = true, raf = 0, last = 0, geo = null, pool = null, added = 0, holding = null;
      const parts = [];

      const st = Kit.stage($('.kit-stage', root), layout);
      const svg = st.svg;
      const room = Kit.group(svg), lavaL = Kit.el('g', {}, svg), volc = Kit.group(svg), partL = Kit.el('g', {}, svg), ingL = Kit.el('g', {}, svg);

      function layout(W, H) {
        const tall = H > W * 1.05, ty = H - 64;
        const vh = tall ? Math.min(360, (W - 60) / 1.5, ty - 280) : Math.min(300, (H - 64) * .62), bw = vh * 1.5, cw = vh * .34;
        geo = { W, H, ty, vh, bw, cw, tall, vx: tall ? W / 2 : W / 2 - Math.min(80, W * .08), cy: ty - vh, is: tall ? 1.3 : 1.15 };
        const shelfY = tall ? Math.max(110, geo.cy - 250) : Math.max(84, ty - vh - 150);
        room.innerHTML = `<rect x="${W * .08}" y="${shelfY}" width="${Math.min(260, W * .3)}" height="12" rx="6" fill="#C9A273"/>
          <g transform="translate(${W * .08 + 40} ${shelfY})"><path d="M-14,-56 h28 v18 l18,34 q4,10 -6,10 h-52 q-10,0 -6,-10 l18,-34 z" fill="#BFE6FF" stroke="#8EC3E6" stroke-width="4"/><path d="M-26,-14 h52 l6,10 q2,4 -4,4 h-56 q-6,0 -4,-4 z" fill="#9B5DE5"/></g>
          <g transform="translate(${W * .08 + 120} ${shelfY})"><rect x="-14" y="-60" width="28" height="60" rx="8" fill="#BFE6FF" stroke="#8EC3E6" stroke-width="4"/><rect x="-11" y="-30" width="22" height="28" rx="6" fill="#2BA44C"/></g>
          <rect x="0" y="${ty}" width="${W}" height="${H - ty}" fill="#D9A066"/><rect x="0" y="${ty}" width="${W}" height="14" fill="#E8B57D"/>
          <rect x="0" y="${ty - 4}" width="${W}" height="6" fill="#B07A43"/>`;
        paintVolcano();
        Kit.place(volc, geo.vx, ty);
        if (holding && !holding.busy && !holding.g.classList.contains('lift')) Kit.place(holding.g, ...spot(), geo.is);
      }
      // where a new ingredient waits: above and to the right on tall screens, beside the volcano on wide ones
      const spot = () => (geo.tall ? [geo.W - 100, Math.max(170, geo.cy - 200)] : [Math.min(geo.W - 80, geo.vx + geo.bw / 2 + 95), geo.ty - 80]);
      function paintVolcano() {
        const { vh, bw, cw } = geo;
        volc.innerHTML = `<defs><linearGradient id="vg" x1="0" x2="1"><stop offset="0" stop-color="#9C6B3F"/><stop offset=".5" stop-color="#7A4E2B"/><stop offset="1" stop-color="#5E3A1E"/></linearGradient></defs>
          <path d="M${-bw / 2},0 L${-cw / 2},${-vh} Q0,${-vh - 10} ${cw / 2},${-vh} L${bw / 2},0 Z" fill="url(#vg)" stroke="#4A2C14" stroke-width="5" stroke-linejoin="round"/>
          <path d="M${-cw * .2},${-vh + 30} L${-bw * .18},${-vh * .35} M${cw * .3},${-vh + 40} L${bw * .22},${-vh * .45}" stroke="#4A2C14" stroke-opacity=".35" stroke-width="6" stroke-linecap="round"/>
          <ellipse cx="0" cy="${-vh}" rx="${cw / 2}" ry="11" fill="#3B2210"/>
          <ellipse class="vpool" cx="0" cy="${-vh + 2}" rx="${cw / 2 - 6}" ry="7" fill="${pool || '#3B2210'}"/>
          <ellipse class="vglow" cx="0" cy="${-vh}" rx="${cw / 2 + 26}" ry="30" fill="none" stroke="#FFC93C" stroke-width="6" stroke-dasharray="10 10" opacity="0"/>`;
      }
      const glow = on => { const g = $('.vglow', volc); if (g) g.setAttribute('opacity', on ? '1' : '0'); };

      function msg(text, ms = 1800) {
        msgEl.textContent = text;
        msgEl.className = 'race-msg show';
        clearTimeout(msg.tm);
        msg.tm = setTimeout(() => msgEl.classList.remove('show'), ms);
      }

      /* ---------- particles (pouring, bubbles, lava foam) ---------- */
      function spray(x, y, color, n, o = {}) {
        for (let i = 0; i < n && parts.length < 260; i++) {
          const r = (o.r || 6) * (.6 + Math.random() * .8);
          const c = Kit.el('circle', { r, fill: color, stroke: o.stroke || 'none', 'stroke-width': 2 }, partL);
          parts.push({ c, x: x + (Math.random() - .5) * (o.spread || 10), y, vx: (o.vx || 0) + (Math.random() - .5) * (o.jx || 40), vy: (o.vy || 0) - Math.random() * (o.jy || 30), g: o.g ?? 900, life: o.life || 1.2, stick: o.stick });
        }
      }
      const slopeY = x => {
        const dx = Math.abs(x - geo.vx);
        if (dx < geo.cw / 2) return geo.cy;
        if (dx > geo.bw / 2) return geo.ty;
        return geo.cy + (dx - geo.cw / 2) / (geo.bw / 2 - geo.cw / 2) * geo.vh;
      };
      function frame(now) {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(.05, last ? (now - last) / 1000 : 0);
        last = now;
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          p.life -= dt;
          if (p.stuck) { p.y += 30 * dt; p.x += Math.sign(p.x - geo.vx) * 24 * dt; }
          else {
            p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
            if (p.stick && p.vy > 0 && p.y >= slopeY(p.x) - 4) { p.stuck = true; p.y = slopeY(p.x) - 4; }
            else if (!p.stick && p.vy > 0 && Math.abs(p.x - geo.vx) < geo.cw / 2 && p.y > geo.cy) p.life = 0;   // fell into the crater
          }
          if (p.y > geo.ty) p.life = Math.min(p.life, .2);
          if (p.life <= 0) { p.c.remove(); parts.splice(i, 1); continue; }
          p.c.setAttribute('cx', p.x.toFixed(1)); p.c.setAttribute('cy', p.y.toFixed(1));
          p.c.setAttribute('opacity', Math.min(1, p.life * 2).toFixed(2));
        }
      }

      /* ---------- ingredients ---------- */
      function bring(kind) {
        return new Promise(res => {
          const it = { kind, g: Kit.group(ingL, `<rect x="-80" y="-110" width="160" height="200" rx="40" fill="#fff" fill-opacity=".001"/>${ING[kind].art}`) };
          holding = it;
          const [sx, sy] = spot();
          Kit.place(it.g, geo.W + 120, sy, geo.is);
          Kit.glide(it.g, sx, sy, 650, geo.is, 0, Adventures.EASE.out).then(() => {
            if (!alive) return;
            glow(true);
            if (!it.busy && !it.g.classList.contains('lift')) Kit.place(it.g, ...spot(), geo.is);
            coach.arm();
          });
          let hintT = setTimeout(() => { if (alive && holding === it) { msg('Drag it to the volcano!'); Sound.say(V.lab.pour); } }, 9000);
          Kit.drag(svg, it.g, {
            start: () => alive && !it.busy,
            drop: async (x, y) => {
              const near = Math.hypot(x - geo.vx, y - (geo.cy - 40)) < 170 || (Math.abs(x - geo.vx) < geo.bw / 2 && y > geo.cy - 120 && y < geo.ty);
              if (!near) { Sound.play('boing'); Kit.glide(it.g, ...spot(), 380, geo.is, 0, Adventures.EASE.back); return; }
              it.busy = true;
              clearTimeout(hintT);
              glow(false);
              await pourIn(it);
              res();
            },
          });
        });
      }
      async function pourIn(it) {
        const k = it.kind, ing = ING[k];
        await Kit.glide(it.g, geo.vx + 58, geo.cy - 100, 300, 1, -115);
        Sound.play(k === 'soda' ? 'dump' : 'pour');
        const t0 = performance.now();
        while (performance.now() - t0 < 1100 && alive) {
          spray(geo.vx + 14, geo.cy - 86, ing.drop, 3, { r: k === 'soda' ? 5 : 6, vx: -40, jx: 30, g: 900, life: 1, stroke: k === 'soda' || k === 'vinegar' ? '#C9D3E6' : 'none' });
          await sleep(40);
        }
        pool = ing.pool;
        const p = $('.vpool', volc);
        if (p) p.setAttribute('fill', pool);
        if (k === 'soap') spray(geo.vx, geo.cy - 4, '#fff', 12, { r: 7, vy: -120, jy: 120, jx: 80, g: 120, life: 1.4, stroke: '#BDE8FF' });
        Sound.play('sparkle');
        msg(`${NAMES[k]}!`);
        await Kit.glide(it.g, geo.W + 140, geo.cy - 160, 500, 1, 0, Adventures.EASE.in);
        it.g.remove();
        holding = null;
        added++;
        App.setRounds(steps.length, added);
      }

      async function erupt() {
        msg('Fizz!', 2500);
        Sound.play('fizz');
        Sound.rumble(true, .3, 300);
        // a foam flow grows down both sides
        const flow = Kit.el('path', { fill: '#F5455C', stroke: '#C92A42', 'stroke-width': 4, 'stroke-linejoin': 'round' }, lavaL);
        const draw = k => {
          const { vx, cy, cw, bw, vh } = geo, d = vh * k, sx = (dx => (cw / 2 + (bw / 2 - cw / 2) * dx / vh));
          const lx = vx - sx(d), rx = vx + sx(d), y = cy + d;
          flow.setAttribute('d', `M${vx - cw / 2 - 6},${cy - 4} Q${vx},${cy - 40 - 30 * k} ${vx + cw / 2 + 6},${cy - 4} L${rx + 10},${y} Q${rx - 10},${y + 16} ${rx - 24},${y - 6} Q${vx + cw * .2},${cy + d * .6} ${vx},${cy + 10} Q${vx - cw * .2},${cy + d * .6} ${lx + 24},${y - 6} Q${lx + 10},${y + 16} ${lx - 10},${y} Z`);
        };
        lavaL.parentNode.appendChild(lavaL);          // foam in front of the volcano
        svg.appendChild(partL);
        const t0 = performance.now();
        let fizzT = 0;
        while (performance.now() - t0 < 4200 && alive) {
          const k = Math.min(1, (performance.now() - t0) / 3200);
          draw(.15 + .8 * k);
          spray(geo.vx, geo.cy - 6, pick(['#F5455C', '#FF6F7F', '#FF8A1F', '#fff']), 5, { r: 9, vy: -380, jy: 260, jx: 260, g: 700, life: 2.4, stick: true, stroke: 'rgba(201,42,66,.5)' });
          if ((fizzT += 1) % 30 === 0) Sound.play('fizz');
          await sleep(45);
        }
        Sound.rumble(false);
      }

      const coach = Kit.coach(svg, () => (alive && holding && !holding.busy && !holding.g.classList.contains('lift')
        ? { from: [holding.g._x, holding.g._y], to: [geo.vx, geo.cy - 50], s: 1.1 } : null), 4000);

      /* ---------- questions ---------- */
      let next = null;
      const panel = Adventures.quizPanel($('.race-q', root), () => { root.classList.remove('asking'); next && next(); });
      const ask = () => new Promise(res => { next = res; root.classList.add('asking'); panel.ask(); });

      async function run() {
        await Adventures.talk(V.lab.intro, 6000);
        for (const k of steps) {
          if (!alive) return;
          await ask();
          await sleep(300);
          if (!alive) return;
          Sound.say(V.lab[k]);
          msg(`${NAMES[k]}!`);
          await bring(k);
        }
        if (!alive) return;
        await sleep(400);
        Sound.say(V.lab.erupt);
        await erupt();
        if (!alive) return;
        Sound.play('win');
        App.confettiAt(root, 160);
        App.markDone('Avolcano');
        await Adventures.talk(V.lab.fact, 6000);
        await sleep(500);
        if (alive) Levels.finish({ stars: 2 });
      }

      App.setRounds(steps.length, 0);
      App.setRepeat(() => Sound.say(panel.q ? panel.q.say : holding ? V.lab.pour : V.lab.intro));
      App.setCleanup(() => { alive = false; cancelAnimationFrame(raf); st.stop(); coach.stop(); clearTimeout(msg.tm); Sound.rumble(false); });
      st.fit();
      raf = requestAnimationFrame(frame);
      run();
    });
  }
  return { play };
})();
