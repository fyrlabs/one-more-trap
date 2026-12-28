// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// The tower in a city at night: what is on its walls, the bulbs around it, the sky behind it, and the fireworks when a
// balloon gets to the party. Fireworks grow and fade, a few at a time, and never light up the whole screen.
(function (Trap) {
  const { TAU, clamp, easeOut } = Trap.math;
  const { YOLK, WHITE } = Trap.colors;

  const SKY = '#c9b9f2',
    WALLS = ['#46509f', '#3e4794', '#363e88', '#2f367b'], // one for each floor, from the top
    NIGHT = '#262d68',
    NIGHT_CITY = '#1d2355',
    PAPERS = [YOLK, '#ff8fb1', '#7fe0b8', '#8fd3ff'];

  Trap.newYearRoom = ({ ctx, fill, line, roundRect, box, circle, dot, oval, at, text }, { clock, isCalm }) => {
    const FAINT_LIGHT = 'rgba(226,220,255,.14)',
      FAINT_DARK = 'rgba(16,18,66,.26)',
      drift = () => (isCalm() ? 0 : clock());

    // One burst. age: seconds since it went off. With less motion it stands still, and only comes and goes.
    const BURST = 1.5;
    function firework(x, y, age, reach, color) {
      if (age < 0 || age > BURST) return;
      const part = age / BURST,
        grown = isCalm() ? 0.85 : easeOut(part * 1.5),
        strength = isCalm() ? Math.sin(part * Math.PI) : clamp(part / 0.08, 0, 1) * (1 - part) ** 1.2,
        drop = isCalm() ? 0 : part * part * reach * 0.35;
      ctx.globalAlpha = strength;
      ctx.lineCap = 'round';
      for (const [rays, size, inner, width, tint] of [
        [12, 1, 0.62, 2.4, color],
        [8, 0.55, 0.45, 2, WHITE]
      ])
        for (let i = 0; i < rays; i++) {
          const angle = (i / rays) * TAU + size,
            far = reach * size * grown,
            near = far * inner;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(angle) * near, y + Math.sin(angle) * near + drop * 0.6);
          ctx.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far + drop);
          line(tint, width * (reach / 40));
        }
      ctx.globalAlpha = 1;
    }

    // [across, down, after, reach, color] of each burst after a win, in parts of the place it is in and in seconds.
    const IN_WINDOW = [
      [0.3, 0.42, 0.4, 26, YOLK],
      [0.72, 0.36, 0.75, 22, '#ff8fb1'],
      [0.5, 0.5, 1.15, 28, '#7fe0b8'],
      [0.2, 0.4, 1.6, 20, '#8fd3ff'],
      [0.8, 0.5, 1.95, 24, YOLK]
    ];

    // Glass, with the city at night behind it. `shift` keeps two windows from looking the same.
    function window(x, y, width, height, shift, sinceWin) {
      box(x - 4, y - 4, width + 8, height + 8, 6, FAINT_LIGHT);
      ctx.save();
      roundRect(x, y, width, height, 4);
      fill(NIGHT);
      ctx.clip();
      for (let i = 0; i < width / 11; i++)
        dot(x + ((i * 37 + shift * 13) % width), y + ((i * 23) % (height * 0.55)) + 4, 0.8, 'rgba(255,255,255,.45)');
      for (const [across, down, after, reach, color] of IN_WINDOW)
        firework(x + across * width, y + down * height, sinceWin - after - shift * 0.12, reach, color);
      for (let i = 0, left = -4; left < width; i++) {
        const wide = 13 + ((i * 7 + shift * 5) % 11),
          tall = height * (0.22 + (((i + shift) * 0.37) % 0.34));
        box(x + left, y + height - tall, wide, tall + 2, 1, NIGHT_CITY);
        for (let row = 0; row < tall / 7 - 1; row++)
          if ((i + row * 2 + shift) % 3)
            box(x + left + 3 + ((row * 5) % 6), y + height - tall + 4 + row * 7, 2, 2.6, 0, 'rgba(255,226,130,.34)');
        left += wide + 2;
      }
      ctx.restore();
      for (let bar = 1; bar < Math.round(width / 52); bar++)
        box(x + (bar * width) / Math.round(width / 52) - 1.5, y, 3, height, 0, 'rgba(120,130,205,.55)');
      box(x - 7, y + height + 2, width + 14, 5, 2.5, 'rgba(226,220,255,.22)');
    }

    // Spots of light from a ball that turns somewhere above.
    function lightSpots(x, y, width) {
      const COUNT = 7,
        path = width + 40;
      for (let i = 0; i < COUNT; i++)
        oval(
          x - 20 + (((i / COUNT) * path + drift() * 9) % path),
          y + 22 + ((i * 23) % 52),
          7,
          5,
          'rgba(226,220,255,.09)',
          0.2
        );
    }

    // Two loudspeakers and a record: there is music at this party.
    function music(x, y) {
      for (const left of [0, 104]) {
        box(x + left, y, 30, 50, 4, FAINT_DARK);
        for (const [down, radius] of [
          [14, 7],
          [34, 11]
        ]) {
          circle(x + left + 15, y + down, radius);
          line(FAINT_LIGHT, 3);
          dot(x + left + 15, y + down, radius * 0.3, FAINT_LIGHT);
        }
      }
      dot(x + 67, y + 24, 21, FAINT_DARK);
      for (const radius of [17, 12]) {
        circle(x + 67, y + 24, radius);
        line('rgba(226,220,255,.08)', 1.4);
      }
      dot(x + 67, y + 24, 6, FAINT_LIGHT);
    }

    // Paper letters on a string, over the guest who waits.
    function banner(x, y) {
      const LETTERS = 'HAPPY NEW YEAR',
        STEP = 16.4,
        hang = i => Math.sin((i / (LETTERS.length - 1)) * Math.PI) * 9;
      ctx.beginPath();
      LETTERS.split('').forEach((_, i) => ctx.lineTo(x + i * STEP, y + hang(i)));
      line('rgba(226,220,255,.4)', 1.4);
      LETTERS.split('').forEach((letter, i) => {
        if (letter === ' ') return;
        at(x + i * STEP, y + hang(i), () => {
          ctx.globalAlpha = 0.5;
          ctx.beginPath();
          ctx.moveTo(-7.2, 0);
          ctx.lineTo(7.2, 0);
          ctx.lineTo(7.2, 16);
          ctx.lineTo(0, 20.5);
          ctx.lineTo(-7.2, 16);
          ctx.closePath();
          fill(PAPERS[i % PAPERS.length]);
          ctx.globalAlpha = 1;
          text(letter, 0, 9, 12.5, '#262d68');
        });
      });
    }

    const onWall = [
      (x, y, sinceWin) => window(x + 146, y + 19, 156, 50, 0, sinceWin),
      (x, y) => music(x + 104, y + 24),
      (x, y, sinceWin) => {
        window(x + 48, y + 19, 104, 50, 1, sinceWin);
        window(x + 176, y + 19, 104, 50, 4, sinceWin);
      },
      (x, y) => banner(x + 96, y + 20)
    ];

    function pennants(x, y, width, floor) {
      const COUNT = 19,
        gap = width / COUNT;
      ctx.beginPath();
      ctx.moveTo(x, y + 1);
      ctx.lineTo(x + width, y + 1);
      line('rgba(16,18,66,.5)', 1.4);
      for (let i = 0; i < COUNT; i++) {
        const left = x + i * gap + 2;
        ctx.beginPath();
        ctx.moveTo(left, y + 1);
        ctx.lineTo(left + gap - 4, y + 1);
        ctx.lineTo(left + gap / 2 - 2, y + 10);
        ctx.closePath();
        ctx.globalAlpha = 0.5;
        fill(PAPERS[(i + floor) % PAPERS.length]);
      }
      ctx.globalAlpha = 1;
    }

    // The back wall of a floor. (x, y) is its top left corner.
    function wall(floor, x, y, width, { sinceWin } = {}) {
      ctx.fillStyle = WALLS[floor];
      ctx.fillRect(x, y, width, 94);
      box(x, y + 82, width, 12, 0, 'rgba(16,18,66,.2)');
      onWall[floor](x, y, sinceWin);
      if (floor % 2) lightSpots(x, y, width);
      pennants(x, y, width, floor);
    }

    // Along the edge of the roof. (x, y) is its left end.
    function bulbs(x, y, width) {
      const COUNT = 17,
        gap = (width - 20) / (COUNT - 1);
      for (let i = 0; i < COUNT; i++) {
        const glow = isCalm() ? 0.8 : 0.6 + 0.4 * Math.sin(clock() * 2.4 - i * 0.9);
        ctx.globalAlpha = 0.45 * glow;
        dot(x + 10 + i * gap, y + 4.6, 5, YOLK);
        ctx.globalAlpha = 1;
        dot(x + 10 + i * gap, y + 4.6, 2.5, glow > 0.6 ? YOLK : '#eebf5c');
      }
    }

    // Quiet tones for the city, so the eye stays on the balloon.
    const FAR = '#bcabea',
      NEAR = '#ab98e0',
      DEEP = '#9c88d6',
      GROUND = '#e4dbfb',
      LAMP = '#ffeebb';

    function skyline(left, width, floorY, { color, step, low, high, seed, lamps }) {
      for (let i = Math.floor(left / step) - 1; i * step < left + width; i++) {
        const chance = part => (((Math.sin((i + seed) * 12.9898 + part * 78.233) * 43758.5453) % 1) + 1) % 1,
          wide = step * (0.72 + chance(1) * 0.3),
          tall = low + chance(2) * (high - low),
          x = i * step;
        box(x, floorY - tall, wide, tall + 30, 3, color);
        if (chance(3) > 0.6) box(x + wide / 2 - 1.5, floorY - tall - 18, 3, 20, 1, color);
        if (!lamps) continue;
        for (let row = 0; row < tall / 17 - 1; row++)
          for (let column = 0; column < Math.floor(wide / 14); column++)
            if (chance(row * 3.1 + column * 7.7 + 5) > 0.55)
              box(x + 7 + column * 14, floorY - tall + 11 + row * 17, 5.5, 8, 1, LAMP);
      }
    }

    function moon(x, y) {
      dot(x, y, 34, 'rgba(255,255,255,.22)');
      dot(x, y, 25, '#fff8e2');
      for (const [spotX, spotY, radius] of [
        [-8, -5, 5],
        [7, 5, 6.5],
        [4, -11, 3]
      ])
        dot(x + spotX, y + spotY, radius, '#f3e7c8');
    }

    function bigWheel(x, floorY) {
      const RADIUS = 92,
        y = floorY - 118,
        turn = drift() * 0.12;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + side * 44, floorY + 14);
        line(DEEP, 7);
      }
      for (const radius of [RADIUS, RADIUS - 12]) {
        circle(x, y, radius);
        line(DEEP, 3.4);
      }
      for (let i = 0; i < 10; i++) {
        const angle = turn + (i / 10) * TAU,
          endX = x + Math.cos(angle) * RADIUS,
          endY = y + Math.sin(angle) * RADIUS;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(endX, endY);
        line(DEEP, 2);
        box(endX - 8, endY, 16, 14, 5, ['#f7b3cb', LAMP, '#a9e3cf', '#b3d9f7'][i % 4]);
        dot(endX, endY, 2.6, DEEP);
      }
      dot(x, y, 8, LAMP);
    }

    function clockTower(x, floorY) {
      box(x - 33, floorY - 236, 66, 250, 3, DEEP);
      box(x - 39, floorY - 244, 78, 12, 3, NEAR);
      ctx.beginPath();
      ctx.moveTo(x - 34, floorY - 243);
      ctx.lineTo(x, floorY - 306);
      ctx.lineTo(x + 34, floorY - 243);
      ctx.closePath();
      fill(NEAR);
      dot(x, floorY - 202, 23, LAMP);
      for (let i = 0; i < 12; i++)
        dot(x + Math.cos((i / 12) * TAU) * 18, floorY - 202 + Math.sin((i / 12) * TAU) * 18, i % 3 ? 1.1 : 1.9, DEEP);
      ctx.lineCap = 'round';
      for (const [turn, length, width] of [
        [-0.04, 10, 4],
        [-0.42, 15, 2.8]
      ]) {
        ctx.beginPath();
        ctx.moveTo(x, floorY - 202);
        ctx.lineTo(x + Math.sin(turn) * length, floorY - 202 - Math.cos(turn) * length);
        line(DEEP, width);
      }
      for (const y of [-150, -110, -70])
        for (const side of [-1, 1]) box(x + side * 13 - 5, floorY + y, 10, 20, 5, LAMP);
    }

    // Each piece of paper finds its path from its number, so there is nothing to keep track of.
    function fallingPaper({ left, width, height }) {
      const time = drift(),
        count = Math.min(70, Math.round(width * 0.055));
      for (let i = 0; i < count; i++) {
        const across = (i * 0.618034) % 1,
          down = (i * 0.754878) % 1,
          x = left + ((across * width + Math.sin(time * 0.9 + i) * 9 + width) % width),
          y = (down * height + time * (12 + 10 * across)) % height;
        at(x, y, () => {
          ctx.rotate(i + time * (0.5 + down));
          ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(time * 1.3 + i)));
          box(-2.4, -1.5, 4.8, 3, 0.6, ['#ffe08a', '#ffb9d0', '#a8ecd0', '#ffffff'][i % 4]);
        });
      }
    }

    // [across, down, after, reach, color] in the open sky, on both sides of the tower where there is room.
    const IN_SKY = [
      [0.08, 64, 0.4, 44, '#ffc53d'],
      [0.8, 84, 0.8, 38, '#ff7fa8'],
      [0.5, 46, 1.25, 46, '#8f6fe6'],
      [0.16, 190, 1.6, 52, '#ff7fa8'],
      [0.9, 190, 2, 50, '#ffc53d']
    ];

    // Everything behind the board: the sky and a city, and more of it where the screen is wide enough to show it.
    function backdrop(view, floorY, { sinceWin } = {}) {
      const { left, width, height } = view,
        right = left + width,
        isWide = left < -170;
      ctx.fillStyle = SKY;
      ctx.fillRect(left, 0, width, height);
      for (let i = 0; i < width / 26; i++) {
        ctx.globalAlpha = isCalm() ? 0.6 : 0.45 + 0.3 * Math.sin(drift() * 1.1 + i * 2.3);
        dot(left + ((i * 97.3) % width), ((i * 53.7) % (floorY * 0.5)) + 6, 1.1 + (i % 3) * 0.35, WHITE);
      }
      ctx.globalAlpha = 1;
      if (isWide) moon(-84, 96);
      for (const [across, y, after, reach, color] of IN_SKY)
        firework(left + across * width, y, sinceWin - after, isWide ? reach * 1.7 : reach, color);
      skyline(left, width, floorY, { color: FAR, step: 62, low: 90, high: isWide ? 290 : 220, seed: 3, lamps: false });
      if (isWide) {
        bigWheel(-196, floorY);
        clockTower(604, floorY);
      }
      skyline(left, width, floorY, { color: NEAR, step: 84, low: 40, high: 150, seed: 11, lamps: true });
      ctx.fillStyle = GROUND;
      ctx.beginPath();
      ctx.moveTo(left, height);
      ctx.lineTo(left, floorY + 8);
      for (let x = left; x < right; x += 320) ctx.quadraticCurveTo(x + 160, floorY - 6, x + 320, floorY + 8);
      ctx.lineTo(right, height);
      ctx.fill();
      fallingPaper(view);
    }

    return { SKY, WALLS, wall, backdrop, bulbs };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
