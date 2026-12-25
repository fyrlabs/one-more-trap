// Draws assets/preview.png, shown when a link is shared, and assets/icon.png from the game itself.
const fs = require('fs'),
  path = require('path');
const { kitchens, colors } = require('../test/load.js');
const { stage, autoplay, createCanvas } = require('../test/stage.js');

const EVERYDAY = new Date(2027, 5, 1); // a day without a holiday look
const save = (canvas, name) => fs.writeFileSync(path.join(__dirname, '../assets', name), canvas.toBuffer('image/png'));

function drawPreview() {
  const RATIO = 3,
    code = kitchens.encode(kitchens.readyMade(13, kitchens.seeded(11), { slack: 6 })),
    played = stage(390, 760, { hash: '#k-' + code, ratio: RATIO, date: EVERYDAY }),
    { game, state } = played,
    player = autoplay(played);
  game.tick();
  game.press();
  const inMidAir = () => state.floor === 0 && state.egg.distance > 60 && state.egg.height > 26;
  for (let i = 0; i < 4000 && !inMidAir(); i++) {
    player();
    game.tick();
  }
  game.draw();
  game.drawKitchen(); // over the header, which has no place here
  game.drawAction();

  const canvas = createCanvas(1200, 630),
    ctx = canvas.getContext('2d');
  ctx.fillStyle = game.theme().colors.page;
  ctx.fillRect(0, 0, 1200, 630);
  ctx.drawImage(played.canvas, 0, 62 * RATIO, 390 * RATIO, 330 * RATIO, 440, 0, 744, 630);
  ctx.fillStyle = colors.INK;
  ctx.textBaseline = 'alphabetic';
  ctx.font = '400 86px "Bowlby One"';
  ['One', 'More', 'Trap'].forEach((word, i) => ctx.fillText(word, 54, 176 + i * 104));
  ctx.font = '700 31px Rubik';
  ['Beat it. Make it worse.', 'Send it to a friend.'].forEach((words, i) => ctx.fillText(words, 56, 474 + i * 44));
  save(canvas, 'preview.png');
}

function drawIcon() {
  const { game, canvas } = stage(180, 180, { date: EVERYDAY }),
    ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = game.theme().colors.walls[0];
  ctx.fillRect(0, 0, 180, 180);
  ctx.translate(90, 170);
  ctx.scale(5.8, 5.8);
  ctx.lineCap = 'round';
  game.theme().runner(0, 0, { legs: false });
  save(canvas, 'icon.png');
}

drawPreview();
drawIcon();
