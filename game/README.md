# ABC 123 & Shapes

A learning game for PreK, Kindergarten and 1st grade, based on the "ABC 123 & Shapes Fun Book" PDF.
It runs in any web browser and can be installed on a phone or tablet like an app.

## Play it on this computer

```bash
python -m http.server 8123
```

Then open http://localhost:8123.

## Put it online

Upload the whole folder to any static host, such as Netlify, GitHub Pages or Vercel. HTTPS is required.
On a phone, open the site and choose **Add to Home Screen**. The game then opens full screen and works offline.

Each time you publish changes, change `CACHE` in `sw.js` (for example to `abc123-v2`). Players then get the new version.

## What is inside

| World | Games |
|---|---|
| Letters | Trace A–Z (big and small letter, in school stroke order with start dots and arrows), Big & Small matching, Find It!, What's Missing?, First Sounds |
| Numbers | Trace 1–10 (same stroke-order tracing), Count It!, Dot Match, Add It Up |
| Shapes | Trace 8 shapes, Find the Shape, Odd One Out, What's Next? |
| Draw & Play | Draw Step by Step (cat, house, fish, flower, robot), Color Pages, Free Draw, Maze Fun |
| Adventures | Race Car Rally (answer to pass the other cars), Dig & Build (answer to dig and build a house), Blast Off! (answer to fuel a rocket to the moon). Questions mix letters, first sounds, counting, numbers, shapes and adding, and follow the age setting. |

The game also has stars, a sticker book and a printable "Super Star" certificate.
The gear button opens the grown-up settings: age level (PreK / K / 1st), music, sound effects, the talking owl and the child's name.

Sound effects and music are made in code. The owl's voice uses ElevenLabs clips from `assets/voice/`.
If a clip is missing, the game uses the device's built-in speech for that line.

## Owl voice (ElevenLabs)

The game speaks 394 short lines (about 9,300 characters). Every line is one MP3 file in `assets/voice/`.
`assets/voice/manifest.json` lists the clips that exist. The game only plays clips named in that list.

### Option A: make all clips with one command (recommended)

1. In ElevenLabs, pick a voice. Open the voice and copy its **Voice ID**.
2. In ElevenLabs, go to **API Keys** and create a key. Give it the Text to Speech permission.
3. In PowerShell, in the game folder, run:

```powershell
$env:ELEVENLABS_API_KEY = "paste-your-key-here"
$env:ELEVENLABS_VOICE_ID = "paste-the-voice-id-here"
node tools/elevenlabs.mjs
```

The script makes every missing clip and then updates `manifest.json`. If it stops, run it again. It only makes the clips that are still missing.

The script uses the "kids game" voice and Eleven v4 by default, with stability and similarity at 1.
To redo some clips (for example, if a letter sounds wrong), use the file names without `.mp3`:

```powershell
node tools/elevenlabs.mjs --only=a,i,great_job
```

To redo every clip with a different voice, change `ELEVENLABS_VOICE_ID` and add `--force`.

### Option B: make the clips on the ElevenLabs website

1. Run `node tools/elevenlabs.mjs list`. This writes `tools/voice-script.csv` with every file name and its text.
2. Generate each line on the website. Save it with the exact file name from the list, in `assets/voice/`.
3. Run `node tools/elevenlabs.mjs manifest` to update the list of clips.

### Voice tips

- Pick a warm, cheerful voice that speaks clearly and a little slowly.
- Single letters ("A!", "I!") can sound wrong. Listen to `a.mp3` to `z.mp3` and redo any bad ones with `--only`.
- If you change any spoken text in `js/data.js` (the `V` object), run the script again. It makes only the new lines.
- Check the ElevenLabs plan terms if you sell the game or publish it for money. Free plans can have attribution and commercial-use limits.

## Optional pictures

Save the pictures as PNG files in `assets/img/`. Then list them in `ART_FILES` in `js/data.js`:

```js
const ART_FILES = { apple: 'assets/img/apple.png', ice_cream: 'assets/img/ice_cream.png' };
```

Words: apple, ball, cat, dog, egg, fish, gift, hat, ice cream, juice, kite, leaf, moon, nut, octopus, pig, queen, rainbow, sun,
tree, umbrella, van, watermelon, box, yarn, zebra.

Image prompt (replace `{WORD}`): *"Cute {WORD} sticker illustration for a preschool alphabet app. Flat cartoon style, bold rounded shapes, thick dark outline, bright cheerful colors, centered, transparent background, no text, 1024x1024."*
