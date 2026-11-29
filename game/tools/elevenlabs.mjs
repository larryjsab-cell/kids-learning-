// Makes the owl's voice clips with ElevenLabs.
//
//   node tools/elevenlabs.mjs list        Write tools/voice-script.csv (file name + text) and show the character count.
//   node tools/elevenlabs.mjs             Generate every missing clip into assets/voice/ (needs the API key).
//   node tools/elevenlabs.mjs --force     Generate all clips again.
//   node tools/elevenlabs.mjs --only great_job,awesome   Generate only these clips again.
//   node tools/elevenlabs.mjs manifest    Rebuild assets/voice/manifest.json from the MP3 files that exist.
//   node tools/elevenlabs.mjs prune       Delete clips for lines the game no longer says.
//
// Settings (environment variables):
//   ELEVENLABS_API_KEY   required to generate
//   ELEVENLABS_VOICE_ID  default f1hnyvWCBXARVQbfKs7E, the "kids game" voice (or --voice=...)
//   ELEVENLABS_MODEL     default eleven_v4 (or --model=...)
//
// Other commands: models (list model IDs), credits (show credits left), preview (show letter spellings).
// Voice settings: --stability=1 --similarity=1 (0 to 1)

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'assets', 'voice');

// Load the game's line list straight from js/data.js so the two never drift apart.
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root, 'js', 'data.js'), 'utf8') +
  '\n;globalThis.__lines = allVoiceLines(); globalThis.__slug = voiceSlug;', ctx);
const lines = ctx.__lines.map(text => ({ file: ctx.__slug(text), text }));

const args = process.argv.slice(2);
const cmd = args.find(a => !a.startsWith('--')) || 'generate';
const force = args.includes('--force');
const onlyArg = args.find(a => a.startsWith('--only'));
const only = onlyArg ? new Set((onlyArg.split('=')[1] || args[args.indexOf(onlyArg) + 1] || '').split(',').map(s => s.trim().replace(/\.mp3$/, ''))) : null;

function writeManifest() {
  fs.mkdirSync(outDir, { recursive: true });
  const have = new Set(fs.readdirSync(outDir).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)));
  const list = lines.map(l => l.file).filter(f => have.has(f));
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({ v: Date.now(), clips: list }));
  console.log(`manifest.json: ${list.length} of ${lines.length} clips present.`);
  const missing = lines.filter(l => !have.has(l.file));
  if (missing.length && missing.length <= 20) missing.forEach(l => console.log('  missing:', l.file + '.mp3', '-', l.text));
}

if (cmd === 'list') {
  const csv = 'file,text\n' + lines.map(l => `${l.file}.mp3,"${l.text.replace(/"/g, '""')}"`).join('\n') + '\n';
  fs.writeFileSync(path.join(root, 'tools', 'voice-script.csv'), csv);
  const chars = lines.reduce((n, l) => n + l.text.length, 0);
  console.log(`Wrote tools/voice-script.csv: ${lines.length} clips, ${chars} characters.`);
  process.exit(0);
}

if (cmd === 'manifest') { writeManifest(); process.exit(0); }

// Delete clips for lines the game no longer says.
if (cmd === 'prune') {
  const keep = new Set(lines.map(l => l.file + '.mp3'));
  const gone = fs.existsSync(outDir) ? fs.readdirSync(outDir).filter(f => f.endsWith('.mp3') && !keep.has(f)) : [];
  gone.forEach(f => { fs.unlinkSync(path.join(outDir, f)); console.log('removed', f); });
  console.log(`${gone.length} unused clips removed.`);
  writeManifest();
  process.exit(0);
}

// The key can also live in tools/elevenlabs-key.txt (one line, never committed or published).
const keyFile = path.join(root, 'tools', 'elevenlabs-key.txt');
const key = process.env.ELEVENLABS_API_KEY || (fs.existsSync(keyFile) ? fs.readFileSync(keyFile, 'utf8').trim() : '');
const voiceArg = args.find(a => a.startsWith('--voice='));
const voiceId = (voiceArg && voiceArg.split('=')[1]) || process.env.ELEVENLABS_VOICE_ID || 'f1hnyvWCBXARVQbfKs7E';
const modelArg = args.find(a => a.startsWith('--model='));
const model = (modelArg && modelArg.split('=')[1]) || process.env.ELEVENLABS_MODEL || 'eleven_v4';
const num = (name, def) => { const a = args.find(x => x.startsWith(`--${name}=`)); return a ? Number(a.split('=')[1]) : def; };
const settings = { stability: num('stability', 1), similarity_boost: num('similarity', 1) };

const api = (p, opts = {}) => fetch('https://api.elevenlabs.io' + p, { ...opts, headers: { 'xi-api-key': key, ...(opts.headers || {}) } });

if (cmd === 'models' || cmd === 'credits') {
  if (!key) { console.error('Missing API key. Put it in tools/elevenlabs-key.txt.'); process.exit(1); }
  if (cmd === 'models') {
    const r = await api('/v1/models');
    const list = await r.json();
    if (!r.ok) { console.error(JSON.stringify(list).slice(0, 300)); process.exit(1); }
    list.filter(m => m.can_do_text_to_speech).forEach(m => console.log(m.model_id.padEnd(32), m.name));
  } else {
    const r = await api('/v1/user/subscription');
    const s = await r.json();
    if (!r.ok) { console.error(JSON.stringify(s).slice(0, 300)); process.exit(1); }
    console.log(`Plan: ${s.tier}. Used ${s.character_count} of ${s.character_limit}. Left: ${s.character_limit - s.character_count}.`);
  }
  process.exit(0);
}

// How single letters are spelled for the voice. File names do not change.
const LETTER_SAY = { A: 'Ayy', B: 'Bee', C: 'See', D: 'Dee', E: 'Ee', F: 'Eff', G: 'Gee', H: 'Aitch', I: 'Eye', J: 'Jay', K: 'Kay', L: 'El', M: 'Em',
  N: 'En', O: 'Oh', P: 'Pee', Q: 'Cue', R: 'Ar', S: 'Ess', T: 'Tee', U: 'You', V: 'Vee', W: 'Double-you', X: 'Ex', Y: 'Why', Z: 'Zee' };
const spoken = text => text.replace(/\b([A-Z])\b(?! love)/g, (_, L) => LETTER_SAY[L]);
if (cmd === 'preview') {
  lines.filter(l => /\b[A-Z]\b/.test(l.text)).slice(0, 8).forEach(l => console.log(l.text, '=>', spoken(l.text)));
  process.exit(0);
}

if (!key || !voiceId) {
  console.error(key ? 'Missing voice ID. Add --voice=YOUR_VOICE_ID.' : 'Missing API key. Put it in tools/elevenlabs-key.txt or set ELEVENLABS_API_KEY.');
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });
const todo = lines.filter(l => {
  if (only) return only.has(l.file);
  return force || !fs.existsSync(path.join(outDir, l.file + '.mp3'));
});
console.log(`${todo.length} clips to make (${todo.reduce((n, l) => n + l.text.length, 0)} characters).`);

async function tts(text) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({
        text: spoken(text),
        model_id: model,
        voice_settings: settings,
      }),
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    const body = await res.text();
    if ((res.status === 429 || res.status >= 500) && attempt < 5) {
      await new Promise(r => setTimeout(r, 2000 * attempt));
      continue;
    }
    throw new Error(`HTTP ${res.status}: ${body.slice(0, 300)}`);
  }
}

let done = 0, failed = 0;
const queue = [...todo];
async function worker() {
  while (queue.length) {
    const l = queue.shift();
    try {
      fs.writeFileSync(path.join(outDir, l.file + '.mp3'), await tts(l.text));
      done++;
      console.log(`[${done + failed}/${todo.length}] ${l.file}.mp3`);
    } catch (e) {
      failed++;
      console.error(`FAILED ${l.file}: ${e.message}`);
      if (/401|quota|credits/i.test(e.message)) { queue.length = 0; }
    }
  }
}
await Promise.all([worker(), worker()]);
console.log(`Done: ${done} made, ${failed} failed.`);
writeManifest();
