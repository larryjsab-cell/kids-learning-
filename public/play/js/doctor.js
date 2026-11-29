/* Little Doctor: see what is wrong, pick the right tool, then use it on the right spot. */
const DoctorGame = (() => {
  // Easy / medium / hard: patients, extra problems on later patients, wrong picks before the right tool glows,
  // how close a drop must be, and how much scrubbing clean teeth need.
  const LEVELS = [
    { patients: 3, doubles: 0, hintAfter: 0, tol: 140, brush: 360 },
    { patients: 4, doubles: 0, hintAfter: 1, tol: 120, brush: 460 },
    { patients: 4, doubles: 2, hintAfter: 2, tol: 105, brush: 560 },
  ];
  const PROBLEMS = ['teeth', 'nose', 'bump', 'sick', 'knee'];
  // Tools: picture drawn around its working point (0, 0); ext = picture edges [left, right, top, bottom];
  // grip = where the finger holds it (the tool jumps into the hand there); size = how big it shows on the stage.
  const TOOLS = {
    brush: { label: 'Toothbrush', fix: 'teeth', vb: '-34 -40 160 80', ext: [-28, 122, -30, 10], grip: [40, 6], size: 1.15,
      art: `<rect x="-6" y="-7" width="128" height="16" rx="8" fill="#3B8BF5"/><rect x="-28" y="-14" width="38" height="20" rx="6" fill="#E8ECF5" stroke="#9CC9E6" stroke-width="3"/><path d="M-24,-14v-16M-17,-14v-16M-10,-14v-16M-3,-14v-16M4,-14v-16" stroke="#7FD3FF" stroke-width="5" stroke-linecap="round"/>` },
    tissue: { label: 'Tissues', fix: 'nose', vb: '-60 -66 120 110', ext: [-52, 52, -62, 38], grip: [0, 8], size: 1.15,
      art: `<path d="M-12,-30 Q-26,-62 0,-58 Q22,-66 14,-30 Z" fill="#fff" stroke="#C9D3E6" stroke-width="3"/><rect x="-52" y="-32" width="104" height="70" rx="10" fill="#7FB8FF" stroke="#2F7BEA" stroke-width="5"/><ellipse cx="0" cy="-30" rx="26" ry="7" fill="#2F7BEA"/><circle cx="-30" cy="10" r="6" fill="#fff" fill-opacity=".7"/><circle cx="26" cy="16" r="6" fill="#fff" fill-opacity=".7"/><circle cx="0" cy="24" r="5" fill="#fff" fill-opacity=".7"/>` },
    ice: { label: 'Ice pack', fix: 'bump', vb: '-56 -50 112 100', ext: [-48, 48, -36, 36], grip: [0, 10], size: 1.15,
      art: `<rect x="-48" y="-36" width="96" height="72" rx="24" fill="#BDE8FF" stroke="#3B8BF5" stroke-width="5"/><path d="M0,-22v44M-19,-11l38,22M19,-11l-38,22" stroke="#fff" stroke-width="6" stroke-linecap="round"/>` },
    medicine: { label: 'Medicine', fix: 'sick', vb: '-40 -36 160 72', ext: [-28, 110, -18, 18], grip: [56, 0], size: 1.15,
      art: `<rect x="14" y="-6" width="96" height="12" rx="6" fill="#C9D3E6"/><ellipse cx="0" cy="0" rx="28" ry="18" fill="#E8ECF5" stroke="#9AA3B5" stroke-width="4"/><ellipse cx="0" cy="-2" rx="20" ry="11" fill="#F5455C"/>` },
    bandage: { label: 'Bandage', fix: 'knee', vb: '-66 -36 132 72', ext: [-58, 58, -20, 20], grip: [0, 0], size: 1.15,
      art: `<rect x="-58" y="-20" width="116" height="40" rx="20" fill="#F2C38B" stroke="#C98E4F" stroke-width="4"/><rect x="-20" y="-16" width="40" height="32" rx="6" fill="#FBE3C4"/><g fill="#C98E4F"><circle cx="-42" cy="-6" r="3"/><circle cx="-34" cy="6" r="3"/><circle cx="34" cy="-6" r="3"/><circle cx="42" cy="6" r="3"/></g>` },
  };
  const TOOL_FOR = { teeth: 'brush', nose: 'tissue', bump: 'ice', sick: 'medicine', knee: 'bandage' };
  // Where each tool goes on the patient (patient units: feet at 0, 0). Tissues go to the hand.
  const SPOT = { teeth: [0, -334], nose: [80, -166], bump: [40, -432], sick: [0, -334], knee: [-24, -62] };
  const SAY = { teeth: 'My teeth are dirty!', nose: 'Achoo! My nose is runny!', bump: 'Ouch! I bumped my head!', sick: 'Cough, cough! I feel sick.', knee: 'Ouch! I scraped my knee!' };
  const DO = { teeth: 'doTeeth', nose: 'doNose', bump: 'doBump', sick: 'doSick', knee: 'doKnee' };
  const SKIN = ['#F9D3B4', '#E8B48C', '#C68B5E', '#8D5A3B'];
  const HAIR = ['#3B2A20', '#7A4A23', '#E0B04A', '#1E1A1A', '#B5532E'];
  const SHIRT = ['#F5455C', '#3B8BF5', '#2BA44C', '#9B5DE5', '#FF8A1F', '#12A4A0'];

  function patientArt(p) {
    const skin = p.skin, sad = p.probs.length > 0;
    const hair = {
      short: `<path d="M-74,-366 Q-74,-452 0,-454 Q74,-452 74,-366 Q62,-414 0,-418 Q-62,-414 -74,-366Z" fill="${p.hair}"/>`,
      puffs: `<circle cx="-66" cy="-420" r="30" fill="${p.hair}"/><circle cx="66" cy="-420" r="30" fill="${p.hair}"/><path d="M-72,-372 Q-70,-448 0,-450 Q70,-448 72,-372 Q60,-412 0,-416 Q-60,-412 -72,-372Z" fill="${p.hair}"/>`,
      long: `<path d="M-78,-300 L-80,-380 Q-76,-456 0,-456 Q76,-456 80,-380 L78,-300 L58,-300 L60,-372 Q50,-412 0,-414 Q-50,-412 -60,-372 L-58,-300Z" fill="${p.hair}"/>`,
    }[p.style];
    const dirt = p.dirt || 0, sick = p.sick || 0;
    let mouth;
    if (p.probs.includes('teeth') || p.brushing) {
      mouth = `<rect x="-30" y="-350" width="60" height="30" rx="12" fill="#8B2C3A"/><rect x="-26" y="-348" width="52" height="13" rx="4" fill="#fff"/>
        <g fill="#8A6A1E" opacity="${dirt.toFixed(2)}"><circle cx="-15" cy="-342" r="5.5"/><circle cx="3" cy="-341" r="6.5"/><circle cx="17" cy="-343" r="4.5"/><circle cx="-5" cy="-345" r="3.5"/></g>`;
    } else if (sad) mouth = `<path d="M-20,-322 Q0,-342 20,-322" fill="none" stroke="#5B2333" stroke-width="6" stroke-linecap="round"/>`;
    else mouth = `<path d="M-28,-342 Q0,-300 28,-342 Z" fill="#8B2C3A"/><path d="M-22,-340 h44 l-4,8 h-36z" fill="#fff"/>`;
    // sad brows lift in the middle; happy brows are soft arches
    const brows = sad ? `<path d="M-38,-398 L-14,-406 M38,-398 L14,-406" stroke="#3B2A20" stroke-width="5" stroke-linecap="round"/>`
      : `<path d="M-36,-400 Q-24,-410 -12,-400 M36,-400 Q24,-410 12,-400" fill="none" stroke="#3B2A20" stroke-width="5" stroke-linecap="round"/>`;
    const knee = p.knee === 'scrape' ? `<ellipse cx="-24" cy="-62" rx="13" ry="10" fill="#E0374E"/><path d="M-31,-65h13M-29,-59h10" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>`
      : p.knee === 'band' ? `<g transform="translate(-24 -62) scale(.42)">${TOOLS.bandage.art}</g>` : '';
    const arm = (sx, hx) => `<path d="M${sx},-276 Q${sx + Math.sign(sx) * 18},-224 ${hx},-176" fill="none" stroke="${p.shirt}" stroke-width="26" stroke-linecap="round"/><circle cx="${hx}" cy="-166" r="16" fill="${skin}"/>`;
    return `<ellipse cx="0" cy="2" rx="80" ry="12" fill="#000" fill-opacity=".12"/>
      <rect x="-38" y="-118" width="28" height="108" rx="12" fill="${skin}"/><rect x="10" y="-118" width="28" height="108" rx="12" fill="${skin}"/>
      ${knee}
      <ellipse cx="-26" cy="-8" rx="24" ry="12" fill="#2D2A4A"/><ellipse cx="26" cy="-8" rx="24" ry="12" fill="#2D2A4A"/>
      <rect x="-50" y="-176" width="100" height="66" rx="16" fill="#2D3A6E"/>
      ${arm(-56, -80)}${arm(56, 80)}
      <rect x="-58" y="-290" width="116" height="130" rx="34" fill="${p.shirt}"/>
      <rect x="-14" y="-312" width="28" height="30" fill="${skin}"/>
      <circle cx="0" cy="-370" r="72" fill="${skin}"/>
      ${sick ? `<circle cx="0" cy="-370" r="72" fill="#7FD97A" opacity="${(sick * .45).toFixed(2)}"/>` : ''}
      ${hair}
      ${brows}
      <circle cx="-24" cy="-378" r="8" fill="#2D2A4A"/><circle cx="24" cy="-378" r="8" fill="#2D2A4A"/><circle cx="-21" cy="-381" r="2.5" fill="#fff"/><circle cx="27" cy="-381" r="2.5" fill="#fff"/>
      <circle cx="-44" cy="-350" r="10" fill="#FF7A8A" opacity=".35"/><circle cx="44" cy="-350" r="10" fill="#FF7A8A" opacity=".35"/>
      <ellipse cx="0" cy="-358" rx="8" ry="6" fill="#000" fill-opacity=".12"/>
      ${p.nose ? `<path d="M-6,-354 q-9,24 3,36 q12,-9 3,-36z" fill="#9BE37B" stroke="#6DBF4D" stroke-width="2.5"/>` : ''}
      ${mouth}
      ${sick > .05 ? `<path d="M58,-404 q9,16 0,23 q-9,-7 0,-23z" fill="#7FD3FF" opacity="${sick.toFixed(2)}"/>` : ''}
      ${p.bump > .02 ? `<circle cx="40" cy="-432" r="${(19 * p.bump).toFixed(1)}" fill="#F27A8A" stroke="#E0374E" stroke-width="3"/><path d="M70,-466 l4,9 9,1 -7,6 2,9 -8,-5 -8,5 2,-9 -7,-6 9,-1z" fill="#FFC93C" opacity="${p.bump.toFixed(2)}"/>` : ''}`;
  }

  function play(level) {
    const L = LEVELS[level];
    App.play('Little Doctor', () => {
      const body = App.body();
      body.innerHTML = `<div class="race kit kit-doc"><div class="kit-stage"></div>
        <div class="doc-tray" role="group" aria-label="Doctor tools">${Object.entries(TOOLS).map(([k, t]) => `<button class="doc-tool" data-tool="${k}" aria-label="${t.label}"><svg viewBox="${t.vb}" aria-hidden="true">${t.art}</svg><span>${t.label}</span></button>`).join('')}</div>
        <div class="race-msg" aria-live="polite"></div></div>`;
      const root = $('.kit', body), msgEl = $('.race-msg', root), tray = $('.doc-tray', root);
      let alive = true, geo = null, pt = null, done = 0, wrong = 0, picking = false, tool = null, nagT = 0, nags = 0, ringOn = null;

      const st = Kit.stage($('.kit-stage', root), layout);
      const svg = st.svg;
      const room = Kit.group(svg), pg = Kit.group(svg), ring = Kit.group(svg), fx = Kit.el('g', {}, svg), toolL = Kit.el('g', {}, svg);
      ring.style.pointerEvents = 'none';
      fx.style.pointerEvents = 'none';

      function layout(W, H) {
        const ps = Math.max(.62, Math.min(1.5, (H - 50) / 480, W / 340));
        const px = W > H ? W * .4 : W * .38, py = H - 24;
        const cartL = Math.max(px + 110 * ps, W - 300), cartTop = py - 118 * ps;
        geo = { W, H, ps, px, py, cartL, cartTop };
        room.innerHTML = `<rect x="0" y="${H * .8}" width="${W}" height="${H * .2}" fill="#CFE3D6"/><rect x="0" y="${H * .8 - 6}" width="${W}" height="8" fill="#9CC4AE"/>
          <g transform="translate(${W - 66} 76)"><rect x="-42" y="-42" width="84" height="84" rx="18" fill="#fff" stroke="#E6EBF5" stroke-width="4"/><path d="M-12,-30h24v18h18v24h-18v18h-24v-18h-18v-24h18z" fill="#F5455C"/></g>
          <g transform="translate(62 ${Math.min(140, H * .26)})"><rect x="-40" y="-60" width="80" height="120" rx="8" fill="#fff" stroke="#E6EBF5" stroke-width="4"/>${['E', 'F P', 'T O Z'].map((t, i) => `<text x="0" y="${-30 + i * 32}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="${26 - i * 6}" fill="#2D2A4A">${t}</text>`).join('')}</g>
          <g fill="#C9D3E6"><rect x="${cartL + 14}" y="${cartTop}" width="10" height="${py - cartTop}" rx="4"/><rect x="${W - 36}" y="${cartTop}" width="10" height="${py - cartTop}" rx="4"/></g>
          <rect x="${cartL}" y="${cartTop - 4}" width="${W - 12 - cartL}" height="18" rx="9" fill="#fff" stroke="#C9D3E6" stroke-width="4"/>`;
        if (pt && !pt.walking) Kit.place(pg, geo.px, geo.py, ps);
        if (tool && !tool.busy && !tool.g.classList.contains('lift')) Kit.place(tool.g, ...toolHome(tool.k), tool.sc());
        if (ringOn) showRing(ringOn.prob, ringOn.prog);
      }
      const world = ([x, y]) => [pg._x + x * geo.ps, pg._y + y * geo.ps];
      // a picked tool rests on the cart, fully on screen
      function toolHome(k) {
        const t = TOOLS[k], sc = t.size * geo.ps, [l, r, , b] = t.ext;
        const mid = (geo.cartL + geo.W - 12) / 2 - (l + r) / 2 * sc;
        return [Math.min(geo.W - 10 - r * sc, Math.max(geo.cartL + 6 - l * sc, mid)), geo.cartTop - 6 - b * sc];
      }

      function msg(text, ms = 2200) {
        msgEl.textContent = text;
        msgEl.className = 'race-msg show';
        clearTimeout(msg.tm);
        if (ms) msg.tm = setTimeout(() => msgEl.classList.remove('show'), ms);
      }
      const hideMsg = () => { clearTimeout(msg.tm); msgEl.classList.remove('show'); };
      const paint = () => { pg.innerHTML = patientArt(pt); };
      function showRing(prob, prog = -1) {
        ringOn = { prob, prog };
        const [x, y] = world(SPOT[prob]), r = 50 * geo.ps;
        if (prog < 0) ring.innerHTML = `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFC93C" fill-opacity=".15" stroke="#FFC93C" stroke-width="6" stroke-dasharray="12 10" class="doc-ring"/>`;
        else {
          const c = 2 * Math.PI * r;
          ring.innerHTML = `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="10"/>
            <circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#2BA44C" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(c * prog).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${x} ${y})"/>`;
        }
      }
      const hideRing = () => { ringOn = null; ring.innerHTML = ''; };
      function bubbles(x, y, n, color = '#fff') {
        for (let i = 0; i < n; i++) {
          const c = Kit.el('circle', { cx: x + (Math.random() - .5) * 60 * geo.ps, cy: y + (Math.random() - .5) * 30 * geo.ps, r: (4 + Math.random() * 7) * geo.ps, fill: color, stroke: '#BDE8FF', 'stroke-width': 2, class: 'doc-bubble' }, fx);
          setTimeout(() => c.remove(), 900);
        }
      }

      /* ---------- patients ---------- */
      const order = shuffle(PROBLEMS);
      function makePatient(i) {
        const probs = [order[i % order.length]];
        if (i >= L.patients - L.doubles) probs.push(order[(i + 2) % order.length]);
        const p = { probs, skin: pick(SKIN), hair: pick(HAIR), shirt: pick(SHIRT), style: pick(['short', 'puffs', 'long']), dirt: 0, sick: 0, bump: 0, nose: false, knee: null };
        probs.forEach(k => { if (k === 'teeth') p.dirt = 1; if (k === 'sick') p.sick = 1; if (k === 'bump') p.bump = 1; if (k === 'nose') p.nose = true; if (k === 'knee') p.knee = 'scrape'; });
        return p;
      }
      // a little hop-hop walk
      async function walk(x0, x1, ms) {
        pt.walking = true;
        await Adventures.tween(ms, k => Kit.place(pg, x0 + (x1 - x0) * k, geo.py - Math.abs(Math.sin(k * Math.PI * 4)) * 12 * geo.ps, geo.ps), t => t);
        if (pt) pt.walking = false;
      }
      async function nextPatient() {
        if (done >= L.patients) return finish();
        pt = makePatient(done);
        paint();
        Sound.play('whoosh');
        await walk(-220, geo.px, 1000);
        if (!alive) return;
        Kit.place(pg, geo.px, geo.py, geo.ps);
        askProblem();
      }
      function askProblem() {
        const prob = pt.probs[0];
        wrong = 0; nags = 0;
        picking = true;
        msg(SAY[prob], 0);                     // the speech bubble stays until a tool is picked
        Sound.say([V.doc[prob], V.doc.which]);
        clearInterval(nagT);
        if (L.hintAfter === 0) setTimeout(() => hintTool(prob), 5000);
        nagT = setInterval(() => {             // still thinking? say it again, then show the tool
          if (!alive || !picking) return;
          Sound.say([V.doc[prob], V.doc.which]);
          if (++nags >= 2) hintTool(prob);
        }, 12000);
      }
      const hintTool = prob => { if (picking && alive && pt && pt.probs[0] === prob) $(`.doc-tool[data-tool="${TOOL_FOR[prob]}"]`, tray).classList.add('hint'); };

      tray.addEventListener('click', e => {
        const b = e.target.closest('.doc-tool');
        if (!b || !picking || !alive) return;
        const prob = pt.probs[0], k = b.dataset.tool;
        if (TOOLS[k].fix !== prob) {
          wrong++;
          Sound.play('wrong');
          b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
          Sound.say(V.doc.nope);
          if (wrong >= L.hintAfter) hintTool(prob);
          return;
        }
        picking = false;
        clearInterval(nagT);
        $$('.doc-tool', tray).forEach(x => x.classList.remove('hint'));
        b.classList.add('picked');
        setTimeout(() => b.classList.remove('picked'), 600);
        Sound.play('pop');
        useTool(k, prob);
      });

      /* ---------- using a tool ---------- */
      function useTool(k, prob) {
        const t = TOOLS[k], [l, r, tp, b] = t.ext, pad = 26;
        // a big see-through grab area so small fingers cannot miss
        const g = Kit.group(toolL, `<rect x="${l - pad}" y="${tp - pad}" width="${r - l + 2 * pad}" height="${b - tp + 2 * pad}" rx="30" fill="#fff" fill-opacity=".001"/>${t.art}`);
        const me = tool = { k, g, prob, busy: false, sc: () => t.size * geo.ps };
        const [hx, hy] = toolHome(k);
        Kit.place(g, hx, hy - 160, me.sc());
        g.setAttribute('opacity', 0);
        Adventures.tween(300, q => g.setAttribute('opacity', q));
        Kit.glide(g, hx, hy, 420, me.sc(), 0, Adventures.EASE.out).then(() => { if (tool === me && !me.busy && !g.classList.contains('lift')) Kit.place(g, ...toolHome(k), me.sc()); });
        showRing(prob);
        msg(prob === 'teeth' ? 'Scrub the teeth!' : 'Put it on the glowing spot!', 2600);
        Sound.say(V.doc[DO[prob]]);
        let scrub = 0, lastPos = null, idle = setInterval(() => { if (alive && tool === me && !me.busy) Sound.say(V.doc[DO[prob]]); }, 14000);
        me.stop = () => clearInterval(idle);
        me.ctl = Kit.drag(svg, g, {
          snap: true,                           // the tool jumps into the hand, held by its grip
          grip: () => [-t.grip[0] * me.sc(), -t.grip[1] * me.sc()],
          start: () => alive && tool === me && !me.busy,
          move: (x, y) => {
            if (prob !== 'teeth' || me.busy) return;
            const [tx, ty] = world(SPOT.teeth);
            if (Math.hypot(x - tx, y - ty) < 125 * geo.ps) {
              if (!pt.brushing) { pt.brushing = true; paint(); }
              if (lastPos) {
                const d = Math.hypot(x - lastPos[0], y - lastPos[1]) / geo.ps;
                scrub += Math.min(d, 60);           // a big jump is not brushing
                if (Math.floor(scrub / 45) !== Math.floor((scrub - d) / 45)) { Sound.play('brush'); bubbles(tx, ty, 2); }
                pt.dirt = Math.max(0, 1 - scrub / L.brush);
                paint();
                showRing('teeth', Math.min(1, scrub / L.brush));
                if (scrub >= L.brush) { me.busy = true; fixed(me); }
              }
              lastPos = [x, y];
            } else lastPos = null;
          },
          drop: async (x, y) => {
            lastPos = null;
            if (me.busy || tool !== me) return;
            const [tx, ty] = world(SPOT[prob]), dist = Math.hypot(x - tx, y - ty);
            if (prob === 'teeth') {             // let go near the mouth: the brush waits there
              if (dist > 200 * geo.ps) Kit.glide(g, ...toolHome(k), 380, me.sc(), 0, Adventures.EASE.back);
              return;
            }
            if (dist > L.tol * geo.ps) {
              Sound.play('boing');
              Kit.glide(g, ...toolHome(k), 380, me.sc(), 0, Adventures.EASE.back);
              return;
            }
            me.busy = true;
            hideRing();
            await apply(me, tx, ty);
            fixed(me);
          },
        });
        coach.arm();
      }
      // a touch anywhere on the room picks the tool up too
      svg.addEventListener('pointerdown', e => {
        if (tool && !tool.busy && alive && !tool.g.contains(e.target)) tool.ctl.begin(e, true);
      });

      async function apply(me, tx, ty) {
        const g = me.g, s = geo.ps, prob = me.prob;
        if (prob === 'nose') {                  // they take a tissue from the box and blow
          await Kit.glide(g, tx - 6 * s, ty - 30 * s, 240, .75 * s);
          const tis = Kit.group(fx, '<path d="M-18,0 Q-24,-26 0,-24 Q24,-30 18,0 Q0,10 -18,0Z" fill="#fff" stroke="#C9D3E6" stroke-width="3"/>', g._x, g._y - 40 * s);
          tis.style.pointerEvents = 'none';
          const [nx, ny] = world([0, -350]);
          await Kit.glide(tis, nx, ny, 450, s);
          Sound.play('honk');
          bubbles(nx, ny, 4, '#fff');
          pt.nose = false; paint();
          await sleep(500);
          await Adventures.tween(250, q => tis.setAttribute('opacity', 1 - q));
          tis.remove();
        } else if (prob === 'bump') {           // hold the ice on the bump while it shrinks
          await Kit.glide(g, tx, ty - 6 * s, 220, .7 * s);
          Sound.play('thud');
          await Adventures.tween(1300, q => { pt.bump = 1 - q; paint(); });
        } else if (prob === 'sick') {           // spoon to the mouth: gulp
          await Kit.glide(g, tx + 20 * s, ty + 4 * s, 260, .9 * s, -10);
          Sound.play('gulp');
          await Adventures.tween(1000, q => { pt.sick = 1 - q; paint(); });
        } else if (prob === 'knee') {           // the bandage sticks on
          await Kit.glide(g, tx, ty, 220, .42 * s);
          Sound.play('pop');
          pt.knee = 'band'; paint();
        }
      }
      async function fixed(me) {
        const prob = me.prob, g = me.g;
        me.stop();
        tool = null;
        hideRing();
        pt.probs.shift();
        pt.brushing = false;
        if (prob === 'teeth') { pt.dirt = 0; Sound.play('sparkle'); }
        paint();
        Adventures.tween(300, q => g.setAttribute('opacity', 1 - q)).then(() => g.remove());
        Sound.play('correct');
        bubbles(...world(SPOT[prob]), 6, '#FFE066');
        if (pt.probs.length) {                  // hard level: one more thing to fix
          await sleep(900);
          if (alive) askProblem();
          return;
        }
        App.confettiAt(svg, 40);
        msg('All better!', 2400);
        await Adventures.talk(V.doc.better, 4000);
        if (!alive) return;
        done++;
        App.setRounds(L.patients, done);
        hideMsg();
        Sound.play('whoosh');
        await walk(geo.px, geo.W + 240, 900);
        if (!alive) return;
        pt = null;
        pg.innerHTML = '';
        if (done < L.patients) { Sound.say(V.doc.next); msg('Next patient!', 1400); await sleep(900); }
        if (alive) nextPatient();
      }
      async function finish() {
        Sound.play('win');
        App.confettiAt(root, 160);
        App.markDone('Adoc');
        msg('Great doctoring!', 3000);
        await Adventures.talk(V.doc.done, 5000);
        await sleep(400);
        if (alive) Levels.finish({ stars: 2 });
      }

      // show how to use the tool when the child waits
      const coach = Kit.coach(svg, () => {
        if (!alive || !tool || tool.busy || tool.g.classList.contains('lift')) return null;
        const t = TOOLS[tool.k], sc = tool.sc(), [gx, gy] = t.grip, [tx, ty] = world(SPOT[tool.prob]);
        return { from: [tool.g._x + gx * sc, tool.g._y + gy * sc], to: [tx + gx * sc, ty + gy * sc], s: geo.ps * .9, scrub: tool.prob === 'teeth' ? 40 * geo.ps : 0 };
      }, 3500);

      App.setRounds(L.patients, 0);
      App.setRepeat(() => Sound.say(pt && pt.probs.length ? (picking ? [V.doc[pt.probs[0]], V.doc.which] : V.doc[DO[pt.probs[0]]]) : V.doc.intro));
      App.setCleanup(() => { alive = false; st.stop(); coach.stop(); clearTimeout(msg.tm); clearInterval(nagT); if (tool) tool.stop(); });
      st.fit();
      Adventures.talk(V.doc.intro, 5000).then(() => { if (alive) nextPatient(); });
    });
  }
  return { play };
})();
