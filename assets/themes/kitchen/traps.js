// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// The kitchen's twelve traps. Each is drawn standing on (0, 0), as big as the part of it that counts.
// now: the game's clock in seconds. sinceFired: seconds since it last did something. frames: how long the egg has been on
// this floor. facing: 1 when the egg runs to the right, -1 to the left. off: true for a light switch that was pressed.
(function (Trap) {
  const { TAU, clamp } = Trap.math;
  const { INK, CREAM, STEEL, STEEL_DARK, RED, WOOD, WOOD_DARK, WHITE } = Trap.colors;

  const HOLE = '#147570'; // the wall, seen through a hole

  // Goes from 0 up to 1 and back to 0 in `seconds`.
  const swing = (since, seconds) => (since < seconds ? Math.sin(clamp(since / seconds, 0, 1) * Math.PI) : 0);

  Trap.kitchenTraps = ({ ctx, line, roundRect, box, circle, dot, at, fill }) => {
    function forks() {
      for (const side of [-1, 0, 1])
        at(side * 6.2, 0, () => {
          ctx.rotate(side * 0.06);
          box(-1.3, -10, 2.6, 11, 1, STEEL_DARK);
          box(-2.9, -14, 5.8, 5, 2, STEEL);
          for (const x of [-2.2, 0, 2.2]) box(x - 0.8, -21, 1.6, 9, 0.8, STEEL);
        });
      box(-11, -3, 22, 4, 2, RED);
    }

    function burner({ now }) {
      ctx.globalAlpha = 0.55;
      for (const side of [-1, 0, 1]) {
        ctx.beginPath();
        for (let rise = 0; rise < 16; rise += 2) {
          const x = side * 12 + Math.sin(now * 7 + rise * 0.5 + side) * 2;
          if (rise) ctx.lineTo(x, -9 - rise);
          else ctx.moveTo(x, -9);
        }
        line('#ffc9a8', 1.8);
      }
      ctx.globalAlpha = 1;
      box(-23, -5, 46, 6, 2.5, INK);
      const glow = 0.75 + Math.sin(now * 5) * 0.25;
      box(-19, -6.5, 38, 3, 1.5, `rgba(255,${Math.floor(70 + 70 * glow)},50,1)`);
    }

    function cleaver({ now }) {
      at(0, -94, () => {
        ctx.rotate(Math.sin(now * 2.2) * 0.035);
        box(-1.5, 0, 3, 5, 1, INK);
        box(-4, 4, 8, 11, 3, RED);
        box(-11, 13, 22, 19, 3, STEEL);
        ctx.beginPath();
        ctx.moveTo(-11, 27);
        ctx.lineTo(11, 27);
        ctx.lineTo(9, 32);
        ctx.lineTo(-9, 32);
        ctx.closePath();
        fill(WHITE);
        dot(6, 18, 1.8, HOLE);
      });
    }

    function toaster({ sinceFired }) {
      const pop = swing(sinceFired, 0.7) * 26;
      for (const x of [-6, 6]) {
        box(x - 5, -10 - pop, 10, 11, 3, WOOD_DARK);
        box(x - 3.6, -8.5 - pop, 7.2, 8, 2, WOOD);
      }
      box(-15, -7, 30, 8, 3.5, STEEL);
      box(-15, -2, 30, 3, 1.5, STEEL_DARK);
      dot(11, -3.5, 1.4, RED);
    }

    function pin({ frames }) {
      at(0, -9, () => {
        ctx.rotate((-frames * 80) / 60 / 9);
        dot(0, 0, 9.5, WOOD_DARK);
        dot(0, 0, 7.8, WOOD);
        for (const [from, to] of [
          [0.4, 3],
          [3.6, 6]
        ]) {
          ctx.beginPath();
          ctx.arc(0, 0, 5, from, to);
          line(WOOD_DARK, 1.4);
        }
        dot(0, 0, 2.6, RED);
      });
    }

    function butter({ now }) {
      box(-20, -2.5, 40, 4, 2, '#ffe27a');
      box(-9, -8, 20, 7, 2.5, '#ffe27a');
      box(-9, -8, 20, 3, 1.5, '#fff2b8');
      ctx.globalAlpha = 0.8;
      box(((now * 30) % 30) - 15, -2, 7, 1.4, 0.7, WHITE);
      ctx.globalAlpha = 1;
    }

    function syrup({ now }) {
      ctx.beginPath();
      ctx.moveTo(-23, 1);
      ctx.quadraticCurveTo(-21, -5, -11, -5);
      ctx.quadraticCurveTo(0, -7.5 - Math.sin(now * 2) * 0.8, 11, -5);
      ctx.quadraticCurveTo(21, -5, 23, 1);
      ctx.closePath();
      fill('#a4481c');
      box(-12, -4.5, 13, 1.8, 0.9, '#e08a4e');
      dot(12, -3 - Math.abs(Math.sin(now * 1.7)) * 3, 1.7, '#c9652f');
    }

    function pepper({ now }) {
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 11; i++) {
        const angle = i * 2.4 + now * 0.7;
        dot(Math.cos(angle) * (5 + i * 0.8), -25 + Math.sin(angle * 1.3) * (7 + i * 0.7), 1.5, i % 2 ? CREAM : INK);
      }
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.moveTo(-5, 1);
      ctx.lineTo(-3.4, -9);
      ctx.lineTo(-5, -16);
      ctx.lineTo(5, -16);
      ctx.lineTo(3.4, -9);
      ctx.lineTo(5, 1);
      ctx.closePath();
      fill(INK);
      dot(0, -18, 4, RED);
    }

    function grater() {
      box(-9, -34, 18, 35, 3, STEEL);
      box(-9, -34, 5, 35, 3, STEEL_DARK);
      for (let row = 0; row < 5; row++)
        for (let hole = 0; hole < 2; hole++) {
          ctx.beginPath();
          ctx.arc(1 + hole * 5 - (row % 2) * 2, -28 + row * 5.4, 1.5, 0, Math.PI);
          fill(INK);
        }
      ctx.beginPath();
      ctx.arc(0, -34, 6, Math.PI, TAU);
      line(RED, 3);
      box(-10, -2, 20, 3, 1.5, RED);
    }

    function mouse({ frames, facing }) {
      const PINK = '#ff9fb0',
        stride = frames > 0 ? Math.sin(frames * 0.9) * 2 : 0;
      ctx.scale(facing, 1);
      ctx.beginPath();
      ctx.moveTo(-10, -4);
      ctx.quadraticCurveTo(-17, -3 - stride, -21, -8 + stride);
      ctx.lineCap = 'round';
      line(PINK, 2);
      ctx.beginPath();
      ctx.moveTo(-11, -1);
      ctx.quadraticCurveTo(-12, -14, 0, -13);
      ctx.quadraticCurveTo(9, -12, 14, -3);
      ctx.quadraticCurveTo(14, 0, 9, 0);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      fill('#c9b8c6');
      line(INK, 1.8);
      dot(3, -13, 3.6, PINK);
      circle(3, -13, 3.6);
      line(INK, 1.4);
      dot(8, -7, 1.3, INK);
      dot(14, -3, 1.5, RED);
      for (const x of [-5, 5]) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + stride, 1.5);
        line(INK, 2);
      }
    }

    function spatula({ sinceFired, facing }) {
      ctx.scale(facing, 1);
      at(12, -2, () => {
        ctx.rotate(swing(sinceFired, 0.5) * 0.9);
        box(-27, -2.5, 22, 4, 1.5, STEEL);
        for (const x of [-22, -17, -12]) box(x, -1.6, 3, 2, 1, HOLE);
        box(-6, -1.8, 9, 2.6, 1, STEEL_DARK);
        box(2, -3, 17, 4.6, 2.2, RED);
      });
      dot(10, 0, 2.6, INK);
    }

    function lights({ off }) {
      roundRect(-8, -52, 16, 24, 3.5);
      fill(CREAM);
      line(INK, 1.8);
      box(-3, -47, 6, 14, 2.5, '#e4cfae');
      box(-3, off ? -40 : -47, 6, 7, 2.5, off ? INK : RED);
      ctx.globalAlpha = 0.5;
      for (let y = -24; y < -2; y += 6) box(-0.9, y, 1.8, 3, 0.9, CREAM);
      ctx.globalAlpha = 1;
    }

    return { forks, burner, cleaver, toaster, pin, butter, syrup, pepper, grater, mouse, spatula, lights };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
