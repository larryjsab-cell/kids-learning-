/* Dig & Build: answer questions, then dig, pour and build the house yourself. */
const DigGame = (() => {
  const MIXER_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="3" y="18" width="13" height="15" rx="3" fill="#2F7BEA"/><rect x="6" y="21" width="7" height="6" rx="1.5" fill="#BFE6FF"/><ellipse cx="30" cy="23" rx="14" ry="10" transform="rotate(-14 30 23)" fill="#FFC93C"/><path d="M20 21l17-6M22 28l17-6" stroke="#E5A100" stroke-width="3" stroke-linecap="round"/><rect x="3" y="32" width="42" height="5" rx="2" fill="#5B5F7A"/><circle cx="11" cy="40" r="5" fill="#2D2A4A"/><circle cx="36" cy="40" r="5" fill="#2D2A4A"/></svg>';
  const WW = 720, WH = 560, GROUND = 430;       // scene size and ground line (scene units)
  // Easy / medium / hard: what to do (one question each) and how close a piece must land.
  const LEVELS = [
    { stages: ['dig', 'pour', 'walls', 'door', 'win', 'roof'], tol: 90 },
    { stages: ['dig', 'dig', 'pour', 'walls', 'door', 'winL', 'winR', 'roof'], tol: 70 },
    { stages: ['dig', 'dig', 'pour', 'wallL', 'wallR', 'door', 'winL', 'winR', 'roof'], tol: 55 },
  ];
  // Where each house piece belongs (center x, center y, width, height).
  const SPOTS = lv => ({
    walls: { x: 470, y: 362, w: 220, h: 116 },
    wallL: { x: 415, y: 362, w: 110, h: 116 },
    wallR: { x: 525, y: 362, w: 110, h: 116 },
    door: lv === 0 ? { x: 412, y: 386, w: 44, h: 68 } : { x: 470, y: 386, w: 44, h: 68 },
    win: { x: 522, y: 342, w: 62, h: 50 },
    winL: { x: 401, y: 342, w: 50, h: 44 },
    winR: { x: 539, y: 342, w: 50, h: 44 },
    roof: { x: 470, y: 250, w: 272, h: 112 },
  });
  const LAYER = { walls: 0, wallL: 0, wallR: 0, door: 1, win: 2, winL: 2, winR: 2, roof: 3 };
  const COMES = k => ({ walls: V.dig.walls, wallL: V.dig.wall, wallR: V.dig.wall, door: V.dig.door, win: V.dig.window, winL: V.dig.window, winR: V.dig.window, roof: V.adv.roof })[k];
  const HOOK = { x: 610, y: 150 };
  const { tween, EASE, lerp, talk } = Adventures;

  function play(level) {
    const L = LEVELS[level], spots = SPOTS(level);
    App.play('Dig & Build', () => {
      const body = App.body();
      body.innerHTML = `
        <div class="race dig">
          <canvas class="race-cv" role="img" aria-label="Building site with a digger and a crane"></canvas>
          <div class="race-msg" aria-live="polite"></div>
          <button class="act-btn" hidden><span class="act-ico"></span><span class="act-label">DIG!</span><span class="act-dots"></span></button>
          <div class="race-q" hidden><div class="card adv-prompt" aria-live="polite"></div><div class="choices adv-choices" role="group" aria-label="Answers"></div></div>
        </div>`;
      const root = $('.race', body), cv = $('.race-cv', root), c = cv.getContext('2d');
      const msgEl = $('.race-msg', root), act = $('.act-btn', root);
      let w = 0, h = 0, dpr = 1, s = 1, ox = 0, oy = 0;
      let alive = true, raf = 0, last = 0, t = 0;
      let stage = 0, hole = 0, pile = 0, conc = 0, slab = false, lit = 0, smokeOn = false;
      const arm = { a1: -.6, a2: 1.5, a3: .3, load: false };
      let truck = { x: 900, drum: 0, pour: false };
      let piece = null;          // { kind, x, y, drag, home }
      let trolley = 690, hookY = -120;
      const placed = [];
      const parts = [];          // dirt, dust, smoke and cement particles
      let busy = false, queued = 0, need = 0, done = 0, actKind = null, nagT = -9;

      /* ---------- Layout ---------- */
      function layout() {
        const r = cv.getBoundingClientRect();
        if (!r.width || !r.height) return;
        w = r.width; h = r.height;
        dpr = Math.min(window.devicePixelRatio || 1, w * h > 900000 ? 1.5 : 2);
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        // Keep the questions and the action button from covering the house:
        // sideways phones put the questions on the right, everything else at the bottom.
        const side = w > h && h < 560 ? w * .46 : 0, bottom = side ? 0 : Math.min(h * .34, 250);
        s = Math.min((w - side) / WW, (h - bottom) / WH);
        ox = (w - side - WW * s) / 2;
        oy = Math.max(0, (h - bottom - WH * s) * .6);
      }
      const ro = new ResizeObserver(layout);
      ro.observe(cv);
      layout();
      const toWorld = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - ox) / s, y: (e.clientY - r.top - oy) / s }; };

      function msg(text, ms = 1600) {
        msgEl.textContent = text;
        msgEl.className = 'race-msg show';
        clearTimeout(msg.tm);
        if (ms) msg.tm = setTimeout(() => msgEl.classList.remove('show'), ms);
      }

      /* ---------- Digger moves ---------- */
      const POSE = {
        rest: [-.6, 1.5, .3], dig: [-.15, 1.45, .3], scoop: [-.15, 1.45, -.9],
        lift: [-.75, 1.1, -.9], pile: [-1.0, 2.0, -.9], dump: [-1.0, 2.0, 1.4],
      };
      const armTo = (name, ms) => {
        const [b1, b2, b3] = POSE[name], f1 = arm.a1, f2 = arm.a2, f3 = arm.a3;
        return tween(ms, k => { arm.a1 = lerp(f1, b1, k); arm.a2 = lerp(f2, b2, k); arm.a3 = lerp(f3, b3, k); }, EASE.inOut);
      };
      const bucketPos = () => {
        const P0 = { x: 215, y: 345 }, P1 = { x: P0.x + 140 * Math.cos(arm.a1), y: P0.y + 140 * Math.sin(arm.a1) };
        const a = arm.a1 + arm.a2;
        return { x: P1.x + 105 * Math.cos(a), y: P1.y + 105 * Math.sin(a) };
      };
      async function scoop() {
        Sound.engine(true); Sound.engineSpeed(.35);
        smokeOn = true;
        await armTo('dig', 320);
        Sound.play('scoop');
        await armTo('scoop', 200);
        arm.load = true;
        hole = Math.min(1, hole + 1 / (L.stages.filter(x => x === 'dig').length * 3));
        await armTo('lift', 300);
        await armTo('pile', 260);
        await armTo('dump', 180);
        arm.load = false;
        Sound.play('dump');
        const b = bucketPos();
        for (let i = 0; i < 16; i++) parts.push({ x: b.x + (Math.random() - .5) * 20, y: b.y + 10, vx: (Math.random() - .5) * 60, vy: 20 + Math.random() * 40, r: 4 + Math.random() * 4, col: '#94592F', g: 520, land: GROUND - 4, pile: true });
        await armTo('rest', 300);
        smokeOn = false;
        Sound.engine(false);
      }
      async function pourOnce() {
        truck.pour = true;
        Sound.rumble(true, .25, 500);
        await tween(900, k => { conc = Math.min(1, conc + .0045); });
        truck.pour = false;
        Sound.rumble(false);
      }

      /* ---------- Action button (DIG / POUR) ---------- */
      function showAction(kind, taps) {
        actKind = kind; need = taps; done = 0;
        $('.act-label', act).textContent = kind === 'dig' ? 'DIG!' : 'POUR!';
        $('.act-ico', act).innerHTML = kind === 'dig' ? GAME_ICONS.digger : MIXER_SVG;
        $('.act-dots', act).innerHTML = Array.from({ length: taps }, () => '<i></i>').join('');
        act.className = 'act-btn ' + kind;
        act.hidden = false;
      }
      act.addEventListener('click', async () => {
        if (!actKind) return;
        Sound.play('tap');
        if (busy) { if (done + 1 + queued < need) queued++; return; }
        busy = true;
        do {
          if (queued) queued--;
          if (actKind === 'dig') await scoop(); else await pourOnce();
          if (!alive) return;
          done++;
          $$('.act-dots i', act).forEach((d, i) => d.classList.toggle('on', i < done));
        } while (queued && done < need);
        queued = 0;
        busy = false;
        if (done >= need) {
          act.hidden = true;
          const kind = actKind;
          actKind = null;
          if (kind === 'pour') {
            conc = 1; slab = true;
            Sound.play('thud');
            dust(470, GROUND - 6, 18);
            await tween(1200, k => { truck.x = lerp(640, 900, k); }, EASE.in);
          } else if (hole >= .99) { msg('Great digging!'); Sound.say(V.dig.holeDone); }
          nextStage();
        }
      });

      /* ---------- Crane pieces ---------- */
      async function bringPiece(kind) {
        piece = { kind, x: HOOK.x, y: -140, drag: false, home: true };
        Sound.play('whir');
        trolley = 700;
        await Promise.all([
          tween(900, k => { trolley = lerp(700, HOOK.x, k); piece.x = trolley; }, EASE.inOut),
          tween(1100, k => { piece.y = lerp(-140, HOOK.y, k); }, EASE.out),
        ]);
        const lines = [COMES(kind)];
        if (nagT < 0) lines.push(V.dig.drag);
        nagT = t;
        Sound.say(lines);
        msg('Drag it to the glowing spot!', 2200);
      }
      const spot = () => spots[piece.kind];
      const near = (p, sp, pad = 0) => Math.abs(p.x - sp.x) <= sp.w / 2 + pad && Math.abs(p.y - sp.y) <= sp.h / 2 + pad;
      async function placePiece() {
        const sp = spot(), from = { x: piece.x, y: piece.y };
        piece.drag = false;
        await tween(320, k => { piece.x = lerp(from.x, sp.x, k); piece.y = lerp(from.y, sp.y, k); }, EASE.out);
        placed.push(piece.kind);
        placed.sort((a, b) => LAYER[a] - LAYER[b]);
        Sound.play('thud');
        setTimeout(() => Sound.play('hammer'), 180);
        dust(sp.x, sp.y + sp.h / 2, 14);
        piece = null;
        msg('Perfect fit!');
        await talk(V.dig.perfect, 2500);
        tween(700, k => { trolley = lerp(trolley, 690, k); });
        nextStage();
      }
      function springBack() {
        const from = { x: piece.x, y: piece.y };
        piece.drag = false;
        Sound.play('boing');
        tween(450, k => { piece.x = lerp(from.x, HOOK.x, k); piece.y = lerp(from.y, HOOK.y, k); trolley = piece.x; }, EASE.back);
        if (t - nagT > 4) { nagT = t; msg('Put it on the glowing spot!'); Sound.say(V.dig.notThere); }
      }
      let grab = null;
      cv.addEventListener('pointerdown', e => {
        if (!piece || piece.y < HOOK.y - 5) return;
        const p = toWorld(e), sp = spot();
        const pw = Math.max(sp.w, 70) / 2 + 24, ph = Math.max(sp.h, 70) / 2 + 24;
        if (Math.abs(p.x - piece.x) <= pw && Math.abs(p.y - piece.y) <= ph) {
          e.preventDefault();
          try { cv.setPointerCapture(e.pointerId); } catch (err) {}
          grab = { dx: piece.x - p.x, dy: piece.y - p.y, id: e.pointerId };
          piece.drag = true;
          Sound.play('pop');
        } else if (near(p, sp, 20)) {
          placePiece();               // tapping the glowing spot also places the piece
        }
      });
      cv.addEventListener('pointermove', e => {
        if (!grab || e.pointerId !== grab.id || !piece) return;
        const p = toWorld(e);
        piece.x = Math.max(40, Math.min(WW - 40, p.x + grab.dx));
        piece.y = Math.max(40, Math.min(GROUND - 20, p.y + grab.dy));
        trolley = piece.x;
      });
      const release = e => {
        if (!grab || e.pointerId !== grab.id || !piece) return;
        grab = null;
        const sp = spot();
        if (Math.hypot(piece.x - sp.x, piece.y - sp.y) <= L.tol) placePiece(); else springBack();
      };
      cv.addEventListener('pointerup', release);
      cv.addEventListener('pointercancel', release);

      /* ---------- Questions and stages ---------- */
      const panel = Adventures.quizPanel($('.race-q', root), () => runStage());
      App.setRepeat(() => Sound.say(panel.q ? panel.q.say : V.adv.digIntro));
      App.setRounds(L.stages.length, 0);
      async function runStage() {
        if (!alive) return;
        const kind = L.stages[stage];
        if (kind === 'dig') {
          showAction('dig', 3);
          if (stage === 0) Sound.say(V.dig.tapDig);
          msg('Tap DIG!', 2000);
        } else if (kind === 'pour') {
          await tween(1300, k => { truck.x = lerp(900, 640, k); }, EASE.out);
          Sound.play('honk');
          Sound.say(V.dig.cement);
          showAction('pour', 3);
          msg('Tap POUR!', 2000);
        } else await bringPiece(kind);
      }
      function nextStage() {
        if (!alive) return;
        stage++;
        App.setRounds(L.stages.length, stage);
        if (stage >= L.stages.length) finish();
        else panel.ask();
      }
      async function finish() {
        // Lights on, owl at the door, smoke from the chimney.
        await tween(900, k => { lit = k; });
        Sound.play('win');
        App.confettiAt(root, 160);
        msg('You built a house!', 0);
        App.markDone('Adig');
        await talk([V.dig.lights, V.adv.houseDone], 7000);
        await sleep(500);
        if (alive) Levels.finish({ stars: 2 });
      }

      /* ---------- Particles ---------- */
      function dust(x, y, n) {
        for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * 160, vy: -Math.random() * 60, r: 6 + Math.random() * 8, col: 'rgba(230,220,200,.8)', g: 40, life: .7 + Math.random() * .4 });
      }
      function updateParts(dt) {
        for (const p of parts) {
          p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.life != null) p.life -= dt;
          if (p.land && p.y >= p.land) { p.dead = true; if (p.pile) pile = Math.min(1, pile + .012); }
        }
        if (smokeOn && Math.random() < dt * 8) parts.push({ x: 82, y: 268, vx: 8, vy: -40, r: 6, col: 'rgba(120,120,130,.45)', g: -10, life: 1.4, grow: 10 });
        if (truck.pour) for (let i = 0; i < 3; i++) parts.push({ x: truck.x - 122 + Math.random() * 6, y: 414, vx: -10 - Math.random() * 20, vy: 60, r: 5, col: '#A9B2C4', g: 400, land: GROUND + 6 });
        if (lit > .5 && Math.random() < dt * 3) parts.push({ x: 531, y: 196, vx: 6, vy: -30, r: 8, col: 'rgba(255,255,255,.8)', g: -6, life: 2, grow: 8 });
        for (let i = parts.length - 1; i >= 0; i--) if (parts[i].dead || (parts[i].life != null && parts[i].life <= 0)) parts.splice(i, 1);
      }

      /* ---------- Drawing ---------- */
      const rr = (x, y, ww, hh, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, ww, hh, r) : c.rect(x, y, ww, hh); };
      function wall(x0, y0, ww, hh) {
        c.fillStyle = '#FFD9A0'; c.fillRect(x0, y0, ww, hh);
        c.strokeStyle = '#EBC07E'; c.lineWidth = 2;
        for (let y = y0 + 20, row = 0; y < y0 + hh; y += 20, row++) {
          c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + ww, y); c.stroke();
          for (let x = x0 + (row % 2 ? 18 : 36); x < x0 + ww; x += 36) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 20); c.stroke(); }
        }
        c.strokeStyle = '#E5B470'; c.lineWidth = 4; c.strokeRect(x0, y0, ww, hh);
      }
      function windowShape(x, y, ww, hh) {
        c.fillStyle = '#fff'; rr(x - ww / 2 - 4, y - hh / 2 - 4, ww + 8, hh + 8, 6); c.fill();
        c.fillStyle = lit ? `rgb(${lerp(191, 255, lit)},${lerp(230, 226, lit)},${lerp(255, 122, lit)})` : '#BFE6FF';
        rr(x - ww / 2, y - hh / 2, ww, hh, 4); c.fill();
        c.fillStyle = '#fff'; c.fillRect(x - 2, y - hh / 2, 4, hh); c.fillRect(x - ww / 2, y - 2, ww, 4);
      }
      function drawPiece(kind, x, y) {
        const sp = spots[kind];
        if (kind === 'walls' || kind === 'wallL' || kind === 'wallR') wall(x - sp.w / 2, y - sp.h / 2, sp.w, sp.h);
        else if (kind === 'door') {
          c.fillStyle = '#8B5A2B'; rr(x - 22, y - 34, 44, 68, [14, 14, 2, 2]); c.fill();
          c.strokeStyle = '#6E4520'; c.lineWidth = 3; rr(x - 14, y - 24, 28, 22, 4); c.stroke(); rr(x - 14, y + 4, 28, 22, 4); c.stroke();
          c.fillStyle = '#FFC93C'; c.beginPath(); c.arc(x + 12, y + 4, 4, 0, Math.PI * 2); c.fill();
          if (lit > .6 && owlImg.complete) c.drawImage(owlImg, x - 22, y - 30, 44, 44);
        } else if (kind === 'roof') {
          c.fillStyle = '#B8243B'; c.fillRect(x + 50, y - 46, 24, 50);
          c.fillStyle = '#E23A52';
          c.beginPath(); c.moveTo(x - 136, y + 56); c.lineTo(x, y - 56); c.lineTo(x + 136, y + 56); c.closePath(); c.fill();
          c.fillStyle = '#B8243B'; c.fillRect(x - 136, y + 46, 272, 10);
        } else windowShape(x, y, sp.w, sp.h);
      }
      function outline(kind) {
        const sp = spots[kind], pulse = .55 + .45 * Math.sin(t * 5);
        c.save();
        c.setLineDash([10, 8]); c.lineWidth = 4;
        c.strokeStyle = `rgba(255,201,60,${.6 + .4 * pulse})`;
        c.fillStyle = `rgba(255,226,122,${.18 + .14 * pulse})`;
        c.shadowColor = '#FFC93C'; c.shadowBlur = 16 * pulse;
        if (kind === 'roof') { c.beginPath(); c.moveTo(sp.x - 136, sp.y + 56); c.lineTo(sp.x, sp.y - 56); c.lineTo(sp.x + 136, sp.y + 56); c.closePath(); }
        else { c.beginPath(); c.roundRect ? c.roundRect(sp.x - sp.w / 2, sp.y - sp.h / 2, sp.w, sp.h, 8) : c.rect(sp.x - sp.w / 2, sp.y - sp.h / 2, sp.w, sp.h); }
        c.fill(); c.stroke();
        c.restore();
      }
      function digger() {
        // tracks
        c.fillStyle = '#2D2A4A'; rr(28, 398, 210, 34, 17); c.fill();
        for (let i = 0; i < 6; i++) { c.fillStyle = '#6B7290'; c.beginPath(); c.arc(48 + i * 34, 415, 11, 0, Math.PI * 2); c.fill(); c.fillStyle = '#2D2A4A'; c.beginPath(); c.arc(48 + i * 34, 415, 4, 0, Math.PI * 2); c.fill(); }
        // body, counterweight, exhaust, cab
        c.fillStyle = '#E5A100'; rr(30, 338, 36, 54, 8); c.fill();
        c.fillStyle = '#FFC93C'; rr(48, 330, 172, 68, 12); c.fill();
        c.fillStyle = '#6B7290'; c.fillRect(76, 282, 10, 50);
        c.fillStyle = '#FFC93C'; rr(128, 262, 82, 74, 10); c.fill();
        c.fillStyle = '#BFE6FF'; rr(140, 274, 58, 44, 6); c.fill();
        c.fillStyle = '#B35706'; c.font = '700 24px Fredoka, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('DIG', 64, 378);
        // arm: boom, stick, bucket
        const P0 = { x: 215, y: 345 }, P1 = { x: P0.x + 140 * Math.cos(arm.a1), y: P0.y + 140 * Math.sin(arm.a1) };
        const a = arm.a1 + arm.a2, P2 = { x: P1.x + 105 * Math.cos(a), y: P1.y + 105 * Math.sin(a) };
        c.lineCap = 'round';
        c.strokeStyle = '#FFC93C'; c.lineWidth = 22; c.beginPath(); c.moveTo(P0.x, P0.y); c.lineTo(P1.x, P1.y); c.stroke();
        c.strokeStyle = '#8A93AD'; c.lineWidth = 6; c.beginPath(); c.moveTo(P0.x + 14, P0.y - 4); c.lineTo(lerp(P0.x, P1.x, .7), lerp(P0.y, P1.y, .7) - 10); c.stroke();
        c.strokeStyle = '#FFC93C'; c.lineWidth = 16; c.beginPath(); c.moveTo(P1.x, P1.y); c.lineTo(P2.x, P2.y); c.stroke();
        c.fillStyle = '#E5A100'; c.beginPath(); c.arc(P1.x, P1.y, 10, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(P0.x, P0.y, 11, 0, Math.PI * 2); c.fill();
        c.save(); c.translate(P2.x, P2.y); c.rotate(a + arm.a3 - Math.PI / 2);
        c.fillStyle = '#6B7290';
        c.beginPath(); c.moveTo(-16, -6); c.lineTo(18, -6); c.lineTo(22, 26); c.lineTo(10, 40); c.lineTo(-14, 30); c.closePath(); c.fill();
        c.fillStyle = '#4B5068'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-10 + i * 10, 34 - i * 3); c.lineTo(-6 + i * 10, 44 - i * 3); c.lineTo(-2 + i * 10, 33 - i * 3); c.fill(); }
        if (arm.load) { c.fillStyle = '#94592F'; c.beginPath(); c.arc(3, 8, 14, 0, Math.PI * 2); c.fill(); }
        c.restore();
      }
      function cementTruck() {
        const x = truck.x;
        if (x > WW + 160) return;
        c.fillStyle = '#4B5068'; c.fillRect(x - 76, 396, 170, 14);
        for (const wx of [-50, 38, 72]) { c.fillStyle = '#2D2A4A'; c.beginPath(); c.arc(x + wx, 414, 15, 0, Math.PI * 2); c.fill(); c.fillStyle = '#C9D3E6'; c.beginPath(); c.arc(x + wx, 414, 6, 0, Math.PI * 2); c.fill(); }
        c.fillStyle = '#2F7BEA'; rr(x - 78, 344, 54, 54, 8); c.fill();
        c.fillStyle = '#BFE6FF'; rr(x - 70, 352, 30, 22, 4); c.fill();
        truck.drum += truck.pour ? .12 : .03;
        c.save(); c.translate(x + 30, 362); c.rotate(-.18);
        c.fillStyle = '#E8ECF5'; c.beginPath(); c.ellipse(0, 0, 58, 34, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#E2700F'; c.lineWidth = 8;
        for (let i = 0; i < 3; i++) { const off = ((truck.drum * 30 + i * 40) % 120) - 60; c.beginPath(); c.moveTo(off, -30); c.lineTo(off + 20, 30); c.stroke(); }
        c.restore();
        c.strokeStyle = '#8A93AD'; c.lineWidth = 8; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x - 80, 384); c.lineTo(x - 122, 410); c.stroke();
      }
      function crane() {
        c.strokeStyle = '#E5A100'; c.lineWidth = 4;
        c.fillStyle = '#FFC93C';
        c.fillRect(664, 70, 16, GROUND - 70);
        for (let y = 80; y < GROUND; y += 24) { c.beginPath(); c.moveTo(664, y); c.lineTo(680, y + 24); c.stroke(); }
        c.fillRect(250, 62, 470, 12);
        for (let x = 250; x < 720; x += 24) { c.beginPath(); c.moveTo(x, 62); c.lineTo(x + 12, 74); c.lineTo(x + 24, 62); c.stroke(); }
        c.fillStyle = '#6B7290'; c.fillRect(694, 74, 26, 30);
        c.fillStyle = '#FFC93C'; rr(640, 74, 26, 26, 4); c.fill();
        c.fillStyle = '#BFE6FF'; c.fillRect(644, 78, 16, 12);
        // trolley, cable, hook
        c.fillStyle = '#4B5068'; c.fillRect(trolley - 14, 74, 28, 10);
        const top = piece ? piece.y - (spots[piece.kind].h / 2) : hookY;
        if (piece || hookY > 0) {
          c.strokeStyle = '#4B5068'; c.lineWidth = 2.5;
          c.beginPath(); c.moveTo(trolley, 84); c.lineTo(piece ? piece.x : trolley, top - 8); c.stroke();
          c.strokeStyle = '#2D2A4A'; c.lineWidth = 4;
          c.beginPath(); c.arc(piece ? piece.x : trolley, top - 4, 6, Math.PI, Math.PI * 2.4); c.stroke();
        }
      }
      function draw() {
        if (!w) return;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        // Sky fills the whole screen; the scene is scaled in the middle.
        const gy = oy + GROUND * s;
        const sky = c.createLinearGradient(0, 0, 0, gy);
        sky.addColorStop(0, '#5AB2FF'); sky.addColorStop(1, '#D3EEFF');
        c.fillStyle = sky; c.fillRect(0, 0, w, gy);
        c.fillStyle = '#7CC95A'; c.fillRect(0, gy - 6 * s, w, 14 * s);
        c.fillStyle = '#B07443'; c.fillRect(0, gy + 6 * s, w, h - gy);
        c.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
        // sun, clouds, distant city
        c.fillStyle = '#FFD54F'; c.beginPath(); c.arc(560, 70, 34 + lit * 6, 0, Math.PI * 2); c.fill();
        for (let i = 0; i < 3; i++) {
          const x = ((i * 300 + t * 12) % 1000) - 140, y = 60 + i * 40;
          c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(x, y, 40, 14, 0, 0, Math.PI * 2); c.arc(x - 14, y - 10, 16, 0, Math.PI * 2); c.arc(x + 12, y - 13, 19, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = '#A9C8E8';
        [[20, 300, 60, 130], [90, 320, 40, 110], [580, 290, 50, 140], [-30, 330, 50, 100]].forEach(([x, y, ww, hh]) => c.fillRect(x, y, ww, hh));
        // hole, cement, pile
        const depth = 64 * hole;
        if (hole > 0) {
          c.save();
          c.beginPath(); c.moveTo(352, GROUND); c.quadraticCurveTo(470, GROUND + depth * 2, 588, GROUND); c.closePath();
          c.fillStyle = '#5E3519'; c.fill();
          if (conc > 0) { c.clip(); c.fillStyle = '#A9B2C4'; c.fillRect(340, GROUND + depth * (1 - conc) - 2, 260, depth + 10); }
          c.restore();
        }
        if (slab) { c.fillStyle = '#9AA3B5'; rr(345, GROUND - 12, 250, 18, 4); c.fill(); c.fillStyle = '#C2C9D6'; rr(345, GROUND - 12, 250, 5, 3); c.fill(); }
        if (pile > 0) { c.fillStyle = '#94592F'; c.beginPath(); c.moveTo(276, GROUND + 2); c.quadraticCurveTo(316, GROUND - 70 * pile, 356, GROUND + 2); c.closePath(); c.fill(); }
        // house pieces, the target glow, the crane, the digger and truck
        placed.forEach(k => drawPiece(k, spots[k].x, spots[k].y));
        if (piece && piece.y >= HOOK.y - 5) outline(piece.kind);
        crane();
        digger();
        cementTruck();
        if (piece) {
          c.save();
          if (piece.drag) { c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 18; c.shadowOffsetY = 10; }
          drawPiece(piece.kind, piece.x, piece.y);
          c.restore();
        }
        // particles
        for (const p of parts) {
          c.fillStyle = p.col;
          c.globalAlpha = p.life != null ? Math.max(0, Math.min(1, p.life)) : 1;
          c.beginPath(); c.arc(p.x, p.y, p.r + (p.grow ? (1.4 - (p.life || 0)) * p.grow : 0), 0, Math.PI * 2); c.fill();
        }
        c.globalAlpha = 1;
      }
      const owlImg = new Image();
      owlImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(owlSVG().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));

      /* ---------- Loop & start ---------- */
      function frame(now) {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(.05, last ? (now - last) / 1000 : 0);
        last = now; t += dt;
        updateParts(dt);
        draw();
      }
      raf = requestAnimationFrame(frame);
      App.setCleanup(() => {
        alive = false;
        cancelAnimationFrame(raf);
        ro.disconnect();
        clearTimeout(msg.tm);
        Sound.engine(false);
        Sound.rumble(false);
      });
      talk(V.adv.digIntro, 7000).then(() => alive && panel.ask());
    });
  }
  return { play };
})();
