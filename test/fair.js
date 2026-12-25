// No impossible spots: a person must be able to get through every floor a player can build, not only a perfect robot.
// Builds many kitchens the way players do, then sends a steady but human player through each new floor.
// Usage: node test/fair.js [seconds for each look] [seed]
const assert = require('assert'),
  test = require('node:test');
const { rules, looks, fairness, kitchens } = require('./load.js');
const { randomFrom } = require('./stage.js');

const seconds = +process.argv[2] || (process.env.LONG ? 90 : 8),
  random = randomFrom(+process.argv[3] || +process.env.SEED || 7);
const RUNS = 60, // for each floor
  TOO_HARD = 0.55; // the game aims for 0.8, and 60 runs can miss that by a good deal

const bell = () => Math.sqrt(-2 * Math.log(random() + 1e-9)) * Math.cos(2 * Math.PI * random());
const pick = list => list[Math.floor(random() * list.length)];

test('a tap that lands a moment too early still gives a hop that clears forks', () => {
  const NEEDED = 25; // forks take 15
  const falling = () => ({ ...rules.newEgg(), distance: 30, height: 60, grounded: false });
  let landing = 0;
  for (const egg = falling(); !egg.grounded; landing++) rules.step(egg, [], { pressed: false, held: false });
  for (let early = 0; early <= 6; early++) {
    const egg = falling();
    let hasLanded = false,
      highest = 0;
    for (let frame = 0; frame < landing + 40; frame++) {
      const since = frame - (landing - early);
      rules.step(egg, [], { pressed: since === 0, held: since >= 0 && since < 5 });
      hasLanded ||= egg.grounded;
      if (hasLanded) highest = Math.max(highest, egg.height);
    }
    assert(highest > NEEDED, `a tap ${early} frames early hops only ${highest.toFixed(1)} high`);
  }
});

// Someone who knows the way: presses about 30 ms off, and taps for 80 to 150 ms. miss is in frames.
function getsThrough(traps, look, coach, miss = 1.8) {
  const egg = rules.newEgg(looks.LOOKS[look].body);
  for (let hops = 0; hops < 30; hops++) {
    const plan = coach.bestHop({ ...egg, throws: 0 }),
      aim = Math.round(plan.wait + bell() * miss),
      pressAt = Math.max(0, aim),
      wanted = plan.long ? 30 : Math.round(5 + random() * 4),
      hold = Math.max(4, wanted + Math.min(0, aim));
    let hasHopped = false;
    for (let frame = 0; !(hasHopped && egg.grounded); frame++) {
      const input = { pressed: frame === pressAt, held: frame >= pressAt && frame < pressAt + hold },
        result = rules.step(egg, traps, input);
      if (result === 'exit') return true;
      if (result !== 'run' || frame > 500) return false;
      if (!egg.grounded && frame >= pressAt) hasHopped = true;
    }
  }
  return false;
}

function successRate(traps, look, runs = RUNS, miss) {
  const coach = fairness.steadyPlayer(traps);
  let made = 0;
  for (let i = 0; i < runs; i++) if (getsThrough(traps, look, coach, miss)) made++;
  return made / runs;
}

// Adds a trap to a kitchen as a player would. Answers it, or nothing when none fits.
function addTrap(kitchen, look) {
  const { offered, spotsFor } = kitchens.offer(kitchen, random, look)();
  if (!offered.length) return;
  const i = Math.floor(random() * offered.length),
    { floor, slot } = pick(spotsFor[i].filter(spot => spot.state === 'open')),
    trap = { floor, slot, kind: offered[i] };
  kitchen.push(trap);
  return trap;
}

const names = Object.keys(looks.LOOKS);

test('two traps side by side also work for a hurried thumb, about 50 ms off', () => {
  const HURRIED = 3, // frames
    tooHard = [];
  for (const look of names) {
    const { kinds } = looks.LOOKS[look],
      { spot } = fairness.of(look);
    for (const first of kinds)
      for (const second of kinds)
        for (let slot = 0; slot < rules.SLOTS - 1; slot++) {
          const one = { floor: 0, slot, kind: first };
          if (spot([], first, 0, slot) !== 'open') continue;
          if (spot([one], second, 0, slot + 1) !== 'open') continue;
          const rate = successRate([one, { floor: 0, slot: slot + 1, kind: second }], look, 150, HURRIED);
          if (rate < 0.7)
            tooHard.push(`${look}: ${rules.TRAPS[first]}, ${rules.TRAPS[second]} from spot ${slot + 1}: ${rate}`);
        }
  }
  assert.deepStrictEqual(tooHard, []);

  // The pair a player reported. Nobody can build it any more, but the link still opens.
  const { syrup, forks } = rules.KIND,
    { spot } = fairness.of('kitchen');
  for (let slot = 0; slot < rules.SLOTS - 1; slot++) {
    assert.strictEqual(spot([{ floor: 0, slot, kind: syrup }], forks, 0, slot + 1), 'cruel');
    assert.strictEqual(spot([{ floor: 0, slot: slot + 1, kind: forks }], syrup, 0, slot), 'cruel');
  }
  assert(kitchens.decode('caiambrandebbg'));
});

for (const look of names)
  test(`no floor a player can build is close to impossible: ${look}`, () => {
    const until = Date.now() + seconds * 1000,
      rates = new Map();
    while (Date.now() < until) {
      const kitchen = kitchens.starter(look);
      for (let trap; Date.now() < until && (trap = addTrap(kitchen, look));) {
        const floor = rules.onFloor(kitchen, trap.floor),
          dangerous = floor.filter(({ kind }) => !rules.SOFT.has(kind));
        // Also without the harmless traps: nobody should need a sneeze to be saved.
        for (const traps of [floor, dangerous]) {
          const name = traps
            .map(({ slot, kind }) => slot + rules.TRAPS[kind])
            .sort()
            .join(' ');
          if (!rates.has(name)) rates.set(name, successRate(traps, look));
        }
      }
    }
    const tooHard = [...rates].filter(([, rate]) => rate < TOO_HARD).map(([name, rate]) => `${name} (${rate})`);
    assert(rates.size > 30, 'too few floors checked: ' + rates.size);
    assert.deepStrictEqual(tooHard, []);
    const hardest = Math.round(Math.min(...rates.values()) * 100);
    console.log(`${rates.size} floors. A steady player gets through the hardest ${hardest}% of the time.`);
  });
