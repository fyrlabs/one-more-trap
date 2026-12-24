// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// The kitchen around the game: what hangs behind each shelf, and the rest of the room on a wide screen.
(function (Trap) {
  const { TAU } = Trap.math;

  const CORAL = '#ff7d5e',
    CORAL_DARK = '#fb7354',
    CORAL_LIGHT = '#ff8367',
    WALLS = ['#1b8a80', '#17807a', '#147570', '#116a67'], // one for each floor, from the top
    TILE = 46;

  Trap.kitchenRoom = ({ ctx, fill, line, box, dot, oval, at }) => {
    const FAINT_DARK = 'rgba(8,50,48,.2)',
      FAINT_LIGHT = 'rgba(255,255,255,.1)';

    function window(x, y) {
      box(x, y, 50, 38, 5, FAINT_LIGHT);
      box(x + 23.5, y, 3, 38, 0, WALLS[0]);
      box(x, y + 17.5, 50, 3, 0, WALLS[0]);
    }

    function jars(x, y) {
      box(x, y + 48, 110, 4, 2, FAINT_DARK);
      for (const [left, height] of [
        [10, 20],
        [34, 27],
        [59, 17],
        [82, 23]
      ]) {
        box(x + left, y + 48 - height, 17, height, 3, FAINT_DARK);
        box(x + left + 2, y + 45 - height, 13, 4, 1.5, FAINT_DARK);
      }
    }

    function clock(x, y) {
      dot(x, y, 18, FAINT_LIGHT);
      ctx.beginPath();
      ctx.moveTo(x, y - 11);
      ctx.lineTo(x, y);
      ctx.lineTo(x + 8, y + 4);
      line(WALLS[2], 3);
    }

    function ladles(x, y) {
      box(x, y, 150, 4, 2, FAINT_DARK);
      for (const [left, radius] of [
        [25, 9],
        [68, 12],
        [114, 8]
      ]) {
        box(x + left - 1.5, y + 2, 3, 12, 1, FAINT_DARK);
        ctx.beginPath();
        ctx.arc(x + left, y + 14, radius, 0, Math.PI);
        fill(FAINT_DARK);
      }
    }

    const onWall = [
      (x, y) => window(x + 250, y + 18),
      (x, y) => jars(x + 60, y),
      (x, y) => clock(x + 262, y + 34),
      (x, y) => ladles(x + 120, y + 14)
    ];

    // The back wall of a floor. (x, y) is its top left corner.
    function wall(floor, x, y, width) {
      const BRICK = { width: 42, height: 24 };
      ctx.fillStyle = WALLS[floor];
      ctx.fillRect(x, y, width, 94);
      ctx.beginPath();
      for (let row = 1; row < 4; row++) {
        ctx.moveTo(x, y + row * BRICK.height);
        ctx.lineTo(x + width, y + row * BRICK.height);
      }
      for (let row = 0; row < 4; row++)
        for (let i = 0; i < 9; i++) {
          const brickX = x + i * BRICK.width + (row % 2) * (BRICK.width / 2);
          ctx.moveTo(brickX, y + row * BRICK.height);
          ctx.lineTo(brickX, y + (row + 1) * BRICK.height);
        }
      line('rgba(255,255,255,.07)', 1.5);
      onWall[floor](x, y);
    }

    // Two quiet tones of the wall, so the eye stays on the egg.
    const TONE_DARK = '#ee6a4c',
      TONE_LIGHT = '#ff9a7f',
      UNDER = 'rgba(120,32,16,.16)';

    // A counter with a pot and a kettle, and a shelf of plates above. It runs off the left of the screen.
    function counter(left, right, floorY) {
      const width = right - left;
      box(left, floorY + 28, width + 10, 12, 6, UNDER);
      box(left, floorY - 92, width, 122, 4, TONE_DARK);
      box(left, floorY - 104, width + 12, 14, 5, TONE_LIGHT);
      for (let x = right - 84; x > left - 80; x -= 88) {
        box(x, floorY - 80, 76, 98, 6, CORAL_DARK);
        box(x + 62, floorY - 44, 5, 24, 2.5, TONE_LIGHT);
      }
    }

    function pot(x, y) {
      box(x, y, 66, 42, 9, TONE_DARK);
      box(x - 12, y + 12, 90, 8, 4, TONE_DARK);
      box(x - 5, y - 7, 76, 9, 4.5, TONE_LIGHT);
      dot(x + 33, y - 11, 5, TONE_DARK);
    }

    function kettle(x, y) {
      oval(x, y, 26, 23, TONE_DARK);
      box(x - 28, y - 14, 24, 8, 4, TONE_DARK);
      ctx.beginPath();
      ctx.arc(x, y - 16, 18, Math.PI, TAU);
      line(TONE_DARK, 6);
    }

    function plates(left, right, y) {
      box(left, y, right - left, 9, 4.5, TONE_DARK);
      for (let x = right - 34, i = 0; x > left; x -= 46, i++) {
        const radius = [18, 14, 20][i % 3];
        dot(x, y - radius, radius, i % 2 ? TONE_LIGHT : TONE_DARK);
        dot(x, y - radius, radius * 0.55, CORAL);
      }
    }

    // With a drawing of an egg on its door.
    function fridge(x, floorY) {
      box(x - 6, floorY + 28, 138, 12, 6, UNDER);
      box(x, floorY - 268, 126, 298, 16, TONE_DARK);
      box(x + 8, floorY - 260, 110, 92, 10, CORAL_DARK);
      box(x + 8, floorY - 160, 110, 180, 10, CORAL_DARK);
      box(x + 18, floorY - 206, 6, 28, 3, TONE_LIGHT);
      box(x + 18, floorY - 148, 6, 44, 3, TONE_LIGHT);
      at(x + 74, floorY - 104, () => {
        ctx.rotate(0.07);
        box(-22, -28, 44, 54, 2, TONE_LIGHT);
        oval(0, 0, 11, 15, CORAL);
        dot(0, -27, 3, TONE_DARK);
      });
    }

    function lamp(x, floorY) {
      box(x - 1.5, -10, 3, floorY - 300, 0, TONE_DARK);
      ctx.beginPath();
      ctx.moveTo(x - 44, floorY - 282);
      ctx.quadraticCurveTo(x - 38, floorY - 322, x, floorY - 324);
      ctx.quadraticCurveTo(x + 38, floorY - 322, x + 44, floorY - 282);
      ctx.closePath();
      fill(TONE_DARK);
      oval(x, floorY - 280, 13, 8, TONE_LIGHT);
    }

    function stool(x, floorY) {
      box(x - 50, floorY + 28, 100, 12, 6, UNDER);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + side * 22, floorY - 66);
        ctx.lineTo(x + side * 34, floorY + 32);
        ctx.lineCap = 'round';
        line(TONE_DARK, 7);
      }
      box(x - 29, floorY - 24, 58, 6, 3, TONE_DARK);
      box(x - 38, floorY - 78, 76, 15, 7.5, TONE_LIGHT);
    }

    function furniture(left, right, floorY) {
      const COUNTER_END = -62,
        FRIDGE = 456,
        LAMP = 688;
      counter(left - 20, COUNTER_END, floorY);
      pot(COUNTER_END - 92, floorY - 146);
      kettle(COUNTER_END - 178, floorY - 126);
      plates(left - 20, COUNTER_END - 18, floorY - 262);
      fridge(FRIDGE, floorY);
      if (right < FRIDGE + 300) return;
      lamp(LAMP, floorY);
      stool(LAMP, floorY);
    }

    // Everything behind the board: a wall, a chequered floor, and furniture where the screen is wide enough to show it.
    function backdrop({ left, width, height }, floorY) {
      ctx.fillStyle = CORAL;
      ctx.fillRect(left, 0, width, height);
      ctx.fillStyle = CORAL_DARK;
      ctx.fillRect(left, floorY, width, height - floorY);
      ctx.fillStyle = CORAL_LIGHT;
      for (let row = 0; floorY + row * TILE < height; row++)
        for (let column = Math.floor(left / TILE) - 1; column * TILE < width; column++)
          if ((row + column) % 2) ctx.fillRect(column * TILE, floorY + row * TILE, TILE, TILE);
      if (left < -170) furniture(left, 390 - left, floorY);
    }

    return { CORAL, WALLS, wall, backdrop };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
