/* Race Car Rally: drive from behind the car, swipe to dodge, answer questions to pass. */
const RaceGame = (() => {
  const RIVAL_COLORS = [['#2F7BEA', '#1F5BB8'], ['#2BA44C', '#1E7F37'], ['#7C4DEB', '#5B2FC4'], ['#E2700F', '#B35706'], ['#E0458C', '#B52E6D'], ['#129488', '#0B6E65']];
  const PLAYER = ['#E23A52', '#B8243B'];
  // Easy / medium / hard (all kindergarten): lanes, cars to pass, speed, obstacles, space between cars.
  const CFG = [
    { lanes: 3, rivals: 4, speed: 8, obstacles: 3, spacing: 40 },
    { lanes: 3, rivals: 5, speed: 9, obstacles: 5, spacing: 38 },
    { lanes: 4, rivals: 6, speed: 10, obstacles: 8, spacing: 36 },
  ];
  const ZP = 1.12;          // depth of the player's car
  const ZFAR = 64;          // draw distance
  const SUFFIX = n => (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  const hash = n => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
  const ARROW_L = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.4 16.6 10.8 12l4.6-4.6L14 6l-6 6 6 6z"/></svg>';
  const ARROW_R = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 16.6 13.2 12 8.6 7.4 10 6l6 6-6 6z"/></svg>';

  function play(level) {
    const cfg = CFG[level];
    App.play('Race Car Rally', () => {
      const body = App.body();
      body.innerHTML = `
        <div class="race">
          <canvas class="race-cv" role="img" aria-label="Race track. Swipe or tap left and right to change lanes."></canvas>
          <div class="race-hud">
            <div class="race-place" aria-live="polite"><span class="rp-num">${cfg.rivals + 1}</span><span class="rp-suf">th</span></div>
            <div class="race-prog" aria-hidden="true"><i class="rp-car"></i><span class="rp-flag"></span></div>
          </div>
          <div class="race-msg" aria-live="polite"></div>
          <button class="race-arrow left" aria-label="Move left">${ARROW_L}</button>
          <button class="race-arrow right" aria-label="Move right">${ARROW_R}</button>
          <div class="race-q" hidden><div class="card adv-prompt" aria-live="polite"></div><div class="choices adv-choices" role="group" aria-label="Answers"></div></div>
          <div class="race-trophy" hidden>
            <svg viewBox="-60 -70 120 130" aria-hidden="true">
              <path d="M-30 -40 H30 V-12 C30 10 14 22 0 22 C-14 22 -30 10 -30 -12 Z" fill="#FFC93C" stroke="#E5A100" stroke-width="4"/>
              <path d="M-30 -32 C-52 -32 -52 -2 -26 0 M30 -32 C52 -32 52 -2 26 0" fill="none" stroke="#E5A100" stroke-width="6"/>
              <rect x="-8" y="22" width="16" height="18" fill="#E5A100"/><rect x="-26" y="38" width="52" height="12" rx="4" fill="#B35706"/>
              <text y="-6" font-size="30" font-weight="700" text-anchor="middle" fill="#fff" font-family="Fredoka, sans-serif">1st</text>
            </svg>
          </div>
        </div>`;
      const root = $('.race', body), cv = $('.race-cv', root), c = cv.getContext('2d');
      const qEl = $('.race-q', root), promptEl = $('.adv-prompt', qEl), choicesEl = $('.adv-choices', qEl);
      const msgEl = $('.race-msg', root), placeEl = $('.race-place', root), progEl = $('.race-prog', root);
      const arrowL = $('.race-arrow.left', root), arrowR = $('.race-arrow.right', root);

      /* ---------- State ---------- */
      let w = 0, h = 0, dpr = 1, y0 = 0, hwB = 0;
      let alive = true, raf = 0, last = 0, t = 0;
      let state = 'intro';          // intro, count, cruise, question, pass, blocked, finish
      let pos = 0, speed = 0, target = 0, lane = Math.floor(cfg.lanes / 2), laneX = lane;
      let curve = 0, bgX = 0, shake = 0, boostT = 0;
      let current = null, q = null, blockedBy = null, finishZ = null;
      let passedN = 0, obstacleN = 0, lastObsT = 0, nextObsGap = 1.5;
      const rivals = Array.from({ length: cfg.rivals }, (_, i) => {
        const l = rand(cfg.lanes);
        return { z: 14 + i * cfg.spacing, lane: l, laneX: l, speed: cfg.speed * .52, colors: RIVAL_COLORS[i % RIVAL_COLORS.length], num: i + 2, passed: false, called: false };
      });
      let obstacles = [];

      /* ---------- Layout & projection ---------- */
      function layout() {
        const r = cv.getBoundingClientRect();
        if (!r.width || !r.height) return;
        w = r.width; h = r.height;
        dpr = Math.min(window.devicePixelRatio || 1, w * h > 900000 ? 1.5 : 2);
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        y0 = h * (h > w ? .33 : .36);
        hwB = Math.min(w * .56, h * .78);
      }
      const ro = new ResizeObserver(layout);
      ro.observe(cv);
      layout();
      const Y = z => y0 + (h - y0) / z;
      const OFF = z => curve * Math.pow(1 - 1 / z, 2) * w * .42;
      const laneC = lf => -1 + (2 * lf + 1) / cfg.lanes;
      const X = (z, lf) => w / 2 + OFF(z) + laneC(lf) * hwB / z;
      const laneW = z => 2 * hwB / z / cfg.lanes;

      /* ---------- Messages & HUD ---------- */
      let msgTimer = 0;
      function msg(text, big = false, ms = 1500) {
        msgEl.textContent = text;
        msgEl.className = 'race-msg show' + (big ? ' big' : '');
        clearTimeout(msgTimer);
        if (ms) msgTimer = setTimeout(() => msgEl.classList.remove('show'), ms);
      }
      function hud() {
        const place = 1 + rivals.filter(r => !r.passed).length;
        $('.rp-num', placeEl).textContent = place;
        $('.rp-suf', placeEl).textContent = SUFFIX(place);
        progEl.style.setProperty('--p', `${(passedN / cfg.rivals) * 100}%`);
        App.setRounds(cfg.rivals, passedN);
      }
      function hint(dir) {
        arrowL.classList.toggle('hint', dir === -1 || dir === 0);
        arrowR.classList.toggle('hint', dir === 1 || dir === 0);
      }
      hud();

      /* ---------- Steering ---------- */
      function steer(dir) {
        if (!['cruise', 'blocked'].includes(state)) return;
        const n = Math.max(0, Math.min(cfg.lanes - 1, lane + dir));
        if (n === lane) { Sound.play('tap'); return; }
        lane = n;
        Sound.play('lane');
        hint(null);
        if (state === 'blocked' && lane !== blockedBy.lane) { state = 'cruise'; target = cfg.speed; msgEl.classList.remove('show'); }
      }
      let down = null;
      cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, used: false }; });
      cv.addEventListener('pointermove', e => {
        if (!down || down.used) return;
        const dx = e.clientX - down.x;
        if (Math.abs(dx) > 40) { down.used = true; steer(Math.sign(dx)); }
      });
      cv.addEventListener('pointerup', e => {
        if (!down) return;
        if (!down.used) {
          const r = cv.getBoundingClientRect();
          steer(e.clientX - r.left < r.width / 2 ? -1 : 1);   // a tap on either side also steers
        }
        down = null;
      });
      cv.addEventListener('pointercancel', () => { down = null; });
      arrowL.addEventListener('click', () => steer(-1));
      arrowR.addEventListener('click', () => steer(1));
      const onKey = e => {
        if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); steer(-1); }
        if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); steer(1); }
      };
      window.addEventListener('keydown', onKey);

      /* ---------- Questions ---------- */
      function startQuestion(r) {
        state = 'question';
        current = r;
        q = Adventures.makeQuestion();
        promptEl.innerHTML = q.prompt;
        choicesEl.innerHTML = '';
        choicesEl.dataset.n = q.choices.length;
        choicesEl.style.setProperty('--n', q.choices.length);
        q.choices.forEach((ch, i) => {
          const b = document.createElement('button');
          b.className = 'choice';
          b.innerHTML = `<span class="c-in">${ch.html}</span>`;
          if (ch.label) b.setAttribute('aria-label', ch.label);
          if (!q.plain) b.style.setProperty('--cc', ['#E23A52', '#2F7BEA', '#2BA44C', '#7C4DEB'][i % 4]);
          b.addEventListener('click', () => answer(b, ch));
          choicesEl.appendChild(b);
        });
        qEl.hidden = false;
        root.classList.add('asking');
        Sound.say(q.say);
      }
      promptEl.addEventListener('click', e => { if (q && e.target.closest('[data-hear]')) { Sound.play('tap'); Sound.say(q.say); } });
      function answer(btn, ch) {
        if (state !== 'question') return;
        if (ch.value !== q.answer) {
          btn.classList.add('wrong');
          Sound.play('honk');
          App.tryAgain();
          return;
        }
        btn.classList.add('right');
        Sound.play('correct');
        App.confettiAt(btn, 24);
        // Swerve into a free lane and zoom past.
        const options = [lane - 1, lane + 1].filter(l => l >= 0 && l < cfg.lanes);
        lane = options.length === 2 ? (laneX < cfg.lanes / 2 ? lane + 1 : lane - 1) : options[0];
        state = 'pass';
        target = cfg.speed * 1.9;
        boostT = 1.6;
        Sound.play('zoom');
        setTimeout(() => { qEl.hidden = true; root.classList.remove('asking'); q = null; }, 450);
      }
      function passed() {
        current.passed = true;
        passedN++;
        state = 'cruise';
        target = cfg.speed;
        hud();
        const place = 1 + rivals.filter(r => !r.passed).length;
        const lines = [V.adv.passed, V.racePlace(place)];
        msg(`${place}${SUFFIX(place)} place!`);
        if (passedN === cfg.rivals) {
          finishZ = pos + ZP + 26;
          lines.push(V.race.finishLine);
        }
        Sound.say(lines);
      }

      /* ---------- Obstacles ---------- */
      function maybeObstacle(next) {
        if (obstacleN >= cfg.obstacles || finishZ != null || obstacles.length) return;
        if (t - lastObsT < nextObsGap) return;
        if (next && next.z - (pos + ZP) < 27) return;   // keep clear of the next car
        obstacles.push({ z: pos + ZP + 21, lane: Math.random() < .7 ? lane : rand(cfg.lanes), kind: pick(['cone', 'barrier', 'rock']), warned: false });
        obstacleN++;
        lastObsT = t;
        nextObsGap = 1.2 + Math.random() * 2;
      }
      function warn(o) {
        o.warned = true;
        const dir = lane === 0 ? 1 : lane === cfg.lanes - 1 ? -1 : (Math.random() < .5 ? -1 : 1);
        msg(dir < 0 ? 'Move left!' : 'Move right!');
        hint(dir);
        Sound.say([V.race.watchOut, dir < 0 ? V.race.moveLeft : V.race.moveRight]);
      }
      function block(o) {
        state = 'blocked';
        blockedBy = o;
        speed = 0; target = 0;
        pos = o.z - ZP - .5;
        shake = .45;
        Sound.play('crash');
        msg('Oops! Swipe to go around!', false, 0);
        hint(lane === 0 ? 1 : lane === cfg.lanes - 1 ? -1 : 0);
        Sound.say(V.race.blocked);
      }

      /* ---------- Update ---------- */
      function update(dt) {
        if (state === 'blocked') speed = 0;
        else speed += (target - speed) * Math.min(1, dt * (target > speed ? 1.5 : 3));
        pos += speed * dt;
        laneX += (lane - laneX) * Math.min(1, dt * 9);
        curve = Math.sin(pos * .028) * .55 + Math.sin(pos * .011 + 1) * .35;
        bgX += curve * speed * dt * 16;
        shake = Math.max(0, shake - dt);
        boostT = Math.max(0, boostT - dt);
        Sound.engineSpeed(speed / cfg.speed);
        const moving = state !== 'intro' && state !== 'count';
        rivals.forEach(r => { if (moving) r.z += r.speed * dt; r.laneX += (r.lane - r.laneX) * Math.min(1, dt * 2.5); });
        const next = rivals.find(r => !r.passed);
        if (state === 'cruise') {
          if (next) {
            const gap = next.z - (pos + ZP);
            if (gap < 10 && !next.called) {
              next.called = true;
              next.lane = lane;                     // the car pulls in ahead of you
              msg('Car ahead!');
              Sound.say(V.race.carAhead);
            }
            if (gap < 1.55) startQuestion(next);
          }
          maybeObstacle(next);
          for (const o of obstacles) {
            const dz = o.z - (pos + ZP);
            if (!o.warned && dz < 13 && o.lane === lane) warn(o);
            if (dz < .5 && dz > -.3 && o.lane === lane) { block(o); break; }
          }
          if (finishZ != null && finishZ < pos + ZP) finish();
        } else if (state === 'question') {
          speed = target = current.speed;
          pos = Math.max(pos, current.z - ZP - 1.55);
        } else if (state === 'pass' && current.z < pos + ZP - .8) passed();
        obstacles = obstacles.filter(o => o.z > pos + .2);
      }

      /* ---------- Drawing ---------- */
      function rr(x, y, ww, hh, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, ww, hh, r) : c.rect(x, y, ww, hh); }
      function car(x, yb, wc, colors, o = {}) {
        const u = wc / 100;
        c.save();
        c.translate(x, yb);
        if (o.tilt) c.rotate(o.tilt);
        c.fillStyle = 'rgba(0,0,0,.25)';
        c.beginPath(); c.ellipse(0, 0, 54 * u, 8 * u, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#22202E';
        rr(-52 * u, -22 * u, 20 * u, 24 * u, 5 * u); c.fill();
        rr(32 * u, -22 * u, 20 * u, 24 * u, 5 * u); c.fill();
        // cabin and rear window
        c.fillStyle = colors[1];
        c.beginPath(); c.moveTo(-36 * u, -44 * u); c.lineTo(-27 * u, -70 * u); c.lineTo(27 * u, -70 * u); c.lineTo(36 * u, -44 * u); c.closePath(); c.fill();
        const g = c.createLinearGradient(0, -68 * u, 0, -46 * u); g.addColorStop(0, '#DDF3FF'); g.addColorStop(1, '#86C7EE');
        c.fillStyle = g;
        c.beginPath(); c.moveTo(-29 * u, -46 * u); c.lineTo(-23 * u, -66 * u); c.lineTo(23 * u, -66 * u); c.lineTo(29 * u, -46 * u); c.closePath(); c.fill();
        c.fillStyle = o.player ? '#FFC93C' : '#fff';
        c.beginPath(); c.arc(0, -56 * u, 8 * u, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#2D2A4A'; rr(-6 * u, -58 * u, 12 * u, 4 * u, 2 * u); c.fill();
        // body
        c.fillStyle = colors[0];
        rr(-50 * u, -46 * u, 100 * u, 32 * u, 11 * u); c.fill();
        if (o.player) { c.fillStyle = '#fff'; c.fillRect(-6 * u, -46 * u, 12 * u, 32 * u); }
        c.fillStyle = colors[1];
        rr(-48 * u, -20 * u, 96 * u, 9 * u, 4 * u); c.fill();
        // spoiler
        c.fillStyle = '#2D2A4A';
        c.fillRect(-30 * u, -50 * u, 4 * u, 6 * u); c.fillRect(26 * u, -50 * u, 4 * u, 6 * u);
        rr(-46 * u, -54 * u, 92 * u, 6 * u, 3 * u); c.fill();
        // tail lights
        c.fillStyle = o.brake ? '#FF3B3B' : '#C9302C';
        if (o.brake) { c.shadowColor = '#FF3B3B'; c.shadowBlur = 14 * u; }
        rr(-45 * u, -40 * u, 17 * u, 9 * u, 3 * u); c.fill();
        rr(28 * u, -40 * u, 17 * u, 9 * u, 3 * u); c.fill();
        c.shadowBlur = 0;
        // number plate
        c.fillStyle = '#fff'; rr(-13 * u, -36 * u, 26 * u, 13 * u, 3 * u); c.fill();
        c.fillStyle = colors[1];
        c.font = `700 ${11 * u}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(o.player ? '★' : o.num, 0, -29 * u);
        // boost flames
        if (o.flame) {
          c.fillStyle = '#FF9F43';
          for (const fx of [-24, 24]) { c.beginPath(); c.ellipse(fx * u, -10 * u, 6 * u, (10 + Math.sin(t * 40) * 3) * u, 0, 0, Math.PI * 2); c.fill(); }
          c.fillStyle = '#FFE066';
          for (const fx of [-24, 24]) { c.beginPath(); c.ellipse(fx * u, -12 * u, 3 * u, 6 * u, 0, 0, Math.PI * 2); c.fill(); }
        }
        c.restore();
      }
      function obstacle(o, x, yb, lw) {
        const s = lw;
        c.save(); c.translate(x, yb);
        c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, 0, s * .32, s * .06, 0, 0, Math.PI * 2); c.fill();
        if (o.kind === 'cone') {
          c.fillStyle = '#2D2A4A'; rr(-s * .26, -s * .06, s * .52, s * .07, s * .02); c.fill();
          c.fillStyle = '#FF7A1A';
          c.beginPath(); c.moveTo(-s * .2, -s * .06); c.lineTo(-s * .05, -s * .62); c.lineTo(s * .05, -s * .62); c.lineTo(s * .2, -s * .06); c.closePath(); c.fill();
          c.fillStyle = '#fff';
          c.beginPath(); c.moveTo(-s * .15, -s * .22); c.lineTo(-s * .11, -s * .36); c.lineTo(s * .11, -s * .36); c.lineTo(s * .15, -s * .22); c.closePath(); c.fill();
        } else if (o.kind === 'barrier') {
          c.fillStyle = '#6B7290'; c.fillRect(-s * .34, -s * .42, s * .05, s * .42); c.fillRect(s * .29, -s * .42, s * .05, s * .42);
          c.save(); rr(-s * .42, -s * .5, s * .84, s * .2, s * .03); c.clip();
          for (let i = -6; i < 6; i++) { c.fillStyle = i % 2 ? '#E23A52' : '#fff'; c.beginPath(); c.moveTo(i * s * .12, -s * .3); c.lineTo(i * s * .12 + s * .12, -s * .3); c.lineTo(i * s * .12 + s * .2, -s * .5); c.lineTo(i * s * .12 + s * .08, -s * .5); c.closePath(); c.fill(); }
          c.restore();
        } else {
          c.fillStyle = '#8A93AD';
          c.beginPath(); c.arc(-s * .1, -s * .14, s * .18, 0, Math.PI * 2); c.arc(s * .12, -s * .12, s * .15, 0, Math.PI * 2); c.arc(0, -s * .26, s * .14, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#A9B2CA'; c.beginPath(); c.arc(-s * .06, -s * .3, s * .06, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      }
      function scenery(kind, x, yb, base) {
        c.save(); c.translate(x, yb);
        if (kind === 'tree') {
          c.fillStyle = '#8B5A2B'; c.fillRect(-base * .05, -base * .45, base * .1, base * .45);
          c.fillStyle = '#2BA44C'; c.beginPath(); c.arc(0, -base * .62, base * .3, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#3FC067'; c.beginPath(); c.arc(-base * .1, -base * .7, base * .17, 0, Math.PI * 2); c.fill();
        } else if (kind === 'bush') {
          c.fillStyle = '#3A9E4A';
          c.beginPath(); c.arc(-base * .14, -base * .1, base * .14, 0, Math.PI * 2); c.arc(base * .14, -base * .1, base * .14, 0, Math.PI * 2); c.arc(0, -base * .18, base * .17, 0, Math.PI * 2); c.fill();
        } else {
          c.fillStyle = '#C9D3E6'; c.fillRect(-base * .015, -base * .7, base * .03, base * .7);
          c.fillStyle = ['#E23A52', '#FFC93C', '#2F7BEA'][Math.floor(x) % 3 < 0 ? 0 : Math.floor(x) % 3];
          c.beginPath(); c.moveTo(0, -base * .7); c.lineTo(base * .26, -base * .6); c.lineTo(0, -base * .5); c.closePath(); c.fill();
        }
        c.restore();
      }
      function cloud(x, y, s) {
        c.fillStyle = 'rgba(255,255,255,.92)';
        c.beginPath(); c.ellipse(x, y, 46 * s, 16 * s, 0, 0, Math.PI * 2); c.arc(x - 16 * s, y - 10 * s, 18 * s, 0, Math.PI * 2); c.arc(x + 12 * s, y - 14 * s, 22 * s, 0, Math.PI * 2); c.fill();
      }

      function draw() {
        if (!w) return;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (shake) c.translate(Math.sin(t * 70) * shake * 10, 0);
        // sky
        const sky = c.createLinearGradient(0, 0, 0, y0);
        sky.addColorStop(0, '#5AB2FF'); sky.addColorStop(1, '#CDEBFF');
        c.fillStyle = sky; c.fillRect(-20, 0, w + 40, y0 + 1);
        c.fillStyle = '#FFE27A'; c.beginPath(); c.arc(w * .82 - bgX * .05 % w, y0 * .32, Math.min(w, h) * .06, 0, Math.PI * 2); c.fill();
        const cs = Math.min(1.4, w / 600);
        for (let i = 0; i < 4; i++) {
          const cx = ((i * 260 + 80 - bgX * .25) % (w + 240) + w + 240) % (w + 240) - 120;
          cloud(cx, y0 * (.22 + (i % 2) * .2), cs * (i % 2 ? .8 : 1));
        }
        // hills (two layers, slow parallax)
        const hill = (col, amp, k, shift) => {
          c.fillStyle = col; c.beginPath(); c.moveTo(-20, y0 + 1);
          for (let x = -20; x <= w + 20; x += 16) {
            const p = (x + bgX * shift) / k;
            c.lineTo(x, y0 - (amp * (.6 + .4 * Math.sin(p) + .25 * Math.sin(p * 2.3 + 1))) * h / 700);
          }
          c.lineTo(w + 20, y0 + 1); c.closePath(); c.fill();
        };
        hill('#A9D8F5', 70, 140, .15);
        hill('#9BDB6E', 42, 90, .4);
        hill('#86CF5C', 22, 60, .7);
        c.fillStyle = '#79C653'; c.fillRect(-20, y0, w + 40, h - y0 + 2);

        // road, far to near
        const N = ZFAR, frac = pos % 1, base = Math.floor(pos);
        for (let k = N; k >= 1; k--) {
          const zf = 1 + k - frac, zn = Math.max(.95, zf - 1);
          const yf = Y(zf), yn = Y(zn);
          if (yn < y0) continue;
          const xf = w / 2 + OFF(zf), xn = w / 2 + OFF(zn), hf = hwB / zf, hn = hwB / zn;
          const odd = (base + k) % 2;
          c.fillStyle = odd ? '#79C653' : '#6DBB49';
          c.fillRect(-20, yf, w + 40, yn - yf + 1);
          const quad = (a, b, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(xf + a * hf, yf); c.lineTo(xf + b * hf, yf); c.lineTo(xn + b * hn, yn + 1); c.lineTo(xn + a * hn, yn + 1); c.closePath(); c.fill(); };
          quad(-1.14, 1.14, odd ? '#E23A52' : '#fff');
          quad(-1, 1, odd ? '#5A607A' : '#535972');
          if (!odd) for (let i = 1; i < cfg.lanes; i++) { const lx = -1 + 2 * i / cfg.lanes; quad(lx - .022, lx + .022, 'rgba(255,255,255,.9)'); }
        }

        // things on and beside the road, far to near
        const items = [];
        for (let m = Math.ceil(pos + 1.4); m < pos + ZFAR - 2; m++) {
          if (m % 2) continue;
          const hsh = hash(m), side = hsh < .5 ? -1 : 1, kind = hash(m + 7) < .55 ? 'tree' : hash(m + 7) < .85 ? 'bush' : 'flag';
          items.push({ dz: m - pos, draw: dz => scenery(kind, w / 2 + OFF(dz) + side * (1.35 + hash(m + 3) * .9) * hwB / dz, Y(dz), hwB / dz * 1.3) });
        }
        if (finishZ != null) items.push({ dz: finishZ - pos, draw: drawFinish });
        obstacles.forEach(o => items.push({ dz: o.z - pos, draw: dz => obstacle(o, X(dz, o.lane), Y(dz), laneW(dz)) }));
        rivals.forEach(r => items.push({ dz: r.z - pos, draw: dz => car(X(dz, r.laneX), Y(dz), laneW(dz) * .8, r.colors, { num: r.num, brake: state === 'question' && r === current, tilt: (r.lane - r.laneX) * .1 }) }));
        items.filter(it => it.dz > .5 && it.dz < ZFAR).sort((a, b) => b.dz - a.dz).forEach(it => it.draw(it.dz));

        // speed lines while zooming past
        if (boostT > 0 && !reducedMotion()) {
          c.strokeStyle = `rgba(255,255,255,${Math.min(.7, boostT)})`; c.lineWidth = 3;
          for (let i = 0; i < 14; i++) {
            const a = hash(i + Math.floor(t * 20)) * Math.PI * 2, r1 = Math.min(w, h) * (.35 + hash(i) * .2);
            c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * r1, y0 + Math.sin(a) * r1 * .6); c.lineTo(w / 2 + Math.cos(a) * r1 * 1.5, y0 + Math.sin(a) * r1 * .9); c.stroke();
          }
        }
        // the player's car
        const bob = speed > .5 ? Math.sin(t * 28) * 1.2 : 0;
        car(X(ZP, laneX), Y(ZP) + bob, laneW(ZP) * .8, PLAYER, { player: true, tilt: (lane - laneX) * .12, flame: boostT > 0, brake: state === 'blocked' || state === 'question' });
      }
      function drawFinish(dz) {
        const yb = Y(dz), yf = Y(dz + .6), xb = w / 2 + OFF(dz), xf = w / 2 + OFF(dz + .6), hb = hwB / dz, hf = hwB / (dz + .6);
        const cols = 10;
        for (let i = 0; i < cols; i++) for (let j = 0; j < 2; j++) {
          const a = -1 + 2 * i / cols, b = -1 + 2 * (i + 1) / cols;
          const yA = yf + (yb - yf) * j / 2, yB = yf + (yb - yf) * (j + 1) / 2;
          const xA = xf + (xb - xf) * j / 2, xB = xf + (xb - xf) * (j + 1) / 2, hA = hf + (hb - hf) * j / 2, hB = hf + (hb - hf) * (j + 1) / 2;
          c.fillStyle = (i + j) % 2 ? '#2D2A4A' : '#fff';
          c.beginPath(); c.moveTo(xA + a * hA, yA); c.lineTo(xA + b * hA, yA); c.lineTo(xB + b * hB, yB); c.lineTo(xB + a * hB, yB); c.closePath(); c.fill();
        }
        // arch
        const postH = hb * 1.3, pw = hb * .06;
        c.fillStyle = '#C9D3E6';
        c.fillRect(xb - hb * 1.15 - pw / 2, yb - postH, pw, postH);
        c.fillRect(xb + hb * 1.15 - pw / 2, yb - postH, pw, postH);
        c.fillStyle = '#E23A52';
        rr(xb - hb * 1.2, yb - postH - hb * .22, hb * 2.4, hb * .26, hb * .05); c.fill();
        c.fillStyle = '#fff'; c.font = `700 ${hb * .18}px Fredoka, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('FINISH', xb, yb - postH - hb * .09);
      }

      /* ---------- Finish ---------- */
      async function finish() {
        state = 'finish';
        target = 0;
        msg('You won!', true, 0);
        Sound.play('win');
        App.confettiAt(root, 160);
        $('.race-trophy', root).hidden = false;
        App.markDone('Arace');
        await talk(V.adv.raceWin, 6000);
        await sleep(600);
        if (alive) Levels.finish({ stars: 2 });
      }
      const talk = (line, maxMs) => new Promise(res => { let done = false; const fin = () => { if (!done) { done = true; res(); } }; Sound.say(line, fin); setTimeout(fin, maxMs); });

      /* ---------- Loop & start ---------- */
      function frame(now) {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(.05, last ? (now - last) / 1000 : 0);
        last = now; t += dt;
        update(dt);
        draw();
      }
      raf = requestAnimationFrame(frame);
      App.setRepeat(() => Sound.say(q ? q.say : V.race.intro));
      App.setCleanup(() => {
        alive = false;
        cancelAnimationFrame(raf);
        ro.disconnect();
        window.removeEventListener('keydown', onKey);
        clearTimeout(msgTimer);
        Sound.engine(false);
      });

      (async () => {
        msg('Swipe or tap to steer!', false, 0);
        hint(0);
        await talk(V.race.intro, 8000);
        if (!alive) return;
        hint(null);
        state = 'count';
        Sound.say(V.race.countdown);
        for (const n of ['3', '2', '1']) { msg(n, true, 0); Sound.play('beep'); await sleep(650); if (!alive) return; }
        msg('GO!', true, 700);
        Sound.play('go');
        Sound.engine(true);
        state = 'cruise';
        target = cfg.speed;
      })();
    });
  }
  return { play };
})();
