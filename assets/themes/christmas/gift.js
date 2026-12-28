// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// The gift, the sled with the ones that are left, what is left of a torn one, and the toys inside.
// All six gifts are the same size and as big as the egg, so none is easier to get home than another.
(function (Trap) {
  const { TAU, clamp, easeOutBack } = Trap.math;
  const { INK, CREAM, YOLK, RED, PINE, WOOD, WOOD_DARK, WHITE } = Trap.colors;

  const WRAPPINGS = [
    { paper: '#5fc98f', ribbon: RED, print: 'dots' },
    { paper: '#74b9f0', ribbon: WHITE, print: 'stripes' },
    { paper: '#ffcf4d', ribbon: '#7a4fb5', print: 'plain' },
    { paper: CREAM, ribbon: RED, print: 'stripes' },
    { paper: '#c39af0', ribbon: '#ffe27a', print: 'dots' },
    { paper: '#ff9db4', ribbon: PINE, print: 'plain' }
  ];
  const SKY = '#74b9f0',
    TOY_BROWN = '#c98a55';

  Trap.christmasGift = ({ ctx, fill, line, roundRect, box, circle, dot, oval, at, wideEye }, clock) => {
    const wrappingOf = which => WRAPPINGS[(which ?? 0) % WRAPPINGS.length];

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
        ctx.moveTo(side * 4, -5);
        ctx.lineTo(footX, footY);
        ctx.lineTo(footX + 3, footY);
        ctx.lineCap = ctx.lineJoin = 'round';
        line(INK, 2.3);
      }
    }

    function bow(ribbon) {
      for (const [color, width] of [
        [INK, 5.2],
        [ribbon, 2.6]
      ])
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(0, -17);
          ctx.quadraticCurveTo(side * 3, -24.5, side * 6.4, -21.4);
          ctx.quadraticCurveTo(side * 7, -18, 0, -17);
          ctx.lineJoin = 'round';
          line(color, width);
        }
      dot(0, -17.6, 1.9, ribbon);
    }

    function wrappedBox({ paper, ribbon, print }) {
      roundRect(-9.4, -14.5, 18.8, 15, 2.6);
      line(INK, 3.4);
      ctx.save();
      roundRect(-9.4, -14.5, 18.8, 15, 2.6);
      fill(paper);
      ctx.clip();
      ctx.globalAlpha = 0.55;
      if (print === 'stripes') for (let x = -16; x < 12; x += 5) box(x + 1.4, -15, 1.8, 17, 0, ribbon);
      if (print === 'dots')
        for (let i = 0; i < 12; i++)
          dot(-8 + (i % 4) * 5.4 + (i % 8 > 3 ? 2.7 : 0), -9.5 + Math.floor(i / 4) * 4.6, 0.9, ribbon);
      ctx.globalAlpha = 1;
      box(-6.6, -15, 3.8, 17, 0, ribbon);
      // Plain paper behind the face, so that it can always be read.
      box(-2.2, -11.6, 11.4, 10.6, 4, paper);
      ctx.restore();
    }

    function lid({ paper, ribbon }, flushed) {
      roundRect(-10.6, -17.4, 21.2, 5, 1.8);
      line(INK, 3.2);
      fill(flushed ? WHITE : paper);
      box(-6.6, -17.4, 3.8, 5, 0, ribbon);
      bow(ribbon);
      if (!flushed) return;
      ctx.beginPath(); // powder on the lid
      ctx.moveTo(-11, -17);
      ctx.quadraticCurveTo(0, -20.5, 11, -17);
      ctx.lineTo(11, -13);
      for (const x of [7, 2, -3, -7]) ctx.quadraticCurveTo(x + 2.4, -9.4, x, -13);
      ctx.lineTo(-11, -13);
      ctx.closePath();
      fill(WHITE);
    }

    function face(worry, airborne, happy, blinking, shock) {
      const y = -7.4 - worry * 0.7,
        height = (2.2 + worry * 0.6) * (blinking ? 0.15 : 1);
      if (shock > 0) [0.4, 6.8].forEach(x => wideEye(x, -8.4, shock));
      else
        for (const x of [0.8, 6.2]) {
          oval(x, y, 1.6 + worry * 0.4, height, INK);
          if (!blinking) dot(x + 0.6, y - 0.9, 0.65, WHITE);
        }
      ctx.beginPath();
      if (happy) {
        ctx.arc(3.5, -4.4, 2, 0.15, Math.PI - 0.15);
        line(INK, 1.4);
      } else if (worry > 0.4 || airborne) oval(3.5, -2.9, 1 + worry * 0.5, 1.1 + worry * 0.7, INK);
      else {
        ctx.moveTo(2.2, -3.2);
        ctx.lineTo(4.8, -3.2);
        line(INK, 1.3);
      }
    }

    // Takes the same pose as the egg, and `open`: how far the lid is off, 0 to 1. It ends up on the toy.
    function gift(x, y, pose = {}) {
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
          open = 0,
          which
        } = pose,
        { airborne = false, happy = false, legs: hasLegs = true, flushed = false, skids = false } = pose,
        wrapping = wrappingOf(which);
      at(x, y, () => {
        ctx.scale(scale * facing, scale);
        if (spin) {
          ctx.translate(0, -14);
          ctx.rotate(-spin);
          ctx.translate(0, 14);
        }
        if (hasLegs) legs(walk, airborne, skids);
        ctx.translate(0, -4);
        ctx.scale(1 - squash * 0.8, 1 + squash);
        const sway = airborne ? 0 : Math.sin(walk * 0.62) * 0.05;
        ctx.rotate(clamp(vy / 2600, -0.16, 0.16) * -1 + sway + lean);
        wrappedBox(wrapping);
        face(
          Math.max(worry, shock),
          airborne,
          happy,
          worry < 0.4 && !airborne && (clock() * 0.37 + x * 0.01) % 1 > 0.965,
          shock
        );
        ctx.translate(-3 * open, -22 * open);
        ctx.rotate(-0.22 * open);
        lid(wrapping, flushed);
      });
    }

    // Torn paper and a loose ribbon, flat on the floor.
    function tornPaper({ x, y, size, since, seed, which }) {
      const radius = size * 1.7 * easeOutBack((clock() - since) / 0.22),
        { paper, ribbon } = wrappingOf(which);
      at(x, y, () => {
        ctx.beginPath();
        ctx.moveTo(-radius, 1);
        for (let i = 0; i <= 8; i++) {
          const edge = Math.sin((i / 8) * Math.PI) * 1.5;
          ctx.lineTo((i / 4 - 1) * radius, (i % 2 ? -4.6 : -1.6) - edge - Math.sin(seed + i * 2.3) * 0.7);
        }
        ctx.lineTo(radius, 1);
        ctx.closePath();
        fill(paper);
        ctx.beginPath();
        ctx.moveTo(-radius * 0.7, -1.5);
        for (let i = 0; i < 4; i++) {
          const curlX = (-0.55 + i * 0.36) * radius;
          ctx.quadraticCurveTo(curlX, i % 2 ? 1 : -7, curlX + 0.16 * radius, -2);
        }
        ctx.lineCap = 'round';
        line(ribbon, 2.2);
      });
    }

    // A scrap of paper or a curl of ribbon.
    function scrap({ x, y, size, angle, number, which }) {
      const { paper, ribbon } = wrappingOf(which);
      at(x, y, () => {
        ctx.rotate(angle);
        ctx.beginPath();
        if (number % 3 === 2) {
          ctx.moveTo(-size * 1.3, 0);
          ctx.quadraticCurveTo(-size * 0.6, -size * 1.4, 0, 0);
          ctx.quadraticCurveTo(size * 0.6, size * 1.4, size * 1.3, 0);
          ctx.lineCap = 'round';
          return line(ribbon, 2.2);
        }
        ctx.moveTo(-size, -size * 0.6);
        ctx.lineTo(size * 0.2, -size * 0.8);
        ctx.lineTo(size, -size * 0.2);
        ctx.lineTo(size * 0.6, size * 0.7);
        ctx.lineTo(-size * 0.7, size * 0.6);
        ctx.closePath();
        line(INK, 1.4);
        fill(paper);
      });
    }

    // The sled with the gifts that are left, in the middle of the screen. `running` is the place of the one on its way.
    function sled(y, { total, broken, running }) {
      const SEAT = 41.5,
        width = 262,
        x = (390 - width) / 2,
        isLast = total - broken === 1;
      for (let i = 0; i < total; i++) {
        const seatX = x + 27 + i * SEAT;
        if (i < broken) tornPaper({ x: seatX, y: y + 31, size: 7.5, since: -9, seed: i, which: i });
        else if (i !== running) gift(seatX, y + 35, { legs: false, scale: 1.14, worry: isLast ? 1 : 0, which: i });
      }
      runners(x, y, width);
      box(x - 4, y + 30, width + 8, 8, 4, WOOD_DARK);
      box(x - 4, y + 30, width + 8, 5, 2.5, WOOD);
    }

    function runners(x, y, width) {
      for (const [drop, color] of [
        [3, 'rgba(38,78,104,.22)'],
        [0, RED]
      ]) {
        ctx.beginPath();
        for (const postX of [x + 36, x + width - 36]) {
          ctx.moveTo(postX, y + 36 + drop);
          ctx.lineTo(postX, y + 53 + drop);
        }
        ctx.moveTo(x + 4, y + 54 + drop);
        ctx.lineTo(x + width - 2, y + 54 + drop);
        ctx.quadraticCurveTo(x + width + 20, y + 54 + drop, x + width + 17, y + 38 + drop);
        ctx.quadraticCurveTo(x + width + 14, y + 31 + drop, x + width + 9, y + 37 + drop);
        ctx.lineCap = 'round';
        line(color, 4.5);
      }
    }

    // What comes out when one is delivered. Each stands on (0, 0) and is about 18 tall.
    const toys = [
      function bear() {
        for (const side of [-1, 1]) {
          dot(side * 5, -16.5, 3.4, INK);
          dot(side * 5, -16.5, 2, TOY_BROWN);
        }
        oval(0, -5, 7.4, 6.4, INK);
        oval(0, -5, 6, 5, TOY_BROWN);
        dot(0, -12, 7.2, INK);
        dot(0, -12, 5.8, TOY_BROWN);
        oval(0, -10, 2.8, 2.2, CREAM);
        for (const x of [-2.4, 2.4]) dot(x, -13, 0.9, INK);
        dot(0, -10.8, 0.9, INK);
      },
      function car() {
        roundRect(-6, -14, 12, 9, 3);
        line(INK, 2.6);
        fill(SKY);
        roundRect(-11, -9, 22, 6.5, 2.6);
        line(INK, 2.6);
        fill(RED);
        for (const side of [-1, 1]) {
          dot(side * 6, -2.4, 3.4, INK);
          dot(side * 6, -2.4, 1.3, CREAM);
        }
      },
      function robot() {
        roundRect(-5.5, -8, 11, 8, 2);
        line(INK, 2.6);
        fill('#5fc98f');
        roundRect(-7, -17, 14, 8.5, 2.4);
        line(INK, 2.6);
        fill('#e6eff0');
        for (const x of [-2.8, 2.8]) dot(x, -13, 1.4, INK);
        box(-2, -5.5, 4, 2.4, 1, YOLK);
        box(-0.7, -20.5, 1.4, 3, 0, INK);
        dot(0, -21, 1.8, RED);
      },
      function ball() {
        dot(0, -9, 9, INK);
        ctx.save();
        circle(0, -9, 7.6);
        fill(WHITE);
        ctx.clip();
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(0, -9);
          ctx.arc(0, -9, 9, 0.3 + (i * TAU) / 3, 0.3 + (i * TAU) / 3 + TAU / 6);
          fill([RED, YOLK, SKY][i]);
        }
        ctx.restore();
        dot(0, -9, 1.8, WHITE);
      },
      function duck() {
        ctx.beginPath();
        ctx.moveTo(-9, -8);
        ctx.quadraticCurveTo(-8, 0.5, 0, 0.5);
        ctx.quadraticCurveTo(9, 0.5, 8, -7);
        ctx.quadraticCurveTo(-2, -5, -9, -8);
        ctx.closePath();
        line(INK, 2.6);
        fill(YOLK);
        dot(3.4, -12, 6, INK);
        dot(3.4, -12, 4.7, YOLK);
        box(7, -12.4, 5, 3, 1.4, '#f07d2e');
        dot(4.6, -13.4, 1, INK);
      },
      function rocket() {
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(side * 3, -8);
          ctx.lineTo(side * 8, 0);
          ctx.lineTo(side * 3, -1.5);
          ctx.closePath();
          line(INK, 2.4);
          fill(RED);
        }
        ctx.beginPath();
        ctx.moveTo(0, -22);
        ctx.quadraticCurveTo(8, -12, 4, -1);
        ctx.lineTo(-4, -1);
        ctx.quadraticCurveTo(-8, -12, 0, -22);
        ctx.closePath();
        line(INK, 2.6);
        fill(WHITE);
        dot(0, -11.5, 2.4, SKY);
      }
    ];
    const toy = number => toys[number % toys.length]();

    return { gift, tornPaper, scrap, sled, toy };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
