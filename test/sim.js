// How a round goes for players of different skill, to see what a change does to the difficulty. Not a test.
// Usage: node test/sim.js [look] [eggs] [traps in the first kitchen, 0 for the usual one] [rounds]
const { rules, looks, fairness, kitchens } = require('./load.js');
const { randomFrom } = require('./stage.js');

const [look = 'kitchen', ...numbers] = process.argv.slice(2),
  [eggsAtStart = 6, readyMade = 0, rounds = 40] = numbers.map(Number),
  { body } = looks.LOOKS[look];
const PLAYERS = [
  // name, how far off a press is in ms, chance of a slip, chance of not knowing what a new floor wants
  ['first-timer', 60, 0.12, 0.6],
  ['average', 45, 0.06, 0.4],
  ['good', 32, 0.03, 0.25],
  ['expert', 20, 0.01, 0.12]
];
const BUILDERS = ['any', 'early', 'coward']; // any open spot, the first one, or a harmless trap if there is one
const FRAME = 1 / 60,
  FALL = 22; // frames

const random = randomFrom(7);
const bell = () => Math.sqrt(-2 * Math.log(random() + 1e-9)) * Math.cos(2 * Math.PI * random());
const around = spread => (random() - 0.5) * spread;
const median = values => values.sort((a, b) => a - b)[values.length >> 1];

const planners = new Map();
function plannerFor(traps) {
  const name = kitchens.encode(traps);
  if (!planners.has(name)) planners.set(name, fairness.planner(traps, fairness.SLACK));
  return planners.get(name);
}

// When this player presses, and for how long. A quick tap is about 90 ms.
function press(plan, { spread, slip, lost }) {
  if (plan.free) return { at: Infinity, hold: 0 };
  if (!plan.ok) return { at: plan.wait, hold: 9 };
  let at = plan.wait + (bell() * spread) / 16.7;
  if (random() < slip) at += around(24);
  if (random() < lost) at += around(40);
  const tap = (plan.hold === 4 ? 5.5 : 9) + bell() * 1.5;
  return { at: Math.round(Math.max(0, at)), hold: plan.hold > 9 ? 30 : Math.max(4, tap) };
}

// Answers the frames it took, and the trap that broke the egg, if one did.
function playFloor(traps, player) {
  const planner = plannerFor(traps),
    egg = rules.newEgg(body);
  let frames = 0;
  for (let hops = 0; hops < 40; hops++) {
    const { at, hold } = press(planner.plan({ ...egg, throws: 0 }), player);
    for (let i = 0; !(i > at + 3 && egg.grounded); i++) {
      const result = rules.step(egg, traps, { pressed: i === at, held: i >= at && i < at + hold });
      frames++;
      if (result === 'exit') return { frames: frames + FALL };
      if (result !== 'run') return { frames, killer: rules.TRAPS[traps[result.brokenBy].kind] };
    }
  }
  return { frames, killer: 'time' };
}

function addTrap(kitchen, builder) {
  const { offered, spotsFor } = kitchens.offer(kitchen, random, look)();
  if (!offered.length) return false;
  const soft = offered.findIndex(kind => rules.SOFT.has(kind)),
    chosen = builder === 'coward' && soft > 0 ? soft : 0,
    open = spotsFor[chosen].filter(spot => spot.state === 'open'),
    { floor, slot } = open[builder === 'early' ? 0 : Math.floor(random() * open.length)];
  kitchen.push({ floor, slot, kind: offered[chosen] });
  return true;
}

function playRound(player, builder) {
  const kitchen = readyMade ? kitchens.readyMade(readyMade, random, { look }) : kitchens.starter(look),
    timesMet = {},
    killers = {};
  let eggs = eggsAtStart,
    beaten = 0,
    seconds = 0,
    firstBreak = null;

  function sendEgg() {
    for (let floor = 0; floor < rules.FLOORS; floor++) {
      const traps = rules.onFloor(kitchen, floor),
        name = floor + kitchens.encode(traps);
      timesMet[name] = (timesMet[name] || 0) + 1;
      const { frames, killer } = playFloor(traps, { ...player, lost: player.lost / timesMet[name] });
      seconds += frames * FRAME;
      if (!killer) continue;
      killers[killer] = (killers[killer] || 0) + 1;
      return false;
    }
    return true;
  }

  while (eggs > 0) {
    if (!sendEgg()) {
      firstBreak ??= seconds;
      eggs--;
      seconds += 0.7;
      continue;
    }
    beaten = kitchen.length;
    seconds += 4;
    if (!addTrap(kitchen, builder))
      return { beaten, seconds, firstBreak: firstBreak ?? seconds, killers, isFull: true };
  }
  return { beaten, seconds, firstBreak, killers, isFull: false };
}

for (const [name, spread, slip, lost] of PLAYERS)
  for (const builder of BUILDERS) {
    const played = Array.from({ length: rounds }, () => playRound({ spread, slip, lost }, builder)),
      beaten = played.map(round => round.beaten).sort((a, b) => a - b),
      at = part => beaten[Math.floor(part * (rounds - 1))],
      killers = {};
    for (const round of played)
      for (const [killer, eggs] of Object.entries(round.killers)) killers[killer] = (killers[killer] || 0) + eggs;
    console.log(
      `${name.padEnd(12)}${builder.padEnd(7)}`,
      `traps beaten (low, middle, high): ${at(0.1)} ${at(0.5)} ${at(0.9)}`.padEnd(45),
      `first break: ${median(played.map(round => round.firstBreak)).toFixed(0)} s`.padEnd(20),
      `round: ${(median(played.map(round => round.seconds)) / 60).toFixed(1)} min`.padEnd(18),
      `full: ${played.filter(round => round.isFull).length}/${rounds}`.padEnd(12),
      killers
    );
  }
