// Plays every trap alone and every pair at every distance, in every look, and compares it with what is on record in
// test/record/. A change that is meant is put on record with `npm run record`, in the same commit.
const assert = require('assert'),
  test = require('node:test');
const fs = require('fs');
const { rules, looks, fairness } = require('./load.js');
const { PLENTY, getsThrough, hopWindow, spareFrames, recordNow, recordFile } = require('./measure.js');

const { TRAPS, KIND, SLOTS, TIMED } = rules;
const LEAST_SPARE = 2, // frames between a runner that walks through and what falls
  LEAST_WINDOW = 9; // frames in which one hop over a trap works, with a tap or a long press

// 'forks > cleaver 01:x,0,0 02:...' as {name, cells: {'01': 'x,0,0', ...}}
const parse = lines =>
  new Map(
    lines
      .trim()
      .split('\n')
      .map(line => {
        const cells = line.split(' '),
          first = cells.findIndex(cell => /[:#]/.test(cell));
        return [
          cells.slice(0, first).join(' '),
          Object.fromEntries(cells.slice(first).map(cell => (cell[0] === '#' ? ['all', cell] : cell.split(':'))))
        ];
      })
  );
function changesIn(look, now) {
  const before = parse(fs.readFileSync(recordFile(look), 'utf8')),
    after = parse(now),
    changes = [];
  for (const name of new Set([...before.keys(), ...after.keys()])) {
    const [was = {}, is = {}] = [before.get(name), after.get(name)];
    for (const spots of new Set([...Object.keys(was), ...Object.keys(is)]))
      if (was[spots] !== is[spots]) changes.push(`${look}: ${name} at ${spots}: ${was[spots]} is now ${is[spots]}`);
  }
  return changes;
}

test('a trap keeps its letter in links for good', () => {
  // Add new ones at the end, here and in src/rules.js. Never move one.
  const inOrder =
    'forks burner cleaver toaster pin butter syrup pepper grater mouse spatula lights icicle snowball storm train dance ' +
    'helium rocket blower downdraft';
  assert.strictEqual(TRAPS.join(' '), inOrder);
});

test('every trap and every pair plays as it is on record', async () => {
  const changes = (await recordNow()).flatMap(([look, lines]) => changesIn(look, lines)),
    shown = changes.slice(0, 40).join('\n');
  assert(!changes.length, `${changes.length} floors changed. Is that meant? Then: npm run record\n${shown}`);
});

const floorsWith = (first, second) =>
  Array.from({ length: SLOTS }, (_, one) => one).flatMap(one =>
    Array.from({ length: SLOTS - 1 - one }, (_, i) => [
      { floor: 0, slot: one, kind: KIND[first] },
      { floor: 0, slot: one + 1 + i, kind: KIND[second] }
    ])
  );

test('butter and honey get a walker past what falls with frames to spare', () => {
  for (const [look, { kinds, body }] of Object.entries(looks.LOOKS))
    for (const second of kinds.filter(kind => TIMED.has(kind)))
      for (const first of ['butter', 'syrup'].filter(id => kinds.includes(KIND[id])))
        for (const floor of floorsWith(first, TRAPS[second])) {
          const spare = spareFrames(floor, body),
            where = `${look}: ${first} in ${floor[0].slot + 1}, ${TRAPS[second]} in ${floor[1].slot + 1}`;
          assert(spare >= LEAST_SPARE && spare < PLENTY, `${where}: ${spare} frames to spare`);
        }
});

test('one hop over a trap always has a fair window', () => {
  for (const [look, { kinds, body }] of Object.entries(looks.LOOKS))
    for (const kind of kinds)
      for (let slot = 0; slot < SLOTS; slot++) {
        const floor = [{ floor: 0, slot, kind }];
        if (fairness.of(look).spot([], kind, 0, slot) !== 'open' || getsThrough(floor, body)) continue;
        const { frames } = hopWindow(floor, body);
        assert(frames >= LEAST_WINDOW, `${look}: ${TRAPS[kind]} in ${slot + 1}: ${frames} frames`);
      }
});
