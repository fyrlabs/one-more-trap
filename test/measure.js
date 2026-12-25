// Measures the traps, alone and two at a time. No rule knows about pairs: what is found here is what comes out of the
// rules. tools/tune.js prints it, and test/check.js looks after the parts that must hold.
const { execFile } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { rules, looks, fairness, kitchens } = require('./load.js');
const { randomFrom } = require('./random.js');

const { TRAPS, SLOTS, START, RUN_A_FRAME, newEgg, step, missWatcher } = rules;
const TAP = 7,
  LONG = 30; // frames

// Sends a runner along a floor. It hops once, at the place `hopAt`, or not at all. late: the frames that everything on the
// floor is ahead of it. Answers whether it gets through, and how often a trap missed it by a hair.
function walk(traps, body, { hopAt = Infinity, hold = TAP, late = 0 } = {}) {
  const egg = { ...newEgg(body), frames: late },
    isMissed = missWatcher(traps);
  let nearMisses = 0,
    sinceHop = -1;
  for (let i = 0; i < 900; i++) {
    if (sinceHop >= 0) sinceHop++;
    else if (egg.grounded && egg.distance > hopAt - 0.01) sinceHop = 0;
    const result = step(egg, traps, { pressed: sinceHop === 0, held: sinceHop >= 0 && sinceHop < hold });
    if (result !== 'run') return { isThrough: result === 'exit', nearMisses };
    if (isMissed(egg)) nearMisses++;
  }
  return { isThrough: false, nearMisses };
}
const getsThrough = (traps, body, hop) => walk(traps, body, hop).isThrough;

// The longest row of frames in which one hop gets a runner through, with a tap or a long press. Answers {frames, hop: the
// one in the middle}.
const placeAt = frame => START + frame * RUN_A_FRAME;
function rowOf(traps, body, hold) {
  let best = { frames: 0 };
  for (let at = 0, frames = 0; at < 110; at++) {
    frames = getsThrough(traps, body, { hopAt: placeAt(at), hold }) ? frames + 1 : 0;
    if (frames > best.frames) best = { frames, hop: { hopAt: placeAt(at - (frames >> 1)), hold } };
  }
  return best;
}
const framesFor = (traps, body, hold) => rowOf(traps, body, hold).frames;
function hopWindow(traps, body) {
  const tap = rowOf(traps, body, TAP),
    long = rowOf(traps, body, LONG);
  return long.frames > tap.frames ? long : tap;
}

// Where a player may put a trap that stands alone.
const spotsAlone = (look, kind) =>
  Array.from({ length: SLOTS }, (_, slot) => ({ floor: 0, slot, kind })).filter(
    trap => fairness.of(look).spot([], kind, 0, trap.slot) === 'open'
  );

// Every trap of a look on its own: how many of its spots stop a runner that only walks, and how long the shortest window
// for a hop is.
function trapsOf(look) {
  const { kinds, body } = looks.LOOKS[look];
  return kinds.map(kind => {
    const spots = spotsAlone(look, kind),
      stops = spots.filter(trap => !getsThrough([trap], body));
    return {
      id: TRAPS[kind],
      spots: spots.length,
      stops: stops.length,
      window: stops.length ? Math.min(...stops.map(trap => hopWindow([trap], body).frames)) : null
    };
  });
}

// Every pair that can be built, with a trap that lets a walker through before one that doesn't. helps: a runner that only
// walks is stopped by the second trap alone, and not after the first. hurts: the hop that is right for the second trap
// fails after the first, at the same place. Each is a list of {name: how many spots apart}.
function pairsOf(look) {
  const { kinds, body } = looks.LOOKS[look],
    { spot } = fairness.of(look),
    found = { helps: {}, hurts: {} };
  const canFollow = (traps, trap) => spot(traps, trap.kind, 0, trap.slot) === 'open';
  const passed = kinds.flatMap(kind => spotsAlone(look, kind)).filter(trap => getsThrough([trap], body));
  for (const second of kinds.flatMap(kind => spotsAlone(look, kind))) {
    if (getsThrough([second], body)) continue;
    const { hop } = hopWindow([second], body);
    for (const first of passed) {
      if (first.slot >= second.slot || !(canFollow([first], second) || canFollow([second], first))) continue;
      const floor = [first, second],
        name = `${TRAPS[first.kind]} > ${TRAPS[second.kind]}`,
        note = list => (list[name] ??= new Set()).add(second.slot - first.slot);
      if (getsThrough(floor, body)) note(found.helps);
      else if (hop && !getsThrough(floor, body, hop)) note(found.hurts);
    }
  }
  for (const list of Object.values(found))
    for (const name of Object.keys(list)) list[name] = [...list[name]].sort((a, b) => a - b);
  return found;
}

// How one trap plays, summed up in one number: a long game of random presses on floors with only that trap. It changes
// when anything about the trap does.
function playsAs(kind) {
  const random = randomFrom(2026),
    below = n => Math.floor(random() * n);
  let sum = 0;
  for (let floor = 0; floor < 600; floor++) {
    const traps = [{ floor: 0, slot: floor % SLOTS, kind }],
      egg = newEgg(floor % 2 ? 'egg' : 'balloon');
    let hold = 0,
      result = 'run';
    for (let i = 0; i < 400 && result === 'run'; i++) {
      const pressed = random() < 0.03;
      if (pressed) hold = 1 + below(34);
      result = step(egg, traps, { pressed, held: hold-- > 0 });
      sum = (sum * 31 + Math.round(egg.distance * 1000) + Math.round(egg.height * 1000)) % 1000000007;
    }
    sum = (sum * 31 + (result === 'exit' ? 7 : 0)) % 1000000007;
  }
  return sum;
}

// By how many frames a runner that walks through could be early or late and still get through. PLENTY: any number, because
// nothing on this floor goes by a clock, or because it is not close.
const PLENTY = 20;
function spareFrames(traps, body) {
  const spare = sign => {
    let frames = 0;
    while (frames < PLENTY && getsThrough(traps, body, { late: sign * (frames + 1) })) frames++;
    return frames;
  };
  return getsThrough(traps, body) ? Math.min(spare(-1), spare(1)) : -1;
}

// One floor in a few letters: what happens to a runner that only walks (x: it breaks, w: it gets through, and after it the
// frames to spare if they are few), how many frames in a row a tap and a long press work, and * where a player may build it.
function floorInShort(look, traps) {
  const { body } = looks.LOOKS[look],
    spare = spareFrames(traps, body),
    walks = spare < 0 ? 'x' : 'w' + (spare < PLENTY ? spare : '');
  const isFair =
    traps.every(({ kind, slot }) => fairness.of(look).spot([], kind, 0, slot) === 'open') &&
    fairness.of(look).fair(traps);
  return `${walks},${framesFor(traps, body, TAP)},${framesFor(traps, body, LONG)}${isFair ? '*' : ''}`;
}

// How every trap of a look plays, alone in each spot and before each other trap at every distance. It is kept in
// test/record/, one line to a trap or a pair, so that a change shows exactly what it moved. It
// starts with a few daily kitchens.
function recordOf(look) {
  const { kinds } = looks.LOOKS[look],
    daily = day => `${day}:${kitchens.encode(kitchens.daily(day, look))}`,
    lines = [['daily', ...[8, 9, 10, 11].map(daily)].join(' ')];
  for (const kind of kinds)
    lines.push(
      [
        TRAPS[kind],
        '#' + playsAs(kind),
        ...Array.from({ length: SLOTS }, (_, slot) => `${slot}:${floorInShort(look, [{ floor: 0, slot, kind }])}`)
      ].join(' ')
    );
  for (const first of kinds)
    for (const second of kinds) {
      const cells = [];
      for (let one = 0; one < SLOTS; one++)
        for (let two = one + 1; two < SLOTS; two++) {
          const floor = [
            { floor: 0, slot: one, kind: first },
            { floor: 0, slot: two, kind: second }
          ];
          cells.push(`${one}${two}:${floorInShort(look, floor)}`);
        }
      lines.push([TRAPS[first], '>', TRAPS[second], ...cells].join(' '));
    }
  return lines.join('\n') + '\n';
}

// Works the record of every look out side by side, each in a process of its own.
const recordNow = () =>
  Promise.all(
    Object.keys(looks.LOOKS).map(
      look =>
        new Promise((resolve, reject) =>
          execFile(process.execPath, [__filename, '--record', look], { maxBuffer: 1e8 }, (error, out) =>
            error ? reject(error) : resolve([look, out])
          )
        )
    )
  );
const recordFile = look => path.join(__dirname, 'record', look + '.txt');

module.exports = { PLENTY, walk, getsThrough, hopWindow, spareFrames, trapsOf, pairsOf, recordNow, recordFile };

if (require.main === module) {
  const [what, look] = process.argv.slice(2);
  if (what === '--record') process.stdout.write(recordOf(look));
  else if (what === '--write')
    recordNow().then(all => all.forEach(([name, lines]) => fs.writeFileSync(recordFile(name), lines)));
  else console.log('Usage: node test/measure.js --write    puts how everything plays now on record, in test/record/');
}
