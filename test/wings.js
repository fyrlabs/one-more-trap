// node test/wings.js — replay the same 40 seeds, choosing at random or favoring a winged spot.
// Keep sampling the same way in both runs, even when the player changes their mind.
const assert = require('node:assert/strict');
const { kitchens, rules, fairness } = require('./load.js');
const { stage } = require('./stage.js');
const { getsThrough } = require('./measure.js');
const { SHORT, DAYS, LOOKS, isOpen } = require('./helpers.js');

function sample(look, preferWings) {
  const { game, state } = stage(...SHORT, { date: DAYS[look] }),
    { body } = LOOKS[look],
    check = fairness.of(look);
  let free = 0, allFree = 0, lowest = 1;
  for (let seed = 1; seed <= 40; seed++) {
    const random = kitchens.seeded(seed),
      pick = list => list[Math.floor(random() * list.length)],
      route = kitchens.starter(look);
    game.newGame(route, { look });
    while (route.length < 8) {
      Object.assign(state, kitchens.offer(route, random, look)());
      game.showOffer();
      const kind = pick(state.offered),
        { floor, slot } = pick(state.spotsFor[state.offered.indexOf(kind)].filter(isOpen));
      let choice = { floor, slot, kind };
      for (const [i, candidate] of state.offered.entries()) {
        game.choose(i);
        for (const spot of state.spots.filter(isOpen)) {
          const trap = { floor: spot.floor, slot: spot.slot, kind: candidate },
            traps = rules.onFloor([...route, trap], spot.floor),
            dangerous = traps.some(t => rules.ruleOf[t.kind].solid);
          assert.equal(!!spot.winged, dangerous && getsThrough(traps, body));
          if (preferWings && spot.winged && !getsThrough(rules.onFloor(route, spot.floor), body)) choice = trap;
        }
      }
      route.push(choice);
    }
    const code = kitchens.encode(route);
    assert.equal(kitchens.encode(kitchens.decode(code, look)), code);
    let clears = 0;
    for (let floor = 0; floor < rules.FLOORS; floor++) {
      const traps = rules.onFloor(route, floor);
      assert(check.passable(traps) && check.fair(traps), code);
      lowest = Math.min(lowest, check.oddsOf(traps));
      if (getsThrough(traps, body)) clears++;
    }
    free += clears;
    if (clears === rules.FLOORS) allFree++;
  }
  console.log(look, preferWings ? 'favor saves' : 'random', { free, allFree, lowest });
}

for (const look of Object.keys(LOOKS)) {
  sample(look, false);
  sample(look, true);
}
