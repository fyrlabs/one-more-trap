// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// The balloon, the bunch with the ones that are left, and what is left of a popped one.
// All six are the same size and as big as the egg, so none is easier to get home than another.
(function (Trap) {
  const { clamp, easeOutBack } = Trap.math;
  const { INK, CREAM, YOLK, WHITE } = Trap.colors;

  const BALLOONS = [
    { skin: '#ff7f6b', print: '#ffd9a8', style: 'dots' },
    { skin: '#ffd04d', print: '#fff2b8', style: 'stripes' },
    { skin: '#6fd9ae', print: '#d3f7e4', style: 'plain' },
    { skin: '#ff9dc0', print: WHITE, style: 'stripes' },
    { skin: '#7cc8f7', print: '#e2f5ff', style: 'dots' },
    { skin: '#fff6e4', print: '#ffcb47', style: 'dots' }
  ];
  const STRING = '#fff3dc';

  Trap.newYearBalloon = ({ ctx, fill, line, box, dot, oval, at, wideEye }, { clock }) => {
    const balloonOf = which => BALLOONS[(which ?? 0) % BALLOONS.length];

    function legs(walk, airborne, skids) {
      for (const side of [-1, 1]) {
        const step = skids ? 0 : walk * 0.62,
          reach = skids
            ? airborne
              ? 10 - side * 2.5
              : 6 + side * 2.5
            : airborne
              ? side * 1.5 + 2
              : Math.sin(step) * side * 5.5,
          lift = skids
            ? airborne
              ? side * 1.6 - 5
              : side - 1
            : airborne
              ? -3
              : Math.max(0, Math.cos(step) * side) * -2.5,
          footX = side * 3 + reach,
          footY = -1.2 + lift + (airborne ? 1 : 0);
        ctx.beginPath();
        ctx.moveTo(side * 2.6, -5);
        ctx.lineTo(footX, footY);
        ctx.lineTo(footX + 3, footY);
        ctx.lineCap = ctx.lineJoin = 'round';
        line(INK, 2.3);
      }
    }

    // Trails behind it.
    function string(walk) {
      const wave = Math.sin(walk * 0.35 + clock() * 6) * 2;
      ctx.beginPath();
      ctx.moveTo(-1, -3.5);
      ctx.quadraticCurveTo(-7, 0.5 + wave, -11, -4);
      ctx.quadraticCurveTo(-14, -7 - wave, -18, -3 + wave);
      ctx.lineCap = 'round';
      line(STRING, 1.6);
    }

    // Its knot is at (0, 1).
    function skinShape() {
      ctx.beginPath();
      ctx.moveTo(0, 0.4);
      ctx.bezierCurveTo(-5.4, -1.2, -10, -5.8, -10, -11.4);
      ctx.bezierCurveTo(-10, -17.2, -5.6, -20.6, 0, -20.6);
      ctx.bezierCurveTo(5.6, -20.6, 10, -17.2, 10, -11.4);
      ctx.bezierCurveTo(10, -5.8, 5.4, -1.2, 0, 0.4);
      ctx.closePath();
    }

    function rubber({ skin, print, style }, flushed) {
      ctx.beginPath();
      ctx.moveTo(0, -0.6);
      ctx.lineTo(-2.4, 2.2);
      ctx.lineTo(2.4, 2.2);
      ctx.closePath();
      ctx.lineJoin = 'round';
      line(INK, 2.6);
      fill(skin);
      skinShape();
      line(INK, 3.4);
      ctx.save();
      skinShape();
      fill(skin);
      ctx.clip();
      ctx.globalAlpha = 0.75;
      if (style === 'stripes') for (let y = -19; y < 0; y += 5.4) box(-11, y, 22, 2, 0, print);
      if (style === 'dots')
        for (let i = 0; i < 15; i++)
          dot(-8.4 + (i % 5) * 4.6 + (i % 10 > 4 ? 2.3 : 0), -17.4 + Math.floor(i / 5) * 6, 1.1, print);
      ctx.globalAlpha = 1;
      // Plain rubber behind the face, so that it can always be read.
      oval(4, -9.6, 7, 6, skin);
      ctx.globalAlpha = 0.75;
      oval(-5, -15.6, 1.6, 3.2, WHITE, 0.6);
      ctx.globalAlpha = 1;
      ctx.restore();
      if (!flushed) return;
      for (const [x, y] of [
        [-7, -17],
        [-1, -20.4],
        [6, -18.4],
        [9.6, -13]
      ])
        sparkle(x, y, 3, YOLK);
    }

    function sparkle(x, y, size, color) {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4,
          reach = i % 2 ? size * 0.32 : size;
        ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
      }
      ctx.closePath();
      fill(color);
    }

    function face(worry, airborne, happy, blinking, shock) {
      const y = -11.4 - worry * 0.7,
        height = (2.2 + worry * 0.6) * (blinking ? 0.15 : 1);
      if (shock > 0) [0.6, 7].forEach(x => wideEye(x, -12.4, shock));
      else
        for (const x of [1, 6.4]) {
          oval(x, y, 1.6 + worry * 0.4, height, INK);
          if (!blinking) dot(x + 0.6, y - 0.9, 0.65, WHITE);
        }
      ctx.beginPath();
      if (happy) {
        ctx.arc(3.7, -8.2, 2, 0.15, Math.PI - 0.15);
        line(INK, 1.4);
      } else if (worry > 0.4 || airborne) oval(3.7, -6.7, 1 + worry * 0.5, 1.1 + worry * 0.7, INK);
      else {
        ctx.moveTo(2.4, -7);
        ctx.lineTo(5, -7);
        line(INK, 1.3);
      }
    }

    // Takes the same pose as the egg.
    function balloon(x, y, pose = {}) {
      const {
          facing = 1,
          scale = 1,
          squash = 0,
          walk = 0,
          worry = 0,
          shock = 0,
          vy = 0,
          spin = 0,
          lean = 0,
          which
        } = pose,
        { airborne = false, happy = false, legs: hasLegs = true, flushed = false, skids = false } = pose;
      at(x, y, () => {
        ctx.scale(scale * facing, scale);
        if (spin) {
          ctx.translate(0, -14);
          ctx.rotate(-spin);
          ctx.translate(0, 14);
        }
        if (hasLegs) {
          string(walk);
          legs(walk, airborne, skids);
        }
        ctx.translate(0, -4);
        ctx.scale(1 - squash, 1 + squash);
        const sway = airborne ? 0 : Math.sin(walk * 0.62) * 0.07;
        ctx.rotate(clamp(vy / 2600, -0.16, 0.16) * -1 + sway + lean);
        rubber(balloonOf(which), flushed);
        face(
          Math.max(worry, shock),
          airborne,
          happy,
          worry < 0.4 && !airborne && (clock() * 0.37 + x * 0.01) % 1 > 0.965,
          shock
        );
      });
    }

    // Scraps of rubber and a loose string, flat on the floor.
    function popped({ x, y, size, since, seed, which }) {
      const radius = size * 1.6 * easeOutBack((clock() - since) / 0.22),
        { skin, print } = balloonOf(which);
      at(x, y, () => {
        ctx.beginPath();
        ctx.moveTo(-radius * 1.1, -1);
        ctx.quadraticCurveTo(-radius * 0.6, -8, -radius * 0.2, -2);
        ctx.quadraticCurveTo(radius * 0.2, 2, radius * 1.2, -2.4);
        ctx.lineCap = 'round';
        line(STRING, 1.6);
        for (const [middle, half, height] of [
          [-0.55, 0.42, 4.4],
          [0.15, 0.36, 6],
          [0.75, 0.3, 3.6]
        ]) {
          const lean = Math.sin(seed + middle * 9) * 0.2;
          ctx.beginPath();
          ctx.moveTo((middle - half) * radius, 1);
          ctx.quadraticCurveTo((middle - half * 0.7) * radius, -height, (middle + lean) * radius, -height * 0.7);
          ctx.lineTo((middle + lean + half * 0.3) * radius, -height * 1.1);
          ctx.quadraticCurveTo((middle + half) * radius, -height * 0.4, (middle + half) * radius, 1);
          ctx.closePath();
          fill(skin);
          dot((middle - half * 0.2) * radius, -height * 0.35, 0.9, print);
        }
      });
    }

    // A bent scrap of rubber.
    function scrap({ x, y, size, angle, which }) {
      const { skin } = balloonOf(which);
      at(x, y, () => {
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(-size, size * 0.4);
        ctx.quadraticCurveTo(-size * 0.3, -size * 1.2, size, -size * 0.5);
        ctx.quadraticCurveTo(size * 0.4, size * 0.1, size * 0.5, size * 0.7);
        ctx.quadraticCurveTo(-size * 0.3, 0, -size, size * 0.4);
        ctx.closePath();
        ctx.lineJoin = 'round';
        line(INK, 1.4);
        fill(skin);
      });
    }

    // The balloons that are left, tied to a ribbon in the middle of the screen. `running` is the one on its way.
    function bunch(y, { total, broken, running }) {
      const APART = 41.5,
        width = 262,
        x = (390 - width) / 2,
        ribbonY = y + 48,
        isLast = total - broken === 1;
      box(x, ribbonY + 3, width, 7, 3.5, 'rgba(62,42,120,.22)');
      for (let i = 0; i < total; i++) {
        const placeX = x + 27 + i * APART,
          bob = Math.sin(clock() * 1.6 + i * 1.3) * 1.2;
        if (i < broken) popped({ x: placeX, y: ribbonY, size: 7, since: -9, seed: i, which: i });
        else if (i !== running) {
          ctx.beginPath();
          ctx.moveTo(placeX, y + 33 + bob);
          ctx.quadraticCurveTo(placeX + 3, y + 41, placeX, ribbonY + 3);
          line(INK, 1.5);
          balloon(placeX, y + 34 + bob, { legs: false, scale: 1.12, worry: isLast ? 1 : 0, which: i });
        }
      }
      box(x, ribbonY, width, 7, 3.5, YOLK);
      box(x, ribbonY, width, 2.6, 1.3, '#ffdf85');
      for (let i = 0; i < total; i++) dot(x + 27 + i * APART, ribbonY + 3.5, 2.2, i === running ? CREAM : INK);
      for (const side of [-1, 1]) {
        const end = 195 + (side * width) / 2;
        ctx.beginPath();
        ctx.moveTo(end - side * 3, ribbonY + 3.5);
        ctx.quadraticCurveTo(end + side * 9, ribbonY - 5, end + side * 14, ribbonY + 3);
        ctx.quadraticCurveTo(end + side * 18, ribbonY + 10, end + side * 25, ribbonY + 2);
        ctx.lineCap = 'round';
        line(YOLK, 4);
      }
    }

    return { balloon, popped, scrap, bunch, sparkle };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
