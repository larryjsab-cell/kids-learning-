// Make sound effects (animal sounds and more) with the ElevenLabs sound generation API.
// Usage: node tools/sfx.mjs            make any missing files in assets/sfx/
//        node tools/sfx.mjs --force    remake all of them
//        node tools/sfx.mjs --only=lion,cow
// The API key is read from tools/elevenlabs-key.txt (never commit or deploy that file).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'assets', 'sfx');
const keyFile = path.join(root, 'tools', 'elevenlabs-key.txt');
const key = process.env.ELEVENLABS_API_KEY || (fs.existsSync(keyFile) ? fs.readFileSync(keyFile, 'utf8').trim() : '');
if (!key) { console.error('No API key: put it in tools/elevenlabs-key.txt'); process.exit(1); }

// name -> what to make. Short, clean, kid friendly.
const SOUNDS = {
  lion: 'a single loud lion roar, close up, no background',
  elephant: 'an elephant trumpeting once, clear, no background',
  monkey: 'a playful monkey chattering ooh ooh ah ah, no background',
  snake: 'a snake hissing, short, close up, no background',
  owl: 'an owl hooting hoo hoo twice, quiet night, no background',
  duck: 'a duck quacking three times, no background',
  cow: 'a cow mooing once, farm, no background',
  dog: 'a friendly dog barking twice, no background',
  cat: 'a cute cat meowing once, no background',
  sheep: 'a sheep bleating baa, no background',
  frog: 'a frog croaking ribbit twice, no background',
  horse: 'a horse neighing, no background',
  pig: 'a pig oinking, no background',
  bee: 'a bee buzzing close by, no background',
  rooster: 'a rooster crowing cock-a-doodle-doo, no background',
  wolf: 'a wolf howling once, no background',
  bird: 'a small songbird chirping happily, no background',
  bear: 'a bear growling, short, no background',
  // firefighter and garbage truck game
  siren: 'a fire truck siren wailing, cartoon style, short loop',
  hose: 'water spraying from a fire hose, steady',
  sizzle: 'a fire being put out with water, hiss and sizzle',
  meow_happy: 'a happy kitten purring and meowing',
  claw: 'hydraulic robotic arm moving, short mechanical whir',
  trash_dump: 'trash falling into a garbage truck, rattling cans and bottles',
  truck_horn: 'a big truck horn honking twice, friendly',
};
const DUR = { siren: 2.5, hose: 2, sizzle: 1.5, claw: 1.2, trash_dump: 1.8, truck_horn: 1.2 };

const args = process.argv.slice(2);
const force = args.includes('--force');
const only = (args.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
fs.mkdirSync(out, { recursive: true });

let made = 0, failed = 0;
for (const [name, text] of Object.entries(SOUNDS)) {
  if (only.length && !only.includes(name)) continue;
  const file = path.join(out, name + '.mp3');
  if (!force && fs.existsSync(file)) continue;
  const res = await fetch('https://api.elevenlabs.io/v1/sound-generation', {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text, duration_seconds: DUR[name] || 2, prompt_influence: 0.6 }),
  });
  if (!res.ok) { failed++; console.error(`${name}: ${res.status} ${(await res.text()).slice(0, 200)}`); continue; }
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  made++;
  console.log(`made ${name}.mp3`);
}
console.log(`Done: ${made} made, ${failed} failed.`);
