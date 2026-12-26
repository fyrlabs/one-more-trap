// What players found while playing, each as the rule it should follow. Every one of these was wrong once. When a player
// finds something new, it gets a test here that fails first, and then the fix.
const assert = require('assert'),
  test = require('node:test');
const fs = require('fs'),
  path = require('path');
const { rules, fairness, kitchens, ROOT } = require('./load.js');
const { stage, random } = require('./stage.js');
const { walk, getsThrough } = require('./measure.js');
const {
  PHONE,
  SHORT,
  SUMMER,
  CHRISTMAS,
  NEW_YEAR,
  DAYS,
  LOOKS,
  isOpen,
  pick,
  wait,
  playUntil,
  onOneFloor
} = require('./helpers.js');

test('a dangerous trap alone always asks a walker for a hop, wherever it is offered', () => {
  for (const [look, { kinds, body }] of Object.entries(LOOKS))
    for (const kind of kinds)
      for (let slot = 0; slot < rules.SLOTS; slot++) {
        const trap = { floor: 0, slot, kind };
        if (fairness.of(look).spot([], kind, 0, slot) !== 'open') continue;
        if (rules.ruleOf[kind].solid)
          assert(
            !getsThrough([trap], body),
            `${look}: nobody has to hop over ${rules.TRAPS[kind]} in spot ${slot + 1}`
          );
        else assert(rules.SOFT.has(kind) || rules.TRAPS[kind] === 'lights');
      }
});

test('one trap can make the next one easier: butter and honey each get a walker past every falling trap', () => {
  const { KIND, SLOTS, TIMED } = rules;
  for (const [look, { kinds, body }] of Object.entries(LOOKS))
    for (const soft of [KIND.butter, KIND.syrup].filter(kind => kinds.includes(kind)))
      for (const falls of kinds.filter(kind => TIMED.has(kind)))
        for (let one = 0; one < SLOTS; one++)
          for (let two = one + 1; two < SLOTS; two++) {
            const floor = [
                { floor: 0, slot: one, kind: soft },
                { floor: 0, slot: two, kind: falls }
              ],
              names = floor.map(({ slot, kind }) => `${rules.TRAPS[kind]} in spot ${slot + 1}`);
            assert(!getsThrough([floor[1]], body), look);
            assert(getsThrough(floor, body), `${look}: ${names.join(', then ')}`);
          }
  // Nobody wrote that down for a pair, so the same two can undo each other: butter makes up for what honey lost.
  const { syrup, butter, cleaver } = KIND,
    [first, second, fourth] = [
      [0, butter],
      [1, syrup],
      [3, cleaver]
    ].map(([slot, kind]) => ({ floor: 0, slot, kind }));
  assert(getsThrough([second, fourth], 'egg'));
  assert(!getsThrough([first, second, fourth], 'egg'));
});

test('a launch clears the next low hazard without input, in every look', () => {
  for (const [look, { body }] of Object.entries(LOOKS)) {
    const floor = kitchens.decode('bdca', look),
      [launch, danger] = floor,
      check = fairness.of(look);
    assert.strictEqual(kitchens.encode(floor), 'bdca');
    assert.strictEqual(check.spot([danger], launch.kind, 0, launch.slot), 'open');
    assert.strictEqual(check.spot([launch], danger.kind, 0, danger.slot), 'open');
    assert(!getsThrough([danger], body));
    assert(getsThrough(floor, body));
    const { game, state } = onOneFloor(DAYS[look], [1, 'toaster'], [2, 'forks']);
    while (state.egg.distance < rules.slotAt(2) && state.mode === 'run') game.tick();
    assert(state.egg.height > rules.solidAt(danger.kind, 2, 0).top);
    assert(state.trail.length > 0 && state.trail.length <= game.state.egg.frames);
    for (let i = 0; i < 60 && !state.fallLeft; i++) game.tick();
    assert(state.fallLeft && !state.trail.length);
  }
});

test('a dance floor brings the last safe long press forward by 16 frames', () => {
  const pair = kitchens.decode('aqcs', 'newyear'),
    check = fairness.of('newyear');
  assert(check.fair(pair));
  assert.strictEqual(check.spot([pair[1]], pair[0].kind, 0, 0), 'open');
  // Press at a time, not a position. A press while already bouncing may be buffered for the next landing.
  function wins(traps, wait) {
    const egg = rules.newEgg('balloon');
    for (let i = 0; i < 150; i++) {
      const result = rules.step(egg, traps, { pressed: i === wait, held: i >= wait && i < wait + 30 });
      if (result !== 'run') return result === 'exit';
    }
    return false;
  }
  for (let frame = 0; frame < 40; frame++) {
    assert.strictEqual(wins([pair[1]], frame), frame <= 26);
    assert.strictEqual(wins(pair, frame), frame <= 10);
  }
});

test('a gust depends on incoming speed, leaves low passes alone and can undo a free landing', () => {
  function eventsIn(code) {
    const traps = kitchens.decode(code, 'newyear'),
      egg = rules.newEgg('balloon'),
      log = [];
    for (let i = 0; i < 110; i++) {
      const events = [],
        result = rules.step(egg, traps, { pressed: false, held: false }, events);
      for (const { type } of events) log.push([type, egg.frames, Math.round(egg.vy)]);
      if (result !== 'run') break;
    }
    return log;
  }
  assert.deepStrictEqual(eventsIn('bu'), []);
  assert.deepStrictEqual(eventsIn('aqbu'), eventsIn('aq'));
  assert.deepStrictEqual(eventsIn('arbu'), [['float', 16, 260], ['gust', 32, -146], ['thud', 50, 0]]);
  assert.deepStrictEqual(eventsIn('adbu'), [['toast', 16, 450], ['gust', 32, -218], ['thud', 44, 0]]);
  assert.strictEqual(eventsIn('ar').at(-1)[1], 68);
  const before = kitchens.decode('arca', 'newyear'),
    after = kitchens.decode('arbuca', 'newyear');
  assert.strictEqual(fairness.of('newyear').spot(before, rules.KIND.downdraft, 0, 1), 'open');
  assert(getsThrough(before, 'balloon'));
  assert(!getsThrough(after, 'balloon'));
});

test('high hops need later timing around the fan, with a fair window remaining', () => {
  const pair = kitchens.decode('buca', 'newyear');
  assert(fairness.of('newyear').fair(pair));
  for (let frame = 0; frame < 80; frame++) {
    const input = { hopAt: rules.START + frame * rules.RUN_A_FRAME, hold: 30 };
    assert.strictEqual(getsThrough([pair[1]], 'balloon', input), frame >= 26 && frame <= 51);
    assert.strictEqual(getsThrough(pair, 'balloon', input), frame >= 41 && frame <= 51);
  }
});

test('free and friend offers use the new roster, daily offers and old links keep the original', () => {
  const { game, state } = stage(...PHONE, { hash: '#n-bdcafrhaql' }),
    { downdraft, pin } = rules.KIND;
  assert.strictEqual(kitchens.encode(kitchens.decode('ce', 'newyear')), 'ce');
  assert.strictEqual(kitchens.decode('bu', 'christmas'), null);
  assert.strictEqual(kitchens.decode('bu', 'kitchen'), null);
  for (const kind of ['friend', 'daily', 'free']) {
    Object.assign(state, { kind, day: 9 });
    game.lookAhead();
    game.offerTraps();
    assert.strictEqual(state.offered[0], kind === 'daily' ? pin : downdraft);
    assert(!state.offered.includes(kind === 'daily' ? downdraft : pin));
    assert(state.spotsFor.every(list => list.some(isOpen)));
    assert.strictEqual(state.aim, -1);
  }
});

test('running with reduced motion keeps the same seeded choices after a win', () => {
  const play = calm => {
    const played = stage(...PHONE, { calm, hash: '#n-bdcafrhaql' }),
      { game, state } = played;
    game.random = kitchens.seeded(857);
    game.launch();
    playUntil(played, 'pick');
    const first = state.offered;
    game.choose(0);
    game.place(state.spots.find(isOpen));
    playUntil(played, 'back');
    game.goOn();
    playUntil(played, 'pick');
    return [first, state.offered, game.random()];
  };
  assert.deepStrictEqual(play(true), play(false));
});

test('placement shows and announces only fair spots, even when a launch could clear a hazard', () => {
  const said = [],
    played = stage(...SHORT, { hash: '#n-ca', say: words => said.push(words) }),
    { game, state } = played,
    kind = rules.KIND.toaster;
  state.offered = [kind];
  state.spotsFor = [fairness.of('newyear').spots(state.kitchen, kind)];
  game.showOffer();
  game.choose(0);
  assert.strictEqual(state.spots, state.spotsFor[0]);
  assert.strictEqual(said.at(-1), 'Party popper. Pick a spot.');
  assert.doesNotMatch(played.wordsOnScreen(), /wings|no hop/i);
  game.pressKey('ArrowRight');
  game.pressKey('ArrowRight');
  assert.strictEqual(said.at(-1), 'Floor 1, spot 2.');
  game.pressKey('Enter');
  assert.strictEqual(kitchens.encode(state.kitchen), 'cabd');
});

test('a close shave gets a cue, a hit and a high hop do not, and calm mode omits the trail', () => {
  for (const calm of [true, false]) {
    const { game, state } = stage(...SHORT, { hash: '#n-ca', calm });
    for (const [press, expected] of [[50, true], [40, false], [60, false]]) {
      game.launch();
      while (state.floor < 0) game.tick();
      for (let i = 0; i < 70 && state.mode === 'run'; i++) {
        if (i === press) game.press();
        if (i === press + 7) game.release();
        game.tick();
        assert.strictEqual(state.trail.length, 0);
      }
      assert.strictEqual(state.escapeFrame > 0, expected);
      assert.strictEqual(state.mode, press === 60 ? 'dead' : 'run');
      game.draw();
    }
    game.openLink('#n-bdca');
    game.launch();
    while (state.floor < 0 || state.egg.frames < 55) game.tick();
    assert.strictEqual(state.trail.length > 0, !calm);
  }
});

test('no code names a pair of traps, and none outside its own entry names one at all', () => {
  const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\/\/.*/g, ''),
    named = text => rules.TRAPS.filter(id => new RegExp(`\\b${id}\\b`).test(text));
  const [before, after] = read('src/rules.js').split('const RULES = {'),
    table = after.slice(0, after.indexOf('\n  };'));
  // Every entry names one trap: its own. The name of a sound can be the name of a trap.
  const entries = table.split(/^ {4}(?=\w+: \{)/m).slice(1);
  assert.strictEqual(entries.length, rules.TRAPS.length);
  entries.forEach((entry, kind) =>
    assert.deepStrictEqual(named(entry.replace(/says: '\w+'/g, '')), [rules.TRAPS[kind]])
  );
  // Everything else asks what a trap does. There are two lists: the traps of each look, and how a card shows one.
  const lists = {
    'src/looks.js': /const LOOKS = \{[^]*?\n {2}\};/,
    'src/chooser.js': /const LOOPS = \{[^]*?\n {2}\};/
  };
  assert.deepStrictEqual(named(before + after.slice(table.length)), []);
  for (const name of fs.readdirSync(path.join(ROOT, 'src'))) {
    const file = 'src/' + name;
    if (file === 'src/rules.js' || file === 'src/sound.js') continue;
    const text = read(file).replace(lists[file], '');
    assert(!lists[file] || text !== read(file), file);
    assert.deepStrictEqual(named(text.replace(/pointerType !== 'mouse'/, '')), [], file);
  }
});

test('a trap that throws or pushes back does it every time, not once', () => {
  const egg = rules.newEgg(),
    traps = [{ floor: 0, slot: 2, kind: rules.KIND.spatula }];
  let throws = 0;
  for (let i = 0; i < 700; i++) {
    const events = [];
    if (rules.step(egg, traps, { pressed: false, held: false }, events) !== 'run') break;
    throws += events.filter(({ type }) => type === 'flip').length;
  }
  assert(throws > 5);
});

test('every trap reacts to what runs past it, in every look', () => {
  for (const [look, date] of Object.entries(DAYS))
    for (const kind of LOOKS[look].kinds) {
      const id = rules.TRAPS[kind],
        { game, state } = onOneFloor(date, [rules.ruleOf[kind].moves > 0 ? 1 : 2, id]),
        { traps } = game.theme(),
        draw = traps[id];
      // Draws it as it is now, and as it would be with nobody near.
      const pictureOf = pose => {
        const { game: other, canvas } = pictures;
        const ctx = canvas.getContext('2d');
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(1, 0, 0, 1, 80, 130);
        other.theme().traps[id](pose);
        return ctx.getImageData(0, 0, canvas.width, canvas.height).data.join();
      };
      const pictures = stage(160, 150, { date });
      const poses = [];
      traps[id] = pose => {
        poses.push(pose);
        draw(pose);
      };
      for (let i = 0; i < 160 && state.floor < 1 && state.mode === 'run'; i++) {
        game.tick();
        if (i % 4 === 0 || state.mode !== 'run') game.draw(1);
      }
      for (let i = 0; i < 6; i++) {
        game.tick();
        game.draw(1);
      }
      const nobody = {
        sinceFired: 9,
        hasFired: false,
        sinceHit: 9,
        gap: -999,
        height: 0,
        tug: 0,
        off: false,
        frames: 0
      };
      const reactions = poses.filter(pose => pictureOf(pose) !== pictureOf({ ...pose, ...nobody }));
      assert(reactions.length > 2, `${look}: ${id} takes no notice`);
    }
});

test('every card in Pick a trap moves, in every look and also with less motion', () => {
  for (const date of [SUMMER, CHRISTMAS, NEW_YEAR])
    for (const calm of [false, true]) {
      const played = stage(...PHONE, { date, calm }),
        { game, state, canvas } = played,
        { kinds } = LOOKS[game.lookName()],
        ctx = canvas.getContext('2d');
      for (const kind of kinds) {
        const pictures = new Set();
        for (let count = 0; count < 120; count += 6) {
          state.time = 5 + count / 60;
          game.drawLoop(kind, 0, 0, 172, 89, count);
          pictures.add(ctx.getImageData(0, 0, 172, 89).data.join());
        }
        assert(pictures.size > 8, `${rules.TRAPS[kind]} stands still in ${game.lookName()}, calm ${calm}`);
      }
    }
});

// Fairness as it is, but with only these kinds fitting anywhere.
function onlyTheseFit(t, look, fits) {
  const real = fairness.of(look);
  t.mock.method(fairness, 'of', () => ({ ...real, spot: (_, kind) => (fits(kind) ? 'open' : 'cruel') }));
}

test('a trap is offered only when it fits somewhere, and the game ends when none does', t => {
  const { kinds } = LOOKS.kitchen,
    offerWith = fits => {
      onlyTheseFit(t, 'kitchen', fits);
      const played = stage(...SHORT, { hash: '#k-caiambhdterfsgehqfnfjg' });
      Object.assign(played.state, { sentTraps: 0, kind: 'free', mode: 'won' });
      playUntil(played, kinds.some(fits) ? 'pick' : 'over');
      t.mock.restoreAll();
      return played;
    };
  const two = offerWith(kind => kind === kinds[2] || kind === kinds[11]);
  assert.deepStrictEqual([...two.state.offered].sort(), [kinds[2], kinds[11]].sort());
  two.game.tick();
  wait(two, 40);
  two.game.pressKey('2');
  assert.strictEqual(two.state.mode, 'build');
  assert(two.state.spots.some(isOpen));

  assert(offerWith(() => false).state.isFull);
});

test('an offered trap has a fair spot, in every look and for the whole game', () => {
  for (const look of Object.keys(LOOKS))
    for (let round = 0; round < 3; round++) {
      const kitchen = kitchens.starter(look);
      while (kitchen.length < 20) {
        const { offered, spotsFor } = kitchens.offer(kitchen, random, look)(),
          choices = spotsFor.map(spots => spots.filter(isOpen));
        if (!offered.length) {
          const { kinds, choices = kinds } = LOOKS[look];
          for (const kind of choices) assert(!fairness.of(look).spots(kitchen, kind).some(isOpen));
          break;
        }
        assert.strictEqual(new Set(offered).size, offered.length);
        assert(offered.filter(kind => rules.SOFT.has(kind)).length < 2);
        for (const open of choices) assert(open.length, `${look}: a trap without a spot`);
        const i = Math.floor(random() * offered.length),
          { floor, slot } = pick(choices[i]);
        kitchen.push({ floor, slot, kind: offered[i] });
      }
    }
});

test('what falls comes down fast, stays a moment, and goes back up slowly', () => {
  const { TIMED, SLOTS, ruleOf } = rules;
  assert(TIMED.size > 0);
  for (const kind of TIMED)
    for (let slot = 0; slot < SLOTS; slot++) {
      const atRest = rules.solidAt(kind, slot, 0),
        isResting = ({ bottom, top }) => Math.abs(bottom - atRest.bottom) + Math.abs(top - atRest.top) < 0.01,
        at = frame => rules.solidAt(kind, slot, 3 * ruleOf[kind].period + frame);
      let lands = 0;
      while (!(at(lands).bottom === 0 && at(lands - 1).bottom > 0)) lands++;
      let falls = 0,
        rises = 0,
        stays = 0;
      while (!isResting(at(lands - falls))) falls++;
      while (at(lands + stays).bottom === 0) stays++;
      while (!isResting(at(lands + rises))) rises++;
      assert(atRest.bottom > 40, 'high enough to run under');
      assert(falls <= 6, `falls in ${falls} frames`);
      assert(stays >= 5, `lies there for ${stays} frames`);
      assert(rises > 40, `is back up in ${rises} frames`);
    }
});

test('honey stops a slide, and a slide lasts through a hop', () => {
  const { KIND, newEgg, step } = rules;
  const speeds = (traps, press) => {
    const egg = newEgg(),
      floor = traps.map(([slot, id]) => ({ floor: 0, slot, kind: KIND[id] })),
      film = [];
    for (let i = 0; i < 110; i++) {
      const { distance } = egg;
      if (step(egg, floor, { pressed: i === press, held: i >= press && i < press + 7 }) !== 'run') break;
      film.push({ ...egg, speed: egg.distance - distance });
    }
    return film;
  };
  const wading = speeds([
    [0, 'butter'],
    [1, 'syrup']
  ]).filter(({ stuck }) => stuck);
  assert(wading.length > 20 && wading.every(({ slide, speed }) => !slide || speed < 3));
  assert(wading.slice(1).every(({ slide }) => slide === 0));
  // In the air nothing slows it down.
  const inAir = speeds([[1, 'butter']], 50).filter(({ grounded }) => !grounded);
  assert(inAir.length > 10);
  assert(inAir.every(({ speed }) => Math.abs(speed - inAir[0].speed) < 0.01));
});

test('honey slows and holds, butter and ice speed up, and the runner leans to match', () => {
  const { KIND, RUN_A_FRAME } = rules;
  // How far a runner gets in one frame, right on top of a trap, and whether it can hop there.
  const on = id => {
    const egg = { ...rules.newEgg(), distance: rules.slotAt(2) },
      traps = [{ floor: 0, slot: 2, kind: KIND[id] }],
      go = pressed => rules.step(egg, traps, { pressed, held: pressed });
    go(false);
    const before = egg.distance;
    go(true);
    return { speed: (egg.distance - before) / RUN_A_FRAME, hops: !egg.grounded };
  };
  assert(on('syrup').speed < 0.7 && !on('syrup').hops);
  assert(on('butter').speed > 1.3 && on('butter').hops);

  for (const [date, id, isRight] of [
    [SUMMER, 'butter', lean => lean < -0.3],
    [CHRISTMAS, 'butter', lean => lean < -0.3],
    [SUMMER, 'syrup', lean => lean > 0.15],
    [CHRISTMAS, 'syrup', lean => lean > 0.15],
    [NEW_YEAR, 'syrup', lean => lean > 0.15]
  ]) {
    const { game, state } = stage(...PHONE, { date });
    state.kitchen = [{ floor: 0, slot: 0, kind: rules.KIND[id] }];
    game.launch();
    const leans = [];
    while (state.floor < 1) {
      game.tick();
      game.draw(1);
      leans.push(state.posture.lean);
    }
    assert(leans.some(isRight), id);
    assert(Math.abs(leans.at(-1)) < 0.05, id + ', upright again');
  }
});

test('a hop off ice or butter looks slippery until it lands', () => {
  // Answers whether the feet are out from under it, in the air and right after it lands.
  const hopWith = (id, slot) => {
    const { game, state } = stage(...PHONE, { date: CHRISTMAS });
    state.kitchen = [{ floor: 0, slot, kind: rules.KIND[id] }];
    game.launch();
    while (state.floor < 0 || state.egg.distance < 160) game.tick();
    state.pressed = true;
    const inAir = [];
    do {
      game.tick();
      inAir.push(state.posture.skids);
    } while (!state.egg.grounded);
    const landed = inAir.pop();
    return [new Set(inAir), landed, state.egg.slide > 0];
  };
  const [onIce, landed, isSliding] = hopWith('butter', 1);
  assert.deepStrictEqual([...onIce], [true]);
  assert.strictEqual(landed, isSliding);
  assert(isSliding, 'a tap on ice lands on its feet too late');
  assert.deepStrictEqual([...hopWith('forks', 4)[0]], [false]);
});

test('a near miss widens the eyes in every look, whatever came close', () => {
  const { KIND, START, RUN_A_FRAME } = rules;
  const scares = (traps, body, hop) => walk(traps, body, hop).nearMisses;
  for (const { kinds, body } of Object.values(LOOKS))
    for (const kind of kinds) {
      const { solid, moves } = rules.ruleOf[kind],
        trap = [{ floor: 0, slot: moves > 0 ? 0 : 2, kind }];
      if (!solid) {
        assert.strictEqual(scares(trap, body), 0, rules.TRAPS[kind]);
        continue;
      }
      // Some hops get over it with room to spare, and some only just.
      const seen = new Set();
      for (let at = 0; at < 60; at++)
        for (const hold of [5, 7, 9, 30]) {
          const hop = { hopAt: START + at * RUN_A_FRAME, hold };
          if (getsThrough(trap, body, hop)) seen.add(scares(trap, body, hop) > 0);
        }
      assert(seen.has(true), rules.TRAPS[kind]);
      // What drops from the ceiling always comes down right in front of whoever hops over it.
      if (!rules.TIMED.has(kind)) assert(seen.has(false), rules.TRAPS[kind]);
    }

  // In the game. Skidding out from under the cleaver is close, and it keeps its calm where nothing is near.
  const run = (...floor) => {
    const { game, state } = stage(...PHONE, { date: SUMMER });
    state.kitchen = floor.map(([slot, id]) => ({ floor: 0, slot, kind: KIND[id] }));
    game.launch();
    for (let i = 0; i < 110 && state.floor < 1; i++) game.tick();
    return state;
  };
  assert(run([1, 'butter'], [2, 'cleaver']).scaredAt > 0);
  assert(run([1, 'butter']).scaredAt < 0);
});

// Sends a runner along a floor with one trap. It hops once, `from` that far before the trap, for `hold` frames.
function meet(name, look, { from = -Infinity, hold = 0, slot = 2 } = {}) {
  const egg = rules.newEgg(LOOKS[look].body),
    trap = { floor: 0, slot, kind: rules.KIND[name] },
    types = [];
  let hopped = -1,
    highest = 0,
    landed = 0;
  for (let i = 0; i < 700; i++) {
    const events = [];
    if (hopped < 0 && rules.slotAt(slot) - egg.distance <= from) hopped = i;
    const since = hopped < 0 ? -1 : i - hopped,
      result = rules.step(egg, [trap], { pressed: since === 0, held: since >= 0 && since < hold }, events);
    types.push(...events.map(({ type }) => type));
    highest = Math.max(highest, egg.height);
    if (types.at(-1) === 'thud') landed ||= egg.distance;
    if (result !== 'run') return { ok: result === 'exit', types, highest, landed, frames: i };
  }
  return { ok: false, types, highest, landed };
}

test('a trap does what its picture says, in each look', () => {
  const TAP = { from: 32, hold: 5 },
    LONG = { from: 50, hold: 30 };
  // An icicle falls and breaks, and a small hop clears the heap.
  assert(!meet('icicle', 'christmas').ok && meet('icicle', 'christmas').types.includes('smash'));
  assert(meet('icicle', 'christmas', TAP).ok);
  assert(rules.solidAt(rules.KIND.snowball, 2, 60).top > rules.solidAt(rules.KIND.snowball, 2, 0).top * 1.8);
  // Hops fall short in a snowstorm.
  assert(meet('storm', 'christmas', LONG).landed < meet('lights', 'christmas', LONG).landed - 25);
  // A gift that lands on the train rides along, and one that runs into it breaks.
  const ride = meet('train', 'christmas', { from: 5, hold: 9, slot: 0 });
  assert(ride.ok && ride.types.includes('board') && ride.frames > meet('lights', 'christmas').frames + 20);
  assert(!meet('train', 'christmas', { slot: 0 }).ok);
  // The dance floor never pops a balloon, and helium takes it all the way up.
  const dance = meet('dance', 'newyear');
  assert(dance.ok && dance.types.filter(type => type === 'dance').length > 1);
  assert.strictEqual(meet('helium', 'newyear').highest, rules.CEILING - 25);
  // The rocket flies low, and a hop at the right moment clears it.
  assert(!meet('rocket', 'newyear').ok);
  assert(meet('rocket', 'newyear', { from: 90, hold: 9 }).ok);
  // The blower pushes back every time, until a long hop.
  assert(meet('blower', 'newyear').types.filter(type => type === 'push').length > 5);
  assert(meet('blower', 'newyear', { from: 50, hold: 30 }).ok);
});

test('the heading is level with the settings button', () => {
  for (const size of [[320, 568], PHONE, SHORT, [1440, 900]]) {
    const { game } = stage(...size, { date: SUMMER }),
      { ctx } = game.brush,
      { fillText } = ctx;
    let middle;
    ctx.fillText = (words, x, y) => {
      if (words !== 'One More Trap') return;
      const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = ctx.measureText('T');
      middle = y + (down - up) / 2;
    };
    game.draw();
    ctx.fillText = fillText;
    const [gear] = game.hotspots;
    assert(Math.abs(middle - (gear.y + gear.height / 2)) < 1, size.join(' x '));
  }
});

test('a runner sees what comes at it, and makes no jolly face before a hit', () => {
  for (const [date, id] of [
    [SUMMER, 'pin'],
    [CHRISTMAS, 'snowball'],
    [NEW_YEAR, 'rocket']
  ]) {
    const { game, state } = onOneFloor(date, [4, id]);
    while (state.mode === 'run') game.tick();
    assert(state.worry > 0.8, `${id}: ${state.worry}`);
  }
});
