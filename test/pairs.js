// What two traps on one floor make of each other. No rule knows about pairs: this list is what comes out of the rules.
// Usage: node test/pairs.js [look]
const { rules, looks, fairness } = require('./load.js');

const { TRAPS, SLOTS, slotAt } = rules;

// Sends a runner along a floor. It hops once, when it gets to `hopAt`, or not at all. Answers true when it gets through.
function getsThrough(traps, body, { hopAt = Infinity, hold = 0 } = {}) {
  const egg = rules.newEgg(body);
  let sinceHop = -1;
  for (let i = 0; i < 900; i++) {
    if (sinceHop >= 0) sinceHop++;
    else if (egg.distance >= hopAt && egg.grounded) sinceHop = 0;
    const result = rules.step(egg, traps, { pressed: sinceHop === 0, held: sinceHop >= 0 && sinceHop < hold });
    if (result !== 'run') return result === 'exit';
  }
  return false;
}

// Where a player who knows this trap hops over it, when it stands alone.
function usualHop(trap, body) {
  const egg = rules.newEgg(body),
    { wait, long } = fairness.steadyPlayer([trap]).bestHop({ ...egg });
  for (let i = 0; i < wait; i++) rules.step(egg, [trap], { pressed: false, held: false });
  return { hopAt: egg.distance, hold: long ? 30 : 7 };
}

// Every pair that can be built, with a trap that lets a walker through before one that doesn't. helps: whoever only walks is caught by the
// second trap alone, and not after the first. hurts: the hop that always works for the second one fails after the first.
function pairsOf(look) {
  const { kinds, body } = looks.LOOKS[look],
    { spot } = fairness.of(look),
    found = { helps: {}, hurts: {} };
  const canStand = (traps, trap) => spot(traps, trap.kind, 0, trap.slot) === 'open';
  for (const second of kinds)
    for (let slot = 1; slot < SLOTS; slot++) {
      const next = { floor: 0, slot, kind: second };
      if (!canStand([], next) || getsThrough([next], body)) continue;
      const hop = usualHop(next, body);
      for (const first of kinds)
        for (let before = 0; before < slot; before++) {
          const trap = { floor: 0, slot: before, kind: first },
            floor = [trap, next];
          if (!canStand([], trap) || !getsThrough([trap], body)) continue;
          if (!canStand([trap], next) && !canStand([next], trap)) continue;
          const name = `${TRAPS[first]} > ${TRAPS[second]}`,
            note = list => (list[name] ??= new Set()).add(slot - before);
          if (getsThrough(floor, body)) note(found.helps);
          else if (hop.hopAt > slotAt(before) - 20 && getsThrough([next], body, hop) && !getsThrough(floor, body, hop))
            note(found.hurts);
        }
    }
  return found;
}

module.exports = { getsThrough, pairsOf };

if (require.main === module)
  for (const look of process.argv[2] ? [process.argv[2]] : Object.keys(looks.LOOKS))
    for (const [what, list] of Object.entries(pairsOf(look)))
      for (const [name, apart] of Object.entries(list))
        console.log(`${look}: ${name} ${what}, ${[...apart].sort().join(' or ')} apart`);
