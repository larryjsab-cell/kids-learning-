/* Adventure games: answer questions to win a race, build a house and fly to the moon. */
const Adventures = (() => {
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const CHOICE_COLORS = ['#E23A52', '#2F7BEA', '#2BA44C', '#7C4DEB', '#E2700F', '#E0458C'];
  let D = 0;                         // level: 0 easy, 1 medium, 2 hard
  const lv = () => D;

  /* ---------- Motion helpers ---------- */
  const EASE = {
    out: t => 1 - Math.pow(1 - t, 3),
    inOut: t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    in: t => t * t * t,
    back: t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  };
  // Animate fn(0..1) over ms. Short and calm when the device asks for reduced motion.
  function tween(ms, fn, ease = EASE.out) {
    if (reducedMotion()) ms = Math.min(ms, 200);
    return new Promise(res => {
      const t0 = performance.now();
      const tick = now => {
        const t = Math.min(1, (now - t0) / ms);
        fn(ease(t));
        if (t < 1) requestAnimationFrame(tick); else res();
      };
      requestAnimationFrame(tick);
    });
  }
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- Questions ---------- */
  function options(answer, pool, n) {
    const rest = shuffle(pool.filter(x => x !== answer)).slice(0, n - 1);
    return shuffle([answer, ...rest]);
  }
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const hearBtn = () => `<button class="adv-hear" data-hear aria-label="Hear it again">${UI_ICONS.speaker}</button>`;
  const KINDS = [
    ['letter', 'count', 'sound', 'shape', 'number'],
    ['letter', 'count', 'sound', 'shape', 'number'],
    ['letter', 'count', 'sound', 'add', 'number', 'shape'],
  ];
  let lastKind = null, lastAnswer = null;

  function makeQuestion() {
    const L = lv(), n = [3, 3, 4][L], see = L === 0;   // easy shows the target; medium and hard only say it
    let kind;
    do { kind = pick(KINDS[L]); } while (kind === lastKind);
    lastKind = kind;
    const fresh = (gen) => { let v; do { v = gen(); } while (v === lastAnswer); lastAnswer = v; return v; };
    switch (kind) {
      case 'letter': {
        const t = fresh(() => pick(ABC));
        return { say: V.findOneLetter(t), prompt: see ? `<div class="adv-target">${t}</div>` : hearBtn(),
          choices: options(t, ABC, n).map(l => ({ html: l, value: l })), answer: t };
      }
      case 'number': {
        const max = [5, 10, 20][L], t = fresh(() => 1 + rand(max));
        const near = range(1, max + 2).filter(x => Math.abs(x - t) <= 3);
        return { say: V.findNumber(t), prompt: see ? `<div class="adv-target">${t}</div>` : hearBtn(),
          choices: options(t, near, n).map(v => ({ html: v, value: v })), answer: t };
      }
      case 'count': {
        const max = [5, 8, 10][L], c = fresh(() => 1 + rand(max)), p = pick(COUNT_PICS);
        const near = range(1, max + 2).filter(x => Math.abs(x - c) <= 3);
        return { say: V.howManyShort, after: V.num(c),
          prompt: `<div class="adv-count" role="img" aria-label="${c} pictures">${Array.from({ length: c }, (_, i) => `<span class="q-emoji" style="animation-delay:${i * 40}ms">${p}</span>`).join('')}</div>`,
          choices: options(c, near, n).map(v => ({ html: v, value: v })), answer: c };
      }
      case 'sound': {
        const w = fresh(() => pick(SOUND_WORDS));
        return { say: V.soundAsk(w), after: V.soundAfter(w),
          prompt: `<div class="adv-pic" role="img" aria-label="${w.word}">${picHTML(w.word, w.pic)}</div>`,
          choices: options(w.l, ABC, n).map(l => ({ html: l, value: l })), answer: w.l };
      }
      case 'shape': {
        const s = fresh(() => pick(SHAPES));
        return { say: V.shapeFind(s), prompt: see ? `<div class="adv-shape">${shapeSVG(s)}</div>` : hearBtn(),
          choices: options(s, SHAPES, n).map(o => ({ html: shapeSVG(o), value: o, label: o.name })), answer: s, plain: true };
      }
      case 'add': {
        const a = 1 + rand(5), b = 1 + rand(5), sum = a + b, p = pick(COUNT_PICS);
        const grp = k => `<span class="adv-group">${`<span class="q-emoji">${p}</span>`.repeat(k)}</span>`;
        const near = range(2, 12).filter(x => Math.abs(x - sum) <= 3);
        return { say: [V.num(a), V.plus, V.num(b), V.howMany], after: V.num(sum),
          prompt: `<div class="adv-sum">${grp(a)}<b>+</b>${grp(b)}</div>`,
          choices: options(sum, near, n).map(v => ({ html: v, value: v })), answer: sum };
      }
    }
  }

  /* ---------- Question panel for the full-screen adventure games ---------- */
  // qEl holds .adv-prompt and .adv-choices. onRight(question) runs after a right answer.
  function quizPanel(qEl, onRight) {
    const promptEl = $('.adv-prompt', qEl), choicesEl = $('.adv-choices', qEl);
    let q = null, locked = true;
    promptEl.addEventListener('click', e => { if (q && e.target.closest('[data-hear]')) { Sound.play('tap'); Sound.say(q.say); } });
    function answer(btn, ch) {
      if (locked || !q) return;
      if (ch.value !== q.answer) {
        btn.classList.add('wrong');
        Sound.play('wrong');
        App.tryAgain();
        return;
      }
      locked = true;
      btn.classList.add('right');
      Sound.play('correct');
      App.confettiAt(btn, 24);
      const done = q;
      setTimeout(() => { qEl.hidden = true; q = null; onRight(done); }, 650);
    }
    return {
      get q() { return q; },
      ask() {
        q = makeQuestion();
        locked = false;
        promptEl.innerHTML = q.prompt;
        choicesEl.innerHTML = '';
        choicesEl.dataset.n = q.choices.length;
        choicesEl.style.setProperty('--n', q.choices.length);
        q.choices.forEach((ch, i) => {
          const b = document.createElement('button');
          b.className = 'choice';
          b.innerHTML = `<span class="c-in">${ch.html}</span>`;
          if (ch.label) b.setAttribute('aria-label', ch.label);
          if (!q.plain) b.style.setProperty('--cc', CHOICE_COLORS[i % CHOICE_COLORS.length]);
          b.addEventListener('click', () => answer(b, ch));
          choicesEl.appendChild(b);
        });
        qEl.hidden = false;
        Sound.say(q.say);
      },
      hide() { qEl.hidden = true; q = null; locked = true; },
    };
  }

  // Speak a line and wait for it (or give up after maxMs).
  const talk = (line, maxMs = 6000) => new Promise(res => {
    let done = false;
    const fin = () => { if (!done) { done = true; res(); } };
    Sound.say(line, fin);
    setTimeout(fin, maxMs);
  });

  /* ---------- Public games (each is its own full-screen game file) ---------- */
  function race() { RaceGame.play(D); }
  function dig() { DigGame.play(D); }
  function rocket() { RocketGame.play(D); }
  const withLevel = fn => d => { if (d != null) D = d; fn(); };
  const fire = () => FireGame.play(D), spell = () => SpellGame.play(D), trash = () => TrashGame.play(D), zoo = () => ZooGame.play(D);
  const sort = () => SortGame.play(D), jar = () => JarGame.play(D), volcano = () => VolcanoGame.play(D), doctor = () => DoctorGame.play(D);
  return { race: withLevel(race), dig: withLevel(dig), rocket: withLevel(rocket), sort: withLevel(sort), jar: withLevel(jar), volcano: withLevel(volcano), doctor: withLevel(doctor), fire: withLevel(fire), spell: withLevel(spell), trash: withLevel(trash), zoo: withLevel(zoo), makeQuestion, quizPanel, talk, tween, EASE, lerp };
})();
