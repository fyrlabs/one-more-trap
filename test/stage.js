// Runs the real game on an off-screen canvas, for the tests and for the pictures.
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const { fairness, rules, makeGame } = require('./load.js');

GlobalFonts.registerFromPath(
  require.resolve('@fontsource/bowlby-one/files/bowlby-one-latin-400-normal.woff2'),
  'Bowlby One'
);
for (const weight of [500, 700])
  GlobalFonts.registerFromPath(require.resolve(`@fontsource/rubik/files/rubik-latin-${weight}-normal.woff2`), 'Rubik');

// The same numbers on every run, so a failure can be repeated.
function randomFrom(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const random = randomFrom(11);

// saved: what an earlier visit left behind. Pass the same object again to come back.
function stage(
  width,
  height,
  { hash = '', ratio = 1, saved = {}, date = new Date(2026, 11, 24), mouse = false, calm = false, say = () => {} } = {}
) {
  const canvas = createCanvas(width * ratio, height * ratio),
    ctx = canvas.getContext('2d'),
    visited = [],
    buzzes = [];
  const game = makeGame({
    ctx,
    name: 'One More Trap',
    hash,
    store: { get: key => saved[key], set: (key, value) => (saved[key] = value) },
    say,
    send() {},
    visit: url => visited.push(url),
    buzz: ms => buzzes.push(ms),
    touch: !mouse,
    calm: () => calm,
    random,
    date: () => date
  });
  game.view.resize(width, height, ratio);

  // Every piece of text on the screen right now.
  function wordsOnScreen() {
    const seen = [],
      fillText = ctx.fillText;
    ctx.fillText = (...values) => {
      seen.push(values[0]);
      fillText.apply(ctx, values);
    };
    game.draw();
    ctx.fillText = fillText;
    return seen.join('\n');
  }

  function message() {
    const { text, link } = game.message();
    return text + '\n' + link;
  }

  return { game, state: game.state, canvas, visited, buzzes, wordsOnScreen, message };
}

// A player that knows the way. Call the answer once before every tick. slips: the chance to press far too late.
function autoplay({ game, state }, slips = 0) {
  let plan = null, // for the shelf the egg runs on now
    holdLeft = 0;
  return () => {
    if (holdLeft > 0 && --holdLeft === 0) game.release();
    if (state.mode !== 'run' || state.fallLeft) {
      plan = null;
      return;
    }
    if (state.freeze) return;
    if (plan?.pressed && !state.egg.grounded) plan.flying = true;
    if (!plan || (plan.flying && state.egg.grounded)) {
      const traps = rules.onFloor(state.kitchen, state.floor);
      plan = { ...fairness.planner(traps, fairness.SLACK).plan({ ...state.egg, throws: 0 }), waited: 0 };
      if (random() < slips) plan.wait += 14;
    }
    if (plan.pressed || plan.free || plan.waited++ !== plan.wait) return;
    game.press();
    holdLeft = plan.hold;
    plan.pressed = true;
  };
}

module.exports = { stage, autoplay, createCanvas, randomFrom, random };
