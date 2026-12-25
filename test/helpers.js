// What several tests need: screens, days, and ways to play the game from outside.
const assert = require('assert');
const { rules, looks, kitchens } = require('./load.js');
const { stage, random } = require('./stage.js');

const PHONE = [390, 760],
  SHORT = [390, 722]; // no spare height, so everything is at its usual place
const CHRISTMAS = new Date(2026, 11, 24),
  NEW_YEAR = new Date(2026, 11, 31),
  SUMMER = new Date(2027, 5, 1);

const { LOOKS } = looks;
const isOpen = spot => spot.state === 'open';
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

// Lets one runner loose on a floor with these traps, given as [slot, id], and hands over the game as it lands there.
function onOneFloor(date, ...traps) {
  const played = stage(...PHONE, { date }),
    { game, state } = played;
  state.kitchen = traps.map(([slot, id]) => ({ floor: 0, slot, kind: rules.KIND[id] }));
  game.launch();
  while (state.floor < 0) game.tick();
  return played;
}

module.exports = {
  PHONE,
  SHORT,
  CHRISTMAS,
  NEW_YEAR,
  SUMMER,
  DAYS: { kitchen: SUMMER, christmas: CHRISTMAS, newyear: NEW_YEAR },
  LOOKS,
  isOpen,
  codeOf,
  hashIn,
  pick,
  wait,
  playUntil,
  start,
  placeOne,
  onOneFloor
};
