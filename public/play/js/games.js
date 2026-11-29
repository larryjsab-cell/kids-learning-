/* Quiz games, letter matching, find-the-letter and mazes. */
const Games = (() => {
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  // Strong colors only: each passes 3:1 on white at choice-button sizes.
  const CHOICE_COLORS = ['#E23A52', '#2F7BEA', '#2BA44C', '#7C4DEB', '#E2700F', '#E0458C'];
  let D = 0;                         // current level: 0 easy, 1 medium, 2 hard
  const lv = () => D;
  const nChoices = () => [3, 4, 4][lv()];

  // Pick `n` distinct values: the answer plus distractors from `pool`.
  function options(answer, pool, n) {
    const rest = shuffle(pool.filter(x => x !== answer)).slice(0, n - 1);
    return shuffle([answer, ...rest]);
  }

  function choiceButton(html, label, color) {
    const b = document.createElement('button');
    b.className = 'choice';
    b.innerHTML = `<span class="c-in">${html}</span>`;
    if (label) b.setAttribute('aria-label', label);
    if (color) b.style.setProperty('--cc', color);
    return b;
  }

  /* ---------- Generic multiple-choice quiz ---------- */
  function quiz({ title, rounds = 5, make, onAgain }) {
    App.play(title, () => {
      let round = 0, q = null, locked = false, alive = true;
      App.setCleanup(() => { alive = false; });
      const body = App.body();
      body.innerHTML = `<div class="quiz"><div class="card q-stage" aria-live="polite"></div><div class="choices" role="group" aria-label="Answers"></div></div>`;
      const stage = $('.q-stage', body), choices = $('.choices', body);
      App.setRepeat(() => q && Sound.say(q.say));

      function next() {
        App.setRounds(rounds, round);
        q = make(round);
        locked = false;
        stage.innerHTML = q.stage;
        if (q.onStage) q.onStage(stage);
        choices.innerHTML = '';
        choices.dataset.n = q.choices.length;
        choices.style.setProperty('--n', q.choices.length);
        q.choices.forEach((c, i) => {
          const b = choiceButton(c.html, c.label, q.colorful === false ? null : CHOICE_COLORS[i % CHOICE_COLORS.length]);
          b.addEventListener('click', () => answer(b, c));
          choices.appendChild(b);
        });
        Sound.say(q.say);
        if (q.after) Sound.preload(q.after);
      }
      function answer(btn, c) {
        if (locked) return;
        if (c.value === q.answer) {
          locked = true;
          btn.classList.add('right');
          Sound.play('correct');
          App.confettiAt(btn, 40);
          const msg = pick(PRAISE);
          App.popup(msg, 1300);
          round++;
          App.setRounds(rounds, round);
          // Move on once the owl has finished talking (at least 1.2 s, at most 7 s).
          const t0 = Date.now();
          let moved = false;
          const go = () => {
            if (moved || !alive) return;
            moved = true;
            if (round >= rounds) Levels.finish();
            else next();
          };
          Sound.say([msg].concat(q.after || []), () => setTimeout(go, Math.max(300, 1200 - (Date.now() - t0))));
          setTimeout(go, 7000);
        } else {
          btn.classList.add('wrong');
          Sound.play('wrong');
          App.tryAgain();
        }
      }
      next();
    });
  }

  /* ---------- Letters ---------- */
  function firstSounds() {
    let last = null;
    quiz({
      title: 'First Sounds',
      onAgain: firstSounds,
      make: () => {
        let w; do { w = pick(SOUND_WORDS); } while (w === last); last = w;
        const lower = lv() === 2;
        const opts = options(w.l, ABC, nChoices());
        return {
          say: V.soundAsk(w),
          after: V.soundAfter(w),
          stage: `<span class="q-big" role="img" aria-label="${w.word}">${picHTML(w.word, w.pic)}</span>${lv() === 1 ? `<div class="q-word">_${w.word.slice(1)}</div>` : ''}`,
          choices: opts.map(l => ({ html: lower ? l.toLowerCase() : l, value: l })),
          answer: w.l,
        };
      },
    });
  }

  function missingLetter() {
    quiz({
      title: "What's Missing?",
      onAgain: missingLetter,
      make: () => {
        const len = [3, 4, 5][lv()];
        const start = rand(26 - len + 1);
        const seq = ABC.slice(start, start + len);
        const gap = lv() === 0 ? 1 + rand(len - 1) : rand(len);
        const ans = seq[gap];
        const lower = lv() > 0 && Math.random() < 0.4;
        const f = s => lower ? s.toLowerCase() : s;
        const near = ABC.slice(Math.max(0, start - 2), Math.min(26, start + len + 2));
        return {
          say: V.missing,
          after: V.letter(ans),
          stage: `<div class="q-seq">${seq.map((l, i) => `<div class="cell ${i === gap ? 'gap' : ''}">${i === gap ? '?' : f(l)}</div>`).join('')}</div>`,
          choices: options(ans, near, nChoices()).map(l => ({ html: f(l), value: l })),
          answer: ans,
        };
      },
    });
  }

  const LOOKALIKE = { b: 'dpq', d: 'bpq', p: 'qbd', q: 'pgd', m: 'nw', n: 'mhu', w: 'mv', u: 'nv', g: 'qy', e: 'ca', a: 'oe', i: 'lj', l: 'iI', t: 'fl', E: 'FB', F: 'EP', M: 'NW', W: 'MV', O: 'QC', C: 'OG', P: 'RB', K: 'XR', S: 'Z5', I: 'LT' };

  function findLetter() {
    const rounds = 4;
    App.play('Find It!', () => {
      let round = 0, alive = true;
      App.setCleanup(() => { alive = false; });
      const body = App.body();
      function next() {
        App.setRounds(rounds, round);
        const lower = lv() === 2 || (lv() === 1 && Math.random() < 0.5);
        let target = pick(ABC); if (lower) target = target.toLowerCase();
        const cells = [8, 12, 12][lv()];
        const count = [3, 4, 4][lv()];
        const look = (LOOKALIKE[target] || '').split('');
        const pool = lower ? ABC.map(x => x.toLowerCase()) : ABC;
        const grid = [];
        for (let i = 0; i < count; i++) grid.push(target);
        while (grid.length < cells) {
          const d = (lv() > 0 && look.length && Math.random() < 0.5) ? pick(look) : pick(pool);
          if (d !== target) grid.push(d);
        }
        const items = shuffle(grid);
        body.innerHTML = `<div class="quiz"><div class="find-target" aria-label="Find this letter: ${target}">${target}</div><div class="find-grid" data-n="${cells}" role="group" aria-label="Letters"></div></div>`;
        const g = $('.find-grid', body);
        let found = 0;
        const say = V.findLetter(target.toUpperCase(), lower);
        App.setRepeat(() => Sound.say(say));
        items.forEach((l, i) => {
          const b = choiceButton(l, null, CHOICE_COLORS[i % CHOICE_COLORS.length]);
          b.addEventListener('click', () => {
            if (l === target) {
              b.classList.add('found');
              Sound.play('pop');
              App.confettiAt(b, 18);
              found++;
              if (found === count) {
                round++;
                App.setRounds(rounds, round);
                Sound.play('correct');
                App.praise();
                setTimeout(() => alive && (round >= rounds ? Levels.finish() : next()), 1500);
              } else Sound.say(V.num(found));
            } else {
              b.classList.add('wrong');
              setTimeout(() => b.classList.remove('wrong'), 600);
              Sound.play('wrong');
            }
          });
          g.appendChild(b);
        });
        Sound.say(say);
      }
      next();
    });
  }

  function letterMatch() {
    const rounds = 3;
    App.play('Big & Small', () => {
      let round = 0, alive = true, ro = null;
      App.setCleanup(() => { alive = false; if (ro) ro.disconnect(); });
      const body = App.body();
      function next() {
        App.setRounds(rounds, round);
        const n = [3, 4, 5][lv()];
        const letters = shuffle(lv() === 2 ? 'ABDEGHLNQRT'.split('') : ABC).slice(0, n);
        const right = shuffle(letters);
        body.innerHTML = `<div class="match">
            <svg class="lines" aria-hidden="true"></svg>
            <div class="match-head" aria-hidden="true">ABC</div><div class="match-head" aria-hidden="true">abc</div>
            <div class="match-col left" role="group" aria-label="Big letters"></div>
            <div class="match-col right" role="group" aria-label="Small letters"></div>
          </div>`;
        const box = $('.match', body), svg = $('svg.lines', body);
        const pairs = [];
        let sel = null, done = 0;
        const mk = (l, side, i) => {
          const b = choiceButton(side === 'L' ? l : l.toLowerCase(), `${side === 'L' ? 'Big' : 'Small'} letter ${l}`, CHOICE_COLORS[i % CHOICE_COLORS.length]);
          b.dataset.l = l; b.dataset.side = side;
          b.addEventListener('click', () => tap(b));
          return b;
        };
        letters.forEach((l, i) => $('.left', box).appendChild(mk(l, 'L', i)));
        right.forEach((l, i) => $('.right', box).appendChild(mk(l, 'R', i + 2)));
        // Lines run center to center behind the buttons, so they work in any layout.
        function drawLines() {
          const br = box.getBoundingClientRect();
          svg.innerHTML = pairs.map(([a, b]) => {
            const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
            return `<line x1="${ra.left + ra.width / 2 - br.left}" y1="${ra.top + ra.height / 2 - br.top}" x2="${rb.left + rb.width / 2 - br.left}" y2="${rb.top + rb.height / 2 - br.top}" stroke="#2BA44C" stroke-width="10" stroke-linecap="round"/>`;
          }).join('');
        }
        if (ro) ro.disconnect();
        ro = new ResizeObserver(drawLines);
        ro.observe(box);
        function tap(b) {
          Sound.say(V.letter(b.dataset.l));
          if (!sel || sel.dataset.side === b.dataset.side) {
            if (sel) sel.classList.remove('sel');
            sel = b; b.classList.add('sel'); Sound.play('tap');
            return;
          }
          if (sel.dataset.l === b.dataset.l) {
            const [l, r] = sel.dataset.side === 'L' ? [sel, b] : [b, sel];
            l.classList.remove('sel'); r.classList.remove('sel');
            l.classList.add('done'); r.classList.add('done');
            pairs.push([l, r]);
            drawLines();
            Sound.play('correct');
            App.confettiAt(r, 20);
            sel = null; done++;
            if (done === n) {
              round++;
              App.setRounds(rounds, round);
              App.praise();
              setTimeout(() => alive && (round >= rounds ? Levels.finish() : next()), 1600);
            }
          } else {
            b.classList.add('wrong');
            setTimeout(() => b.classList.remove('wrong'), 600);
            Sound.play('wrong');
          }
        }
        App.setRepeat(() => Sound.say(V.matchAgain));
        if (round === 0) Sound.say(V.matchIntro);
      }
      next();
    });
  }

  /* ---------- Numbers ---------- */
  const maxCount = () => [5, 10, 15][lv()];

  function count() {
    quiz({
      title: 'Count It!',
      onAgain: count,
      make: () => {
        const lo = lv() === 2 ? 6 : 1;
        const n = lo + rand(maxCount() - lo + 1);
        const p = pick(COUNT_PICS);
        const pool = Array.from({ length: maxCount() + 2 }, (_, i) => i + 1);
        const near = pool.filter(x => Math.abs(x - n) <= (lv() === 2 ? 2 : 3));
        let tapped = 0;
        return {
          say: V.countAsk,
          after: V.num(n),
          stage: Array.from({ length: n }, (_, i) => `<span class="q-emoji" role="button" style="animation-delay:${i * 45}ms;cursor:pointer">${p}</span>`).join(''),
          onStage: stage => $$('.q-emoji', stage).forEach(el => el.addEventListener('click', () => {
            if (el.classList.contains('counted')) return;
            tapped++;
            el.classList.add('counted');
            Sound.play('pop');
            Sound.say(V.num(tapped));
          })),
          choices: options(n, near, nChoices()).map(v => ({ html: v, value: v })),
          answer: n,
        };
      },
    });
  }

  const dotsHTML = n => `<div class="dots ${n > 6 ? 'wide' : ''}">${'<i></i>'.repeat(n)}</div>`;

  function numberMatch() {
    quiz({
      title: 'Dot Match',
      onAgain: numberMatch,
      make: (r) => {
        const max = [5, 10, 12][lv()];
        const n = 1 + rand(max);
        const pool = Array.from({ length: max }, (_, i) => i + 1);
        const opts = options(n, pool.filter(x => Math.abs(x - n) <= 3), nChoices());
        if (r % 2 === 0) {
          return {
            say: V.dotsAsk,
            after: V.num(n),
            stage: dotsHTML(n),
            choices: opts.map(v => ({ html: v, value: v })),
            answer: n,
          };
        }
        return {
          say: V.findDots(n),
          after: V.num(n),
          stage: `<span class="q-big" style="color:var(--purple)">${n}</span>`,
          colorful: false,
          choices: opts.map(v => ({ html: dotsHTML(v), value: v, label: `${v} dots` })),
          answer: n,
        };
      },
    });
  }

  function addUp() {
    quiz({
      title: 'Add It Up',
      onAgain: addUp,
      make: () => {
        const p = pick(COUNT_PICS);
        const grp = (n, gone = 0) => `<div class="q-group">${Array.from({ length: n }, (_, i) => `<span class="q-emoji${i >= n - gone ? ' gone' : ''}">${p}</span>`).join('')}</div>`;
        if (lv() === 2 && Math.random() < .5) {
          // Take away: a pictures, b fly away.
          const a = 3 + rand(8), b = 1 + rand(a - 1), r = a - b;
          const pool = Array.from({ length: 11 }, (_, i) => i).filter(x => Math.abs(x - r) <= 3);
          return {
            say: [V.num(a), V.minus, V.num(b), V.left],
            after: [V.num(a), V.minus, V.num(b), V.makes, V.num(r)],
            stage: `<div class="q-sum">${grp(a, b)}</div><div class="q-sum small">${a} − ${b} = ?</div>`,
            choices: options(r, pool, nChoices()).map(v => ({ html: v, value: v })),
            answer: r,
          };
        }
        const max = [5, 10, 10][lv()];
        const a = 1 + rand(max - 1), b = 1 + rand(max - a);
        const s2 = a + b;
        const pool = Array.from({ length: max + 3 }, (_, i) => i + 1).filter(x => Math.abs(x - s2) <= 3);
        return {
          say: [V.num(a), V.plus, V.num(b), V.howMany],
          after: [V.num(a), V.plus, V.num(b), V.makes, V.num(s2)],
          stage: `<div class="q-sum" aria-label="${a} plus ${b}">${grp(a)}<span class="op">+</span>${grp(b)}<span class="op">=</span><span class="ask">?</span></div>
            ${lv() > 0 ? `<div class="q-sum small">${a} + ${b} = ?</div>` : ''}`,
          choices: options(s2, pool, nChoices()).map(v => ({ html: v, value: v })),
          answer: s2,
        };
      },
    });
  }

  /* ---------- Shapes ---------- */
  function findShape() {
    quiz({
      title: 'Find the Shape',
      onAgain: findShape,
      make: () => {
        const s = pick(SHAPES);
        const LOOK = { circle: ['oval'], oval: ['circle'], square: ['rectangle', 'diamond'], rectangle: ['square'], diamond: ['square'], triangle: ['diamond'], star: ['heart'], heart: ['star'] };
        let opts = options(s, SHAPES, nChoices());
        if (lv() === 2) {
          const alike = SHAPES.filter(x => LOOK[s.id].includes(x.id));
          opts = shuffle([s, ...alike, ...shuffle(SHAPES.filter(x => x !== s && !alike.includes(x)))].slice(0, nChoices()));
        }
        return {
          say: V.shapeFind(s),
          after: V.shapeAbout(s),
          colorful: false,
          stage: `<div class="q-shape">${shapeSVG(s)}</div><div class="q-shape-name">${s.name}</div>`,
          choices: opts.map(o => ({ html: shapeSVG(o, lv() === 0 ? {} : { outline: true, color: INK }), value: o, label: o.name })),
          answer: s,
        };
      },
    });
  }

  function oddOneOut() {
    const PAIRS = [['🍎', '🍌'], ['🐶', '🐱'], ['⭐', '🌙'], ['🚗', '🚌'], ['🐟', '🐸'], ['🌸', '🍃'], ['⚽', '🎁'], ['🍦', '🍕'], ['🐷', '🐮'], ['☀️', '🌈'], ['🦋', '🐞'], ['🍓', '🥕']];
    quiz({
      title: 'Odd One Out',
      onAgain: oddOneOut,
      make: () => {
        const n = [3, 4, 5][lv()];
        const odd = rand(n);
        const type = lv() === 0 ? (Math.random() < .6 ? 'emoji' : 'shape') : pick(['emoji', 'shape', 'color']);
        let items;
        if (type === 'emoji') {
          const [a, b] = shuffle(pick(PAIRS));
          items = Array.from({ length: n }, (_, i) => i === odd ? b : a);
        } else if (type === 'shape') {
          const [a, b] = shuffle(SHAPES).slice(0, 2);
          const col = pick(SHAPES).color;
          items = Array.from({ length: n }, (_, i) => shapeSVG(i === odd ? b : a, { color: col }));
        } else {
          const s = pick(SHAPES);
          const [c1, c2] = shuffle(SHAPES.map(x => x.color)).slice(0, 2);
          items = Array.from({ length: n }, (_, i) => shapeSVG(s, { color: i === odd ? c2 : c1 }));
        }
        return {
          say: V.different,
          stage: `<div class="q-title">Which one is different?</div>`,
          colorful: false,
          choices: items.map((html, i) => ({ html, value: i, label: `Picture ${i + 1}` })),
          answer: odd,
        };
      },
    });
  }

  function whatsNext() {
    const UNITS = [['AB'], ['AB', 'AAB', 'ABB'], ['ABC', 'AABB', 'ABB', 'AAB']];
    const EMOJI_SETS = [['🍎', '🍌', '🍇'], ['🐶', '🐱', '🐰'], ['⭐', '🌙', '☀️'], ['🚗', '🚌', '🚲'], ['🌸', '🍃', '🌻']];
    quiz({
      title: "What's Next?",
      onAgain: whatsNext,
      make: () => {
        const unit = pick(UNITS[lv()]);
        const kinds = [...new Set(unit)];
        let vals;
        if (Math.random() < 0.5) {
          const set = shuffle(pick(EMOJI_SETS));
          vals = { A: { html: set[0] }, B: { html: set[1] }, C: { html: set[2] }, X: { html: set[2] } };
        } else {
          const sh = shuffle(SHAPES).slice(0, 4);
          vals = { A: sh[0], B: sh[1], C: sh[2], X: sh[3] };
          for (const k in vals) vals[k] = { html: shapeSVG(vals[k]), name: vals[k].name };
        }
        const shown = unit.length * 2 + rand(unit.length);
        const seq = Array.from({ length: shown }, (_, i) => unit[i % unit.length]);
        const ans = unit[shown % unit.length];
        const pool = kinds.length < 3 ? [...kinds, kinds.includes('C') ? 'X' : 'C'] : kinds;
        const opts = shuffle(pool).slice(0, 3);
        if (!opts.includes(ans)) opts[0] = ans;
        return {
          say: V.pattern,
          stage: `<div class="q-seq">${seq.map(k => `<div class="cell">${vals[k].html}</div>`).join('')}<div class="cell gap">?</div></div>`,
          colorful: false,
          choices: shuffle(opts).map((k, i) => ({ html: vals[k].html, value: k, label: vals[k].name || `Picture ${i + 1}` })),
          answer: ans,
        };
      },
    });
  }

  /* ---------- Maze ---------- */
  let mazeIdx = 0;

  function makeMaze(C, R) {
    const cells = Array.from({ length: R }, () => Array.from({ length: C }, () => ({ n: 1, e: 1, s: 1, w: 1, v: 0 })));
    const stack = [[0, 0]]; cells[0][0].v = 1;
    const dirs = [[0, -1, 'n', 's'], [1, 0, 'e', 'w'], [0, 1, 's', 'n'], [-1, 0, 'w', 'e']];
    while (stack.length) {
      const [x, y] = stack[stack.length - 1];
      const opts = dirs.filter(([dx, dy]) => cells[y + dy] && cells[y + dy][x + dx] && !cells[y + dy][x + dx].v);
      if (!opts.length) { stack.pop(); continue; }
      const [dx, dy, a, b] = pick(opts);
      cells[y][x][a] = 0; cells[y + dy][x + dx][b] = 0; cells[y + dy][x + dx].v = 1;
      stack.push([x + dx, y + dy]);
    }
    return cells;
  }

  function maze() {
    const theme = MAZES[mazeIdx++ % MAZES.length];
    App.play('Maze Fun!', () => {
      const body = App.body();
      body.innerHTML = `<div class="maze-wrap"><div class="card maze-card"></div></div>`;
      const wrap = $('.maze-wrap', body), card = $('.maze-card', body);
      const base = [[4, 4], [5, 5], [7, 6]][lv()];
      const [C, R] = wrap.clientWidth >= wrap.clientHeight ? base : [base[1], base[0]];
      const grid = makeMaze(C, R);
      const U = 10;
      // Path distance from a cell to every other cell.
      const far = (sx, sy) => {
        const dist = { [sx + ',' + sy]: 0 }, q = [[sx, sy]];
        let best = [sx, sy];
        while (q.length) {
          const [x, y] = q.shift(), c = grid[y][x], d = dist[x + ',' + y];
          if (d > dist[best.join(',')]) best = [x, y];
          for (const [dx, dy, wall] of [[1, 0, 'e'], [-1, 0, 'w'], [0, 1, 's'], [0, -1, 'n']]) {
            const k = (x + dx) + ',' + (y + dy);
            if (!c[wall] && dist[k] == null) { dist[k] = d + 1; q.push([x + dx, y + dy]); }
          }
        }
        return best;
      };
      // Easy: corner to corner. Medium: goal at the end of the longest path from the start.
      // Hard: the longest path anywhere in the maze, so start and goal can be deep inside.
      let S = [0, 0], G = [C - 1, R - 1];
      if (lv() === 1) G = far(0, 0);
      if (lv() === 2) { S = far(rand(C), rand(R)); G = far(S[0], S[1]); }
      let lines = '';
      grid.forEach((row, y) => row.forEach((c, x) => {
        const X = x * U, Y = y * U;
        if (c.n) lines += `M${X},${Y}h${U}`;
        if (c.w) lines += `M${X},${Y}v${U}`;
        if (y === R - 1 && c.s) lines += `M${X},${Y + U}h${U}`;
        if (x === C - 1 && c.e) lines += `M${X + U},${Y}v${U}`;
      }));
      card.innerHTML = `<svg viewBox="-1 -1 ${C * U + 2} ${R * U + 2}" role="img" aria-label="${theme.say}">
        <rect x="0" y="0" width="${C * U}" height="${R * U}" fill="#F1F5FD" rx="1"/>
        <circle cx="${G[0] * U + 5}" cy="${G[1] * U + 5}" r="4.8" fill="#FFE7A3"><animate attributeName="r" values="4.2;5;4.2" dur="1.4s" repeatCount="indefinite"/></circle>
        <polyline class="trail" fill="none" stroke="#FFC93C" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" points="${S[0] * U + 5},${S[1] * U + 5}"/>
        <path d="${lines}" stroke="#8B5CF6" stroke-width="1.6" stroke-linecap="round"/>
        <text x="${G[0] * U + 5}" y="${G[1] * U + 5}" font-size="7.5" text-anchor="middle" dominant-baseline="central">${theme.goal}</text>
        <g class="hero" style="transition:transform .08s"><circle r="4.6" fill="#fff" stroke="#FF9F43" stroke-width=".8"/><text font-size="7" text-anchor="middle" dominant-baseline="central">${theme.hero}</text></g>
      </svg>`;
      const svg = $('svg', card), hero = $('.hero', svg), trail = $('.trail', svg);
      // Fit the maze to the space, and refit when the screen turns.
      const fit = () => {
        const ww = wrap.clientWidth - 24, wh = wrap.clientHeight - 24;
        if (ww <= 0 || wh <= 0) return;
        const cs = Math.floor(Math.min(ww / C, wh / R));
        svg.setAttribute('width', cs * C);
        svg.setAttribute('height', cs * R);
      };
      fit();
      const ro = new ResizeObserver(fit);
      ro.observe(wrap);
      App.setCleanup(() => ro.disconnect());

      let pos = { x: S[0], y: S[1] }, path = [{ x: S[0], y: S[1] }], dragging = false, won = false;
      const place = () => {
        hero.setAttribute('transform', `translate(${pos.x * U + 5},${pos.y * U + 5})`);
        trail.setAttribute('points', path.map(p => `${p.x * U + 5},${p.y * U + 5}`).join(' '));
      };
      place();
      const open = (x, y, dx, dy) => {
        const c = grid[y][x];
        return dx === 1 ? !c.e : dx === -1 ? !c.w : dy === 1 ? !c.s : !c.n;
      };
      const toCell = e => {
        const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
        const p = pt.matrixTransform(svg.getScreenCTM().inverse());
        return { x: Math.floor(p.x / U), y: Math.floor(p.y / U) };
      };
      function stepToward(t) {
        let guard = 30;
        while ((t.x !== pos.x || t.y !== pos.y) && guard--) {
          const dx = Math.sign(t.x - pos.x), dy = Math.sign(t.y - pos.y);
          let moved = false;
          const tries = Math.abs(t.x - pos.x) >= Math.abs(t.y - pos.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
          for (const [mx, my] of tries) {
            if ((mx || my) && open(pos.x, pos.y, mx, my)) {
              pos = { x: pos.x + mx, y: pos.y + my };
              const prev = path[path.length - 2];
              if (prev && prev.x === pos.x && prev.y === pos.y) path.pop(); else path.push({ ...pos });
              moved = true;
              Sound.play('pop');
              break;
            }
          }
          if (!moved) break;
        }
        place();
        if (!won && pos.x === G[0] && pos.y === G[1]) {
          won = true;
          dragging = false;
          App.setRounds(0);
          Levels.finish({ speak: V.youFoundIt });
        }
      }
      svg.addEventListener('pointerdown', e => { if (won) return; dragging = true; try { svg.setPointerCapture(e.pointerId); } catch (err) {} stepToward(toCell(e)); });
      svg.addEventListener('pointermove', e => { if (dragging) stepToward(toCell(e)); });
      svg.addEventListener('pointerup', () => dragging = false);
      svg.addEventListener('pointercancel', () => dragging = false);
      App.setRepeat(() => Sound.say(theme.say));
      Sound.say([theme.say, V.dragPath]);
    });
  }

  const withLevel = fn => d => { if (d != null) D = d; fn(); };
  return {
    firstSounds: withLevel(firstSounds), missingLetter: withLevel(missingLetter), findLetter: withLevel(findLetter),
    letterMatch: withLevel(letterMatch), count: withLevel(count), numberMatch: withLevel(numberMatch), addUp: withLevel(addUp),
    findShape: withLevel(findShape), oddOneOut: withLevel(oddOneOut), whatsNext: withLevel(whatsNext), maze: withLevel(maze),
  };
})();
