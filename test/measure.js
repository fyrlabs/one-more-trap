// Measures the traps, alone and two at a time. No rule knows about pairs: what is found here is what comes out of the
// rules. tools/tune.js prints it, and test/check.js looks after the parts that must hold.
const { rules, looks, fairness } = require('./load.js');
const { randomFrom } = require('./random.js');

const { TRAPS, SLOTS, START, RUN_A_FRAME, newEgg, step, missWatcher } = rules;
const TAP = 7,
  LONG = 30; // frames

// Sends a runner along a floor. It hops once, at the place `hopAt`, or not at all. Answers whether it gets through, and
// how often a trap missed it by a hair.
function walk(traps, body, { hopAt = Infinity, hold = TAP } = {}) {
  const egg = newEgg(body),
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
function hopWindow(traps, body) {
  let best = { frames: 0 };
  for (const hold of [TAP, LONG])
    for (let at = 0, frames = 0; at < 110; at++) {
      const placeAt = frame => START + frame * RUN_A_FRAME;
      frames = getsThrough(traps, body, { hopAt: placeAt(at), hold }) ? frames + 1 : 0;
      if (frames > best.frames) best = { frames, hop: { hopAt: placeAt(at - (frames >> 1)), hold } };
    }
  return best;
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

// A long game of random floors and presses with the twelve traps of the first version, summed up in one number. While it
// is this one, kitchens sent back then play as they did.
const FIRST_VERSION = 634465635;
function firstVersionNow() {
  const random = randomFrom(2026),
    below = n => Math.floor(random() * n);
  let sum = 0;
  for (let floor = 0; floor < 4000; floor++) {
    const traps = [0, 1, 2, 3, 4].filter(() => random() < 0.6).map(slot => ({ floor: 0, slot, kind: below(12) })),
      egg = newEgg();
    let hold = 0,
      result = 'run';
    for (let i = 0; i < 400 && result === 'run'; i++) {
      const pressed = random() < 0.03;
      if (pressed) hold = 1 + below(34);
      result = step(egg, traps, { pressed, held: hold-- > 0 });
      sum = (sum * 31 + Math.round(egg.distance * 1000) + Math.round(egg.height * 1000)) % 1000000007;
    }
    sum = (sum * 31 + (result.brokenBy ?? 7)) % 1000000007;
  }
  return sum;
}
const keepsOldLinks = () => firstVersionNow() === FIRST_VERSION;

module.exports = { walk, getsThrough, hopWindow, trapsOf, pairsOf, keepsOldLinks };
