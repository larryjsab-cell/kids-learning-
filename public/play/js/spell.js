/* Spell It: hear a word, then tap or drag the letters into the boxes in order. */
const SpellGame = (() => {
  // Easy / medium / hard: words, see-through letters in the boxes, one extra letter that does not belong.
  const LEVELS = [
    { rounds: 4, guide: true, extra: 0 },
    { rounds: 5, guide: false, extra: 0 },
    { rounds: 6, guide: false, extra: 1 },
  ];
  const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const TILE_COLORS = ['#F5455C', '#3B8BF5', '#2BA44C', '#9B5DE5', '#FF8A1F', '#12A4A0'];

  function play(level) {
    const L = LEVELS[level];
    const words = shuffle(SPELL_WORDS[level]).slice(0, L.rounds);
    App.play('Spell It', () => {
      const body = App.body();
      body.innerHTML = `<div class="race kit kit-spell"><div class="sp-wrap">
          <button class="sp-card" aria-label="Hear the word again"><span class="sp-pic"></span><span class="sp-ear">${SPEAKER}</span></button>
          <div class="sp-slots" aria-live="polite"></div>
          <div class="sp-tiles" role="group" aria-label="Letters"></div>
        </div><div class="race-msg" aria-live="polite"></div></div>`;
      const root = $('.kit', body), card = $('.sp-card', root), slotsEl = $('.sp-slots', root), tilesEl = $('.sp-tiles', root), msgEl = $('.race-msg', root);
      let alive = true, round = 0, word = '', filled = 0, misses = 0, busy = true;

      function msg(text, ms = 1500) {
        msgEl.textContent = text;
        msgEl.className = 'race-msg show';
        clearTimeout(msg.tm);
        msg.tm = setTimeout(() => msgEl.classList.remove('show'), ms);
      }
      const say = () => Sound.say(V.spellAsk(word));
      card.addEventListener('click', () => { if (!alive || !word) return; card.classList.remove('hop'); void card.offsetWidth; card.classList.add('hop'); say(); });

      function newRound() {
        const [w, pic] = words[round];
        word = w; filled = 0; misses = 0; busy = true;
        App.setRounds(words.length, round);
        $('.sp-pic', card).textContent = pic;
        slotsEl.innerHTML = [...w].map(ch => `<span class="sp-slot">${L.guide ? `<i>${ch}</i>` : ''}</span>`).join('');
        slotsEl.style.setProperty('--n', w.length);
        let letters = [...w];
        if (L.extra) { const abc = 'abcdefghijklmnoprstuwy'.split('').filter(c => !w.includes(c)); letters.push(pick(abc)); }
        // scramble, but never in the right order already
        let mixed; do { mixed = shuffle(letters); } while (mixed.join('').startsWith(w) && letters.length > 1);
        tilesEl.innerHTML = '';
        mixed.forEach((ch, i) => {
          const t = document.createElement('button');
          t.className = 'sp-tile';
          t.textContent = ch;
          t.setAttribute('aria-label', `Letter ${ch.toUpperCase()}`);
          t.style.setProperty('--cc', TILE_COLORS[i % TILE_COLORS.length]);
          t.style.animationDelay = `${i * 70}ms`;
          dragTile(t);
          tilesEl.appendChild(t);
        });
        Adventures.talk(V.spellAsk(w), 3000).then(() => { if (alive) busy = false; });
      }

      // tap a letter, or drag it up to the boxes
      function dragTile(t) {
        t.addEventListener('pointerdown', e => {
          if (busy || t.classList.contains('used')) return;
          e.preventDefault();
          const id = e.pointerId, x0 = e.clientX, y0 = e.clientY;
          let moved = 0;
          try { t.setPointerCapture(id); } catch (err) {}
          t.classList.add('lift');
          const mv = ev => {
            if (ev.pointerId !== id) return;
            moved = Math.max(moved, Math.hypot(ev.clientX - x0, ev.clientY - y0));
            t.style.transform = `translate(${ev.clientX - x0}px, ${ev.clientY - y0}px) scale(1.1)`;
          };
          const up = ev => {
            if (ev.pointerId !== id) return;
            window.removeEventListener('pointermove', mv, true);
            window.removeEventListener('pointerup', up, true);
            window.removeEventListener('pointercancel', up, true);
            t.classList.remove('lift');
            const r = slotsEl.getBoundingClientRect();
            const onSlots = ev.clientY < r.bottom + 40 && ev.clientY > r.top - 60;
            t.style.transform = '';
            if (moved < 10 || onSlots) choose(t);
          };
          window.addEventListener('pointermove', mv, true);
          window.addEventListener('pointerup', up, true);
          window.addEventListener('pointercancel', up, true);
        });
        t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(t); } });
      }

      async function choose(t) {
        if (busy || !alive || t.classList.contains('used')) return;
        const need = word[filled];
        if (t.textContent !== need) {
          misses++;
          t.classList.remove('wrong'); void t.offsetWidth; t.classList.add('wrong');
          Sound.play('wrong');
          Sound.say(V.spell.again);
          if (misses >= 2) {                     // show which letter comes next
            const right = [...tilesEl.children].find(x => !x.classList.contains('used') && x.textContent === need);
            if (right) right.classList.add('hint');
          }
          return;
        }
        misses = 0;
        $$('.sp-tile.hint', tilesEl).forEach(x => x.classList.remove('hint'));
        const slot = slotsEl.children[filled++];
        // fly the tile into its box
        const a = t.getBoundingClientRect(), b = slot.getBoundingClientRect();
        t.classList.add('used');
        slot.innerHTML = `<b style="--cc:${t.style.getPropertyValue('--cc')}">${need}</b>`;
        const ghost = $('b', slot);
        ghost.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' });
        Sound.play('pop');
        Sound.say(V.letter(need.toUpperCase()));
        if (filled < word.length) return;
        busy = true;
        await sleep(500);
        if (!alive) return;
        slotsEl.classList.add('done');
        Sound.play('correct');
        App.confettiAt(slotsEl, 40);
        msg(`${word}! ${pick(PRAISE)}`, 2000);
        await Adventures.talk([V.spellWord(word), pick(PRAISE)], 3500);
        slotsEl.classList.remove('done');
        if (!alive) return;
        round++;
        App.setRounds(words.length, round);
        if (round < words.length) { newRound(); return; }
        Sound.play('win');
        App.confettiAt(root, 160);
        App.markDone('Aspell');
        await Adventures.talk(V.spell.done, 4000);
        await sleep(300);
        if (alive) Levels.finish({ stars: 2 });
      }

      App.setRounds(words.length, 0);
      App.setRepeat(() => { if (word) say(); else Sound.say(V.spell.intro); });
      App.setCleanup(() => { alive = false; clearTimeout(msg.tm); });
      Adventures.talk(V.spell.intro, 4000).then(() => { if (alive) newRound(); });
    });
  }
  return { play };
})();
