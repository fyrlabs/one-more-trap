// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// The twelve traps of the snowy house. Each stands in for one of the kitchen's, see its traps.js, and does the same thing.
// So each is as wide and as tall as that one: what a player sees has to be what the gift hits.
(function (Trap) {
  const { TAU, clamp } = Trap.math;
  const { INK, CREAM, STEEL, STEEL_DARK, YOLK, RED, PINE, WOOD, WHITE } = Trap.colors;

  const ICE = '#a9e1f7',
    ICE_DARK = '#6fbfe3',
    ICE_LIGHT = '#e4f7ff',
    CANDY = '#ff6f9f',
    CANDY_LIGHT = '#ffc4d6',
    BLUE = '#4a9be0',
    COAL = '#2a2024',
    PINE_LIGHT = '#35b57c',
    BULBS = [YOLK, '#ff9db4', '#74b9f0', '#7fe0a8'];

  // Goes from 0 up to 1 and back to 0 in `seconds`.
  const swing = (since, seconds) => (since < seconds ? Math.sin(clamp(since / seconds, 0, 1) * Math.PI) : 0);

  Trap.christmasTraps = ({ ctx, fill, line, roundRect, box, circle, dot, oval, at }, isCalm) => {
    // Low, like the forks: a short hop clears them.
    function candyCanes() {
      for (const [x, height, side] of [
        [-6.6, 15.4, -1],
        [6.6, 15.4, 1],
        [-0.8, 18.4, 1]
      ]) {
        const cane = () => {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, -height);
          ctx.arc(x + side * 2.3, -height, 2.3, side > 0 ? Math.PI : 0, side > 0 ? TAU : Math.PI, side < 0);
          ctx.lineTo(x + side * 4.6, -height + 1.5);
        };
        ctx.lineCap = 'butt';
        ctx.lineJoin = 'round';
        cane();
        line(INK, 5.4);
        cane();
        line(WHITE, 3.4);
        ctx.setLineDash([2.6, 2.8]);
        cane();
        line(RED, 3.4);
        ctx.setLineDash([]);
      }
      box(-11, -3, 22, 4, 2, RED);
    }

    // A wide grate of embers. The flames are low, because a gift that is off the floor is safe.
    function fireplace({ now }) {
      const time = isCalm() ? 0 : now;
      for (let i = 0; i < 6; i++) {
        const x = -17.5 + i * 7,
          height = 6 + Math.sin(time * 8 + i * 2.1) * 1.8 + (i % 2) * 2;
        for (const [color, size] of [
          ['#ff7a2e', 1],
          ['#ffd35c', 0.55]
        ]) {
          ctx.beginPath();
          ctx.moveTo(x - 4 * size, -4);
          ctx.quadraticCurveTo(
            x - 3.6 * size,
            -4 - height * 0.5 * size,
            x + Math.sin(time * 6 + i),
            -4 - height * size
          );
          ctx.quadraticCurveTo(x + 3.8 * size, -4 - height * 0.4 * size, x + 4 * size, -4);
          ctx.closePath();
          fill(color);
        }
      }
      box(-23, -5, 46, 6, 2, COAL);
      const glow = 0.75 + Math.sin(time * 5) * 0.25;
      for (let x = -18; x < 18; x += 9) box(x, -3.6, 7, 2.6, 1.2, `rgba(255,${Math.floor(90 + 60 * glow)},50,1)`);
      for (const side of [-1, 1]) box(side * 21.5 - 2, -9, 4, 10, 1.5, COAL);
    }

    // From a snowy edge at the ceiling. The safe gap is below them.
    function icicles({ now }) {
      at(0, -94, () => {
        ctx.rotate(isCalm() ? 0 : Math.sin(now * 2.2) * 0.012);
        for (const [x, length, width] of [
          [-8.4, 21, 6],
          [8.4, 24, 6],
          [-2.6, 32, 7],
          [3.6, 27, 6]
        ]) {
          const icicle = () => {
            ctx.beginPath();
            ctx.moveTo(x - width / 2, 2);
            ctx.lineTo(x + width / 2, 2);
            ctx.lineTo(x + 0.6, length);
            ctx.lineTo(x - 0.6, length);
            ctx.closePath();
          };
          ctx.lineJoin = 'round';
          icicle();
          line(INK, 2.6);
          fill(ICE);
          ctx.beginPath();
          ctx.moveTo(x - width * 0.2, 5);
          ctx.lineTo(x - 0.3, length - 7);
          line(WHITE, 1.5);
        }
        box(-15, -3, 30, 9, 4, WHITE);
        for (const [x, radius] of [
          [-10, 4],
          [0, 5],
          [10, 4]
        ])
          dot(x, 4.5, radius, WHITE);
      });
    }

    // A jack-in-the-box. Its lid is ajar until something lands on it.
    function popUpToy({ now, sinceFired }) {
      const pop = swing(sinceFired, 0.7) * 24,
        wobble = isCalm() ? 0 : Math.sin(now * 6) * 0.4,
        head = -11 - pop + wobble;
      ctx.beginPath();
      ctx.moveTo(0, -5);
      const coils = 4;
      for (let i = 0; i < coils; i++) {
        const from = -6 + ((head + 6) * i) / coils,
          to = -6 + ((head + 6) * (i + 1)) / coils;
        ctx.lineTo(i % 2 ? -4.5 : 4.5, (from + to) / 2);
      }
      ctx.lineTo(0, head);
      ctx.lineJoin = 'round';
      line(STEEL, 2);
      if (pop > 2) {
        dot(0, head, 6.6, INK);
        dot(0, head, 5.2, YOLK);
        for (const x of [-2, 2]) dot(x, head - 0.8, 0.9, INK);
        ctx.beginPath();
        ctx.arc(0, head + 0.6, 2.2, 0.2, Math.PI - 0.2);
        line(INK, 1.2);
      }
      const lidTurn = pop > 2 ? -1.9 : -0.22;
      at(-12, -8, () => {
        ctx.rotate(lidTurn);
        roundRect(0, -2.6, 24, 3.4, 1.4);
        line(INK, 2);
        fill(YOLK);
      });
      roundRect(-12.5, -8, 25, 9, 1.6);
      line(INK, 2.4);
      fill(BLUE);
      for (const x of [-7, 0, 7]) dot(x, -3.4, 1.7, x ? YOLK : WHITE);
      box(12.5, -5, 4, 1.8, 0.9, STEEL_DARK);
      dot(16.6, -5.4, 1.6, RED);
    }

    // Rolls toward the gift, with a little powder behind it.
    function snowball({ frames, facing }) {
      if (frames > 0 && !isCalm())
        for (let i = 0; i < 4; i++) {
          const age = (frames * 0.05 + i * 0.25) % 1;
          ctx.globalAlpha = 0.8 * (1 - age);
          dot(facing * (10 + age * 18), -2 - Math.sin(age * Math.PI) * 6, 2.2 - age, WHITE);
        }
      ctx.globalAlpha = 1;
      at(0, -9, () => {
        dot(0, 0, 9.8, INK);
        dot(0, 0, 8.3, WHITE);
        ctx.rotate(((-frames * 80) / 60 / 9) * facing);
        for (const [from, to, radius] of [
          [0.3, 1.9, 5.4],
          [2.6, 3.9, 6],
          [4.6, 5.7, 4.4]
        ]) {
          ctx.beginPath();
          ctx.arc(0, 0, radius, from, to);
          ctx.lineCap = 'round';
          line(ICE_DARK, 1.7);
        }
        dot(1.4, -1, 1.2, ICE_DARK);
      });
    }

    // Flat, hard edges and shiny. Nothing about it looks soft.
    function ice({ now }) {
      const sheet = () => {
        ctx.beginPath();
        ctx.moveTo(-20, 1);
        ctx.lineTo(-18, -4);
        ctx.lineTo(18, -4);
        ctx.lineTo(20, 1);
        ctx.closePath();
      };
      ctx.save();
      sheet();
      fill(ICE);
      ctx.clip();
      ctx.fillStyle = ICE_LIGHT;
      ctx.fillRect(-20, -4, 40, 1.6);
      const glint = isCalm() ? 6 : ((now * 30) % 60) - 10;
      for (const x of [glint - 20, glint - 14]) {
        ctx.beginPath();
        ctx.moveTo(x, 1);
        ctx.lineTo(x + 6, -4);
        line(WHITE, 2.4);
      }
      ctx.restore();
      for (const [x, size] of [
        [-15, 5],
        [14, 6]
      ]) {
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const angle = (i * Math.PI) / 3 + 0.2;
          ctx.moveTo(x - Math.cos(angle) * size * 0.5, -9 - Math.sin(angle) * size * 0.5);
          ctx.lineTo(x + Math.cos(angle) * size * 0.5, -9 + Math.sin(angle) * size * 0.5);
        }
        ctx.lineCap = 'round';
        line(ICE_LIGHT, 1.2);
      }
    }

    // Round, thick and pink, with half a lollipop melting in it.
    function stickyCandy({ now }) {
      const breath = isCalm() ? 0 : Math.sin(now * 2) * 0.8;
      at(-3, -6, () => {
        ctx.rotate(0.5);
        box(-1, -5, 2, 8, 1, CREAM);
      });
      ctx.beginPath();
      ctx.moveTo(-23, 1);
      ctx.quadraticCurveTo(-22, -4.5, -15, -4);
      ctx.quadraticCurveTo(-9, -10 - breath, -1, -6);
      ctx.quadraticCurveTo(6, -4, 10, -6.5 + breath);
      ctx.quadraticCurveTo(20, -7, 23, 1);
      ctx.closePath();
      fill(CANDY);
      line(INK, 1.6);
      for (const [x, y, width] of [
        [-13, -1.4, 9],
        [2, -2.4, 10],
        [15, -1.2, 6]
      ]) {
        ctx.beginPath();
        ctx.moveTo(x - width / 2, y);
        ctx.quadraticCurveTo(x, y - 3.4, x + width / 2, y);
        ctx.lineCap = 'round';
        line(CANDY_LIGHT, 1.8);
      }
      dot(12, -4 - Math.abs(breath) * 3, 1.5, CANDY_LIGHT);
    }

    // The powder above it is what makes a gift shiver.
    function snowGlobe({ now }) {
      const time = isCalm() ? 0 : now;
      ctx.globalAlpha = 0.85;
      for (let i = 0; i < 11; i++) {
        const angle = i * 2.4 + time * 0.7;
        dot(Math.cos(angle) * (5 + i * 0.8), -29 + Math.sin(angle * 1.3) * (6 + i * 0.5), 1 + (i % 3) * 0.35, WHITE);
      }
      ctx.globalAlpha = 1;
      dot(0, -11, 8.6, INK);
      dot(0, -11, 7.2, '#8fd0ee');
      ctx.save();
      circle(0, -11, 7.2);
      ctx.clip();
      oval(0, -4.6, 8, 3.4, WHITE);
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(3.6, -6.5);
      ctx.lineTo(-3.6, -6.5);
      ctx.closePath();
      fill(PINE);
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, -11, 5.4, Math.PI * 1.05, Math.PI * 1.4);
      ctx.lineCap = 'round';
      line(WHITE, 1.6);
      roundRect(-7, -4, 14, 5, 1.6);
      line(INK, 1.8);
      fill(WOOD);
    }

    // Twice as tall as the candy canes. It needs a high hop.
    function littleTree() {
      for (const [top, bottom, half] of [
        [-20, -7, 10],
        [-28, -15, 8],
        [-35, -23, 6]
      ]) {
        ctx.beginPath();
        ctx.moveTo(0, top);
        ctx.lineTo(half, bottom);
        ctx.lineTo(-half, bottom);
        ctx.closePath();
        ctx.lineJoin = 'round';
        line(INK, 3);
        fill(PINE_LIGHT);
        ctx.beginPath();
        ctx.moveTo(-half * 0.75, bottom - 1.2);
        ctx.lineTo(half * 0.75, bottom - 1.2);
        line(WHITE, 1.7);
      }
      for (const [x, y, color] of [
        [-3, -11, YOLK],
        [4, -10.5, '#ff9db4'],
        [1.5, -19, YOLK],
        [-1, -27, '#ff9db4']
      ])
        dot(x, y, 1.4, color);
      ctx.beginPath();
      ctx.moveTo(-6, -7);
      ctx.lineTo(6, -7);
      ctx.lineTo(4.6, 1);
      ctx.lineTo(-4.6, 1);
      ctx.closePath();
      line(INK, 2.2);
      fill(CREAM);
      box(-5.4, -4.4, 10.8, 2, 0, RED);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * TAU - Math.PI / 2,
          reach = i % 2 ? 2.2 : 4.6;
        ctx.lineTo(Math.cos(angle) * reach, -36 + Math.sin(angle) * reach);
      }
      ctx.closePath();
      line(INK, 1.8);
      fill(YOLK);
    }

    // Drives off in the same direction as the gift.
    function toyTrain({ now, frames, facing }) {
      const isGoing = frames > 0,
        turn = frames * 0.35;
      ctx.scale(facing, 1);
      if (!isCalm())
        for (let i = 0; i < 3; i++) {
          const age = (now * 1.1 + i / 3) % 1;
          ctx.globalAlpha = 0.65 * (1 - age);
          dot(8 - age * (isGoing ? 16 : 5), -15 - age * 9, 1.5 + age * 2, WHITE);
        }
      ctx.globalAlpha = 1;
      // The key turns while it goes.
      box(-19, -8.6, 7, 2, 1, STEEL_DARK);
      at(-19, -7.6, () => {
        ctx.scale(1, Math.cos(turn));
        for (const side of [-1, 1]) {
          circle(0, side * 2.6, 2.2);
          line(YOLK, 1.6);
        }
      });
      roundRect(-13, -14.5, 10, 12, 1.6);
      line(INK, 2.4);
      fill(BLUE);
      box(-10.6, -12, 5.2, 4.4, 1, CREAM);
      roundRect(-4, -10, 17, 7.6, 2.4);
      line(INK, 2.4);
      fill(PINE_LIGHT);
      box(6, -14.5, 4, 5, 0.8, INK);
      box(1, -10, 2.4, 7.6, 0, YOLK);
      dot(13.4, -6, 1.7, YOLK);
      for (const x of [-9, 0, 9])
        at(x, -2, () => {
          ctx.rotate(turn);
          dot(0, 0, 3.1, INK);
          box(-2, -0.6, 4, 1.2, 0.6, CREAM);
          box(-0.6, -2, 1.2, 4, 0.6, CREAM);
        });
    }

    function seesaw({ sinceFired, facing }) {
      ctx.scale(facing, 1);
      ctx.beginPath();
      ctx.moveTo(3, -5);
      ctx.lineTo(9, 1);
      ctx.lineTo(-3, 1);
      ctx.closePath();
      ctx.lineJoin = 'round';
      line(INK, 2.2);
      fill(YOLK);
      at(3, -4, () => {
        // The end where the gift steps on goes up.
        ctx.rotate(-0.15 + swing(sinceFired, 0.5) * 0.8);
        roundRect(-18, -1.6, 34, 3.6, 1.6);
        line(INK, 2);
        fill(PINE_LIGHT);
        box(-18, -1.6, 9, 3.6, 1.6, WHITE);
        box(9, -3.6, 5, 4.4, 1.2, '#ff9db4');
      });
    }

    // A plug in its socket. A gift that passes the dotted line pulls it out, and the lights on that floor go off.
    function fairyLights({ now, off }) {
      ctx.beginPath();
      ctx.moveTo(-15, -92);
      ctx.quadraticCurveTo(-13, -66, 0, -58);
      line(INK, 2);
      for (const [i, [x, y]] of [
        [-14, -82],
        [-11, -72],
        [-5, -63]
      ].entries()) {
        const glow = off ? 0 : isCalm() ? 1 : 0.7 + 0.3 * Math.sin(now * 4 + i * 2);
        ctx.globalAlpha = 0.3 * glow;
        dot(x, y, 6, BULBS[i]);
        ctx.globalAlpha = 1;
        oval(x, y, 2.3, 3, off ? '#6d5a60' : BULBS[i]);
      }
      const lift = off ? -5 : 0;
      box(-3, -53 + lift, 1.8, 6, 0.5, STEEL);
      box(1.2, -53 + lift, 1.8, 6, 0.5, STEEL);
      roundRect(-5.5, -61 + lift, 11, 9, 2.6);
      line(INK, 2);
      fill(PINE_LIGHT);
      roundRect(-8, -47, 16, 18, 3.5);
      line(INK, 2);
      fill(CREAM);
      for (const x of [-3, 1.2]) box(x, -43, 1.8, 5, 0.8, INK);
      dot(0, -33.5, 1.7, off ? '#6d5a60' : '#ff9db4');
      ctx.globalAlpha = 0.6;
      for (let y = -24; y < -2; y += 6) box(-0.9, y, 1.8, 3, 0.9, CREAM);
      ctx.globalAlpha = 1;
    }

    return {
      forks: candyCanes,
      burner: fireplace,
      cleaver: icicles,
      toaster: popUpToy,
      pin: snowball,
      butter: ice,
      syrup: stickyCandy,
      pepper: snowGlobe,
      grater: littleTree,
      mouse: toyTrain,
      spatula: seesaw,
      lights: fairyLights
    };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
