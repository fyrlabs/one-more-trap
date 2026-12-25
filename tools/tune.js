// Plays every trap, every pair of traps and rounds of simulated players with the rules as they are, and prints what comes
// out. Change a number at the top of src/rules.js or in a trap's entry there, run this again, and it shows what moved.
// Usage: node tools/tune.js [look]    about a minute
const { execFile } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const game = require('../test/load.js');
const { trapsOf, pairsOf, changedTraps } = require('../test/measure.js');
const { PLAYERS, playRounds } = require('../test/sim.js');

const ROUNDS = 12,
  FRAME = 1000 / 60;
const KEPT = path.join(
  os.tmpdir(),
  `one-more-trap-tune-${createHash('sha1').update(__dirname).digest('hex').slice(0, 8)}.json`
);

const { LOOKS } = game.looks,
  words = { kitchen: game.kitchenWords, christmas: game.christmasWords, newyear: game.newYearWords };
const nameOf = (look, id) => words[look].traps[id]?.name ?? id; // the last run may know one that is gone

function measure(look) {
  return {
    traps: trapsOf(look),
    pairs: pairsOf(look),
    players: Object.fromEntries(PLAYERS.map(player => [player[0], playRounds(look, player, 'any', ROUNDS)]))
  };
}

// `now`, and what it was the last time if that is something else.
const show = (now, before) =>
  before === undefined || String(before) === String(now) ? `${now}` : `${now} (was ${before})`;
function printTable(rows) {
  const widths = rows[0].map((_, i) => Math.max(...rows.map(row => row[i].length)));
  for (const row of rows) console.log(('  ' + row.map((cell, i) => cell.padEnd(widths[i] + 3)).join('')).trimEnd());
}

function printLook(look, now, before = {}) {
  const old = Object.fromEntries((before.traps || []).map(trap => [trap.id, trap]));
  const stops = ({ stops, spots }) =>
    !spots ? 'fits nowhere: too hard' : !stops ? 'no, it only changes how they go' : `at ${stops} of ${spots} spots`;
  const time = ({ window }) => (window ? `${Math.round(window * FRAME)} ms` : '');
  console.log(`\n${look.toUpperCase()}\n`);
  printTable([
    ['Trap', 'Stops who only walks', 'Time in which one hop works'],
    ...now.traps.map(trap => {
      const was = old[trap.id];
      return [nameOf(look, trap.id), show(stops(trap), was && stops(was)), show(time(trap), was && time(was))];
    })
  ]);

  for (const [what, title] of [
    ['helps', 'Pairs that help: after the first, the second needs no hop'],
    ['hurts', 'Pairs that hurt: after the first, the usual hop over the second fails']
  ]) {
    const list = now.pairs[what],
      was = before.pairs?.[what],
      names = Object.keys({ ...list, ...was });
    console.log(
      `\n  ${title}. ${show(Object.keys(list).length, was && Object.keys(was).length)} pairs, and how many spots apart`
    );
    for (const name of names) {
      const words = name
        .split(' > ')
        .map(id => nameOf(look, id))
        .join(', then ');
      const apart = pairs => pairs?.[name]?.join(' ') ?? 'none';
      console.log(`    ${words.padEnd(32)}${show(apart(list), was && apart(was))}`);
    }
  }

  console.log('');
  printTable([
    ['Player', 'Traps beaten, low to high', 'First break', 'Round', 'Near misses in ten runs'],
    ...Object.entries(now.players).map(([name, result]) => {
      const was = before.players?.[name];
      const cells = ({ beaten, firstBreak, minutes, nearMisses }) => [
        beaten.join(' '),
        `${Math.round(firstBreak)} s`,
        `${minutes.toFixed(1)} min`,
        (nearMisses * 10).toFixed(1)
      ];
      return [name, ...cells(result).map((cell, i) => show(cell, was && cells(was)[i]))];
    })
  ]);
}

function readLast() {
  try {
    return JSON.parse(fs.readFileSync(KEPT, 'utf8'));
  } catch {
    return {};
  }
}

// Each look in a process of its own, side by side.
const measureApart = look =>
  new Promise((resolve, reject) =>
    execFile(process.execPath, [__filename, '--measure', look], { maxBuffer: 1e8 }, (error, out) =>
      error ? reject(error) : resolve(JSON.parse(out))
    )
  );

async function main(chosen) {
  const names = chosen ? [chosen] : Object.keys(LOOKS);
  if (chosen && !LOOKS[chosen]) throw new Error(`No look called ${chosen}. There are ${Object.keys(LOOKS)}.`);
  const last = readLast(),
    results = await Promise.all(names.map(measureApart));
  names.forEach((look, i) => printLook(look, results[i], last[look]));
  fs.writeFileSync(
    KEPT,
    JSON.stringify({ ...last, ...Object.fromEntries(names.map((look, i) => [look, results[i]])) })
  );
  const changed = changedTraps();
  if (!changed.length) return console.log('\nEvery trap plays as it does in links that people have sent.');
  console.log(
    '\nThese traps now play differently than in links that people have sent. For one that is live, change it back.'
  );
  console.log('For one that is not, put its new number in RECORD in test/measure.js.\n');
  for (const [id, number] of changed) console.log(`  ${id}: ${number}`);
}

if (process.argv[2] === '--measure') console.log(JSON.stringify(measure(process.argv[3])));
else main(process.argv[2]);
