/* Content from the "ABC 123 & Shapes" fun book. */

// Optional picture files. Drop a PNG into assets/img/ with the word as the
// file name (e.g. assets/img/apple.png) and list it here to replace the emoji.
const ART_FILES = {
  // apple: 'assets/img/apple.png',
  'x-ray': 'assets/img/x-ray.svg',
};

const LETTERS = [
  { l: 'A', word: 'apple', pic: '🍎' },
  { l: 'B', word: 'ball', pic: '⚽' },
  { l: 'C', word: 'cat', pic: '🐱' },
  { l: 'D', word: 'dog', pic: '🐶' },
  { l: 'E', word: 'egg', pic: '🥚' },
  { l: 'F', word: 'fish', pic: '🐟' },
  { l: 'G', word: 'gift', pic: '🎁' },
  { l: 'H', word: 'hat', pic: '🎩' },
  { l: 'I', word: 'ice cream', pic: '🍦' },
  { l: 'J', word: 'juice', pic: '🧃' },
  { l: 'K', word: 'kite', pic: '🪁' },
  { l: 'L', word: 'leaf', pic: '🍃' },
  { l: 'M', word: 'moon', pic: '🌙' },
  { l: 'N', word: 'nut', pic: '🥜' },
  { l: 'O', word: 'octopus', pic: '🐙' },
  { l: 'P', word: 'pig', pic: '🐷' },
  { l: 'Q', word: 'queen', pic: '👸' },
  { l: 'R', word: 'rainbow', pic: '🌈' },
  { l: 'S', word: 'sun', pic: '☀️' },
  { l: 'T', word: 'tree', pic: '🌳' },
  { l: 'U', word: 'umbrella', pic: '☂️' },
  { l: 'V', word: 'van', pic: '🚐' },
  { l: 'W', word: 'watermelon', pic: '🍉' },
  { l: 'X', word: 'x-ray', pic: '🩻' },
  { l: 'Y', word: 'yarn', pic: '🧶' },
  { l: 'Z', word: 'zebra', pic: '🦓' },
];

// Extra first-sound pictures so the sound game has variety.
const SOUND_WORDS = [
  ...LETTERS.filter(x => !x.inWord),
  { l: 'B', word: 'banana', pic: '🍌' }, { l: 'B', word: 'bee', pic: '🐝' },
  { l: 'C', word: 'car', pic: '🚗' }, { l: 'C', word: 'cake', pic: '🎂' },
  { l: 'D', word: 'duck', pic: '🦆' }, { l: 'F', word: 'frog', pic: '🐸' },
  { l: 'H', word: 'horse', pic: '🐴' }, { l: 'L', word: 'lion', pic: '🦁' },
  { l: 'M', word: 'monkey', pic: '🐵' }, { l: 'P', word: 'pizza', pic: '🍕' },
  { l: 'R', word: 'rabbit', pic: '🐰' }, { l: 'S', word: 'star', pic: '⭐' },
  { l: 'T', word: 'turtle', pic: '🐢' }, { l: 'B', word: 'bus', pic: '🚌' },
  { l: 'G', word: 'grapes', pic: '🍇' }, { l: 'K', word: 'key', pic: '🔑' },
];

const NUMBERS = [
  { n: 0, word: 'zero', pic: '🫧' },
  { n: 1, word: 'one', pic: '🍎' },
  { n: 2, word: 'two', pic: '☀️' },
  { n: 3, word: 'three', pic: '⚽' },
  { n: 4, word: 'four', pic: '🌳' },
  { n: 5, word: 'five', pic: '🐟' },
  { n: 6, word: 'six', pic: '🥚' },
  { n: 7, word: 'seven', pic: '🌙' },
  { n: 8, word: 'eight', pic: '🎁' },
  { n: 9, word: 'nine', pic: '🍦' },
  { n: 10, word: 'ten', pic: '⭐' },
];
const NUMBER_WORDS = ['zero','one','two','three','four','five','six','seven','eight','nine','ten',
  'eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];

const COUNT_PICS = ['🍎','☀️','⚽','🌳','🐟','🥚','🌙','🎁','🐞','🦋','🍓','🐥','🚗','🌸','🍪','🎈'];

// Shapes: SVG path data in a 100x100 box. Trace starts at the first M point.
function starPath() {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const r = i % 2 ? 19 : 46;
    pts.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (54 + r * Math.sin(a)).toFixed(1));
  }
  return 'M' + pts.join(' L') + ' Z';
}
const SHAPES = [
  { id: 'circle', name: 'Circle', say: 'Round like a ball!', color: '#F5455C', d: 'M50,8 A42,42 0 1,1 50,92 A42,42 0 1,1 50,8 Z' },
  { id: 'square', name: 'Square', say: '4 sides, all the same!', color: '#3B8BF5', d: 'M14,14 H86 V86 H14 Z' },
  { id: 'triangle', name: 'Triangle', say: '3 sides, 3 corners!', color: '#4CC66B', d: 'M50,10 L90,86 L10,86 Z' },
  { id: 'rectangle', name: 'Rectangle', say: '2 long sides, 2 short sides!', color: '#FF9F43', d: 'M6,26 H94 V74 H6 Z' },
  { id: 'oval', name: 'Oval', say: 'Like an egg!', color: '#8B5CF6', d: 'M50,6 A30,44 0 1,1 50,94 A30,44 0 1,1 50,6 Z' },
  { id: 'star', name: 'Star', say: '5 points that shine!', color: '#FFC93C', d: starPath() },
  { id: 'heart', name: 'Heart', say: 'I love you!', color: '#FF6FAE', d: 'M50,24 C53,14 61,8 71,8 C84,8 94,18 94,32 C94,50 78,68 50,90 C22,68 6,50 6,32 C6,18 16,8 29,8 C39,8 47,14 50,24 Z' },
  { id: 'diamond', name: 'Diamond', say: 'Like a kite!', color: '#22C3B5', d: 'M50,4 L84,50 L50,96 L16,50 Z' },
];

// Step-by-step drawings, one path group per step (100x100 box).
const DRAWINGS = [
  { id: 'cat', name: 'Cat', pic: '🐱', steps: [
    ['M50,26 A28,26 0 1,1 49.9,26 Z'],
    ['M30,38 L28,14 L45,27', 'M55,27 L72,14 L70,38'],
    ['M38,49 m-4,0 a4,4 0 1,0 8,0 a4,4 0 1,0 -8,0', 'M62,49 m-4,0 a4,4 0 1,0 8,0 a4,4 0 1,0 -8,0', 'M46,58 L54,58 L50,63 Z'],
    ['M14,58 L36,62', 'M14,68 L36,66', 'M86,58 L64,62', 'M86,68 L64,66'],
  ]},
  { id: 'house', name: 'House', pic: '🏠', steps: [
    ['M22,48 V90 H78 V48'],
    ['M14,52 L50,16 L86,52'],
    ['M42,90 V66 H58 V90'],
    ['M28,56 H38 V66 H28 Z', 'M62,56 H72 V66 H62 Z', 'M66,32 V18 H74 V40'],
  ]},
  { id: 'fish', name: 'Fish', pic: '🐟', steps: [
    ['M12,50 C28,24 62,24 74,50 C62,76 28,76 12,50 Z'],
    ['M74,50 L94,32 L94,68 Z'],
    ['M30,46 m-4,0 a4,4 0 1,0 8,0 a4,4 0 1,0 -8,0', 'M40,30 C46,18 58,20 60,32'],
    ['M46,38 C52,46 52,54 46,62', 'M56,38 C62,46 62,54 56,62'],
  ]},
  { id: 'flower', name: 'Flower', pic: '🌸', steps: [
    ['M50,32 m-9,0 a9,9 0 1,0 18,0 a9,9 0 1,0 -18,0'],
    [[50, 14], [67.1, 26.4], [60.6, 46.6], [39.4, 46.6], [32.9, 26.4]].map(([x, y]) => `M${x},${y} m-9,0 a9,9 0 1,0 18,0 a9,9 0 1,0 -18,0`),
    ['M50,41 V94'],
    ['M50,74 C58,60 74,62 76,64 C72,74 60,78 50,74 Z', 'M50,84 C42,70 26,72 24,74 C28,84 40,88 50,84 Z'],
  ]},
  { id: 'robot', name: 'Robot', pic: '🤖', steps: [
    ['M30,16 H70 V44 H30 Z'],
    ['M24,50 H76 V84 H24 Z'],
    ['M24,58 H12 V74', 'M76,58 H88 V74', 'M38,84 V96', 'M62,84 V96'],
    ['M40,28 m-4,0 a4,4 0 1,0 8,0 a4,4 0 1,0 -8,0', 'M60,28 m-4,0 a4,4 0 1,0 8,0 a4,4 0 1,0 -8,0', 'M40,37 H60', 'M50,16 V6'],
  ]},
];

const PRAISE = ['Great job!', 'Awesome!', 'You did it!', 'Super!', 'Wow!', 'Fantastic!', 'Way to go!', 'Amazing!', 'High five!', 'You rock!', 'Brilliant!', 'Super star!'];
const TRY_AGAIN = ['Oops! Try again!', 'Almost! Try again!', 'Hmm, try another one!', 'Not quite! You can do it!'];
const OWL_HELLO = ['Hoo hoo!', "Let's learn!", "You're awesome!", 'Pick a game!'];
const ART_PRAISE = ['Beautiful!', 'What a great picture!', 'You are an artist!', 'Wow, so colorful!'];

const MAZES = [
  { hero: '🐱', goal: '🐟', say: 'Help the cat find the fish!' },
  { hero: '🐶', goal: '⚽', say: 'Help the dog get the ball!' },
  { hero: '🐛', goal: '🍎', say: 'Help the worm get to the apple!' },
  { hero: '🐰', goal: '🥕', say: 'Help the bunny find the carrot!' },
  { hero: '🐝', goal: '🌻', say: 'Help the bee find the flower!' },
];

/* ---------- Everything the owl says ----------
   Each string is one voice clip: assets/voice/<voiceSlug(text)>.mp3
   tools/elevenlabs.mjs reads allVoiceLines() to make the clips. */
const cap = s => s[0].toUpperCase() + s.slice(1);
// Colors for the sorting game and things to put in the counting jar.
const SORT_COLORS = { red: '#F5455C', blue: '#3B8BF5', yellow: '#FFC93C', green: '#2BA44C', orange: '#FF8A1F', purple: '#9B5DE5' };
const JAR_ITEMS = [
  { pic: '🍎', one: 'apple', many: 'apples' },
  { pic: '🍪', one: 'cookie', many: 'cookies' },
  { pic: '🍓', one: 'strawberry', many: 'strawberries' },
  { pic: '⚽', one: 'ball', many: 'balls' },
];
// Spelling words by level, and zoo animals with their recorded sounds (assets/sfx/<k>.mp3).
const SPELL_WORDS = [
  [['cat', '🐱'], ['dog', '🐶'], ['sun', '☀️'], ['hat', '🎩'], ['pig', '🐷'], ['bus', '🚌'], ['cup', '☕'], ['bed', '🛏️'], ['bee', '🐝'], ['fox', '🦊']],
  [['fish', '🐟'], ['frog', '🐸'], ['duck', '🦆'], ['star', '⭐'], ['cake', '🎂'], ['milk', '🥛'], ['ship', '🚢'], ['bear', '🐻'], ['lion', '🦁'], ['tree', '🌳']],
  [['apple', '🍎'], ['house', '🏠'], ['zebra', '🦓'], ['train', '🚆'], ['snake', '🐍'], ['horse', '🐴'], ['truck', '🚚'], ['bread', '🍞'], ['cloud', '☁️'], ['smile', '😊']],
];
const ZOO = [
  { k: 'lion', pic: '🦁' }, { k: 'elephant', pic: '🐘' }, { k: 'monkey', pic: '🐒' }, { k: 'snake', pic: '🐍' },
  { k: 'owl', pic: '🦉' }, { k: 'duck', pic: '🦆' }, { k: 'cow', pic: '🐄' }, { k: 'dog', pic: '🐕' },
  { k: 'cat', pic: '🐈' }, { k: 'sheep', pic: '🐑' }, { k: 'frog', pic: '🐸' }, { k: 'horse', pic: '🐴' },
  { k: 'pig', pic: '🐖' }, { k: 'bee', pic: '🐝' }, { k: 'rooster', pic: '🐓' }, { k: 'wolf', pic: '🐺' },
  { k: 'bird', pic: '🐦' }, { k: 'bear', pic: '🐻' },
];
const V = {
  hello: "Hi! Let's play!",
  worlds: { letters: 'Letters!', numbers: 'Numbers!', shapes: 'Shapes!', art: 'Draw & Play!', adventures: 'Adventures!' },
  pick: { letters: 'Pick a letter!', numbers: 'Pick a number!', shapes: 'Pick a shape!', drawings: 'What will you draw?', color: 'Pick a page!' },
  tools: { crayon: 'Crayon!', fill: 'Paint bucket! Tap to fill.', sticker: 'Stickers!', eraser: 'Eraser!' },
  stayOnLines: 'Oops! Stay on the dotted lines. Try again!',
  startDot: 'Start at the green dot!',
  followArrows: 'Follow the arrows!',
  colorIt: 'Now color it!',
  colorIntro: 'Color it in! Use the paint bucket to fill, or the crayon to draw.',
  freeDraw: 'Draw anything you like!',
  lastStep: 'Last step!',
  missing: 'What letter is missing?',
  matchIntro: 'Match each big letter to its small letter! Tap a big letter, then tap its small letter.',
  matchAgain: 'Match each big letter to its small letter!',
  countAsk: 'How many do you see? Tap each one to count!',
  dotsAsk: 'Count the dots. Which number matches?',
  plus: 'plus',
  makes: 'makes',
  howMany: 'How many in all?',
  different: 'Which one is different?',
  pattern: 'Look at the pattern. What comes next?',
  dragPath: 'Drag your finger along the path.',
  youFoundIt: 'You found it!',
  howManyShort: 'How many?',
  minus: 'take away',
  left: 'How many are left?',
  pickLevel: 'Pick a level!',
  race: {
    intro: 'Swipe left or right to change lanes! Answer the questions to pass the cars!',
    countdown: 'Three, two, one, go!',
    carAhead: 'Car ahead! Answer to pass!',
    watchOut: 'Watch out!',
    moveLeft: 'Move left!',
    moveRight: 'Move right!',
    blocked: 'Oops! Swipe to go around!',
    finishLine: 'Here comes the finish line!',
  },
  dig: {
    tapDig: 'Tap the dig button to scoop the dirt!',
    holeDone: 'Great digging!',
    cement: 'Here comes the cement truck! Tap pour!',
    drag: 'Drag it to the glowing spot!',
    walls: 'Here come the walls!',
    wall: 'Here comes a wall!',
    door: 'Here comes the door!',
    window: 'Here comes a window!',
    perfect: 'Perfect fit!',
    notThere: 'Put it on the glowing spot!',
    lights: 'Look! The lights are on!',
  },
  rocket: {
    launch: 'The tank is full! Press the big red button to launch!',
    stars: 'Press left and right to catch the stars!',
    moonAhead: 'Here comes the moon! Hold the green button to slow down!',
    tooFast: 'Too fast! Hold the green button to slow down!',
    pad: 'Land on the landing pad!',
    landed: 'Soft landing! We made it to the moon!',
  },
  racePlace: n => `You are in ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'][n - 1]} place!`,
  levelDone: [
    'You did it! Play again, pick a new game, or try level two!',
    'Super! Play again, pick a new game, or try level three!',
    'Wow! You beat the hardest level! Pick a new game!',
  ],
  listen: 'Listen!',
  adv: {
    passed: 'Vroom! You passed a car!',
    raceWin: 'You won the race! First place!',
    digIntro: "Let's build a house! Answer right to help the digger!",
    roof: 'Here comes the roof!',
    houseDone: 'You built a house!',
    rocketIntro: 'Fill the rocket with fuel! Answer right!',
    fuel: 'More fuel!',
    countdown: 'Five, four, three, two, one, blast off!',
  },

  sort: {
    intro: 'Sort the shapes by color! Drag each shape to the bin with the same color!',
    done: 'All sorted! Every color is in its bin!',
  },
  jar: {
    intro: 'Fill the jar! Drag in just the right number, then tap Done!',
    more: 'Not enough yet! Put in more.',
    less: 'Too many! Tap one to take it out.',
    done: 'You filled every jar!',
  },
  lab: {
    intro: "Let's make a volcano! Answer the questions to get each thing we need!",
    water: 'You got the warm water! Drag it to the volcano!',
    soda: 'You got the baking soda! Drag it to the volcano!',
    soap: 'You got the dish soap! Drag it to the volcano!',
    color: 'You got the red color! Drag it to the volcano!',
    vinegar: 'You got the vinegar! Pour it in and watch!',
    pour: 'Drag it to the top of the volcano!',
    erupt: 'Fizz! Whoosh! The volcano erupts!',
    fact: 'Baking soda and vinegar make lots of bubbles. That is science!',
  },
  doc: {
    intro: 'Welcome, doctor! Help each friend feel better!',
    which: 'Which one will help?',
    nope: "Hmm, that won't help. Try another one!",
    teeth: 'My teeth are dirty! Can you brush them?',
    nose: 'Achoo! My nose is runny!',
    bump: 'Ouch! I bumped my head!',
    sick: 'Cough, cough! I feel sick.',
    knee: 'Ouch! I scraped my knee!',
    doTeeth: 'Brush the teeth! Scrub back and forth!',
    doNose: 'Hand them the tissues!',
    doBump: 'Put the ice pack on the bump!',
    doSick: 'Give the medicine! Bring the spoon to the mouth.',
    doKnee: 'Put the bandage on the knee!',
    better: 'I feel all better! Thank you, doctor!',
    next: 'Next patient, please!',
    done: 'You helped everyone! What a great doctor!',
  },
  fire: {
    intro: "Let's be firefighters! Answer the questions to drive the fire truck!",
    house: 'Oh no! The house is on fire! Hold your finger on the fire to spray water!',
    car: 'A car is on fire! Spray the water on the flames!',
    grill: 'The grill is on fire! Spray it with water!',
    cat: 'A kitty is stuck in the tree! Drag the ladder to the tree!',
    catTap: 'Now tap the kitty to bring it down!',
    catSaved: 'You saved the kitty!',
    out: 'The fire is out! Great job, firefighter!',
    done: 'You are a super firefighter!',
  },
  spell: {
    intro: 'Listen to the word, then put the letters in order!',
    again: 'Oops! Try a different letter.',
    done: 'You are a great speller!',
  },
  trash: {
    intro: "Let's drive the garbage truck! Answer right to drive to each stop!",
    grab: 'Drag the claw to the trash can!',
    lift: 'Now lift it over the truck and let go!',
    dumped: 'Into the truck!',
    next: 'Next stop!',
    done: 'The street is all clean! Great job!',
  },
  zoo: {
    intro: 'Welcome to the zoo! Listen to the sound. Which animal makes it?',
    which: 'Which animal makes this sound?',
    find: 'Which sound does this animal make? Tap a speaker to listen, then pick one!',
    done: 'You know all the animal sounds!',
  },
  spellAsk: w => `Spell ${w}!`,
  spellWord: w => `${cap(w)}!`,
  zooYes: a => `Yes! The ${a}!`,
  zooIt: a => `The ${a}!`,
  colorName: c => `${cap(c)}!`,
  sortWrong: c => `That one is ${c}! Find the ${c} bin.`,
  jarPut: (n, item) => `Put ${NUMBER_WORDS[n]} ${n === 1 ? item.one : item.many} in the jar!`,
  jarHas: n => `The jar has ${NUMBER_WORDS[n]}.`,
  jarMake: n => `Make it ${NUMBER_WORDS[n]}!`,
  letter: L => `${L}!`,
  letterPhrase: x => x.inWord ? `${x.l} is in ${x.word}!` : `${x.l} is for ${x.word}!`,
  letterIntro: x => `${x.l}. ${V.letterPhrase(x)} Trace the big letter ${x.l}!`,
  letterSmall: L => `Now trace the small letter ${L}!`,
  num: n => NUMBER_WORDS[n],
  numIntro: n => `${cap(NUMBER_WORDS[n])}! Trace the number ${n}!`,
  countAlong: n => `Count with me! ${Array.from({ length: n }, (_, k) => k + 1).join(', ')}!`,
  shapeIntro: s => `${s.name}! ${s.say} Start at the green dot.`,
  shapeAbout: s => `${s.name}! ${s.say}`,
  shapeDone: s => `You made a ${s.name.toLowerCase()}!`,
  shapeFind: s => `Find the ${s.name.toLowerCase()}!`,
  drawIntro: d => `Let's draw a ${d.name.toLowerCase()}! Trace the orange dots. One step at a time!`,
  drawDone: d => `You drew a ${d.name.toLowerCase()}!`,
  step: k => `Step ${k}!`,
  soundAsk: w => `${cap(w.word)}. What letter does ${w.word} start with?`,
  soundAfter: w => `${cap(w.word)} starts with ${w.l}!`,
  findLetter: (L, small) => `Find every ${small ? 'small' : 'big'} letter ${L}!`,
  findDots: n => `Find ${NUMBER_WORDS[n]} dots!`,
  findOneLetter: L => `Find the letter ${L}!`,
  findNumber: n => `Find the number ${n}!`,
};

function voiceSlug(text) {
  return text.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 80);
}

function allVoiceLines() {
  const out = [];
  const add = t => out.push(t);
  Object.values(V).forEach(v => {
    if (typeof v === 'string') add(v);
    else if (typeof v === 'object') Object.values(v).forEach(add);
  });
  [...PRAISE, ...TRY_AGAIN, ...OWL_HELLO, ...ART_PRAISE].forEach(add);
  MAZES.forEach(m => add(m.say));
  LETTERS.forEach(x => {
    add(V.letter(x.l)); add(V.letterPhrase(x)); add(V.letterIntro(x)); add(V.letterSmall(x.l));
    add(V.findLetter(x.l, false)); add(V.findLetter(x.l, true));
  });
  NUMBER_WORDS.forEach((_, n) => add(V.num(n)));
  for (let n = 1; n <= 10; n++) add(V.numIntro(n));
  for (let n = 2; n <= 10; n++) add(V.countAlong(n));
  for (let n = 1; n <= 12; n++) add(V.findDots(n));
  LETTERS.forEach(x => add(V.findOneLetter(x.l)));
  for (let n = 1; n <= 7; n++) add(V.racePlace(n));
  Object.keys(SORT_COLORS).forEach(c => { add(V.colorName(c)); add(V.sortWrong(c)); });
  SPELL_WORDS.flat().forEach(([w]) => { add(V.spellAsk(w)); add(V.spellWord(w)); });
  ZOO.forEach(a => { add(V.zooYes(a.k)); add(V.zooIt(a.k)); });
  JAR_ITEMS.forEach(it => { for (let n = 1; n <= 10; n++) add(V.jarPut(n, it)); });
  for (let n = 1; n <= 12; n++) { add(V.jarHas(n)); add(V.jarMake(n)); }
  for (let n = 1; n <= 20; n++) add(V.findNumber(n));
  SHAPES.forEach(s => { add(V.shapeIntro(s)); add(V.shapeAbout(s)); add(V.shapeDone(s)); add(V.shapeFind(s)); });
  DRAWINGS.forEach(d => { add(V.drawIntro(d)); add(V.drawDone(d)); });
  for (let k = 2; k <= 3; k++) add(V.step(k));
  SOUND_WORDS.forEach(w => { add(V.soundAsk(w)); add(V.soundAfter(w)); });
  const seen = new Set();
  return out.filter(t => { const k = voiceSlug(t); if (seen.has(k)) return false; seen.add(k); return true; });
}

const CRAYONS = ['#F5455C', '#FF9F43', '#FFC93C', '#4CC66B', '#22C3B5', '#3B8BF5', '#8B5CF6', '#FF6FAE', '#8B5A2B', '#2D2A4A', '#FFFFFF', '#A0E7FF'];

// Purple owl mascot (inline SVG).
function owlSVG() {
  return `<svg class="owl" viewBox="0 0 200 200" aria-hidden="true">
  <ellipse cx="100" cy="190" rx="52" ry="8" fill="rgba(0,0,0,.12)"/>
  <g class="owl-body">
    <path d="M52,46 L46,14 L78,36 Z" fill="#7A4BE0"/><path d="M148,46 L154,14 L122,36 Z" fill="#7A4BE0"/>
    <ellipse cx="100" cy="108" rx="62" ry="74" fill="#8B5CF6"/>
    <ellipse cx="100" cy="132" rx="40" ry="46" fill="#D9C9FF"/>
    <path d="M78,120 q6,6 12,0 M96,132 q6,6 12,0 M114,120 q6,6 12,0 M86,146 q6,6 12,0 M104,146 q6,6 12,0" stroke="#B49CF2" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M40,100 C28,120 32,150 50,160 C52,140 52,118 40,100 Z" fill="#7A4BE0"/>
    <path class="wing-r" d="M160,100 C176,110 182,140 166,156 C160,138 156,118 160,100 Z" fill="#7A4BE0"/>
    <circle cx="74" cy="78" r="26" fill="#fff"/><circle cx="126" cy="78" r="26" fill="#fff"/>
    <circle cx="78" cy="80" r="14" fill="#2D2A4A"/><circle cx="122" cy="80" r="14" fill="#2D2A4A"/>
    <circle cx="83" cy="74" r="5" fill="#fff"/><circle cx="127" cy="74" r="5" fill="#fff"/>
    <g class="lids"><circle cx="74" cy="78" r="27" fill="#8B5CF6"/><circle cx="126" cy="78" r="27" fill="#8B5CF6"/></g>
    <path d="M92,98 L108,98 L100,112 Z" fill="#FF9F43"/>
    <circle cx="56" cy="104" r="8" fill="#FF8FB8" opacity=".6"/><circle cx="144" cy="104" r="8" fill="#FF8FB8" opacity=".6"/>
    <path d="M78,178 l-6,8 M86,180 l0,9 M94,178 l6,8 M106,178 l-6,8 M114,180 l0,9 M122,178 l6,8" stroke="#FF9F43" stroke-width="5" stroke-linecap="round"/>
  </g>
</svg>`;
}

// Shape as an inline SVG.
function shapeSVG(shape, opts = {}) {
  const fill = opts.outline ? 'none' : (opts.color || shape.color);
  const stroke = opts.outline ? (opts.color || '#9AA8C7') : 'rgba(0,0,0,.15)';
  const sw = opts.outline ? 7 : 3;
  const dash = opts.dash ? ' stroke-dasharray="8 8"' : '';
  return `<svg viewBox="-6 -6 112 112"><path d="${shape.d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"${dash}/></svg>`;
}

// Picture for a word: image file if provided, else emoji.
function picHTML(word, emoji) {
  const key = word.replace(/\s+/g, '_');
  if (ART_FILES[key]) return `<img src="${ART_FILES[key]}" alt="${word}" draggable="false">`;
  return emoji;
}
