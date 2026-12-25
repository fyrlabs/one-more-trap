// Loads the game's files in the order index.html lists them, for the tests and the drawing tools.
// src/page.js is left out: test/page.js runs it against a stand-in for the browser.
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');

const ROOT = path.join(__dirname, '..');
const page = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const files = [...page.matchAll(/<script src="([^"]+)">/g)].map(match => match[1]);

// Every load is a copy of its own, so another version of the game can be loaded beside this one. change(source, file): for
// a game with something added that is in none of its files.
function load(change = source => source, list = files.filter(file => file !== 'src/page.js'), root = ROOT) {
  const world = {};
  for (const file of list) {
    const filename = path.join(root, file);
    vm.compileFunction(change(fs.readFileSync(filename, 'utf8'), file), ['globalThis'], { filename })(world);
  }
  return world.OneMoreTrap;
}

module.exports = { ...load(), load, files, ROOT };
