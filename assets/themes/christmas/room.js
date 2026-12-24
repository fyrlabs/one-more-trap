// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// The house on a snowy hill: what is on its walls, the snow on its roof, and what is around it.
// Keep it to things like snow, trees and lights: nothing religious.
(function (Trap) {
  const { TAU } = Trap.math;
  const { YOLK, WHITE } = Trap.colors;

  const SKY = '#a6d3e8',
    SNOW = '#e9f4fa',
    SNOW_SHADE = '#d3e7f2',
    WALLS = ['#a93a4d', '#9b3246', '#8c2b3f', '#7e2539'], // one for each floor, from the top
    BULBS = [YOLK, '#ff9db4', '#7fe0a8', '#8fd3ff'];

  Trap.christmasRoom = ({ ctx, fill, line, box, circle, dot, oval }, { clock, isCalm }) => {
    const FAINT_DARK = 'rgba(66,8,24,.24)',
      FAINT_LIGHT = 'rgba(255,235,235,.13)',
      drift = () => (isCalm() ? 0 : clock());

    function window(x, y) {
      box(x, y, 50, 38, 5, FAINT_LIGHT);
      box(x + 23.5, y, 3, 38, 0, WALLS[0]);
      box(x, y + 17.5, 50, 3, 0, WALLS[0]);
      box(x - 3, y + 34, 56, 6, 3, 'rgba(255,255,255,.22)');
    }

    function stockings(x, y) {
      box(x, y, 118, 4, 2, FAINT_DARK);
      for (const left of [12, 47, 82]) {
        box(x + left, y + 5, 14, 20, 2, FAINT_DARK);
        box(x + left, y + 19, 23, 11, 5.5, FAINT_DARK);
        box(x + left - 2, y + 3, 18, 6, 3, FAINT_LIGHT);
      }
    }

    function wreath(x, y) {
      circle(x, y, 14);
      line(FAINT_DARK, 9);
      for (let i = 0; i < 6; i++)
        dot(x + Math.cos((i * TAU) / 6) * 14, y + Math.sin((i * TAU) / 6) * 14, 2, FAINT_LIGHT);
    }

    function pictures(x, y) {
      for (const [left, top, width, height] of [
        [0, 6, 34, 28],
        [46, 0, 28, 36],
        [86, 8, 34, 26]
      ]) {
        box(x + left, y + top, width, height, 3, FAINT_DARK);
        box(x + left + 4, y + top + 4, width - 8, height - 8, 2, FAINT_LIGHT);
      }
    }

    const onWall = [
      (x, y) => window(x + 250, y + 22),
      (x, y) => stockings(x + 60, y + 22),
      (x, y) => wreath(x + 262, y + 40),
      (x, y) => pictures(x + 130, y + 20)
    ];

    function stringOfLights(x, y, width, floor) {
      const COUNT = 8,
        gap = width / COUNT;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let i = 1; i <= COUNT; i++) ctx.quadraticCurveTo(x + (i - 0.5) * gap, y + 9, x + i * gap, y);
      line('rgba(60,10,24,.6)', 1.3);
      for (let i = 0; i < COUNT; i++) {
        const color = BULBS[(i + floor) % BULBS.length],
          glow = 0.55 + 0.45 * Math.sin(drift() * 2.2 + i * 1.9 + floor),
          bulbX = x + (i + 0.5) * gap;
        ctx.globalAlpha = 0.22 * glow;
        dot(bulbX, y + 7.5, 7, color);
        ctx.globalAlpha = 0.6 + 0.4 * glow;
        oval(bulbX, y + 7.5, 2.2, 3, color);
      }
      ctx.globalAlpha = 1;
    }

    // The back wall of a floor, with striped paper. (x, y) is its top left corner.
    function wall(floor, x, y, width) {
      ctx.fillStyle = WALLS[floor];
      ctx.fillRect(x, y, width, 94);
      ctx.fillStyle = 'rgba(255,235,235,.045)';
      for (let stripe = 0; stripe < width; stripe += 28) ctx.fillRect(x + stripe, y, 14, 94);
      box(x, y + 82, width, 12, 0, 'rgba(66,8,24,.16)');
      onWall[floor](x, y);
      stringOfLights(x, y, width, floor);
    }

    // On the roof. (x, y) is its left end.
    function lyingSnow(x, y, width) {
      const lumps = Math.round(width / 26);
      ctx.beginPath();
      ctx.moveTo(x, y + 4);
      ctx.quadraticCurveTo(x, y - 4, x + 10, y - 4);
      ctx.lineTo(x + width - 10, y - 4);
      ctx.quadraticCurveTo(x + width, y - 4, x + width, y + 4);
      for (let i = lumps; i > 0; i--) {
        const from = x + (i * width) / lumps,
          to = x + ((i - 1) * width) / lumps;
        ctx.quadraticCurveTo((from + to) / 2, y + 6 + ((i * 7) % 5) * 1.7, to, y + 3);
      }
      ctx.closePath();
      fill(WHITE);
    }

    // Each flake's path comes from its number, so there is nothing to keep track of.
    function fallingSnow({ left, width, height }) {
      const time = drift(),
        count = Math.min(110, Math.round(width * 0.09));
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const across = (i * 0.618034) % 1,
          down = (i * 0.754878) % 1,
          drifted = across * width + Math.sin(time * 0.8 + i) * 7,
          flakeX = left + (((drifted % width) + width) % width),
          flakeY = (down * height + time * (16 + 14 * across)) % height,
          radius = 1.3 + 1.3 * down;
        ctx.moveTo(flakeX + radius, flakeY);
        ctx.arc(flakeX, flakeY, radius, 0, TAU);
      }
      fill('rgba(255,255,255,.85)');
    }

    // Quiet tones for what is around the house, so the eye stays on the gift.
    const TREE = '#8fc3d6',
      TREE_DARK = '#7fb6cb',
      HILL = '#bfe0ef';

    function hills(left, width, floorY) {
      ctx.beginPath();
      ctx.moveTo(left, floorY + 30);
      const WAVE = 340;
      let x = Math.floor(left / WAVE) * WAVE;
      ctx.lineTo(x, floorY - 40);
      for (; x < left + width; x += WAVE) ctx.quadraticCurveTo(x + WAVE / 2, floorY - 150, x + WAVE, floorY - 40);
      ctx.lineTo(left + width, floorY + 30);
      ctx.closePath();
      fill(HILL);
    }

    function pine(x, ground, height, color) {
      const half = height * 0.27;
      box(x - 5, ground - 14, 10, 16, 2, TREE_DARK);
      for (const [top, bottom, part] of [
        [0.5, 0.06, 1],
        [0.76, 0.32, 0.8],
        [1, 0.58, 0.58]
      ]) {
        ctx.beginPath();
        ctx.moveTo(x, ground - height * top);
        ctx.lineTo(x + half * part, ground - height * bottom);
        ctx.lineTo(x - half * part, ground - height * bottom);
        ctx.closePath();
        ctx.lineJoin = 'round';
        line(color, 6);
        fill(color);
      }
      oval(x, ground - height * 0.97, half * 0.2, 5, SNOW);
    }

    function cottage(x, ground) {
      box(x, ground - 96, 140, 98, 4, TREE);
      box(x + 98, ground - 176, 24, 60, 2, TREE_DARK);
      ctx.beginPath();
      ctx.moveTo(x - 20, ground - 90);
      ctx.lineTo(x + 70, ground - 164);
      ctx.lineTo(x + 160, ground - 90);
      ctx.closePath();
      ctx.lineJoin = 'round';
      line(SNOW, 12);
      fill(SNOW);
      box(x + 20, ground - 66, 34, 32, 4, '#ffeeb8');
      box(x + 35.5, ground - 66, 3, 32, 0, TREE);
      box(x + 82, ground - 62, 36, 64, 5, TREE_DARK);
      dot(x + 111, ground - 28, 2.6, SNOW);
    }

    function snowman(x, ground) {
      oval(x, ground + 2, 46, 8, SNOW_SHADE);
      dot(x, ground - 26, 32, WHITE);
      dot(x, ground - 74, 23, WHITE);
      dot(x, ground - 110, 16, WHITE);
      box(x - 18, ground - 128, 36, 5, 2.5, TREE_DARK);
      box(x - 11, ground - 148, 22, 22, 3, TREE_DARK);
      box(x - 18, ground - 98, 34, 8, 4, TREE);
      box(x + 6, ground - 96, 8, 26, 4, TREE);
      for (const side of [-1, 1]) dot(x + side * 5, ground - 114, 2, TREE_DARK);
      ctx.beginPath();
      ctx.moveTo(x, ground - 110);
      ctx.lineTo(x + 18, ground - 106);
      ctx.lineTo(x, ground - 104);
      ctx.closePath();
      fill('#f3b48a');
      for (const y of [-84, -72, -60]) dot(x, ground + y, 2.2, TREE_DARK);
    }

    // Everything behind the board: a sky, hills and snow, and more of it where the screen is wide enough to show it.
    function backdrop(view, floorY) {
      const { left, width, height } = view,
        right = left + width;
      ctx.fillStyle = SKY;
      ctx.fillRect(left, 0, width, height);
      hills(left, width, floorY);
      if (left < -170) {
        pine(-330, floorY + 6, 190, TREE_DARK);
        cottage(-262, floorY + 14);
        pine(-68, floorY + 20, 150, TREE);
        pine(480, floorY + 8, 230, TREE_DARK);
        pine(566, floorY + 16, 160, TREE);
        if (right > 760) pine(784, floorY + 10, 210, TREE);
        if (left < -420) pine(-452, floorY + 18, 150, TREE);
      }
      ctx.fillStyle = SNOW;
      ctx.beginPath();
      ctx.moveTo(left, height);
      ctx.lineTo(left, floorY + 8);
      for (let x = left; x < right; x += 260) ctx.quadraticCurveTo(x + 130, floorY - 16, x + 260, floorY + 8);
      ctx.lineTo(right, height);
      ctx.fill();
      if (left < -170) snowman(682, floorY + 40);
      fallingSnow(view);
    }

    return { SKY, WALLS, wall, backdrop, lyingSnow };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
