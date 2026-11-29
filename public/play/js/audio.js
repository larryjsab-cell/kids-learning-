/* Sound: synthesized effects, looping background music, and spoken voice. */
const Sound = (() => {
  let ctx = null, master = null, musicGain = null, sfxGain = null;
  const opts = { music: true, sfx: true, voice: true };

  function init() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.07; musicGain.connect(master);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.5; sfxGain.connect(master);
    loadVoices();
    loadManifest();
  }

  function tone(freq, start, dur, type = 'triangle', vol = 0.5, dest = sfxGain, slideTo) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, start);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(dest); o.start(start); o.stop(start + dur + 0.05);
  }

  const FX = {
    tap:     t => tone(520, t, 0.09, 'sine', 0.4, sfxGain, 880),
    correct: t => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.08, 0.25, 'triangle', 0.45)),
    wrong:   t => { tone(260, t, 0.18, 'sine', 0.35, sfxGain, 200); tone(200, t + 0.16, 0.25, 'sine', 0.3, sfxGain, 150); },
    sparkle: t => { for (let i = 0; i < 5; i++) tone(1200 + Math.random() * 1200, t + i * 0.04, 0.12, 'sine', 0.15); },
    win:     t => {
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, t + i * 0.11, 0.3, 'square', 0.12));
      [523, 659, 784].forEach(f => tone(f, t + 0.7, 0.9, 'triangle', 0.25));
    },
    pop:     t => tone(300 + Math.random() * 300, t, 0.07, 'sine', 0.3, sfxGain, 1200),
    whoosh:  t => tone(300, t, 0.2, 'sine', 0.15, sfxGain, 900),
    lane:    t => { tone(420, t, 0.14, 'triangle', 0.18, sfxGain, 760); noise(t, 0.12, 0.08, 2500); },
    crash:   t => { noise(t, 0.55, 0.6, 900); tone(110, t, 0.35, 'sine', 0.6, sfxGain, 45); },
    zoom:    t => { tone(160, t, 0.6, 'sawtooth', 0.1, sfxGain, 900); noise(t, 0.5, 0.15, 3200); },
    beep:    t => tone(660, t, 0.18, 'square', 0.14),
    go:      t => tone(990, t, 0.5, 'square', 0.14),
    scoop:   t => { noise(t, 0.35, 0.35, 700); tone(140, t, 0.25, 'sine', 0.3, sfxGain, 90); },
    dump:    t => { noise(t, 0.7, 0.4, 500); noise(t + 0.15, 0.5, 0.25, 1200); },
    thud:    t => { tone(150, t, 0.3, 'sine', 0.6, sfxGain, 50); noise(t, 0.25, 0.3, 600); },
    hammer:  t => { [0, 0.16, 0.32].forEach(d => { tone(900, t + d, 0.06, 'square', 0.12, sfxGain, 600); noise(t + d, 0.05, 0.2, 4000); }); },
    ding:    t => { tone(1320, t, 0.4, 'sine', 0.3); tone(1760, t + 0.06, 0.45, 'sine', 0.22); },
    boing:   t => { tone(220, t, 0.25, 'sine', 0.4, sfxGain, 520); tone(520, t + 0.22, 0.2, 'sine', 0.3, sfxGain, 260); },
    whir:    t => tone(240, t, 0.9, 'sawtooth', 0.05, sfxGain, 420),
    brush:   t => noise(t, 0.12, 0.16, 5200),
    fizz:    t => { noise(t, 1.8, 0.28, 6500); for (let i = 0; i < 14; i++) tone(500 + Math.random() * 900, t + Math.random() * 1.6, 0.06, 'sine', 0.12, sfxGain, 1500); },
    pour:    t => { noise(t, 0.9, 0.18, 1800); noise(t + 0.2, 0.6, 0.12, 900); },
    plop:    t => tone(240, t, 0.14, 'sine', 0.45, sfxGain, 110),
    gulp:    t => { tone(220, t, 0.12, 'sine', 0.4, sfxGain, 120); tone(200, t + 0.16, 0.12, 'sine', 0.35, sfxGain, 110); },
    honk:    t => { [0, 0.26].forEach(d => { tone(392, t + d, 0.2, 'square', 0.09); tone(494, t + d, 0.2, 'square', 0.09); }); },
  };
  // Filtered white noise burst (crashes, wind).
  let noiseBuf = null;
  function noise(t, dur, vol, freq) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxGain); s.start(t); s.stop(t + dur + 0.05);
  }
  // Car engine hum: on/off, pitch follows speed (0 = idle, 1 = cruising).
  let eng = null;
  function engine(on) {
    if (!ctx) return;
    if (on && !eng && opts.sfx) {
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = 9;
      f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = 0;
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(sfxGain);
      o1.start(); o2.start();
      g.gain.setTargetAtTime(0.09, ctx.currentTime, 0.3);
      eng = { o1, o2, f, g };
    } else if (!on && eng) {
      const e = eng; eng = null;
      e.g.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      setTimeout(() => { try { e.o1.stop(); e.o2.stop(); } catch (err) {} }, 700);
    }
  }
  // Rocket / cement-pour rumble: looping filtered noise.
  let rum = null;
  function rumble(on, vol = 0.35, freq = 420) {
    if (!ctx) return;
    if (on && !rum && opts.sfx) {
      noise(ctx.currentTime, 0.01, 0.0001, 100);   // makes sure the noise buffer exists
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(sfxGain); s.start();
      g.gain.setTargetAtTime(vol, ctx.currentTime, 0.08);
      rum = { s, g };
    } else if (!on && rum) {
      const r = rum; rum = null;
      r.g.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      setTimeout(() => { try { r.s.stop(); } catch (err) {} }, 600);
    }
  }
  function engineSpeed(v) {
    if (!eng) return;
    const f = 46 + v * 52, now = ctx.currentTime;
    eng.o1.frequency.setTargetAtTime(f, now, 0.2);
    eng.o2.frequency.setTargetAtTime(f / 2, now, 0.2);
    eng.f.frequency.setTargetAtTime(300 + v * 520, now, 0.2);
  }
  function play(name) {
    if (!ctx || !opts.sfx || !FX[name]) return;
    FX[name](ctx.currentTime + 0.01);
  }
  // Rising "pling" while tracing: p from 0 to 1.
  function progress(p) {
    if (!ctx || !opts.sfx) return;
    tone(440 * Math.pow(2, p * 1.5), ctx.currentTime + 0.01, 0.12, 'sine', 0.25);
  }

  /* ---- Background music: gentle looping pentatonic tune ---- */
  const MEL = [
    [72, 1], [76, 1], [79, 1], [76, 1], [77, 1], [76, 1], [74, 2],
    [72, 1], [74, 1], [76, 1], [79, 1], [76, 2], [72, 2],
    [69, 1], [72, 1], [74, 1], [76, 1], [74, 1], [72, 1], [69, 2],
    [67, 1], [69, 1], [72, 1], [74, 1], [72, 4],
  ];
  const BASS = [48, 53, 45, 43];
  const BEAT = 0.3;
  let musicTimer = null, nextTime = 0, idx = 0, bar = 0, beatsInBar = 0;
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);

  function schedule() {
    while (nextTime < ctx.currentTime + 0.3) {
      const [note, len] = MEL[idx];
      tone(midi(note), nextTime, len * BEAT * 0.9, 'triangle', 0.5, musicGain);
      if (beatsInBar === 0) tone(midi(BASS[bar % 4]), nextTime, BEAT * 3.6, 'sine', 0.7, musicGain);
      beatsInBar += len;
      if (beatsInBar >= 8) { beatsInBar = 0; bar++; }
      nextTime += len * BEAT;
      idx = (idx + 1) % MEL.length;
    }
  }
  function startMusic() {
    if (!ctx || !opts.music || musicTimer) return;
    nextTime = ctx.currentTime + 0.1;
    musicTimer = setInterval(schedule, 60);
  }
  function stopMusic() { clearInterval(musicTimer); musicTimer = null; }
  function duck(on) {
    if (!musicGain) return;
    musicGain.gain.setTargetAtTime(on ? 0.025 : 0.07, ctx.currentTime, 0.1);
  }

  /* ---- Voice: ElevenLabs clips from assets/voice/, else device speech ---- */
  // assets/voice/manifest.json lists the clips that exist (tools/elevenlabs.mjs writes it).
  let clipNames = null, voiceVer = 0;
  const clips = new Map();       // slug -> Promise<AudioBuffer|null>
  const known = new Set(allVoiceLines().map(voiceSlug));
  let sayId = 0, curSrc = null, voiceGain = null;

  function loadManifest() {
    if (clipNames) return clipNames;
    clipNames = fetch('assets/voice/manifest.json', { cache: 'no-cache' })
      .then(r => r.ok ? r.json() : [])
      .then(m => { voiceVer = m.v || 0; return new Set(Array.isArray(m) ? m : m.clips); })
      .catch(() => new Set());
    return clipNames;
  }
  function loadClip(text) {
    const k = voiceSlug(text);
    if (!ctx) return Promise.resolve(null);
    if (!clips.has(k)) {
      clips.set(k, loadManifest().then(names => {
        // A stale cached list may not know newer clips yet, so try the file anyway.
        return fetch(names.has(k) ? `assets/voice/${k}.mp3?v=${voiceVer}` : `assets/voice/${k}.mp3?v=${Date.now()}`)
          .then(r => r.ok ? r.arrayBuffer() : null)
          .then(buf => buf && new Promise((res, rej) => ctx.decodeAudioData(buf, res, rej)))
          .catch(() => null);
      }));
    }
    return clips.get(k);
  }
  // Fetch clips early so they play with no delay.
  function preload(texts) { [].concat(texts).forEach(t => t && loadClip(t)); }

  function playBuffer(buf, id) {
    return new Promise(res => {
      if (id !== sayId) return res();
      if (!voiceGain) { voiceGain = ctx.createGain(); voiceGain.gain.value = 1; voiceGain.connect(master); }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(voiceGain);
      src.onended = res;
      curSrc = src;
      src.start();
    });
  }

  let voice = null;
  function loadVoices() {
    if (!('speechSynthesis' in window)) return;
    const pick = () => {
      const vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
      const pref = ['Natural', 'Samantha', 'Google US English', 'Aria', 'Jenny', 'Zira', 'Karen', 'Moira'];
      voice = pref.map(p => vs.find(v => v.name.includes(p))).find(Boolean) || vs[0] || null;
    };
    pick();
    speechSynthesis.onvoiceschanged = pick;
  }
  function speakDevice(text, id) {
    return new Promise(res => {
      if (id !== sayId || !('speechSynthesis' in window)) return res();
      const u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.rate = 0.9; u.pitch = 1.2;
      const t = setTimeout(res, 1500 + text.length * 110); // some browsers never fire onend
      u.onend = u.onerror = () => { clearTimeout(t); res(); };
      speechSynthesis.speak(u);
    });
  }

  /* ---- Recorded sound effects in assets/sfx/ (animal sounds, siren, hose...) ---- */
  const sfxBufs = new Map();
  function loadSfx(name) {
    if (!ctx) return Promise.resolve(null);
    if (!sfxBufs.has(name)) {
      sfxBufs.set(name, fetch(`assets/sfx/${name}.mp3`).then(r => r.ok ? r.arrayBuffer() : null)
        .then(buf => buf && new Promise((res, rej) => ctx.decodeAudioData(buf, res, rej))).catch(() => null));
    }
    return sfxBufs.get(name);
  }
  // Play a recorded sound once; resolves when it ends. vol 0..1.
  async function sfx(name, vol = 1) {
    if (!ctx || !opts.sfx) return;
    const buf = await loadSfx(name);
    if (!buf) return;
    return new Promise(res => {
      const s = ctx.createBufferSource(), g = ctx.createGain();
      g.gain.value = vol * 1.6;
      s.buffer = buf; s.connect(g); g.connect(sfxGain); s.onended = res; s.start();
    });
  }
  // Keep a recorded sound looping (hose water) until turned off.
  const loops = {};
  async function sfxLoop(name, on, vol = .8) {
    if (!on) { const l = loops[name]; if (l) { delete loops[name]; if (l.g) { l.g.gain.setTargetAtTime(0, ctx.currentTime, .08); setTimeout(() => { try { l.s.stop(); } catch (e) {} }, 400); } } return; }
    if (!ctx || !opts.sfx || loops[name]) return;
    loops[name] = { pending: true };
    const buf = await loadSfx(name);
    if (!buf || !loops[name] || !loops[name].pending) { delete loops[name]; return; }
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buf; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(sfxGain); s.start();
    g.gain.setTargetAtTime(vol * 1.6, ctx.currentTime, .06);
    loops[name] = { s, g };
  }
  const preloadSfx = names => names.forEach(loadSfx);

  function stopVoice() {
    sayId++;
    if (curSrc) { try { curSrc.stop(); } catch (e) {} curSrc = null; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  // Say one line or a list of lines in order. A new call stops the old one.
  async function say(parts, onEnd) {
    stopVoice();
    const id = sayId;
    parts = [].concat(parts).filter(Boolean);
    if (!opts.voice || !parts.length) { onEnd && onEnd(); return; }
    parts.forEach(p => { if (!known.has(voiceSlug(p))) console.warn('Voice line missing from allVoiceLines():', p); });
    const bufs = parts.map(loadClip);
    duck(true);
    for (let i = 0; i < parts.length; i++) {
      const buf = await bufs[i];
      if (id !== sayId) return;
      if (buf) await playBuffer(buf, id);
      else await speakDevice(parts[i], id);
      if (id !== sayId) return;
    }
    duck(false);
    onEnd && onEnd();
  }

  function set(key, val) {
    opts[key] = val;
    if (key === 'music') val ? startMusic() : stopMusic();
    if (key === 'voice' && !val) stopVoice();
  }

  return { init, play, progress, say, preload, startMusic, stopMusic, set, opts, engine, engineSpeed, rumble, sfx, sfxLoop, preloadSfx };
})();
