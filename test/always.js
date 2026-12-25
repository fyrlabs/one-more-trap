// What must hold on every floor, however strange, with whatever the player does: nothing gets stuck, lost or torn from one
// frame to the next. Longer with LONG=1.
const assert = require('assert'),
  test = require('node:test');
const { load, rules, looks, config } = require('./load.js');
const { stage } = require('./stage.js');
const { randomFrom } = require('./random.js');
const { PHONE, DAYS, onOneFloor } = require('./helpers.js');

const { TRAPS, SLOTS, FLOORS, SHELF, CEILING, newEgg, step, onFloor } = rules;
const { LOOKS } = looks;
const MORE = process.env.LONG ? 20 : 1;
const EGG_HEIGHT = 25;

const random = randomFrom(+process.env.SEED || 41);
const below = n => Math.floor(random() * n);
const oneOf = list => list[below(list.length)];

// Any traps in any spots. Most of these could never be built.
const anyFloor = (kinds, floor = 0) =>
  Array.from({ length: SLOTS }, (_, slot) => ({ floor, slot, kind: oneOf(kinds) })).filter(() => random() < 0.6);
const inWords = traps => traps.map(({ slot, kind }) => slot + TRAPS[kind]).join(' ') || 'no traps';

// Somebody who presses whenever, for however long.
function anyTaps(eagerness) {
  let hold = 0;
  return () => {
    const pressed = random() < eagerness;
    if (pressed) hold = 1 + below(34);
    return { pressed, held: hold-- > 0 };
  };
}

test('no floor and no taps make a runner stick, leave the board or lose count', () => {
  for (let i = 0; i < 12000 * MORE; i++) {
    const { kinds, body } = LOOKS[oneOf(Object.keys(LOOKS))],
      traps = anyFloor(kinds),
      taps = anyTaps(oneOf([0, 0.01, 0.03, 0.1])),
      [egg, twin] = [newEgg(body), newEgg(body)],
      where = () => `${body}, ${inWords(traps)}, frame ${egg.frames}`;
    let result = 'run';
    while (result === 'run') {
      const input = taps(),
        events = [];
      result = step(egg, traps, input, events);
      // The same taps give the same run, also when nobody asks what happened.
      assert.deepStrictEqual(step(twin, traps, input), result, where());
      for (const name in egg) assert(egg[name] === twin[name], `${name}, ${where()}`);
      for (const value of Object.values(egg)) assert(typeof value !== 'number' || Number.isFinite(value), where());
      assert(egg.distance >= 9 && egg.distance <= SHELF, `at ${egg.distance}, ${where()}`);
      // It may be a little below the shelf only as it leaves the floor.
      assert(egg.height >= 0 || result === 'exit', `at height ${egg.height}, ${where()}`);
      assert(egg.height <= CEILING - EGG_HEIGHT, `at height ${egg.height}, ${where()}`);
      for (const { type } of events) assert(typeof type === 'string' && type, where());
      assert(egg.frames < 3000, 'it never gets anywhere: ' + where());
    }
  }
});

test('it makes no difference which trap was placed first', () => {
  const [ending, other] = [[], []];
  for (let i = 0; i < 4000 * MORE; i++) {
    const { kinds, body } = LOOKS[oneOf(Object.keys(LOOKS))],
      traps = anyFloor(kinds),
      presses = Array.from({ length: 200 }, anyTaps(oneOf([0, 0.02])));
    [traps, [...traps].reverse()].forEach((kitchen, which) => {
      const egg = newEgg(body),
        floor = onFloor(kitchen, 0);
      presses.every(input => step(egg, floor, input) === 'run');
      (which ? other : ending)[i] = `${inWords(traps)}: at ${egg.distance}, ${egg.height}`;
    });
  }
  assert.deepStrictEqual(other, ending);

  // Nor does it for what is fair. Each order is asked in a world that has not seen the other.
  const first = load().fairness,
    second = load().fairness;
  for (let i = 0; i < 60 * MORE; i++) {
    const look = oneOf(Object.keys(LOOKS)),
      [trap, ...traps] = anyFloor(LOOKS[look].kinds).slice(0, 3);
    if (!trap) continue;
    const { kind, floor, slot } = trap,
      answer = (fairness, kitchen) => fairness.of(look).spot(kitchen, kind, floor, slot);
    assert.strictEqual(
      answer(first, traps),
      answer(second, [...traps].reverse()),
      `${look}: ${inWords([trap, ...traps])}`
    );
  }
});

// A game in each look, and what it draws of the runner and plays at each step. Made once: a canvas takes a lot of memory.
const films = Object.fromEntries(
  Object.entries(DAYS).map(([look, date]) => {
    const { game, state, canvas } = stage(...PHONE, { date }),
      theme = game.theme(),
      draw = theme.runner,
      now = { frame: null, sounds: [] };
    theme.runner = (x, y, pose) => {
      if (state.mode === 'run' && 'walk' in pose) now.frame = { x, y, ...pose };
      draw(x, y, pose);
    };
    for (const [name, play] of Object.entries(game.sounds))
      if (typeof play === 'function')
        game.sounds[name] = (...values) => {
          now.sounds.push(name);
          play(...values);
        };
    return [look, { game, state, now, wipe: () => (canvas.width += 0) }];
  })
);
// Everything that is drawn of the runner, frame by frame, in a real game with these traps and taps.
function filmOf(look, kitchen, taps, ticks) {
  const { game, state, now, wipe } = films[look],
    film = [];
  game.newGame(kitchen, { look });
  game.launch();
  for (let i = 0; i < ticks && state.mode === 'run'; i++) {
    const { pressed, held } = taps();
    if (pressed) game.press();
    else if (!held) game.release();
    Object.assign(now, { frame: null, sounds: [] });
    game.tick();
    game.view.between = 1;
    game.drawAction();
    film.push(now.frame && { ...now.frame, floor: state.floor, sounds: now.sounds });
    if (i % 100 === 0) wipe(); // or the canvas keeps every line it was asked to draw
  }
  return film;
}

// How far a runner may move, turn or change its shape in one frame. What happens at once by intent makes a sound.
const FAR = 9, // units
  TURN = 0.27, // radians: a somersault, or a push on somebody who leans into honey
  STRETCH = 0.08;
const turnOf = ({ spin = 0, lean = 0 }) => lean - spin;

test('a runner moves smoothly from one frame to the next, whatever it runs into', () => {
  for (let round = 0; round < 25 * MORE; round++) {
    const look = oneOf(Object.keys(LOOKS)),
      kitchen = Array.from({ length: FLOORS }, (_, floor) => anyFloor(LOOKS[look].kinds, floor)).flat(),
      film = filmOf(look, kitchen, anyTaps(oneOf([0.01, 0.04])), 1500);
    film.forEach((now, i) => {
      const before = film[i - 1];
      if (!now || !before || now.floor !== before.floor) return;
      const where = `${look}, ${inWords(kitchen.filter(({ floor }) => floor === now.floor))}, frame ${i}, ${now.sounds}`;
      const moved = Math.hypot(now.x - before.x, now.y - before.y),
        turned = Math.abs(((turnOf(now) - turnOf(before) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
      assert(moved < FAR, `jumped ${moved.toFixed(1)}: ${where}`);
      assert(turned < TURN, `turned ${turned.toFixed(2)}: ${where}`);
      if (!now.sounds.length)
        assert(
          Math.abs(now.squash - before.squash) < STRETCH,
          `changed shape by ${now.squash - before.squash}: ${where}`
        );
    });
  }
});

test('what is drawn is where the rules say it is, and nothing dangerous is invisible', () => {
  const ZOOM = 2,
    WIDTH = 200,
    HEIGHT = 160,
    SHELF_Y = 130,
    HIDDEN = 4, // units of a trap's solid part that may stick out of its drawing
    LOOSE = 16; // and what may stick out of the solid part, such as a tail or a flame
  for (const [look, date] of Object.entries(DAYS)) {
    const { game, canvas } = stage(WIDTH * ZOOM, HEIGHT * ZOOM, { date }),
      ctx = canvas.getContext('2d');
    for (const kind of LOOKS[look].kinds.filter(kind => rules.ruleOf[kind].solid))
      for (const frames of [0, 30, 60, 90]) {
        const solid = rules.solidAt(kind, 2, frames),
          { half, bottom, top, since } = solid;
        if (since >= 0 && since < 15) continue; // it has just landed, in a cloud of dust or splinters
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(ZOOM, 0, 0, ZOOM, (WIDTH / 2) * ZOOM, SHELF_Y * ZOOM);
        game.drawTrapAt(kind, { now: 3.3, frames, solid });
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const isDrawn = (x, height) =>
          data[(Math.round((SHELF_Y - height) * ZOOM) * canvas.width + Math.round((x + WIDTH / 2) * ZOOM)) * 4 + 3] >
          200;
        let [left, right, highest] = [Infinity, -Infinity, -Infinity];
        for (let height = Math.max(bottom, 0) + 0.5; height < SHELF_Y; height += 0.5)
          for (let x = -60; x <= 60; x += 0.5) {
            if (!isDrawn(x, height)) continue;
            if (height < top) [left, right] = [Math.min(left, x), Math.max(right, x)];
            if (Math.abs(x) < half && (height < top + LOOSE || !rules.TIMED.has(kind)))
              highest = Math.max(highest, height);
          }
        const what = `${look}: ${TRAPS[kind]} at frame ${frames}, drawn from ${left} to ${right} and up to ${highest}`;
        assert(left < -half + HIDDEN && right > half - HIDDEN && highest > top - HIDDEN, `${what}: too small`);
        assert(left > -half - LOOSE && right < half + LOOSE && highest <= top + LOOSE, `${what}: too big`);
      }
  }
});

test('a trap that travels is drawn where it hits', () => {
  for (const [look, date] of Object.entries(DAYS))
    for (const kind of LOOKS[look].kinds.filter(kind => rules.MOVING.has(kind))) {
      const { game, state } = onOneFloor(date, [rules.ruleOf[kind].moves > 0 ? 0 : 4, TRAPS[kind]]),
        { traps } = game.theme(),
        { ctx } = game.brush,
        slot = state.kitchen[0].slot;
      let drawnAt = null;
      traps[TRAPS[kind]] = () => (drawnAt = ctx.getTransform().e / game.view.ratio / game.view.scale + game.view.left);
      for (let i = 0; i < 50; i++) {
        game.tick();
        if (state.mode !== 'run') break; // a hit shakes the picture
        game.draw(1);
        const at = game.view.alongX(0, rules.trapAt(kind, rules.slotAt(slot), state.egg.frames));
        assert(Math.abs(drawnAt - at) < 1, `${look}: ${TRAPS[kind]} drawn at ${drawnAt}, not ${at}`);
      }
    }
});

test('a hit is seen before anything flies apart, and what rolls or flies does not stop for it', () => {
  for (const [look, date] of Object.entries(DAYS))
    for (const kind of LOOKS[look].kinds.filter(kind => rules.ruleOf[kind].solid)) {
      const { moves } = rules.ruleOf[kind],
        { game, state } = onOneFloor(date, [moves > 0 ? 0 : 2, TRAPS[kind]]),
        theme = game.theme(),
        draw = theme.runner,
        places = [];
      let seen = 0;
      theme.runner = (x, y, pose) => {
        if ('walk' in pose) seen++;
        draw(x, y, pose);
      };
      theme.traps[TRAPS[kind]] = ({ frames }) => places.push(rules.trapAt(kind, rules.slotAt(2), frames));
      for (let i = 0; i < 300 && state.mode === 'run'; i++) game.tick();
      if (state.mode === 'run') continue;
      while (state.freeze > 0) {
        game.draw(1);
        assert(!state.bits.some(bit => bit.isPiece) && !state.splats.length, `${look}: ${TRAPS[kind]}`);
        game.tick();
      }
      assert(seen >= 4, `${look}: nobody sees ${TRAPS[kind]} hit`);
      assert(state.splats.length === 1 && state.bits.length > 10);
      if (!moves) continue;
      places.length = 0;
      for (let i = 0; i < 8; i++) {
        game.tick();
        game.draw(1);
      }
      assert(Math.abs(places.at(-1) - places[0]) > 5, `${look}: ${TRAPS[kind]} stops at a hit`);
    }
});

test('from one floor to the next and home, a runner never jumps or brakes in mid-air', () => {
  for (const [look, date] of Object.entries(DAYS))
    for (const press of [-1, 88, 92, 96, 100, 104]) {
      const { game, state } = stage(...PHONE, { date }),
        theme = game.theme(),
        film = [];
      let frame = null,
        home = 0;
      theme.runner = (x, y, { legs = true }) => {
        if (legs) frame = { x, y };
      };
      state.kitchen = [];
      game.launch();
      for (let i = 0; i < 700 && state.mode !== 'pick'; i++) {
        if (state.floor >= 0 && !state.fallLeft && state.egg.frames === press) game.press();
        frame = null;
        game.tick();
        game.draw(1);
        if (state.mode === 'won') home ||= i;
        if (state.mode === 'won' && state.time - state.homeSince >= config.HOME_JUMP) break;
        film.push(frame);
      }
      film.forEach((now, i) => {
        const [first, before] = [film[i - 2], film[i - 1]];
        if (!(now && before)) return;
        const [far, down] = [Math.hypot(now.x - before.x, now.y - before.y), now.y - before.y];
        assert(far < 12, `${look}: jumped ${far.toFixed(1)} at frame ${i}, hop at ${press}`);
        // Only a landing stops a fall, and shelves are 104 apart.
        const isLanding = Math.abs((now.y - game.view.shelfY(0)) % 104) < 3;
        if (first && i < home && before.y - first.y > 3 && !isLanding)
          assert(down > (before.y - first.y) * 0.6, `${look}: brakes at frame ${i}, hop at ${press}`);
      });
    }
});

test('nothing trembles or jumps, however often the screen is drawn', () => {
  // Four pictures to a step. What rolls away from under a gift moves with it, and a pause stands still.
  const { game, state } = onOneFloor(DAYS.christmas, [1, 'train'], [4, 'snowball']),
    theme = game.theme(),
    { ctx } = game.brush,
    seen = {};
  theme.runner = (x, y, pose) => 'walk' in pose && (seen.runner = x);
  for (const id of ['train', 'snowball'])
    theme.traps[id] = () => (seen[id] = ctx.getTransform().e / game.view.ratio / game.view.scale + game.view.left);
  const draws = ticks =>
    Array.from({ length: ticks * 4 }, (_, i) => {
      if (i % 4 === 0) game.tick();
      game.draw((i % 4) / 4);
      return { ...seen };
    });
  const steps = (film, id) => film.slice(1).map((now, i) => now[id] - film[i][id]);
  while (state.egg.frames < 51) game.tick();
  game.press();
  draws(8);
  game.release();
  for (let i = 0; i < 60 && !(state.egg.ride >= 0 && state.egg.grounded); i++) game.tick();
  assert(state.egg.ride >= 0, 'on the train');
  draws(2);
  const film = draws(12),
    apart = film.map(({ runner, train }) => runner - train);
  assert(Math.max(...apart) - Math.min(...apart) < 0.01, 'the gift sits still on the train');
  assert(steps(film, 'train').every(moved => Math.abs(moved - 80 / 240) < 0.01));
  game.openPanel('settings');
  draws(1);
  for (const id of ['runner', 'train', 'snowball'])
    assert(
      steps(draws(6), id).every(moved => moved === 0),
      id
    );
});

test('traps an egg has passed go on, and the light comes back, also after the last floor', () => {
  for (const [last, date, id] of [
    [false, DAYS.kitchen, 'mouse'],
    [true, DAYS.christmas, 'train']
  ]) {
    const { game, state } = stage(...PHONE, { date }),
      kitchen = [
        { floor: last ? 3 : 0, slot: 3, kind: rules.KIND[id] },
        { floor: last ? 3 : 0, slot: 0, kind: rules.KIND.lights }
      ],
      places = [];
    game.theme().traps[id] = ({ frames }) => places.push(frames);
    state.kitchen = kitchen;
    game.launch();
    while (state.floor < kitchen[0].floor) game.tick();
    for (let i = 0; i < 165; i++) {
      game.tick();
      game.draw(1);
    }
    assert(last ? state.mode === 'won' : state.floor === 1, state.mode);
    assert(
      places.every((frames, i) => !i || frames === places[i - 1] + 1),
      `${id} jumps: ${places}`
    );
    assert(state.time > state.lightSince, 'light again');
  }
});
