/* App shell: saved progress, screens, praise, confetti, menus. */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const rand = n => Math.floor(Math.random() * n);
const pick = arr => arr[rand(arr.length)];
const shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const reducedMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

const App = (() => {
  const KEY = 'abc123-shapes-v1';
  const state = { stars: 0, done: {}, lvl: {}, level: 0, music: true, sfx: true, voice: true, name: '' };
  try { Object.assign(state, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  if (!state.lvl) state.lvl = {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  /* ---------- Screens & history ---------- */
  const stack = [];
  let cleanup = null;      // called when the current game is left
  let repeatFn = null;     // "hear it again" button

  function setCleanup(fn) { cleanup = fn; }
  function runCleanup() {
    Sound.say([]);
    $$('.done-overlay').forEach(o => o.remove());
    if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
    repeatFn = null;
  }

  function activate(id) {
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + id));
  }
  function show(id, setup) {
    if (stack[stack.length - 1] === 'play') runCleanup();
    stack.push(id);
    history.pushState({ depth: stack.length }, '');
    if (setup) setup();
    activate(id);
    updateStars();
  }
  // Replace the current play screen with a new game (no extra history entry).
  function replacePlay(setup) {
    runCleanup();
    setup();
    activate('play');
  }
  function back() { history.back(); }
  window.addEventListener('popstate', () => {
    if (stack.length <= 2) {          // never go back past home
      history.pushState({ depth: stack.length }, '');
      if (stack[stack.length - 1] !== 'home') { stack.length = 1; stack.push('home'); activate('home'); }
      return;
    }
    if (stack[stack.length - 1] === 'play') runCleanup();
    stack.pop();
    Sound.play('whoosh');
    const id = stack[stack.length - 1];
    if (id === 'picker' && Picker.refresh) Picker.refresh();
    if (id === 'world' && lastWorld) renderWorld(lastWorld);
    if (id === 'prizes') renderPrizes();
    activate(id);
    updateStars();
  });

  /* ---------- Stars ---------- */
  function updateStars() { $$('.js-stars').forEach(el => el.textContent = state.stars); }
  function addStars(n = 1) {
    state.stars += n; save(); updateStars();
    $$('.star-count').forEach(el => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); });
  }
  function markDone(key) { if (!state.done[key]) { state.done[key] = 1; save(); return true; } return false; }

  /* ---------- Praise ---------- */
  let praiseTimer = null;
  function popup(text, ms = 1600) {
    const p = $('#praise');
    $('.js-praise-text', p).textContent = text;
    p.classList.add('show');
    clearTimeout(praiseTimer);
    praiseTimer = setTimeout(() => p.classList.remove('show'), ms);
  }
  function hidePopup() { clearTimeout(praiseTimer); $('#praise').classList.remove('show'); }
  function praise(text, then) {
    text = text || pick(PRAISE);
    popup(text);
    Sound.say(text, then);
  }
  function tryAgain() {
    const t = pick(TRY_AGAIN);
    popup(t, 1300);
    Sound.say(t);
  }

  /* ---------- Confetti ---------- */
  const cv = $('#confetti'), cx = cv.getContext('2d');
  let parts = [], raf = 0;
  const COLORS = ['#F5455C', '#FFC93C', '#2BA44C', '#3B8BF5', '#8B5CF6', '#FF6FAE', '#FF9F43'];
  function confetti(x, y, count = 60) {
    if (reducedMotion()) count = Math.round(count / 4);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(innerWidth * dpr) || cv.height !== Math.round(innerHeight * dpr)) {
      cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
    }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (x == null) { x = innerWidth / 2; y = innerHeight / 2; }
    for (let i = 0; i < count && parts.length < 400; i++) {
      const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 9;
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 6, r: 5 + Math.random() * 7,
        c: pick(COLORS), rot: Math.random() * 6, vr: Math.random() * .3 - .15, star: Math.random() < .3, life: 90 + rand(40) });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    cx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life-- > 0 && p.y < innerHeight + 30);
    for (const p of parts) {
      p.vy += .32; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillStyle = p.c;
      cx.globalAlpha = Math.min(1, p.life / 30);
      if (p.star) { cx.font = `${p.r * 3}px sans-serif`; cx.fillText('★', -p.r, p.r); }
      else cx.fillRect(-p.r / 2, -p.r / 3, p.r, p.r * .66);
      cx.restore();
    }
    raf = parts.length ? requestAnimationFrame(tick) : 0;
    if (!raf) cx.clearRect(0, 0, innerWidth, innerHeight);
  }
  function confettiAt(el, count) {
    const r = el.getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top + r.height / 2, count);
  }

  /* ---------- Play screen helpers ---------- */
  const body = () => $('.js-play-body');
  function setTitle(t) { $('.js-play-title').textContent = t; }
  function setRounds(total, done) {
    $('.js-round-dots').innerHTML = total ? Array.from({ length: total }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('') : '';
  }
  function setRepeat(fn) { repeatFn = fn; }

  const ICON = UI_ICONS;

  // "You did it!" card over the whole play screen.
  function finish({ stars = 1, text, speak, onAgain, onNext, nextHTML, nextLabel = 'Next', homeLabel = 'Games' } = {}) {
    text = text || pick(PRAISE);
    addStars(stars);
    hidePopup();
    Sound.play('win');
    confetti(null, null, 140);
    setTimeout(() => confetti(innerWidth * .2, innerHeight * .3, 60), 300);
    setTimeout(() => confetti(innerWidth * .8, innerHeight * .3, 60), 550);
    const ov = document.createElement('div');
    ov.className = 'done-overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', text);
    ov.innerHTML = `
      <div class="done-card">
        <div class="owl-holder">${owlSVG()}</div>
        <div class="done-stars" aria-hidden="true"><span>${STAR_SVG}</span><span>${STAR_SVG}</span><span>${STAR_SVG}</span></div>
        <h3>${text}</h3>
        <div class="nav-row">
          <div class="nav-item"><button class="round-btn orange" data-k="home" aria-label="${homeLabel}">${ICON.home}</button><span>${homeLabel}</span></div>
          ${onAgain ? `<div class="nav-item"><button class="round-btn" data-k="again" aria-label="Play again">${ICON.again}</button><span>Again</span></div>` : ''}
          ${onNext ? `<div class="nav-item"><button class="round-btn green" data-k="next" aria-label="${nextLabel}">${nextHTML || ICON.next}</button><span>${nextLabel}</span></div>` : ''}
        </div>
      </div>`;
    $('#screen-play').appendChild(ov);
    const first = $('[data-k="next"]', ov) || $('[data-k="again"]', ov) || $('[data-k="home"]', ov);
    if (first) first.focus({ preventScroll: true });
    Sound.say([text].concat(speak || []));
    ov.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      Sound.play('tap');
      if (b.dataset.k === 'home') back();
      else if (b.dataset.k === 'again') replacePlay(onAgain);
      else if (b.dataset.k === 'next') replacePlay(onNext);
    });
  }

  /* ---------- Worlds ---------- */
  const WORLDS = {
    letters: { title: 'Letters', color: '#E23A52', edge: '#B8243B', soft: '#FFE8EB', games: [
      { label: 'Trace ABC', icon: 'traceLetters', run: () => Picker.open('letters') },
      { label: 'Big & Small', icon: 'bigSmall', lv: 'letterMatch', run: d => Games.letterMatch(d) },
      { label: 'Find It!', icon: 'findIt', lv: 'findLetter', run: d => Games.findLetter(d) },
      { label: "What's Missing?", icon: 'missing', lv: 'missingLetter', run: d => Games.missingLetter(d) },
      { label: 'First Sounds', icon: 'firstSounds', lv: 'firstSounds', run: d => Games.firstSounds(d) },
      { label: 'Spell It', icon: 'spell', lv: 'spell', run: d => Adventures.spell(d) },
    ]},
    numbers: { title: 'Numbers', color: '#7C4DEB', edge: '#5B2FC4', soft: '#EFE8FF', games: [
      { label: 'Trace 123', icon: 'traceNumbers', run: () => Picker.open('numbers') },
      { label: 'Count It!', icon: 'count', lv: 'count', run: d => Games.count(d) },
      { label: 'Dot Match', icon: 'dotMatch', lv: 'numberMatch', run: d => Games.numberMatch(d) },
      { label: 'Add It Up', icon: 'addUp', lv: 'addUp', run: d => Games.addUp(d) },
    ]},
    shapes: { title: 'Shapes', color: '#2F7BEA', edge: '#1F5BB8', soft: '#E4EFFF', games: [
      { label: 'Trace Shapes', icon: 'traceShapes', run: () => Picker.open('shapes') },
      { label: 'Find the Shape', icon: 'findShape', lv: 'findShape', run: d => Games.findShape(d) },
      { label: 'Odd One Out', icon: 'oddOneOut', lv: 'oddOneOut', run: d => Games.oddOneOut(d) },
      { label: "What's Next?", icon: 'whatsNext', lv: 'whatsNext', run: d => Games.whatsNext(d) },
    ]},
    adventures: { title: 'Adventures', color: '#129488', edge: '#0B6E65', soft: '#DDF6F2', games: [
      { label: 'Race Car Rally', icon: 'raceCar', lv: 'race', run: d => Adventures.race(d) },
      { label: 'Dig & Build', icon: 'digger', lv: 'dig', run: d => Adventures.dig(d) },
      { label: 'Blast Off!', icon: 'rocket', lv: 'rocket', run: d => Adventures.rocket(d) },
      { label: 'Color Sort', icon: 'colorSort', lv: 'sort', run: d => Adventures.sort(d) },
      { label: 'Count Jar', icon: 'jar', lv: 'jar', run: d => Adventures.jar(d) },
      { label: 'Volcano Lab', icon: 'volcano', lv: 'volcano', run: d => Adventures.volcano(d) },
      { label: 'Little Doctor', icon: 'doctor', lv: 'doc', run: d => Adventures.doctor(d) },
      { label: 'Firefighter', icon: 'fireTruck', lv: 'fire', run: d => Adventures.fire(d) },
      { label: 'Garbage Truck', icon: 'garbage', lv: 'trash', run: d => Adventures.trash(d) },
      { label: 'Zoo Sounds', icon: 'zoo', lv: 'zoo', run: d => Adventures.zoo(d) },
    ]},
    art: { title: 'Draw & Play', color: '#E2700F', edge: '#B35706', soft: '#FFEEDC', games: [
      { label: 'Draw Step by Step', icon: 'drawSteps', run: () => Picker.open('drawings') },
      { label: 'Color Pages', icon: 'colorPages', run: () => Picker.open('color') },
      { label: 'Free Draw', icon: 'freeDraw', run: () => Draw.open(null) },
      { label: 'Maze Fun', icon: 'maze', lv: 'maze', run: d => Games.maze(d) },
    ]},
  };

  const LOCK_SVG = '<svg viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="11" rx="3" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  /* ---------- TiniLearners Club access ----------
     The website sets window.TL_ACCESS to 'full' for Club members and 'demo' for
     everyone else. In the demo, the first game in each world is free. */
  const ACCESS = window.TL_ACCESS === 'full' ? 'full' : 'demo';
  const isLocked = i => ACCESS !== 'full' && i > 0;
  function showLock() {
    let m = $('#modal-lock');
    if (!m) {
      m = document.createElement('div');
      m.className = 'modal'; m.id = 'modal-lock';
      m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'lock-title');
      m.innerHTML = `<div class="modal-card lock-card">
        <div class="owl-holder tiny lock-owl">${owlSVG()}</div>
        <h2 id="lock-title">This game is for Club members</h2>
        <p class="set-note">Grown-ups: the TiniLearners Club unlocks all 28 games, plus every printable book.</p>
        <a class="btn-big" href="${window.TL_UNLOCK_URL || '/games/abc-123-shapes'}" target="_top">Grown-ups: unlock</a>
        <a class="btn-big blue" href="/play/login" target="_top">I'm a member: log in</a>
        <button class="lock-close js-close-lock">Back to the free games</button>
      </div>`;
      document.body.appendChild(m);
      $('.js-close-lock', m).addEventListener('click', () => { Sound.play('tap'); m.hidden = true; });
      m.addEventListener('click', e => { if (e.target === m) m.hidden = true; });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !m.hidden) m.hidden = true; });
    }
    m.hidden = false;
    $('.btn-big', m).focus({ preventScroll: true });
  }

  let lastWorld = null;
  function openWorld(key) {
    Sound.say(V.worlds[key]);
    show('world', () => renderWorld(key));
  }
  function renderWorld(key) {
    lastWorld = key;
    const w = WORLDS[key];
    {
      $('.js-world-title').textContent = w.title;
      const grid = $('.js-game-grid');
      grid.innerHTML = '';
      grid.style.setProperty('--tile', w.color);
      grid.style.setProperty('--tile-d', w.edge);
      grid.style.setProperty('--tile-soft', w.soft);
      grid.dataset.count = w.games.length;
      w.games.forEach((g, i) => {
        const b = document.createElement('button');
        const locked = isLocked(i);
        b.className = 'game-tile' + (locked ? ' locked' : '');
        const beat = g.lv ? (state.lvl[g.lv] || 0) : 0;
        b.innerHTML = `<span class="gt-icon">${GAME_ICONS[g.icon]}</span><span class="gt-label">${g.label}</span>`
          + (locked ? `<span class="gt-lock" aria-hidden="true">${LOCK_SVG}</span>` : '')
          + (g.lv && !locked ? `<span class="gt-levels" aria-label="${beat} of 3 levels done">${[0, 1, 2].map(i => `<i class="${i < beat ? 'on' : ''}"></i>`).join('')}</span>` : '');
        if (locked) b.setAttribute('aria-label', `${g.label}, locked. For Club members.`);
        b.addEventListener('click', () => {
          Sound.play('tap');
          if (locked) return showLock();
          if (g.lv) Levels.open(g.lv, g.label, g.run); else g.run();
        });
        grid.appendChild(b);
      });
    }
  }

  // Open the play screen for a game.
  function play(title, setup) {
    $('.js-lvl').hidden = true;
    if (stack[stack.length - 1] === 'play') replacePlay(() => { setTitle(title); setRounds(0); setup(); });
    else show('play', () => { setTitle(title); setRounds(0); body().innerHTML = ''; setup(); });
  }

  /* ---------- Prizes ---------- */
  function renderPrizes() {
    const el = $('.js-prizes-body');
    const d = state.done;
    const section = (title, items) => {
      const got = items.filter(i => i.got).length;
      return `<section class="sb-section"><h4>${title} <small>${got} / ${items.length}</small></h4>
        <div class="stickers">${items.map(i => `<div class="sticker ${i.got ? 'got' : ''}" role="img" aria-label="${i.label}${i.got ? '' : ' (not yet)'}">${i.html}</div>`).join('')}</div></section>`;
    };
    const groups = [
      ['Letters', LETTERS.map(x => ({ got: d['L' + x.l], label: `Letter ${x.l}`, html: `${picHTML(x.word, x.pic)}<b>${x.l}</b>` }))],
      ['Numbers', NUMBERS.slice(1).map(x => ({ got: d['N' + x.n], label: `Number ${x.n}`, html: `${x.n}` }))],
      ['Shapes', SHAPES.map(s => ({ got: d['S' + s.id], label: s.name, html: shapeSVG(s) }))],
      ['Drawings', DRAWINGS.map(dr => ({ got: d['D' + dr.id], label: dr.name, html: dr.pic }))],
      ['Adventures', [['race', '🏆', 'Race trophy'], ['dig', '🏠', 'House'], ['rocket', '🚀', 'Moon rocket'], ['sort', '🎨', 'Color sorter'], ['jar', '🍪', 'Cookie jar'], ['volcano', '🌋', 'Volcano'], ['doc', '🩺', 'Doctor kit'], ['fire', '🚒', 'Fire helmet'], ['trash', '🚛', 'Clean street'], ['zoo', '🦁', 'Zoo keeper'], ['spell', '🔤', 'Spelling bee']].map(([k, pic, label]) => ({ got: d['A' + k], label, html: pic }))],
    ];
    const all = groups.flatMap(g => g[1]);
    const today = new Date().toLocaleDateString();
    el.innerHTML = `
      <div class="card sticker-book">
        <div class="sb-head"><h3>My Stickers</h3><span class="sb-total">${all.filter(i => i.got).length} / ${all.length}</span></div>
        ${groups.map(g => section(g[0], g[1])).join('')}
      </div>
      <div class="card cert">
        <h3><span>${STAR_SVG}</span>Super Star!<span>${STAR_SVG}</span></h3>
        <p>This certificate goes to</p>
        <div class="cert-name">${escapeHTML(state.name) || '&nbsp;'}</div>
        <p>for learning letters, numbers and shapes<br>and drawing like a pro!</p>
        <p class="cert-meta"><b>${state.stars}</b> stars &nbsp;·&nbsp; ${today}</p>
      </div>
      <button class="btn-big blue js-print">${UI_ICONS.print}Print</button>`;
    $('.js-print', el).addEventListener('click', () => window.print());
  }
  function escapeHTML(s) { return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }

  /* ---------- Settings ---------- */
  let settingsOpener = null;
  function syncLevel() {
    $$('#modal-settings .js-level button').forEach(b => {
      const on = +b.dataset.level === state.level;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on);
    });
  }
  function openSettings() {
    const m = $('#modal-settings');
    syncLevel();
    $('.js-set-music', m).checked = state.music;
    $('.js-set-sfx', m).checked = state.sfx;
    $('.js-set-voice', m).checked = state.voice;
    $('.js-set-name', m).value = state.name;
    settingsOpener = document.activeElement;
    m.hidden = false;
    $('.js-level button.on', m).focus({ preventScroll: true });
  }
  function closeSettings() {
    $('#modal-settings').hidden = true;
    if (settingsOpener && settingsOpener.focus) settingsOpener.focus({ preventScroll: true });
  }
  function bindSettings() {
    const m = $('#modal-settings');
    $('.js-level', m).addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      state.level = +b.dataset.level; save();
      syncLevel();
    });
    $('.js-set-music', m).addEventListener('change', e => { state.music = e.target.checked; Sound.set('music', state.music); syncMusicBtn(); save(); });
    $('.js-set-sfx', m).addEventListener('change', e => { state.sfx = e.target.checked; Sound.set('sfx', state.sfx); save(); });
    $('.js-set-voice', m).addEventListener('change', e => { state.voice = e.target.checked; Sound.set('voice', state.voice); save(); });
    $('.js-set-name', m).addEventListener('input', e => {
      state.name = e.target.value.slice(0, 20); save();
      $('.js-hello').textContent = state.name ? `Hi ${state.name}!` : "Let's play!";
    });
    $('.js-close-settings', m).addEventListener('click', () => { Sound.play('tap'); closeSettings(); });
    m.addEventListener('click', e => { if (e.target === m) closeSettings(); });
    m.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); closeSettings(); }
      if (e.key === 'Tab') {          // keep focus inside the dialog
        const f = $$('button, input', m).filter(x => !x.disabled);
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  }
  function syncMusicBtn() { $$('[data-action="music"]').forEach(b => b.setAttribute('aria-pressed', state.music)); }

  /* ---------- Boot ---------- */
  function boot() {
    $$('[data-owl]').forEach(h => h.innerHTML = owlSVG());
    $$('[data-icon]').forEach(el => el.innerHTML = UI_ICONS[el.dataset.icon] || '');
    $$('[data-star]').forEach(el => el.innerHTML = STAR_SVG);
    $('[data-art="shapes"]').innerHTML = SHAPES_TILE_SVG;
    $('[data-art="palette"]').innerHTML = PALETTE_SVG;
    $('[data-art="adventure"]').innerHTML = ADVENTURE_TILE_SVG;
    Sound.set('music', false); // start after first tap
    Sound.opts.sfx = state.sfx; Sound.opts.voice = state.voice;
    history.replaceState({ depth: 0 }, '');
    stack.push('splash');
    updateStars(); syncMusicBtn(); bindSettings();

    // Phones pause audio when the app goes to the background; any tap wakes it again.
    document.addEventListener('pointerdown', () => { if (stack.length > 1) Sound.init(); }, { capture: true, passive: true });
    $('#btn-start').addEventListener('click', () => {
      Sound.init();
      Sound.set('music', state.music);
      Sound.play('correct');
      $('.js-hello').textContent = state.name ? `Hi ${state.name}!` : "Let's play!";
      Sound.say(V.hello);
      Sound.preload([...PRAISE, ...TRY_AGAIN, ...Object.values(V.worlds)]);
      show('home');
    });

    document.addEventListener('click', e => {
      const a = e.target.closest('[data-action]');
      if (a) {
        const k = a.dataset.action;
        Sound.play('tap');
        if (k === 'back') back();
        else if (k === 'settings') openSettings();
        else if (k === 'music') { state.music = !state.music; Sound.set('music', state.music); syncMusicBtn(); save(); }
        else if (k === 'repeat') { if (repeatFn) repeatFn(); }
        else if (k === 'prizes') { if (stack[stack.length - 1] !== 'prizes') show('prizes', renderPrizes); }
        return;
      }
      const w = e.target.closest('[data-world]');
      if (w) { Sound.play('tap'); openWorld(w.dataset.world); }
    });

    // Owl on home says hello when tapped.
    $('[data-owl="home"]').addEventListener('click', () => { Sound.play('sparkle'); praise(pick(OWL_HELLO)); });

    // Resume audio after the app returns from background.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) Sound.stopMusic();
      else if (state.music && stack.length > 1) { Sound.init(); Sound.startMusic(); }
    });
  }

  return { state, save, show, back, play, replacePlay, setCleanup, setTitle, setRounds, setRepeat,
    addStars, markDone, praise, tryAgain, popup, confetti, confettiAt, finish, body, ICON, boot,
    level: () => state.level };
})();

/* ---------- Levels: easy / medium / hard for each game ---------- */
const Levels = (() => {
  const NAMES = ['Easy', 'Medium', 'Hard'];
  let cur = null;    // { id, title, run, d }
  const beaten = id => App.state.lvl[id] || 0;                       // how many levels are done (0-3)
  const open1 = id => Math.max([1, 2, 3][App.level()], Math.min(3, beaten(id) + 1));   // levels open to play

  function open(id, title, run) {
    cur = { id, title, run, d: 0 };
    close();
    const sheet = document.createElement('div');
    sheet.className = 'level-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-label', `${title}: pick a level`);
    const openN = open1(id), done = beaten(id);
    sheet.innerHTML = `
      <div class="level-card">
        <button class="level-close" aria-label="Close">${UI_ICONS.back}</button>
        <h3>${title}</h3>
        <div class="level-row">
          ${NAMES.map((n, i) => {
            const locked = i >= openN;
            return `<button class="level-btn l${i}" data-d="${i}" ${locked ? 'disabled aria-disabled="true"' : ''} aria-label="Level ${i + 1}, ${n}${locked ? ', locked' : ''}${i < done ? ', done' : ''}">
              <span class="lb-num">${locked ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z" fill="currentColor"/></svg>' : i + 1}</span>
              <span class="lb-name">${n}</span>
              <span class="lb-star">${i < done ? STAR_SVG : ''}</span>
            </button>`;
          }).join('')}
        </div>
      </div>`;
    document.body.appendChild(sheet);
    Sound.say(V.pickLevel);
    sheet.addEventListener('click', e => {
      const b = e.target.closest('.level-btn');
      if (b && !b.disabled) { start(+b.dataset.d); return; }
      if (e.target === sheet || e.target.closest('.level-close')) { Sound.play('tap'); close(); }
    });
    sheet.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    const first = $(`.level-btn[data-d="${Math.min(done, openN - 1)}"]`, sheet);
    if (first) first.focus({ preventScroll: true });
  }
  function close() { $$('.level-sheet').forEach(x => x.remove()); }

  function start(d) {
    Sound.play('tap');
    close();
    cur.d = d;
    cur.run(d);
    const pill = $('.js-lvl');
    pill.textContent = `Level ${d + 1}`;
    pill.className = `lvl-pill js-lvl l${d}`;
    pill.hidden = false;
  }

  // Called by a leveled game when the child wins.
  function finish(opts = {}) {
    if (!cur) { App.finish(opts); return; }
    const { id, d } = cur;
    if (beaten(id) < d + 1) { App.state.lvl[id] = d + 1; App.save(); }
    const more = d < 2;
    App.finish({
      stars: opts.stars || 1,
      text: 'You did it!',
      speak: [].concat(opts.speak || [], V.levelDone[d]),
      homeLabel: 'New game',
      onAgain: () => start(d),
      onNext: more ? () => start(d + 1) : null,
      nextLabel: more ? `Level ${d + 2}` : 'Next',
      nextHTML: more ? `<span class="lvl-next">${d + 2}</span>` : null,
    });
  }
  return { open, finish, close };
})();

/* ---------- Picker: grid of letters / numbers / shapes / drawings ---------- */
const Picker = (() => {
  let kind = null;
  // Strong colors only: each passes 3:1 on white at this size.
  const LCOLORS = ['#E23A52', '#E2700F', '#2BA44C', '#129488', '#2F7BEA', '#7C4DEB', '#E0458C'];
  function open(k) {
    kind = k;
    Sound.say(V.pick[k]);
    App.show('picker', () => { $('.js-picker-title').textContent = V.pick[k]; render(); });
  }
  function render() {
    const g = $('.js-picker-grid');
    const done = App.state.done;
    const tile = (cls, attrs, inner, label) => `<button class="pick-tile ${cls}" ${attrs} aria-label="${label}">${inner}</button>`;
    let html = '';
    if (kind === 'letters') html = LETTERS.map((x, i) => tile(done['L' + x.l] ? 'done' : '', `style="--c:${LCOLORS[i % LCOLORS.length]}" data-i="${i}"`, `${x.l}${x.l.toLowerCase()}`, `Letter ${x.l}`)).join('');
    if (kind === 'numbers') html = NUMBERS.slice(1).map((x, i) => tile(done['N' + x.n] ? 'done' : '', `style="--c:${LCOLORS[i % LCOLORS.length]}" data-i="${x.n}"`, `${x.n}`, `Number ${x.n}`)).join('');
    if (kind === 'shapes') html = SHAPES.map((s, i) => tile(done['S' + s.id] ? 'done' : '', `data-i="${i}"`, `${shapeSVG(s)}<small>${s.name}</small>`, s.name)).join('');
    if (kind === 'drawings') html = DRAWINGS.map((d, i) => tile(done['D' + d.id] ? 'done' : '', `data-i="${i}"`, `<span class="pt-pic">${d.pic}</span><small>${d.name}</small>`, `Draw a ${d.name}`)).join('');
    if (kind === 'color') html = DRAWINGS.map((d, i) => tile('', `data-i="d${i}"`, `<span class="pt-pic">${d.pic}</span><small>${d.name}</small>`, `Color the ${d.name}`)).join('')
      + SHAPES.map((s, i) => tile('', `data-i="s${i}"`, `${shapeSVG(s, { outline: true, color: INK })}<small>${s.name}</small>`, `Color the ${s.name}`)).join('');
    g.innerHTML = html;
  }
  function refresh() { if (kind) render(); }
  $('.js-picker-grid').addEventListener('click', e => {
    const b = e.target.closest('.pick-tile'); if (!b) return;
    Sound.play('tap');
    const i = b.dataset.i;
    if (kind === 'letters') Trace.letter(+i);
    if (kind === 'numbers') Trace.number(+i);
    if (kind === 'shapes') Trace.shape(+i);
    if (kind === 'drawings') Trace.drawing(+i);
    if (kind === 'color') Draw.open(i[0] === 'd' ? { drawing: DRAWINGS[+i.slice(1)] } : { shape: SHAPES[+i.slice(1)] });
  });
  return { open, refresh };
})();

document.addEventListener('DOMContentLoaded', () => App.boot());
