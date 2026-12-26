// Draws the pictures in the README from the game itself, into docs/: a short looping clip and the twelve traps, each in every
// look.
// Usage: node tools/readme.js [one look, such as newyear]
const fs = require('fs'),
  path = require('path');
const { GifEncoder } = require('@napi-rs/canvas');
const { config, rules, looks, kitchens, colors } = require('../test/load.js');
const { stage, autoplay } = require('../test/stage.js');

const WIDTH = 390,
  HEIGHT = 760,
  FPS = 20,
  EVERYDAY = new Date(2027, 5, 1), // a day without a holiday look
  CHRISTMAS = new Date(2027, 11, 24),
  NEW_YEAR = new Date(2027, 11, 31);
const DOCS = path.join(__dirname, '../docs');
fs.mkdirSync(DOCS, { recursive: true });
const save = (name, data) => fs.writeFileSync(path.join(DOCS, name), data);

// Plays a ready-made kitchen until three traps are on offer, or until `stop` says so.
function play(traps, seed, date, stop) {
  const ALL = rules.TRAPS.map((_, kind) => String.fromCharCode(97 + kind)).join(''), // this player knows every trap
    saved = { met: ALL, used: ALL, best: '14' },
    look = config.lookOn(date) || 'kitchen',
    played = stage(WIDTH, HEIGHT, { saved, date }),
    { game, state } = played,
    player = autoplay(played);
  played.tick = () => {
    player();
    game.tick();
  };
  const code = kitchens.encode(kitchens.readyMade(traps, kitchens.seeded(seed), { slack: 6, look }));
  game.restore({ look, code, kind: 'free', eggs: 6, top: traps, log: [0] });
  game.tick();
  game.press();
  game.release();
  while (state.mode !== 'pick' && !stop(state)) played.tick();
  return played;
}

// All twelve traps of a theme with their names, a runner beside each.
function drawTraps(name, date) {
  const COLUMNS = 3,
    CELL = { width: 230, height: 190, floor: 144, scale: 1.4 },
    { game, state, canvas } = stage(COLUMNS * CELL.width, 4 * CELL.height, { date }),
    { brush } = game,
    theme = game.theme();
  state.time = 2.4;
  const { kinds, choices = kinds } = looks.LOOKS[game.lookName()];
  choices.forEach((kind, i) =>
    brush.at((i % COLUMNS) * CELL.width, Math.floor(i / COLUMNS) * CELL.height, () => {
      brush.box(0, 0, CELL.width, CELL.height, 0, theme.colors.frame);
      brush.box(4, 4, CELL.width - 8, CELL.floor - 4, 8, theme.colors.walls[1]);
      brush.at(CELL.width / 2, CELL.floor, () => {
        brush.ctx.scale(CELL.scale, CELL.scale);
        game.drawTrapAt(kind, { now: 2.4 });
        theme.runner(-50, 0, { which: i % 6 });
      });
      brush.text(theme.words.traps[rules.TRAPS[kind]].name, CELL.width / 2, CELL.floor + 23, 25);
    })
  );
  save(name, canvas.toBuffer('image/png'));
}

const SLOT = 2; // on the top floor, for the trap that the clip adds

// Does an egg that nobody helps get as far as the new trap, and does that break it?
function suits(kitchen, kind, body) {
  const traps = rules.onFloor(kitchen, 0),
    egg = rules.newEgg(body);
  if (traps.some(trap => trap.slot === SLOT)) return false;
  traps.push({ floor: 0, slot: SLOT, kind });
  for (let i = 0; i < 400; i++) {
    const { brokenBy } = rules.step(egg, traps, { pressed: false, held: false });
    if (brokenBy !== undefined) return brokenBy === traps.length - 1;
  }
  return false;
}

// The clip: an egg lands in the bowl, a trap of this kind is picked and put on the top floor, and it breaks the next egg.
// Answers its frames, or nothing when that trap was not on offer.
function filmClip(date, kind, seed) {
  const SHUTTER = 9; // frames
  const played = play(6, seed, date, ({ floor, fallLeft, egg }) => floor === 2 && !fallLeft && egg.distance > 40),
    { game, state, canvas } = played,
    { view } = game,
    ctx = canvas.getContext('2d'),
    frames = [];
  let clock = 0,
    finger = null; // shown, so that picking and placing make sense without words

  function drawFinger([x, y]) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath();
    ctx.arc(x, y, 19, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(23,48,47,.75)';
    ctx.stroke();
  }

  // A round shutter around the egg, so that the clip loops without a jump. open: 0 to 1.
  function drawShutter(open) {
    const floor = Math.max(state.floor, 0),
      x = view.alongX(floor, state.egg.distance),
      y = view.shelfY(floor) - 14,
      radius = 800 * open ** 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath();
    ctx.rect(0, 0, WIDTH, HEIGHT);
    ctx.moveTo(x + radius, y);
    ctx.arc(x, y, radius, 0, 2 * Math.PI, true);
    ctx.fillStyle = colors.INK;
    ctx.fill('evenodd');
  }

  function film(seconds, { tick = played.tick, stop = () => false, shutter } = {}) {
    for (let i = 0; i < seconds * FPS && !stop(); i++) {
      for (clock += 60 / FPS; clock >= 1; clock--) tick();
      game.draw(clock);
      if (finger) drawFinger(finger);
      else if (state.holding) drawFinger([320, 690]);
      if (shutter) drawShutter(shutter(i));
      frames.push(ctx.getImageData(0, 0, WIDTH, HEIGHT).data);
    }
  }

  function tap(x, y) {
    finger = [x, y];
    film(0.35);
    game.press(x, y);
    game.release();
    game.click(x, y);
    film(0.15);
    finger = null;
  }

  film(SHUTTER / FPS, { shutter: i => i / SHUTTER });
  const opening = frames.splice(0); // goes last, so that the clip's first picture shows the game
  film(9, { stop: () => state.mode === 'pick' });
  const offer = state.offered.indexOf(kind);
  if (offer < 0) return;
  if (!state.spotsFor[offer].some(({ floor, slot, state }) => !floor && slot === SLOT && state === 'open')) return;
  film(1.6);
  tap(305, HEIGHT - 408 + 50 + offer * 113 + 52);
  film(0.8);
  tap(view.slotX({ floor: 0, slot: SLOT }), view.shelfY(0) - 24);
  const { tick } = game; // nobody hops from here on
  film(2, { tick, stop: () => state.mode === 'run' });
  film(5, { tick, stop: () => state.mode !== 'run' });
  film(0.15, { tick });
  film(SHUTTER / FPS, { tick, shutter: i => 1 - (i + 1) / SHUTTER });
  return [...frames, ...opening];
}

// The smallest box around everything that differs between two frames.
function changedBox(before, after) {
  const old = new Uint32Array(before.buffer),
    now = new Uint32Array(after.buffer);
  let left = WIDTH,
    top = HEIGHT,
    right = 0,
    bottom = 0;
  now.forEach((pixel, i) => {
    if (pixel === old[i]) return;
    const x = i % WIDTH,
      y = (i - x) / WIDTH;
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  });
  if (right < left) return { left: 0, top: 0, width: 1, height: 1 };
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

// Pixels that did not change become see-through, so the frame before shows.
function clearWhatStayed(before, after) {
  const result = after.slice(),
    old = new Uint32Array(before.buffer),
    now = new Uint32Array(result.buffer);
  now.forEach((pixel, i) => {
    if (pixel === old[i]) now[i] = 0;
  });
  return result;
}

function cut(frame, { left, top, width, height }) {
  const part = new Uint8Array(width * height * 4);
  for (let row = 0; row < height; row++) {
    const from = ((top + row) * WIDTH + left) * 4;
    part.set(frame.subarray(from, from + width * 4), row * width * 4);
  }
  return part;
}

// Each frame holds only the part that changed since the one before, which keeps the file small.
function saveClip(name, frames) {
  const gif = new GifEncoder(WIDTH, HEIGHT, { repeat: 0, quality: 5 });
  frames.forEach((frame, i) => {
    const before = frames[i - 1],
      box = i ? changedBox(before, frame) : { left: 0, top: 0, width: WIDTH, height: HEIGHT },
      { left, top, width, height } = box;
    const part = cut(i ? clearWhatStayed(before, frame) : frame, box);
    gif.addFrame(part, width, height, { delay: 1000 / FPS, left, top });
  });
  const data = gif.finish();
  save(name, data);
  console.log(`${name}: ${frames.length / FPS} seconds, ${Math.round(data.length / 1024)} KB`);
}

for (const [look, date, id] of [
  ['kitchen', EVERYDAY, 'pin'],
  ['christmas', CHRISTMAS, 'icicle'],
  ['newyear', NEW_YEAR, 'cleaver']
]) {
  if (process.argv[2] && process.argv[2] !== look) continue;
  drawTraps(`traps-${look}.png`, date);
  const kind = rules.KIND[id];
  // What is on offer is random, so this can take a few tries.
  for (let seed = 13, frames; !frames; seed++) {
    const kitchen = kitchens.readyMade(6, kitchens.seeded(seed), { slack: 6, look });
    if (suits(kitchen, kind, looks.LOOKS[look].body)) frames = filmClip(date, kind, seed);
    if (frames) saveClip(`clip-${look}.gif`, frames);
  }
}
