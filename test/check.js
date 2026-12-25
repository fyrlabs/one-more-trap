// Plays the game the way people do: whole rounds, links between friends, today's kitchen, settings and holiday looks.
const assert = require('assert'),
  test = require('node:test');
const { rules, looks, fairness, kitchens, layout, config } = require('./load.js');
const { stage, autoplay, random } = require('./stage.js');
const { walk, getsThrough, pairsOf, changedTraps } = require('./measure.js');

const PHONE = [390, 760],
  SHORT = [390, 722]; // no spare height, so everything is at its usual place
const CHRISTMAS = new Date(2026, 11, 24),
  NEW_YEAR = new Date(2026, 11, 31),
  SUMMER = new Date(2027, 5, 1);

const isOpen = spot => spot.state === 'open';
const { LOOKS } = looks;
const codeOf = ({ state }) => kitchens.encode(state.kitchen);
const hashIn = message => message.slice(message.lastIndexOf('#'));
const pick = list => list[Math.floor(random() * list.length)];

function wait({ game }, ticks) {
  for (let i = 0; i < ticks; i++) game.tick();
  game.draw();
}
// Plays on until a screen shows. Without a player, every egg just runs into the first trap.
function playUntil(played, mode, player = () => {}) {
  for (let i = 0; i < 60000 && played.state.mode !== mode; i++) {
    player();
    played.game.tick();
  }
  assert.strictEqual(played.state.mode, mode);
}
function start(played) {
  played.game.tick();
  played.game.press();
  played.game.release();
}
function placeOne({ game, state }) {
  for (let i = 1; i < 4 && state.mode === 'pick'; i++) {
    game.tick();
    game.pressKey(String(i));
  }
  for (let i = 0; i < 400 && !(state.spots.length === 20 && state.spots.some(isOpen)); i++) game.tick();
  state.aim = state.spots.findIndex(isOpen);
  game.pressKey('Enter');
}

test('every kitchen the game lets a player build can be cleared, and fits in a link', () => {
  let cleared = 0,
    longest = 0;
  for (let round = 0; round < 6; round++) {
    const played = stage(...PHONE),
      { game, state } = played,
      player = autoplay(played);
    start(played);
    for (let i = 0; i < 60000 && state.mode !== 'over'; i++) {
      player();
      game.tick();
      assert(state.mode !== 'dead' && state.mode !== 'last', 'a planned run failed: ' + codeOf(played));
      if (state.mode === 'pick') {
        // Nothing is chosen and no spot shows until the player picks a trap.
        assert.strictEqual(state.chosen, -1);
        assert.strictEqual(state.spots.length, 0);
        game.pressKey(String(1 + Math.floor(random() * state.offered.length)));
      }
      if (state.mode === 'build' && state.spots.length === 20 && state.spots.some(isOpen)) {
        state.aim = state.spots.indexOf(pick(state.spots.filter(isOpen)));
        game.pressKey('Enter');
        cleared++;
        assert.deepStrictEqual(kitchens.decode(codeOf(played), game.lookName()), state.kitchen);
        longest = Math.max(longest, codeOf(played).length);
      }
    }
    assert.strictEqual(state.eggs, 6);
  }
  assert(cleared > 60);
  assert(longest <= 40);
});

test('a damaged link is refused', () => {
  for (const bad of ['', 'a', 'zz', 'aaaa', 'aw', '<b>', 'a'.repeat(200), undefined])
    assert.strictEqual(kitchens.decode(bad), null, String(bad));
  const { state } = stage(...PHONE, { hash: '#h-zzzz' });
  assert.strictEqual(state.kind, 'free');
  assert.match(state.note, /broken/);
});

test('links from the first days still open, and hold the cleaver and the spatula as they are now', () => {
  for (const [code, traps] of [
    ['caiamb', 3],
    ['cahanbdd', 4],
    ['caiambraoeeetbdhfbkcpkneaggl', 14]
  ])
    assert.strictEqual(stage(...PHONE, { hash: '#h-' + code }).state.sentTraps, traps);
});

test('a kitchen goes to a friend, gets a trap and comes back', () => {
  const sender = stage(...PHONE);
  start(sender);
  playUntil(sender, 'over');
  const dare = sender.message();
  assert.match(dare, /all six/);
  assert.match(dare, /-x1$/);

  const friend = stage(...PHONE, { hash: hashIn(dare) }),
    player = autoplay(friend);
  assert.strictEqual(friend.state.mode, 'ready');
  assert.deepStrictEqual(friend.state.challenge, { beat: false, passes: 1 });
  assert.strictEqual(codeOf(friend), codeOf(sender));
  start(friend);
  playUntil(friend, 'pick', player);
  placeOne(friend);
  playUntil(friend, 'back', player);
  const reply = friend.message();
  assert.match(reply, /I beat yours and added a trap\. Your turn/);
  assert.match(reply, /-b2$/);

  const again = stage(...PHONE, { hash: hashIn(reply) });
  assert.strictEqual(again.state.sentTraps, 5);
  assert.strictEqual(again.state.challenge.passes, 2);
  start(again);
  playUntil(again, 'over');
  assert.match(again.message(), /beat me too/);

  friend.game.pressKey(' '); // too soon: still meant for the egg
  assert.strictEqual(friend.state.mode, 'back');
  wait(friend, 40);
  friend.game.pressKey(' '); // or keep going instead
  playUntil(friend, 'pick', player);
});

test("today's kitchen: the same for everyone, saved, once a day, with a streak", () => {
  const saved = {},
    dayOne = day => new Date(2026, 11, 23 + day),
    open = (day, store = saved) => stage(...PHONE, { hash: '#today', saved: store, date: dayOne(day) });

  const first = open(1);
  assert.strictEqual(first.state.kind, 'daily');
  assert.strictEqual(codeOf(first), codeOf(open(1, {})));
  start(first);
  playUntil(first, 'pick', autoplay(first));
  placeOne(first);
  playUntil(first, 'dead');

  const later = open(1); // the page was closed and opened again
  assert.strictEqual(later.state.eggs, 5);
  assert.strictEqual(later.state.kitchen.length, 8);
  start(later);
  playUntil(later, 'over');
  assert.match(later.message(), /One More Trap, Dec 24: I beat 7 traps\n⭐💥💥💥💥💥💥\n/);
  assert.strictEqual(open(1).state.kind, 'free');

  const streakOn = day => {
    const played = open(day);
    start(played);
    playUntil(played, 'over');
    return JSON.parse(saved.daily).streak;
  };
  assert.strictEqual(streakOn(2), 2);
  assert.strictEqual(streakOn(3), 3);
  assert.strictEqual(streakOn(5), 1);
  for (let day = 1; day <= 60; day++) {
    const look = config.lookOn(kitchens.dateOf(day)) || 'kitchen',
      kitchen = kitchens.daily(day, look);
    assert.strictEqual(kitchen.length, 7, 'day ' + day);
    assert(kitchens.decode(kitchens.encode(kitchen), look));
  }
});

// Where things are on a SHORT screen.
const GEAR = [346, 38],
  SETTINGS = ['Sound', 'Volume', 'Vibration', 'Holiday look', 'Restart', 'How to play', 'About', 'Terms'];
SETTINGS.push('Feedback', 'Contribute');
const settingAt = name => {
  const row = SETTINGS.indexOf(name);
  assert(row >= 0, name);
  return [250, (722 - (66 + SETTINGS.length * 52)) / 2 + 56 + row * 52 + 23];
};
const offerAt = i => [190, 722 - 408 + 50 + i * 113 + 50];
const spotAt = ({ floor, slot }) => {
  const along = rules.slotAt(slot),
    left = layout.BOARD_LEFT;
  return [floor % 2 ? left + rules.SHELF - along : left + along, 110 + floor * layout.FLOOR_HEIGHT + 70];
};
const tapper =
  ({ game }) =>
  (x, y) => {
    game.press(x, y);
    game.tick();
    game.release();
    game.click(x, y);
    game.tick();
    game.draw();
  };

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

test('only the Play button or a key starts a round', () => {
  const played = stage(...SHORT),
    { state } = played,
    tap = tapper(played);
  wait(played, 40);
  tap(200, 300);
  assert.strictEqual(state.mode, 'ready');
  tap(195, 690);
  assert.strictEqual(state.mode, 'run');
  for (const key of [' ', 'Enter']) {
    const { game, state } = stage(...SHORT);
    game.tick();
    game.pressKey(key);
    assert.strictEqual(state.mode, 'run');
  }
});

test('settings work by touch', () => {
  const played = stage(...SHORT),
    { game, state } = played,
    tap = tapper(played),
    tapSetting = name => tap(...settingAt(name));
  wait(played, 40);
  tap(...GEAR);
  assert.strictEqual(state.panel, 'settings');
  for (const [name, key] of [
    ['Sound', 'muted'],
    ['Vibration', 'vibration'],
    ['Holiday look', 'look']
  ]) {
    const before = state[key];
    tapSetting(name);
    assert.notStrictEqual(state[key], before, name);
    tapSetting(name);
    assert.strictEqual(state[key], before, name);
  }
  tap(60, 90); // a miss inside the panel leaves it open
  assert.strictEqual(state.panel, 'settings');

  // Volume follows the finger, and turning it up brings the sound back.
  const [, slider] = settingAt('Volume');
  tapSetting('Sound');
  game.press(200, slider);
  game.drag(256, slider + 40);
  game.release();
  assert.strictEqual(state.volume, 0.5);
  assert.strictEqual(state.muted, false);
  game.drag(320, slider);
  assert.strictEqual(state.volume, 0.5);
  game.press(330, slider);
  game.release();
  game.click(330, slider);
  assert.strictEqual(state.volume, 1);

  tapSetting('Feedback');
  tapSetting('Contribute');
  assert.deepStrictEqual(played.visited, [config.SOURCE + '/issues', config.SOURCE]);
  for (const [name, panel] of [
    ['About', 'about'],
    ['Terms', 'terms'],
    ['How to play', 'help']
  ]) {
    if (!state.panel) tap(...GEAR);
    tapSetting(name);
    assert.strictEqual(state.panel, panel);
    tap(200, 400); // on the panel itself
    assert.strictEqual(state.panel, panel);
    const [cross] = game.hotspots;
    tap(cross.x + 30, cross.y + 30);
    assert.strictEqual(state.panel, '');
  }
  assert.strictEqual(state.mode, 'ready');
});

test('from the terms, about and how to play there is a way back to settings', () => {
  const said = [],
    played = stage(...SHORT, { say: words => said.push(words) }),
    { game, state } = played,
    tap = tapper(played);
  const ways = {
    arrow() {
      const [, arrow] = game.hotspots;
      assert(arrow.width >= 58 && arrow.height >= 58, 'too small for a finger on a short phone');
      tap(arrow.x + 30, arrow.y + 30);
    },
    outside: () => tap(195, 715),
    escape: () => game.pressKey('Escape')
  };
  for (const name of ['Terms', 'About', 'How to play'])
    for (const [way, goBack] of Object.entries(ways)) {
      wait(played, 1);
      tap(...GEAR);
      tap(...settingAt(name));
      goBack();
      assert.strictEqual(state.panel, 'settings', `${name}, ${way}`);
      assert.match(said.at(-1), /^Settings/);
      ways.escape();
      assert.strictEqual(state.panel, '');
    }

  // With keys, the same row is selected again.
  game.pressKey('s');
  for (let i = 0; i < 3; i++) game.pressKey('ArrowUp');
  game.pressKey('Enter');
  assert.strictEqual(state.panel, 'terms');
  game.pressKey('Escape');
  assert.match(game.settingsRows()[state.selected].name, /Terms/);
  game.pressKey('Escape');

  game.pressKey('?'); // straight from the game, so back is the game
  ways.escape();
  assert.strictEqual(state.panel, '');
});

test('the card at the end ignores a tap that was still meant for the egg', () => {
  const played = stage(...SHORT),
    { game, state } = played,
    pressPlayAgain = () => {
      const { x, y } = game.hotspots[2]; // after the gear and Send
      tapper(played)(x + 5, y + 5);
    };
  start(played);
  playUntil(played, 'over');
  wait(played, 20);
  pressPlayAgain();
  game.pressKey(' ');
  assert.strictEqual(state.mode, 'over');
  const words = played.wordsOnScreen();
  for (const shown of [/The house wins/, /Trap 4 was one too many/, /Holly/, /Play again/]) assert.match(words, shown);
  wait(played, 20);
  pressPlayAgain();
  assert.strictEqual(state.mode, 'run');
});

test('a trap is chosen and placed by touch, one tap each', () => {
  const played = stage(...SHORT),
    { game, state } = played,
    tap = tapper(played);
  start(played);
  playUntil(played, 'pick', autoplay(played));
  game.draw();
  tap(...offerAt(0));
  assert.strictEqual(state.mode, 'pick'); // a hop meant for the egg, just as the panel opens, picks nothing
  wait(played, 40);
  tap(200, 120);
  assert.strictEqual(state.mode, 'pick'); // nor does a tap on the board behind it

  game.press(...offerAt(1));
  game.pressKey('1');
  game.tick();
  game.click(...offerAt(1)); // the finger went down on the last screen, so it can't place anything on this one
  assert.strictEqual(state.mode, 'build');
  assert.strictEqual(state.kitchen.length, 4);

  wait(played, 40);
  tap(195, 722 - 178 + 85); // Pick another trap
  assert.strictEqual(state.mode, 'pick');
  wait(played, 40);
  tap(...offerAt(2));
  assert.strictEqual(state.mode, 'build');
  assert.strictEqual(state.chosen, 2);

  wait(played, 40);
  const open = state.spots.find(isOpen);
  tap(...spotAt(state.spots.find(spot => !isOpen(spot))));
  assert.strictEqual(state.kitchen.length, 4);
  tap(...spotAt(open));
  assert.strictEqual(state.kitchen.length, 5);
  assert.strictEqual(state.mode, 'placed');
  tap(...spotAt(open)); // placed for good, and the same finger can't make the next egg hop
  assert.strictEqual(state.kitchen.length, 5);
});

test('the egg waits while a panel is open, and for a moment after', () => {
  const played = stage(...SHORT),
    { state } = played,
    tap = tapper(played);
  start(played);
  wait(played, 28);
  tap(...GEAR);
  assert.strictEqual(state.panel, 'settings');
  const before = { ...state.egg };
  wait(played, 200);
  tap(195, 715);
  assert.strictEqual(state.panel, '');
  wait(played, 30);
  assert.deepStrictEqual({ ...state.egg }, before);
  wait(played, 20);
  assert.notStrictEqual(state.egg.distance, before.distance);
  assert(!state.pressed && !state.holding);
});

// Fairness as it is, but with only these kinds fitting anywhere.
function onlyTheseFit(t, look, fits) {
  const real = fairness.of(look);
  t.mock.method(fairness, 'of', () => ({ ...real, spot: (_, kind) => (fits(kind) ? 'open' : 'cruel') }));
}

test('only traps that fit are offered, and the game ends when none of the twelve does', t => {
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

test('an offered trap always has an open spot, in every look', () => {
  for (const look of Object.keys(LOOKS))
    for (let round = 0; round < 3; round++) {
      const kitchen = kitchens.starter(look);
      while (kitchen.length < 20) {
        const { offered, spotsFor } = kitchens.offer(kitchen, random, look)(),
          choices = spotsFor.map(spots => spots.filter(isOpen));
        if (!offered.length) {
          for (const kind of LOOKS[look].kinds) assert(!fairness.of(look).spots(kitchen, kind).some(isOpen));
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

test("working an offer out in small steps changes nothing, so today's is the same on every phone", () => {
  const kitchen = kitchens.daily(9, 'newyear');
  for (let seed = 1; seed < 4; seed++) {
    const offerNow = () => kitchens.offer(kitchen, kitchens.seeded(seed), 'newyear'),
      inSteps = offerNow();
    let calls = 0,
      answer;
    while (!(answer = inSteps(() => ++calls % 200 === 0)));
    assert.deepStrictEqual(answer, offerNow()());
  }
});

test('every card in the panel moves, in every look and also with less motion', () => {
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

test('less motion is up to the device, and stops only the shake, the confetti and what drifts behind', () => {
  const saved = { calm: '1' }; // from the switch there once was
  assert(!stage(...PHONE, { saved }).game.isCalm());
  const { game } = stage(...PHONE, { calm: true });
  assert(game.isCalm());
  assert(game.settingsRows().every(({ name }) => !/motion/i.test(name)));
  for (const calm of [false, true]) {
    const played = stage(...SHORT, { calm });
    start(played);
    playUntil(played, 'dead');
    assert.strictEqual(played.state.shake > 0, !calm);
  }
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

test('the holiday traps do what they look like', () => {
  const TAP = { from: 32, hold: 5 },
    LONG = { from: 50, hold: 30 };
  // An icicle falls and breaks, and a small hop clears the heap.
  assert(!meet('icicle', 'christmas').ok && meet('icicle', 'christmas').types.includes('smash'));
  assert(meet('icicle', 'christmas', TAP).ok);
  assert(rules.snowballSize(60) > rules.snowballSize(0) * 1.8);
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

test('every dangerous trap asks something of a player, wherever it can stand', () => {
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

test('traps change each other, for better and for worse, in every look', () => {
  for (const look of Object.keys(LOOKS)) {
    const { helps, hurts } = pairsOf(look);
    assert(Object.keys(helps).length > 5, look);
    assert(Object.keys(hurts).length > 0, look);
    // Butter gets an egg past what falls from the ceiling before it lands, and syrup after it has gone up again. From
    // every spot, so that a player can count on it.
    const falls = LOOKS[look].kinds.map(kind => rules.TRAPS[kind]).find(id => rules.FALLING.has(rules.KIND[id]));
    for (const soft of ['butter', 'syrup'].filter(id => LOOKS[look].kinds.includes(rules.KIND[id])))
      assert.deepStrictEqual(helps[`${soft} > ${falls}`], [1, 2, 3, 4], `${look}: ${soft}`);
  }
  // No trap knows another one, so the same pair can help and three can undo it: butter makes up for what syrup lost.
  const { syrup, butter, cleaver } = rules.KIND,
    floor = (...kinds) => kinds.flatMap((kind, slot) => (kind === null ? [] : { floor: 0, slot, kind }));
  assert(!getsThrough(floor(null, null, null, cleaver), 'egg'));
  assert(getsThrough(floor(null, syrup, null, cleaver), 'egg'));
  assert(!getsThrough(floor(butter, syrup, null, cleaver), 'egg'));
});

test('a runner looks shocked after a miss by a hair, whatever missed it', () => {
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
      if (!rules.FALLING.has(kind)) assert(seen.has(false), rules.TRAPS[kind]);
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

test('a runner leans back when it skids and into it when it is stuck, in every look', () => {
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

test('a hop off something slippery stays slippery until it lands, and any other hop does not', () => {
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

test('what falls from the ceiling is drawn where it is', () => {
  const PAD = 150;
  for (const date of [SUMMER, CHRISTMAS, NEW_YEAR]) {
    const { game, canvas } = stage(200, 200, { date }),
      ctx = canvas.getContext('2d');
    for (const kind of LOOKS[game.lookName()].kinds.filter(kind => rules.FALLING.has(kind)))
      for (let frames = 45; frames < 121; frames++) {
        const fall = rules.solidAt(kind, 2, frames);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, 200, 200);
        ctx.setTransform(1, 0, 0, 1, 100, PAD);
        game.drawTrapAt(kind, { now: 3, fall, frames });
        if (fall.bottom < 6 || fall.top - fall.bottom < 6) continue; // marks on the shelf, or too small to see
        const { data } = ctx.getImageData(98, 0, 4, PAD - 4);
        let lowest = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] > 200) lowest = Math.floor(i / 16);
        const drawn = PAD - 1 - lowest;
        assert(
          Math.abs(drawn - fall.bottom) < 5,
          `${rules.TRAPS[kind]}, frame ${frames}: ${drawn}, not ${fall.bottom}`
        );
      }
  }
});

test('a trap that throws back does it every time, until the player hops over it', () => {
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

test('a holiday look comes and goes with the calendar', () => {
  const lookOn = (year, month, day) => stage(...PHONE, { date: new Date(year, month - 1, day, 23, 59) }).state.look;
  assert.strictEqual(lookOn(2026, 11, 30), '');
  assert.strictEqual(lookOn(2026, 12, 1), 'christmas');
  assert.strictEqual(lookOn(2026, 12, 30), 'christmas');
  assert.strictEqual(lookOn(2026, 12, 31), 'newyear');
  assert.strictEqual(lookOn(2027, 1, 1), 'newyear');
  assert.strictEqual(lookOn(2027, 1, 3), 'newyear');
  assert.strictEqual(lookOn(2027, 1, 4), '');

  // Any look can run past the end of the year, or last a single day.
  const looks = [
    { name: 'a', first: '12-31', last: '01-02' },
    { name: 'b', first: '03-05', last: '03-05' }
  ];
  for (const [month, day, name] of [
    [12, 30, ''],
    [12, 31, 'a'],
    [1, 1, 'a'],
    [1, 2, 'a'],
    [1, 3, ''],
    [3, 5, 'b'],
    [3, 6, '']
  ])
    assert.strictEqual(config.lookOn(new Date(2027, month - 1, day), looks), name, `${month}-${day}`);
});

test('a link brings its look, on any day, and also when holiday looks are off', () => {
  for (const [letter, look] of [
    ['h', ''],
    ['k', ''],
    ['c', 'christmas'],
    ['n', 'newyear']
  ])
    for (const date of [SUMMER, CHRISTMAS, NEW_YEAR])
      for (const holiday of ['0', '1']) {
        const { state, message } = stage(...PHONE, { hash: `#${letter}-caiambra-b1`, date, saved: { holiday } });
        assert.strictEqual(state.kind, 'friend');
        assert.strictEqual(state.look, look);
        assert.match(message(), new RegExp(`#${letter === 'h' ? 'k' : letter}-caiambra-x2$`));
      }
  assert.match(stage(...PHONE, { hash: '#z-caiambra' }).state.note, /broken/);
});

test('every trap plays as it does in links that people have sent', () => {
  // A trap that isn't live yet may still change: `node tools/tune.js` gives its new number for test/measure.js.
  assert.deepStrictEqual(changedTraps(), []);
});

test("today's kitchen has the look of the day for everyone", () => {
  for (const holiday of ['0', '1'])
    assert.strictEqual(stage(...PHONE, { hash: '#today', saved: { holiday }, date: NEW_YEAR }).state.look, 'newyear');
  // One that was started before looks had their own traps goes on as it was.
  const saved = { daily: JSON.stringify({ day: 1, code: 'cahanbdd', eggs: 4, top: 4, log: [2], streak: 0 }) },
    { state } = stage(...PHONE, { hash: '#today', saved });
  assert.deepStrictEqual([state.look, state.eggs, kitchens.encode(state.kitchen)], ['', 4, 'cahanbdd']);
});

test('the holiday switch changes the next game, never one in play', () => {
  const { game, state } = stage(...SHORT, { date: NEW_YEAR });
  game.pressKey('s');
  game.pressKey('4');
  assert.strictEqual(state.look, '');
  game.pressKey('4');
  assert.strictEqual(state.look, 'newyear');
  game.pressKey('Escape');
  game.pressKey(' ');
  game.pressKey('s');
  game.pressKey('4');
  assert.strictEqual(state.look, 'newyear');
  assert.match(game.settingsRows()[3].name, /next game/);
  game.newGame();
  assert.strictEqual(state.look, '');
});

test('what a player sends names nothing that only one look has', () => {
  for (const date of [SUMMER, CHRISTMAS, NEW_YEAR])
    assert.doesNotMatch(
      stage(...PHONE, { date }).message(),
      /egg|gift|balloon|kitchen|house|tower|chef|hen\b|santa|party/i
    );
});

test('a look stays for the whole game, also over midnight', () => {
  const date = new Date(2026, 11, 30, 23, 59),
    played = stage(...PHONE, { date });
  start(played);
  date.setDate(31);
  wait(played, 200);
  assert.strictEqual(played.state.look, 'christmas');
  played.game.newGame();
  assert.strictEqual(played.state.look, 'newyear');
});

test('every theme has a drawing and words for every trap, and what they say fits', () => {
  for (const date of [SUMMER, CHRISTMAS, NEW_YEAR]) {
    const { game } = stage(...PHONE, { date }),
      { traps, words } = game.theme(),
      { linesOf } = game.brush,
      { kinds } = LOOKS[game.lookName()],
      ids = kinds.map(kind => rules.TRAPS[kind]).sort();
    assert.strictEqual(kinds.length, 12);
    for (const list of [traps, words.traps, words.emoji]) assert.deepStrictEqual(Object.keys(list).sort(), ids);
    for (const { name, does, tip } of Object.values(words.traps)) {
      assert(name && does && tip);
      assert(linesOf(does, 108, 12.5).length <= 2, `"${does}" runs off its card in How to play`);
    }
  }
});

test('every theme can show each trap at work, moving and still', () => {
  for (const date of [SUMMER, CHRISTMAS, NEW_YEAR])
    for (const calm of [false, true]) {
      const played = stage(...PHONE, { date, calm }),
        { game, state } = played;
      start(played);
      playUntil(played, 'pick', autoplay(played));
      const { kinds } = LOOKS[game.lookName()];
      for (let i = 0; i < kinds.length; i += 3) {
        state.offered = kinds.slice(i, i + 3);
        for (let i = 0; i < 60; i++) wait(played, 5);
      }
    }
});

test('at New Year a win brings fireworks, and with less motion they stand still', () => {
  for (const calm of [false, true]) {
    const played = stage(...PHONE, { date: NEW_YEAR, calm }),
      { game, state, canvas } = played,
      // The sky above the tower on the right, as numbers.
      sky = () => canvas.getContext('2d').getImageData(290, 0, 100, 100).data.join();
    start(played);
    playUntil(played, 'won', autoplay(played));
    Object.assign(state, { homeSince: -99 }); // long ago
    game.draw();
    const quiet = sky();
    state.homeSince = state.time - 1.2;
    game.draw();
    assert.notStrictEqual(sky(), quiet, `calm ${calm}`);
  }
});

test('settings are remembered, and the holiday switch shows only when there is a holiday look', () => {
  const saved = {},
    first = stage(...SHORT, { saved });
  for (const key of ['s', '1', '4', 'Escape']) first.game.pressKey(key);
  const { state } = stage(...SHORT, { saved });
  assert.strictEqual(state.muted, true);
  assert.strictEqual(state.look, '');

  const summer = stage(...SHORT, { date: SUMMER });
  for (const key of ['s', '9']) summer.game.pressKey(key); // one row fewer, so the ninth is now a link
  assert.strictEqual(summer.visited.length, 1);
});

test("restart asks twice, resets a friend's kitchen, and isn't there for today's", () => {
  const played = stage(...SHORT, { hash: '#h-cahanbdd-b2' }),
    { game, state } = played;
  start(played);
  playUntil(played, 'pick', autoplay(played));
  placeOne(played);
  game.pressKey('s');
  game.pressKey('5');
  assert.strictEqual(state.kitchen.length, 5);
  game.pressKey('5');
  assert.strictEqual(codeOf(played), 'cahanbdd');
  assert.deepStrictEqual(
    [state.mode, state.panel, state.eggs, state.kind, state.challenge.passes],
    ['ready', '', 6, 'friend', 2]
  );

  const daily = stage(...SHORT, { hash: '#today' });
  start(daily);
  playUntil(daily, 'dead');
  const { eggs } = daily.state;
  for (const key of ['s', '5', '5', 'Escape']) daily.game.pressKey(key); // the fifth row is How to play there
  assert.strictEqual(daily.state.eggs, eggs);
  assert.strictEqual(daily.state.kind, 'daily');
});

test('a phone buzzes for every broken egg, unless that is switched off', () => {
  for (const [saved, buzzes] of [
    [{}, 6],
    [{ buzz: '0' }, 0]
  ]) {
    const played = stage(...SHORT, { saved });
    start(played);
    playUntil(played, 'over');
    assert.strictEqual(played.buzzes.length, buzzes);
  }
});

test('hints name what the player has in hand', () => {
  for (const mouse of [false, true]) {
    const played = stage(1440, 900, { date: SUMMER, mouse }),
      { game, state } = played,
      howTo = mouse ? /Click or press Space to hop\. Hold to hop further/ : /Tap to hop\. Hold to hop further/,
      wrong = mouse ? /\b[Tt]ap\b/ : /\b([Cc]lick|Space)\b/;
    const reads = words => {
      assert.match(played.wordsOnScreen(), words);
      assert.doesNotMatch(played.wordsOnScreen(), wrong);
    };
    state.time = 1;
    reads(howTo);
    reads(/Play/);
    game.pressKey('?');
    reads(howTo);
    game.pressKey('Escape');
    start(played);
    reads(howTo);
    playUntil(played, 'pick', autoplay(played));
    reads(/Pick a trap/);
    game.pressKey('1');
    wait(played, 60);
    reads(mouse ? /Click a spot/ : /Tap a spot/);
    game.pressKey('s');
    game.pressKey('4');
    reads(mouse ? /Click again to start over/ : /Tap again to start over/);
  }
});
