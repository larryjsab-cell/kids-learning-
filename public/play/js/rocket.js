/* Blast Off!: answer to fuel the rocket, press LAUNCH, catch stars, then land softly on the moon. */
const RocketGame = (() => {
  const WW = 600, PAD_Y = 820, BASE = PAD_Y - 10, FLY_Y = 470, CEIL = 455, MOON_R = 1100, THRUST = 1.3;
  // Easy / medium / hard: fuel questions, flight seconds, moon gravity, pad size and offset, safe landing speed, help after this many bumps.
  const LEVELS = [
    { fuel: 4, fly: 9, g: 20, padW: 260, padOff: 0, vMax: 95, assist: 1 },
    { fuel: 5, fly: 11, g: 26, padW: 200, padOff: 110, vMax: 80, assist: 2 },
    { fuel: 6, fly: 13, g: 32, padW: 150, padOff: 170, vMax: 68, assist: 3 },
  ];
  // World y range the camera fits on screen in each part of the trip.
  const CAM = { ground: [330, 880], fly: [150, 720], moon: [215, 895] };
  const { tween, EASE, lerp, talk } = Adventures;
  const ARROW_L = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.4 16.6 10.8 12l4.6-4.6L14 6l-6 6 6 6z"/></svg>';
  const ARROW_R = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 16.6 13.2 12 8.6 7.4 10 6l6 6-6 6z"/></svg>';
  const FLAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3 0-3-1-5 1-8z" fill="#FFE066"/><path d="M12 10c1 2 3 3 3 6a3 3 0 0 1-6 0c0-2 1-3 2-4 0 1 .5 1.5 1 1.5 0-1.5-.5-2.5 0-3.5z" fill="#FF7A1A"/></svg>';

  function play(level) {
    const L = LEVELS[level];
    App.play('Blast Off!', () => {
      const body = App.body();
      body.innerHTML = `
        <div class="race rocket">
          <canvas class="race-cv" role="img" aria-label="A rocket on the launch pad"></canvas>
          <div class="rk-hud" aria-live="polite"></div>
          <div class="race-msg" aria-live="polite"></div>
          <button class="rk-launch" hidden>LAUNCH!</button>
          <div class="rk-controls" hidden>
            <div class="rk-steer">
              <button class="rk-btn left" aria-label="Move left">${ARROW_L}</button>
              <button class="rk-btn right" aria-label="Move right">${ARROW_R}</button>
            </div>
            <button class="rk-btn thrust" aria-label="Hold to slow down" hidden>${FLAME}<span>HOLD</span></button>
          </div>
          <div class="race-q" hidden><div class="card adv-prompt" aria-live="polite"></div><div class="choices adv-choices" role="group" aria-label="Answers"></div></div>
        </div>`;
      const root = $('.race', body), cv = $('.race-cv', root), c = cv.getContext('2d');
      const msgEl = $('.race-msg', root), hud = $('.rk-hud', root), launchBtn = $('.rk-launch', root);
      const ctrls = $('.rk-controls', root), thrustBtn = $('.rk-btn.thrust', root);
      let w = 0, h = 0, dpr = 1, s = 1, ox = 0, oy = 0, vTop = 0, vBot = 900;
      let alive = true, raf = 0, last = 0, t = 0, state = 'intro', nagT = 0;
      let fuelN = 0, fuelFx = 0, alt = 0, altV = 0, sc = 0;
      let rx = 300, ry = BASE, vx = 0, vy = 0, flame = .15, leg = 0, shake = 0;
      let moonY = 2000, padX = 300, caught = 0, flyT = 0, spawnT = 0, fails = 0, astro = 0, flag = 0;
      const cam = CAM.ground.slice(), res = { side: 0, bottom: 0 };
      const keys = { left: false, right: false, up: false };
      const stars = [], parts = [];
      const sky = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random() * 2000, r: .8 + Math.random() * 1.8 }));

      /* ---------- Layout: canvas size on resize, camera fit every frame ---------- */
      function resize() {
        const r = cv.getBoundingClientRect();
        if (!r.width || !r.height) return;
        w = r.width; h = r.height;
        dpr = Math.min(window.devicePixelRatio || 1, w * h > 900000 ? 1.5 : 2);
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        fit();
      }
      // Room kept free for the question card, the LAUNCH button or the flight buttons.
      function reserve() {
        const wide = w > h && h < 560;
        if (state === 'intro' || state === 'fuel') return wide ? { side: w * .46, bottom: 0 } : { side: 0, bottom: Math.min(h * .34, 250) };
        if (state === 'ready') return wide ? { side: Math.min(200, h * .52) + 40, bottom: 0 } : { side: 0, bottom: Math.min(230, h * .3) };
        if (state === 'fly' || state === 'descend' || state === 'land') return { side: 0, bottom: w > h ? 0 : Math.min(h * .2, 124) };
        return { side: 0, bottom: 0 };
      }
      function fit() {
        if (!w) return;
        const ch = cam[1] - cam[0];
        s = Math.min((w - res.side) / WW, (h - res.bottom) / ch);
        ox = (w - res.side - WW * s) / 2;
        oy = (h - res.bottom - ch * s) / 2 - cam[0] * s;
        vTop = -oy / s; vBot = (h - oy) / s;
      }
      const ro = new ResizeObserver(resize);
      ro.observe(cv);
      resize();
      Object.assign(res, reserve());

      function msg(text, big = false, ms = 1600) {
        msgEl.textContent = text;
        msgEl.className = 'race-msg show' + (big ? ' big' : '');
        clearTimeout(msg.tm);
        if (ms) msg.tm = setTimeout(() => msgEl.classList.remove('show'), ms);
      }
      function showHud() {
        if (state === 'intro' || state === 'fuel' || state === 'ready') {
          hud.innerHTML = `<span class="rk-label">FUEL</span><span class="rk-fuel">${Array.from({ length: L.fuel }, (_, i) => `<i class="${i < fuelN ? 'on' : ''}"></i>`).join('')}</span>`;
        } else if (state === 'fly' || state === 'descend') {
          hud.innerHTML = `<span class="rk-star">${STAR_SVG}</span><span class="rk-count">${caught}</span>`;
        } else if (state === 'land') {
          hud.innerHTML = '<span class="rk-label">SPEED</span><span class="rk-speed"><i></i></span>';
        } else hud.innerHTML = '';
      }

      /* ---------- Controls: hold buttons, or arrow keys and space ---------- */
      const hold = (btn, key) => {
        const on = e => { e.preventDefault(); keys[key] = true; btn.classList.add('down'); try { btn.setPointerCapture(e.pointerId); } catch (err) {} };
        const off = () => { keys[key] = false; btn.classList.remove('down'); };
        btn.addEventListener('pointerdown', on);
        btn.addEventListener('pointerup', off);
        btn.addEventListener('pointercancel', off);
        btn.addEventListener('lostpointercapture', off);
        btn.addEventListener('contextmenu', e => e.preventDefault());
      };
      hold($('.rk-btn.left', root), 'left');
      hold($('.rk-btn.right', root), 'right');
      hold(thrustBtn, 'up');
      const flying = () => state === 'fly' || state === 'descend' || state === 'land';
      const onKey = (e, v) => {
        if (e.key === 'Enter') { if (v && state === 'ready') { e.preventDefault(); launch(); } return; }
        if (!flying() && v) return;
        if (e.key === 'ArrowLeft') keys.left = v;
        else if (e.key === 'ArrowRight') keys.right = v;
        else if (e.key === 'ArrowUp' || e.key === ' ') keys.up = v;
        else return;
        e.preventDefault();
      };
      const kd = e => onKey(e, true), ku = e => onKey(e, false);
      window.addEventListener('keydown', kd);
      window.addEventListener('keyup', ku);

      /* ---------- Fuel: each right answer fills the tank ---------- */
      const panel = Adventures.quizPanel($('.race-q', root), async () => {
        fuelN++;
        App.setRounds(L.fuel, fuelN);
        showHud();
        fuelFx = 1.2;
        flame = .15 + .35 * fuelN / L.fuel;
        Sound.play('sparkle');
        Sound.rumble(true, .12, 300);
        await sleep(1100);
        Sound.rumble(false);
        if (!alive) return;
        if (fuelN >= L.fuel) {
          state = 'ready';
          nagT = 0;
          launchBtn.hidden = false;
          msg('Press LAUNCH!', false, 0);
          Sound.say(V.rocket.launch);
          return;
        }
        await talk(fuelN % 2 ? V.adv.fuel : pick(PRAISE), 3000);
        if (alive) panel.ask();
      });
      launchBtn.addEventListener('click', () => launch());

      async function launch() {
        if (state !== 'ready') return;
        state = 'count';
        launchBtn.hidden = true;
        Sound.play('tap');
        Sound.say(V.adv.countdown);
        for (const n of ['5', '4', '3', '2', '1']) {
          msg(n, true, 0);
          Sound.play('beep');
          flame = Math.min(1, flame + .1);
          for (let i = 0; i < 4; i++) parts.push(puff(300 + (Math.random() - .5) * 60, BASE, .6));
          await sleep(700);
          if (!alive) return;
        }
        msg('Blast off!', true, 1300);
        Sound.play('go');
        state = 'liftoff';
        Sound.rumble(true, .45, 380);
        shake = 1.4;
        flame = 1.3;
        for (let i = 0; i < 30; i++) parts.push(puff(300 + (Math.random() - .5) * 140, BASE, 1.6 + Math.random()));
        await tween(2200, k => { ry = lerp(BASE, FLY_Y, k); }, EASE.in);
        if (!alive) return;
        state = 'fly';
        flyT = 0; flame = .8; altV = 300;
        Sound.rumble(false);
        Sound.rumble(true, .14, 300);
        showHud();
        ctrls.hidden = false;
        Sound.say(V.rocket.stars);
        msg('Catch the stars!', false, 2200);
      }
      const puff = (x, y, life) => ({ x, y, vx: (Math.random() - .5) * 240, vy: -Math.random() * 50, r: 12 + Math.random() * 14, col: 'rgba(236,238,244,.9)', life, grow: 22, g: -8 });

      /* ---------- The moon ---------- */
      const surface = x => moonY + MOON_R - Math.sqrt(Math.max(0, MOON_R * MOON_R - (x - 300) * (x - 300)));
      const padTop = () => surface(padX) - 10;
      const onPad = () => Math.abs(rx - padX) <= L.padW / 2 - 18;
      const groundAt = () => (onPad() ? padTop() : surface(rx));
      async function arriveMoon() {
        state = 'descend';
        keys.up = false;
        Sound.rumble(false);
        Sound.say(V.rocket.moonAhead);
        msg('Here comes the moon!', false, 2400);
        padX = 300 + (Math.random() < .5 ? -1 : 1) * L.padOff;
        const m0 = Math.max(1100, vBot + 60);
        await tween(2600, k => { moonY = lerp(m0, PAD_Y, k); flame = lerp(.8, .25, k); altV = lerp(300, -90, k); }, EASE.out);
        if (!alive) return;
        state = 'land';
        vy = 40; altV = 0;
        thrustBtn.hidden = false;
        showHud();
      }
      async function touchdown() {
        const fast = vy > L.vMax, miss = !onPad();
        if (fast || miss) {
          fails++;
          ry = groundAt() - 2;
          vy = -Math.min(Math.max(vy * .45, 50), 100);
          shake = .4;
          Sound.play('boing');
          for (let i = 0; i < 8; i++) parts.push(dust());
          msg(fast ? 'Too fast!' : 'Land on the pad!');
          Sound.say(fast ? V.rocket.tooFast : V.rocket.pad);
          return;
        }
        state = 'landed';
        ry = padTop(); vy = 0; vx = 0; flame = 0;
        keys.up = keys.left = keys.right = false;
        ctrls.hidden = true;
        Sound.rumble(false);
        Sound.play('thud');
        for (let i = 0; i < 18; i++) parts.push(dust());
        showHud();
        msg('Soft landing!', false, 0);
        await tween(1000, k => { astro = k; });
        await tween(500, k => { flag = k; }, EASE.back);
        if (!alive) return;
        Sound.play('win');
        App.confettiAt(root, 160);
        App.markDone('Arocket');
        await talk(V.rocket.landed, 6000);
        await sleep(500);
        if (alive) Levels.finish({ stars: 2 });
      }
      const dust = () => ({ x: rx + (Math.random() - .5) * 100, y: ry, vx: (Math.random() - .5) * 170, vy: -Math.random() * 50, r: 7 + Math.random() * 8, col: 'rgba(222,216,194,.85)', life: 1 + Math.random() * .5, grow: 8, g: 24 });

      /* ---------- Update ---------- */
      function update(dt) {
        shake = Math.max(0, shake - dt);
        fuelFx = Math.max(0, fuelFx - dt);
        // camera and free room glide to where this part of the trip needs them
        const goal = state === 'intro' || state === 'fuel' || state === 'ready' || state === 'count' ? CAM.ground
          : state === 'liftoff' || state === 'fly' ? CAM.fly : CAM.moon;
        const r = reserve(), e = Math.min(1, dt * 3);
        cam[0] += (goal[0] - cam[0]) * e; cam[1] += (goal[1] - cam[1]) * e;
        res.side += (r.side - res.side) * e; res.bottom += (r.bottom - res.bottom) * e;
        fit();
        const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
        if (state === 'liftoff') altV = Math.max(0, BASE - ry) * .9;
        if (state === 'liftoff' || state === 'fly') alt += altV * dt;
        sc += altV * dt;
        if (state === 'ready' && (nagT += dt) > 9) { nagT = 0; Sound.say(V.rocket.launch); }
        if (state === 'fly' || state === 'descend') {
          vx += (dir * 320 - vx) * Math.min(1, dt * 6);
          rx = Math.max(70, Math.min(WW - 70, rx + vx * dt));
        }
        if (state === 'fly') {
          flyT += dt;
          spawnT -= dt;
          if (spawnT <= 0 && flyT < L.fly - 1.5) {
            // half the stars fall near the rocket so little hands can reach them
            const near = Math.random() < .5, x = near ? rx + (Math.random() - .5) * 260 : 80 + Math.random() * (WW - 160);
            stars.push({ x: Math.max(70, Math.min(WW - 70, x)), y: vTop - 30, spin: Math.random() * 6 });
            spawnT = .75 + Math.random() * .55;
          }
          if (flyT >= L.fly && !stars.length) arriveMoon();
        }
        for (let i = stars.length - 1; i >= 0; i--) {
          const st = stars[i];
          st.y += 250 * dt; st.spin += dt * 3;
          if (Math.abs(st.x - rx) < 72 && st.y > ry - 250 && st.y < ry + 10) {
            stars.splice(i, 1);
            caught++;
            showHud();
            Sound.play('ding');
            for (let k = 0; k < 10; k++) parts.push({ x: st.x, y: st.y, vx: (Math.random() - .5) * 220, vy: (Math.random() - .5) * 220, r: 4, col: '#FFC93C', life: .5, g: 0 });
          } else if (st.y > vBot + 40) stars.splice(i, 1);
        }
        if (state === 'land') {
          // After a few bumps the rocket helps: it slows itself and drifts to the pad.
          const assist = fails >= L.assist, dist = groundAt() - ry, safe = L.vMax * .6;
          let up = keys.up, steer = dir;
          if (assist && !up && vy > safe && (vy * vy - safe * safe) / (2 * THRUST * L.g) + 20 >= dist) up = true;
          if (assist && !steer && Math.abs(padX - rx) > 10) steer = Math.sign(padX - rx) * .6;
          vy = Math.max(-120, Math.min(220, vy + (up ? -THRUST : 1) * L.g * dt));
          vx += (steer * 170 - vx) * Math.min(1, dt * 4);
          rx = Math.max(70, Math.min(WW - 70, rx + vx * dt));
          ry += vy * dt;
          if (ry < CEIL) { ry = CEIL; vy = Math.max(vy, 0); }
          flame = up ? 1 : .1;
          Sound.rumble(up, .3, 380);
          leg = Math.min(1, leg + dt * 2);
          thrustBtn.classList.toggle('hint', vy > L.vMax * .8);
          const meter = $('.rk-speed', hud);
          if (meter) {
            meter.style.setProperty('--f', Math.max(0, Math.min(1, vy / (L.vMax * 1.6))).toFixed(3));
            meter.classList.toggle('bad', vy > L.vMax);
          }
          if (ry >= groundAt()) touchdown();
        }
        // exhaust trail
        if (flame > .3 && state !== 'intro' && state !== 'fuel' && state !== 'ready' && Math.random() < dt * 40 * flame) {
          parts.push({ x: rx + (Math.random() - .5) * 20, y: ry + 30 * flame, vx: (Math.random() - .5) * 60, vy: 260, r: 5, col: 'rgba(255,190,110,.75)', life: .45, grow: 14, g: 0 });
        }
        if (fuelFx > 0 && Math.random() < dt * 20) parts.push({ x: 430, y: BASE - 40, vx: -110, vy: -30, r: 5, col: 'rgba(127,224,154,.9)', life: .8, g: 40 });
        for (const p of parts) { p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
        for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
        if (parts.length > 220) parts.splice(0, parts.length - 220);
      }

      /* ---------- Drawing ---------- */
      const rr = (x, y, ww, hh, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, ww, hh, r) : c.rect(x, y, ww, hh); };
      const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(',')})`;
      function rocketShape(x, y, tilt) {
        c.save(); c.translate(x, y); c.rotate(tilt);
        if (flame > .05) {
          const f = flame * (1 + Math.sin(t * 40) * .08);
          c.fillStyle = '#FF9F43'; c.beginPath(); c.moveTo(-22, 0); c.quadraticCurveTo(-24, 40 * f, 0, 80 * f); c.quadraticCurveTo(24, 40 * f, 22, 0); c.closePath(); c.fill();
          c.fillStyle = '#FFE066'; c.beginPath(); c.moveTo(-12, 0); c.quadraticCurveTo(-12, 26 * f, 0, 52 * f); c.quadraticCurveTo(12, 26 * f, 12, 0); c.closePath(); c.fill();
        }
        if (leg > 0) {
          c.strokeStyle = '#8A93AD'; c.lineWidth = 6; c.lineCap = 'round';
          c.beginPath(); c.moveTo(-34, -30); c.lineTo(-40 - 20 * leg, -2); c.moveTo(34, -30); c.lineTo(40 + 20 * leg, -2); c.stroke();
          c.fillStyle = '#6B7290'; c.fillRect(-52 - 20 * leg, -5, 24, 6); c.fillRect(28 + 20 * leg, -5, 24, 6);
        }
        c.fillStyle = '#8A93AD'; rr(-22, -24, 44, 24, 4); c.fill();
        c.fillStyle = '#E23A52';
        c.beginPath(); c.moveTo(-40, -72); c.lineTo(-74, -26); c.lineTo(-74, 0); c.lineTo(-40, -22); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(40, -72); c.lineTo(74, -26); c.lineTo(74, 0); c.lineTo(40, -22); c.closePath(); c.fill();
        c.fillStyle = '#fff'; c.strokeStyle = '#C9D3E6'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(0, -238); c.bezierCurveTo(35, -202, 42, -146, 40, -86); c.lineTo(40, -22); c.lineTo(-40, -22); c.lineTo(-40, -86); c.bezierCurveTo(-42, -146, -35, -202, 0, -238); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#E23A52';
        c.beginPath(); c.moveTo(0, -238); c.bezierCurveTo(16, -222, 26, -204, 31, -186); c.lineTo(-31, -186); c.bezierCurveTo(-26, -204, -16, -222, 0, -238); c.closePath(); c.fill();
        c.fillRect(-40, -74, 80, 12);
        // fuel gauge on the side fills with each right answer
        if (state === 'intro' || state === 'fuel' || state === 'ready' || state === 'count') {
          c.fillStyle = '#E8ECF5'; rr(-12, -58, 24, 30, 6); c.fill();
          c.fillStyle = '#2BA44C'; const fh = 26 * fuelN / L.fuel; rr(-10, -30 - fh, 20, fh, 4); c.fill();
        }
        c.fillStyle = '#3B8BF5'; c.strokeStyle = '#C9D3E6'; c.lineWidth = 6;
        c.beginPath(); c.arc(0, -136, 21, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(-7, -143, 6, 0, Math.PI * 2); c.fill();
        c.restore();
      }
      function star(x, y, r, spin) {
        c.save(); c.translate(x, y); c.rotate(spin);
        c.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * .45 : r; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
        c.closePath(); c.fill(); c.stroke();
        c.restore();
      }
      function draw() {
        if (!w) return;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        // the sky turns into space as the rocket climbs
        const k = Math.min(1, alt / 1400);
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, mix([90, 178, 255], [12, 18, 48], k));
        g.addColorStop(1, mix([214, 240, 255], [30, 40, 92], k));
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        const sh = shake ? Math.sin(t * 60) * shake * 6 * s : 0;
        c.setTransform(dpr * s, 0, 0, dpr * s, dpr * (ox + sh), dpr * oy);
        const left = -ox / s, right = (w - ox) / s;
        if (k > .25) {
          c.fillStyle = '#fff';
          for (const st of sky) {
            const y = vTop + ((((st.y + sc * .4) % 2000) + 2000) % 2000) / 2000 * (vBot - vTop + 40) - 20;
            c.globalAlpha = Math.min(1, (k - .25) * 2) * (.55 + .45 * Math.sin(t * 2 + st.x * 40));
            c.beginPath(); c.arc(left + st.x * (right - left), y, st.r, 0, Math.PI * 2); c.fill();
          }
          c.globalAlpha = 1;
        }
        // clouds drift past on the way up
        for (let i = 0; i < 6; i++) {
          const y = 260 - i * 280 + alt * .9, x = [90, 480, 230, 520, 120, 400][i];
          if (y < vTop - 60 || y > vBot + 60) continue;
          c.fillStyle = 'rgba(255,255,255,.92)';
          c.beginPath(); c.ellipse(x, y, 70, 22, 0, 0, Math.PI * 2); c.arc(x - 24, y - 14, 26, 0, Math.PI * 2); c.arc(x + 20, y - 18, 30, 0, Math.PI * 2); c.fill();
        }
        // a ringed planet floats by in space
        if (alt > 900) {
          const py = ((sc * .22) % 1800) - 400;
          c.globalAlpha = Math.min(1, (alt - 900) / 400);
          c.fillStyle = '#FF9F43'; c.beginPath(); c.arc(470, py, 44, 0, Math.PI * 2); c.fill();
          c.strokeStyle = '#FFE066'; c.lineWidth = 8; c.beginPath(); c.ellipse(470, py, 78, 18, -.3, 0, Math.PI * 2); c.stroke();
          c.globalAlpha = 1;
        }
        // Earth, seen from the moon
        if (state === 'land' || state === 'landed' || state === 'descend') {
          c.globalAlpha = state === 'descend' ? Math.max(0, Math.min(1, (vBot - moonY) / 200)) : 1;
          c.fillStyle = '#3B8BF5'; c.beginPath(); c.arc(left + 70, 420, 40, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#2BA44C'; c.beginPath(); c.ellipse(left + 58, 408, 15, 10, .5, 0, Math.PI * 2); c.ellipse(left + 84, 434, 12, 8, -.4, 0, Math.PI * 2); c.fill();
          c.globalAlpha = 1;
        }
        // launch site (scrolls away after lift-off)
        const gy = PAD_Y + alt, docked = state === 'intro' || state === 'fuel' || state === 'ready' || state === 'count';
        if (gy < vBot + 420) {
          c.fillStyle = '#7CC95A'; c.fillRect(left - 10, gy, right - left + 20, 700);
          c.fillStyle = '#6AB54A'; c.fillRect(left - 10, gy, right - left + 20, 10);
          c.fillStyle = '#8A93AD'; rr(196, gy - 10, 208, 16, 4); c.fill();
          c.strokeStyle = '#8A93AD'; c.lineWidth = 6; c.lineCap = 'butt';
          c.beginPath(); c.moveTo(150, gy); c.lineTo(150, gy - 300); c.moveTo(182, gy); c.lineTo(182, gy - 300);
          for (let y = gy - 20; y > gy - 300; y -= 34) { c.moveTo(150, y); c.lineTo(182, y - 34); }
          c.moveTo(182, gy - 200); c.lineTo(docked ? 258 : 196, gy - 200);
          c.stroke();
          // fuel truck and hose
          c.fillStyle = '#2D2A4A';
          for (const wx of [442, 520, 562]) { c.beginPath(); c.arc(wx, gy - 8, 16, 0, Math.PI * 2); c.fill(); }
          c.fillStyle = '#E8ECF5'; rr(420, gy - 92, 120, 64, 30); c.fill();
          c.fillStyle = '#2BA44C'; c.font = '700 24px Fredoka, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FUEL', 480, gy - 60);
          c.fillStyle = '#2F7BEA'; rr(540, gy - 78, 48, 56, 8); c.fill();
          c.fillStyle = '#BFE6FF'; rr(552, gy - 70, 26, 20, 4); c.fill();
          if (docked) {
            c.strokeStyle = '#2D2A4A'; c.lineWidth = 7; c.lineCap = 'round';
            c.beginPath(); c.moveTo(422, gy - 40); c.quadraticCurveTo(380, gy - 6, 336, gy - 46); c.stroke();
          }
        }
        // the moon and its landing pad
        if (moonY < vBot + 20) {
          c.fillStyle = '#E9E4D2'; c.beginPath(); c.arc(300, moonY + MOON_R, MOON_R, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#D6CFB6';
          [[60, 50, 30], [190, 110, 22], [420, 80, 28], [560, 40, 18], [300, 160, 26]].forEach(([x, d, r]) => { c.beginPath(); c.ellipse(x, surface(x) + d, r * 1.6, r * .55, 0, 0, Math.PI * 2); c.fill(); });
          const pt = padTop(), pl = padX - L.padW / 2;
          c.fillStyle = '#8A93AD'; rr(pl, pt, L.padW, 14, 4); c.fill();
          c.fillStyle = '#FFC93C';
          for (let x = pl + 8; x < pl + L.padW - 18; x += 26) c.fillRect(x, pt + 4, 14, 5);
          for (const fx of [-1, 1]) {
            const x = padX + fx * (L.padW / 2 - 4);
            c.fillStyle = '#C9D3E6'; c.fillRect(x - 2, pt - 46, 4, 46);
            c.fillStyle = Math.sin(t * 6) > 0 ? '#2BA44C' : '#7FE09A';
            c.beginPath(); c.moveTo(x, pt - 46); c.lineTo(x - 26 * fx, pt - 37); c.lineTo(x, pt - 28); c.closePath(); c.fill();
          }
        }
        // stars to catch
        c.fillStyle = '#FFC93C'; c.strokeStyle = '#E5A100'; c.lineWidth = 3;
        for (const st of stars) star(st.x, st.y, 26, Math.sin(st.spin) * .3);
        // smoke, dust, sparkles, fuel bubbles, exhaust
        for (const p of parts) {
          c.globalAlpha = Math.max(0, Math.min(1, p.life));
          c.fillStyle = p.col;
          c.beginPath(); c.arc(p.x, p.y, p.r + (p.grow || 0) * Math.max(0, 1.6 - p.life), 0, Math.PI * 2); c.fill();
        }
        c.globalAlpha = 1;
        // aiming line: green when the rocket is over the pad
        if (state === 'land') {
          const ok = onPad(), gnd = groundAt();
          c.strokeStyle = ok ? 'rgba(43,164,76,.9)' : 'rgba(255,255,255,.7)'; c.lineWidth = 5; c.setLineDash([10, 12]);
          c.beginPath(); c.moveTo(rx, ry + 8); c.lineTo(rx, gnd); c.stroke(); c.setLineDash([]);
          c.fillStyle = c.strokeStyle; c.beginPath(); c.ellipse(rx, gnd, 30, 8, 0, 0, Math.PI * 2); c.fill();
        }
        rocketShape(rx, ry, state === 'landed' ? 0 : Math.max(-.25, Math.min(.25, vx / 900)));
        // astronaut plants a flag
        if (astro > 0) {
          const d = padX > 300 ? -1 : 1, ax = rx + d * (78 + astro * 40);
          const ay = Math.abs(ax - padX) < L.padW / 2 ? padTop() : surface(ax), hop = Math.abs(Math.sin(astro * Math.PI * 3)) * 10;
          c.fillStyle = '#fff'; rr(ax - 12, ay - 40 - hop, 24, 30, 8); c.fill();
          c.beginPath(); c.arc(ax, ay - 52 - hop, 15, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#3B8BF5'; c.beginPath(); c.arc(ax + 4 * d, ay - 53 - hop, 9, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#C9D3E6'; c.fillRect(ax - 10, ay - 12 - hop, 8, 12); c.fillRect(ax + 2, ay - 12 - hop, 8, 12);
          if (flag > 0) {
            const px = ax + d * 30, fh = 74 * flag;
            c.fillStyle = '#C9D3E6'; c.fillRect(px - 2, ay - fh, 4, fh);
            c.fillStyle = '#E23A52'; c.fillRect(d > 0 ? px + 2 : px - 2 - 44 * flag, ay - fh, 44 * flag, 28 * flag);
            c.fillStyle = '#FFC93C'; c.strokeStyle = '#FFC93C'; c.lineWidth = 1;
            star(px + d * 24 * flag, ay - fh + 14 * flag, 9 * flag, 0);
          }
        }
      }

      /* ---------- Loop and start ---------- */
      function frame(now) {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(.05, last ? (now - last) / 1000 : 0);
        last = now; t += dt;
        update(dt);
        draw();
      }
      raf = requestAnimationFrame(frame);
      App.setRounds(L.fuel, 0);
      App.setRepeat(() => Sound.say(panel.q ? panel.q.say
        : state === 'ready' ? V.rocket.launch
          : state === 'fly' ? V.rocket.stars
            : state === 'land' || state === 'descend' ? V.rocket.moonAhead : V.adv.rocketIntro));
      App.setCleanup(() => {
        alive = false;
        cancelAnimationFrame(raf);
        ro.disconnect();
        window.removeEventListener('keydown', kd);
        window.removeEventListener('keyup', ku);
        clearTimeout(msg.tm);
        Sound.rumble(false);
      });
      showHud();
      talk(V.adv.rocketIntro, 6000).then(() => { if (alive) { state = 'fuel'; panel.ask(); } });
    });
  }
  return { play };
})();
