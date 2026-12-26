// Offline adversarial check. The game never picks a spot for the player.
// node test/discovery.js [first seed] [count] [look]
const assert = require('node:assert/strict');
const { kitchens, rules, fairness, looks } = require('./load.js');
const { getsThrough } = require('./measure.js');
const first = Number(process.argv[2] || 701),
  count = Number(process.argv[3] || 40);

function sample(look, greedy) {
  const { body, kinds, choices = kinds } = looks.LOOKS[look],
    check = fairness.of(look),
    seen = new Set(),
    automatic = [],
    walks = { 8: 0, 14: 0 };
  for (let seed = first; seed < first + count; seed++) {
    const random = kitchens.seeded(seed),
      pick = list => list[Math.floor(random() * list.length)],
      route = kitchens.starter(look),
      clears = floor => getsThrough(rules.onFloor(route, floor), body);
    while (route.length < 14) {
      const { offered, spotsFor } = kitchens.offer(route, random, look)(),
        moves = offered.map((kind, i) => {
          seen.add(kind);
          assert(choices.includes(kind));
          const open = spotsFor[i].filter(s => s.state === 'open');
          assert(open.length);
          return open.map(({ floor, slot }) => ({ floor, slot, kind }));
        });
      assert.equal(new Set(offered).size, offered.length);
      assert(moves.length > 0 && moves.length <= 3);
      // Always take the same two draws. Try to convert a previously blocked floor, last match wins.
      let choice = pick(pick(moves));
      for (const move of moves.flat()) {
        const floor = rules.onFloor([...route, move], move.floor);
        assert(check.fair(floor) && check.passable(floor));
        if (greedy && !clears(move.floor) && getsThrough(floor, body)) choice = move;
      }
      route.push(choice);
      if (!(route.length in walks)) continue;
      const code = kitchens.encode(route);
      assert.deepEqual(kitchens.decode(code, look), route);
      let through = 0;
      for (let floor = 0; floor < rules.FLOORS; floor++) if (clears(floor)) through++;
      walks[route.length] += through;
      if (through === rules.FLOORS) automatic.push({ seed, size: route.length, code });
    }
  }
  console.log(look, { greedy, first, count, kindsOffered: seen.size, walks, automatic });
}

// A counterexample to the idea that a long route must require taps. The original chooser consumed
// seed 132 for offers only. Replay the actual placements, including three old rolling hazards.
function replayOriginal() {
  const look = 'newyear',
    code = 'caiambrabddeeegrosprjealhckr',
    route = kitchens.starter(look),
    random = kitchens.seeded(132);
  for (const trap of kitchens.decode(code, look).slice(route.length)) {
    const { offered, spotsFor } = kitchens.offer(route, random, look, true)(),
      index = offered.indexOf(trap.kind);
    assert(index >= 0);
    assert(spotsFor[index].some(s => s.floor === trap.floor && s.slot === trap.slot && s.state === 'open'));
    route.push(trap);
  }
  assert.equal(kitchens.encode(route), code);
  for (let floor = 0; floor < rules.FLOORS; floor++) {
    const traps = rules.onFloor(route, floor);
    assert(fairness.of(look).fair(traps));
    assert(getsThrough(traps, looks.LOOKS[look].body));
  }
  console.log('Original New Year offers, seed 132: four unassisted floors at 14 traps.');
}

for (const look of process.argv[4] ? [process.argv[4]] : Object.keys(looks.LOOKS)) {
  sample(look, false);
  sample(look, true);
  if (look === 'newyear') replayOriginal();
}
