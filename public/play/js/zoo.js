/* Zoo Sounds: hear a real animal sound and tap the animal that makes it (hard: sometimes the other way round). */
const ZooGame = (() => {
  const EASY = ['lion', 'cow', 'dog', 'cat', 'duck', 'pig', 'sheep', 'elephant', 'rooster', 'horse'];
  const LEVELS = [
    { rounds: 6, choices: 3, pool: EASY, flip: false },
    { rounds: 7, choices: 4, pool: null, flip: false },
    { rounds: 8, choices: 4, pool: null, flip: true },
  ];
  const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

  function play(level) {
    const L = LEVELS[level];
    const pool = ZOO.filter(a => !L.pool || L.pool.includes(a.k));
    App.play('Zoo Sounds', () => {
      const body = App.body();
      body.innerHTML = `<div class="race kit kit-zoo"><div class="zoo-wrap">
          <div class="zoo-top"></div>
          <div class="zoo-pen" role="group" aria-label="Animals"></div>
        </div><div class="race-msg" aria-live="polite"></div></div>`;
      const root = $('.kit', body), top = $('.zoo-top', root), pen = $('.zoo-pen', root), msgEl = $('.race-msg', root);
      let alive = true, round = 0, locked = true, cur = null, flip = false;
      const deck = shuffle(pool).slice(0, L.rounds);      // a different animal every round
      Sound.preloadSfx(pool.map(a => a.k));

      function msg(text, ms = 1500) {
        msgEl.textContent = text;
        msgEl.className = 'race-msg show';
        clearTimeout(msg.tm);
        msg.tm = setTimeout(() => msgEl.classList.remove('show'), ms);
      }
      const hear = async k => { await Sound.sfx(k); };
      function bounce(el) { el.classList.remove('zoo-hop'); void el.offsetWidth; el.classList.add('zoo-hop'); }

      async function newRound() {
        if (!alive) return;
        App.setRounds(L.rounds, round);
        const a = cur = deck[round];
        const opts = shuffle([a, ...shuffle(pool.filter(x => x !== a)).slice(0, L.choices - 1)]);
        flip = L.flip && round % 2 === 1;
        locked = true;
        pen.innerHTML = '';
        pen.dataset.n = opts.length;
        if (!flip) {
          top.innerHTML = `<button class="zoo-ear" aria-label="Play the sound again">${SPEAKER}<span>Listen!</span></button>`;
          $('.zoo-ear', top).addEventListener('click', () => { if (!alive) return; bounce($('.zoo-ear', top)); hear(cur.k); });
          opts.forEach(o => {
            const b = document.createElement('button');
            b.className = 'zoo-card';
            b.setAttribute('aria-label', o.k);
            b.innerHTML = `<span class="zoo-pic">${o.pic}</span>`;
            b.addEventListener('click', () => answer(b, o));
            pen.appendChild(b);
          });
          await Adventures.talk(V.zoo.which, 3500);
          if (!alive) return;
          bounce($('.zoo-ear', top));
          locked = false;
          await hear(a.k);
        } else {
          // the other way round: see the animal, find its sound
          top.innerHTML = `<div class="zoo-star"><span class="zoo-pic">${a.pic}</span></div>`;
          opts.forEach((o, i) => {
            const card = document.createElement('div');
            card.className = 'zoo-sound';
            card.innerHTML = `<button class="zoo-play" aria-label="Sound ${i + 1}">${SPEAKER}<b>${i + 1}</b></button><button class="zoo-pick" aria-label="Pick sound ${i + 1}">${TOOL_ICONS.done}</button>`;
            $('.zoo-play', card).addEventListener('click', () => { if (!alive) return; $$('.zoo-sound', pen).forEach(c => c.classList.remove('heard')); card.classList.add('heard'); bounce($('.zoo-play', card)); Sound.say(''); hear(o.k); });
            $('.zoo-pick', card).addEventListener('click', () => answer(card, o));
            pen.appendChild(card);
          });
          await Adventures.talk([V.zooIt(a.k), V.zoo.find], 6000);
          if (alive) locked = false;
        }
      }
      async function answer(el, o) {
        if (locked || !alive) return;
        if (o !== cur) {
          el.classList.remove('wrong'); void el.offsetWidth; el.classList.add('wrong');
          Sound.play('wrong');
          App.tryAgain();
          setTimeout(() => { if (alive && !flip) hear(cur.k); }, 900);
          return;
        }
        locked = true;
        el.classList.add('right');
        Sound.play('correct');
        App.confettiAt(el, 30);
        msg(`${cap(cur.k)}!`);
        const big = flip ? $('.zoo-star', top) : el;
        bounce(big);
        await hear(cur.k);
        await Adventures.talk(V.zooYes(cur.k), 2500);
        if (!alive) return;
        round++;
        App.setRounds(L.rounds, round);
        if (round < L.rounds) { newRound(); return; }
        Sound.play('win');
        App.confettiAt(root, 160);
        App.markDone('Azoo');
        await Adventures.talk(V.zoo.done, 4000);
        await sleep(300);
        if (alive) Levels.finish({ stars: 2 });
      }

      App.setRounds(L.rounds, 0);
      App.setRepeat(() => { if (cur) { if (flip) Sound.say([V.zooIt(cur.k), V.zoo.find]); else hear(cur.k); } });
      App.setCleanup(() => { alive = false; clearTimeout(msg.tm); });
      Adventures.talk(V.zoo.intro, 5000).then(() => { if (alive) newRound(); });
    });
  }
  return { play };
})();
