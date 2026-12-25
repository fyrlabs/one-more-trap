// A look and traps that exist only here. If they play, show a card, are offered and travel in a link, then so will the
// next real ones, with nothing to change but their own entries.
const assert = require('assert'),
  test = require('node:test');
const { load } = require('./load.js');
const { stage, autoplay } = require('./stage.js');
const { PHONE, playUntil, start } = require('./helpers.js');

const TRAPS = `
    anvil: { solid: { half: 10, bottom: 0, top: 20 } },
    // Swings to and fro over the floor.
    pendulum: {
      solid(middle, frames) {
        const bottom = 34 - 34 * Math.sin(((frames % 90) / 90) * Math.PI) ** 8;
        return { half: 10, bottom, top: bottom + 16, since: -1 };
      }
    },
    trampoline: { near: 12, when: onShelf, does: egg => toss(egg, 400), says: 'toast' },
    roller: { moves: -60, solid: { half: 10, bottom: 0, top: 12 } },
    cart: { moves: 90, solid: { half: 12, bottom: 0, top: 10 }, roof: { half: 18, height: 14 }, says: 'board' },
    // A wind that holds back whoever flies through it.
    fan: { near: 30, when: inAir, pace: 0.7, once: true, says: 'storm' },
    // Hangs from the ceiling and dips down, to a beat of its own.
    pan: {
      solid(middle, frames) {
        const bottom = 60 - 60 * Math.sin(((frames % 70) / 70) * Math.PI) ** 12;
        return { half: 30, bottom, top: bottom + 18, since: -1 };
      },
      period: 70
    },
    belt: { near: 20, when: onShelf, pace: 1.6 },
    boot: { near: 12, when: onShelf, does: egg => toss(egg, 360), says: 'hop' }`,
  NAMES = [...TRAPS.matchAll(/^ {4}(\w+): \{/gm)].map(([, name]) => name);

function withMoonLook() {
  const add = (source, before, text) => {
    assert.strictEqual(source.split(before).length, 2, before);
    return source.replace(before, () => text + before);
  };
  const version = load((source, file) => {
    if (file === 'src/rules.js') {
      const added = add(source, '\n  };\n  // Entries all get the same form', ',' + TRAPS);
      return add(added, '\n  };\n\n  // What comes down', ',\n    robot: { hop: 400, gravity: 1300 }');
    }
    if (file === 'src/looks.js')
      return add(
        source,
        '\n  };\n  const FIRST_LETTER',
        `,\n    moon: { letter: 'm', body: 'robot', kinds: kinds('${NAMES.join(' ')}') }`
      );
    return source;
  });
  // Drawn with the kitchen's people and room, and a box for every trap.
  const { kitchen } = version.themes,
    drawn = {};
  version.themes.moon = (brush, time) => {
    const theme = kitchen(brush, time),
      forEach = make => Object.fromEntries(NAMES.map(name => [name, make(name)]));
    return {
      ...theme,
      traps: forEach(name => pose => {
        drawn[name] = pose;
        const { half = 10, bottom = 0, top = 6 } = pose.solid || {};
        brush.box(-half, -top - ((pose.now * 10) % 3), half * 2, top - bottom, 2, '#334455');
      }),
      words: {
        ...theme.words,
        emoji: forEach(() => '🌙'),
        traps: forEach(name => ({ name, does: `What the ${name} does`, tip: `Mind the ${name}` }))
      }
    };
  };
  version.config.lookOn = () => 'moon';
  return { version, drawn };
}

test('a made-up look with made-up traps plays from the first round to a link and back', () => {
  const { version, drawn } = withMoonLook(),
    { rules, kitchens, looks } = version,
    { kinds } = looks.LOOKS.moon,
    played = stage(...PHONE, { version }),
    { game, state } = played,
    player = autoplay(played, 0, version);
  assert.strictEqual(state.look, 'moon');
  assert.deepStrictEqual(
    kinds.map(kind => rules.TRAPS[kind]),
    NAMES
  );
  start(played);
  const offered = new Set(state.kitchen.map(({ kind }) => kind));
  for (let round = 0; round < 10; round++) {
    playUntil(played, 'pick', player);
    state.offered.forEach(kind => offered.add(kind));
    for (let i = 0; i < 40; i++) game.tick();
    game.draw();
    const newest = Math.max(...state.offered);
    game.pressKey(String(1 + state.offered.indexOf(newest)));
    playUntil(played, 'build');
    for (let i = 0; i < 400 && state.spots.length < 20; i++) game.tick();
    state.aim = state.spots.findIndex(spot => spot.state === 'open');
    game.pressKey('Enter');
  }
  assert.deepStrictEqual(
    kinds.filter(kind => !offered.has(kind)).map(kind => rules.TRAPS[kind]),
    [],
    'every trap gets its turn'
  );
  playUntil(played, 'pick', player);
  assert.strictEqual(state.eggs, 6, 'a floor that is offered can be beaten');
  assert.deepStrictEqual(Object.keys(drawn).sort(), [...NAMES].sort());

  // Every drawing hears where the solid part is, and nothing else decides that.
  for (const name of NAMES) assert.strictEqual(!!drawn[name].solid, !!rules.ruleOf[rules.KIND[name]].solid, name);

  const link = game.message().link,
    code = kitchens.encode(state.kitchen);
  assert.match(link, /#m-/);
  const friend = stage(...PHONE, { version, hash: link.slice(link.indexOf('#')) });
  assert.strictEqual(friend.state.kind, 'friend');
  assert.strictEqual(friend.state.look, 'moon');
  assert.strictEqual(kitchens.encode(friend.state.kitchen), code);
});

test('made-up traps have cards that move, and a place in How to play', () => {
  const { version } = withMoonLook(),
    { game, state, canvas } = stage(...PHONE, { version }),
    ctx = canvas.getContext('2d');
  for (const kind of version.looks.LOOKS.moon.kinds) {
    const pictures = new Set();
    for (let count = 0; count < 120; count += 6) {
      state.time = 5 + count / 60;
      game.drawLoop(kind, 0, 0, 172, 89, count);
      pictures.add(ctx.getImageData(0, 0, 172, 89).data.join());
    }
    assert(pictures.size > 8, version.rules.TRAPS[kind]);
    game.learn('met', kind);
  }
  game.pressKey('?');
  game.draw();
  assert.strictEqual(state.panel, 'help');
});

test('there is room in a link for many more traps', () => {
  const { version } = withMoonLook(),
    { rules, kitchens } = version,
    last = rules.TRAPS.length - 1,
    kitchen = [{ floor: 0, slot: 2, kind: last }];
  assert(last > 26, 'more kinds than one alphabet');
  assert.deepStrictEqual(kitchens.decode(kitchens.encode(kitchen), 'moon'), kitchen);
});

test('a solver that looks ahead knows about a trap that keeps time', () => {
  // A pan that dips to its own beat: what the planner says about a floor is what happens on it.
  const { version } = withMoonLook(),
    { rules, fairness } = version,
    { newEgg, step, KIND } = rules;
  for (const other of ['anvil', 'belt', 'boot', 'pendulum'])
    for (let slot = 0; slot < rules.SLOTS; slot++) {
      const traps = [
        { floor: 0, slot, kind: KIND.pan },
        { floor: 0, slot: (slot + 2) % rules.SLOTS, kind: KIND[other] }
      ].sort((one, two) => one.slot - two.slot);
      const { plan } = fairness.planner(traps, 5),
        egg = newEgg('robot');
      if (!plan(egg).ok) continue;
      let result = 'run',
        next = plan({ ...egg }),
        hold = 0;
      for (let i = 0; i < 900 && result === 'run'; i++) {
        const pressed = !next.free && next.wait-- === 0;
        if (pressed) hold = next.hold;
        const wasUp = !egg.grounded;
        result = step(egg, traps, { pressed, held: hold-- > 0 });
        if (wasUp && egg.grounded && result === 'run') next = plan({ ...egg });
      }
      assert.strictEqual(result, 'exit', `${other} and a pan in spot ${slot + 1}`);
    }
});
