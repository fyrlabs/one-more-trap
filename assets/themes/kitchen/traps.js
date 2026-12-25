// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// The kitchen's twelve traps. Each is drawn standing on (0, 0), as big as the part of it that counts.
// now: the game's clock in seconds. sinceFired: seconds since it last did something, and hasFired: true once it has.
// sinceHit: seconds since it broke an egg. gap: how far the egg is past its middle, less than 0 before it gets there, and
// height: how high the egg is above the shelf. frames: how long the egg has been on this floor. facing: 1 when the egg runs
// to the right, -1 to the left. off: true for a light switch that was pressed. tug: 0 to 1 while the egg tries to hop out
// of honey. fall: where something that comes down from the ceiling is, {bottom, top, since}, see src/rules.js.
(function (Trap) {
  const { TAU, clamp, swing, wobble, closeness } = Trap.math;
  const { INK, CREAM, STEEL, STEEL_DARK, YOLK, RED, WOOD, WOOD_DARK, WHITE } = Trap.colors;

  const HOLE = '#147570', // the wall, seen through a hole
    HONEY = '#e8951a',
    HONEY_DARK = '#a85a0c',
    HONEY_LIGHT = '#ffc94f';

  Trap.kitchenTraps = ({ ctx, line, roundRect, box, circle, dot, oval, at, fill, stickyStrings }) => {
    // They stab up at an egg that hops over them, and ring when they get one.
    function forks({ gap, sinceHit }) {
      const stab = closeness(gap, 24) * 3;
      for (const side of [-1, 0, 1])
        at(side * 6.2, -stab * (side ? 0.6 : 1), () => {
          ctx.rotate(side * 0.06 + wobble(sinceHit) * 0.16);
          box(-1.3, -10, 2.6, 11, 1, STEEL_DARK);
          box(-2.9, -14, 5.8, 5, 2, STEEL);
          for (const x of [-2.2, 0, 2.2]) box(x - 0.8, -21, 1.6, 9, 0.8, STEEL);
        });
      box(-11, -3, 22, 4, 2, RED);
    }

    // Spits when an egg passes, and fries the one it gets.
    function burner({ now, gap, facing, sinceHit }) {
      const near = closeness(gap, 46);
      for (let i = 0; near > 0 && i < 7; i++) {
        const age = (now * 2.6 + i * 0.37) % 1;
        ctx.globalAlpha = near * (1 - age);
        dot(-18 + ((i * 13) % 37), -7 - age * 20, 1.6, '#ffd9a0');
      }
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
      const glow = 0.75 + Math.sin(now * 5) * 0.25 + near;
      box(-19, -6.5, 38, 3, 1.5, `rgba(255,${Math.floor(70 + 70 * glow)},50,1)`);
      if (sinceHit < 2) friedEgg(clamp(gap, -14, 14) * facing, sinceHit, now);
    }

    function friedEgg(x, sinceHit, now) {
      const size = Math.min(1, sinceHit / 0.18),
        bubble = Math.sin(now * 22) * 0.6;
      at(x, -7.4, () => {
        ctx.scale(size, size);
        ctx.beginPath();
        ctx.moveTo(-14, 1);
        ctx.quadraticCurveTo(-13, -4 + bubble, -6, -3);
        ctx.quadraticCurveTo(0, -6 - bubble, 6, -3);
        ctx.quadraticCurveTo(13, -4 - bubble, 14, 1);
        ctx.closePath();
        fill(WHITE);
        ctx.beginPath();
        ctx.arc(0, -2.6, 5, Math.PI, TAU);
        fill(YOLK);
      });
    }

    // Only in kitchens made before the one on a string. It hangs still, and rattles when an egg comes by.
    function cleaver({ now, gap, sinceHit }) {
      at(0, -94, () => {
        ctx.rotate(
          Math.sin(now * 2.2) * 0.035 + Math.sin(now * 40) * 0.02 * closeness(gap, 50) + wobble(sinceHit) * 0.3
        );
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

    // Falls, sticks in the board, and is reeled back up on its string.
    function chopper({ now, fall, sinceHit }) {
      const { bottom, since } = fall,
        isDown = bottom === 0,
        isUp = since < -4 || since >= 58,
        turn = isUp || since < 13 ? 0 : since * 0.35;
      // The reel at the ceiling, with its handle.
      ctx.beginPath();
      ctx.moveTo(0, -92);
      ctx.lineTo(0, -bottom - 20);
      line(CREAM, 1.3);
      box(-7, -95, 14, 5, 2, WOOD_DARK);
      at(7, -92, () => {
        ctx.rotate(turn);
        box(-0.8, -0.8, 5.4, 1.6, 0.8, STEEL_DARK);
        dot(4.6, 0, 1.6, RED);
      });
      if (since >= 0 && since < 9)
        for (const side of [-1, 1])
          for (const rise of [0, 1]) box(side * (14 + since * 0.8 + rise * 3) - 2.5, -3 - rise * 4, 5, 1.6, 0.8, CREAM);
      const sway = isDown || since < 0 ? Math.sin(now * 2.2) * (isUp ? 0.05 : 0) : Math.sin(since * 0.3) * 0.07;
      at(isUp ? Math.sin(now * 2.2) * 0.8 : 0, -bottom, () => {
        ctx.rotate(sway + (isDown ? wobble(since / 60, 0.25) * 0.12 : 0) + wobble(sinceHit) * 0.08);
        box(-3.6, -22, 7.2, 9, 2.6, RED);
        dot(0, -19.4, 1.1, CREAM);
        box(-11.5, -14, 23, 12, 2.6, STEEL);
        box(-11.5, -4.4, 23, 4.4, 1.2, WHITE);
        dot(7, -10.4, 1.7, HOLE);
      });
    }

    function toaster({ now, sinceFired }) {
      const pop = swing(sinceFired, 0.7) * 26;
      for (let i = 0; i < 3; i++) {
        const age = (now * 0.8 + i / 3) % 1;
        ctx.globalAlpha = 0.35 * (1 - age);
        dot(-6 + i * 6 + Math.sin(now * 3 + i) * 1.5, -13 - pop - age * 12, 1.6 + age * 1.6, WHITE);
      }
      ctx.globalAlpha = 1;
      for (const x of [-6, 6]) {
        box(x - 5, -10 - pop, 10, 11, 3, WOOD_DARK);
        box(x - 3.6, -8.5 - pop, 7.2, 8, 2, WOOD);
      }
      box(-15, -7, 30, 8, 3.5, STEEL);
      box(-15, -2, 30, 3, 1.5, STEEL_DARK);
      dot(11, -3.5, 1.4, RED);
    }

    // Leaves a little flour behind it.
    function pin({ frames, facing }) {
      for (let i = 0; frames > 0 && i < 4; i++) {
        const age = (frames * 0.05 + i * 0.25) % 1;
        ctx.globalAlpha = 0.7 * (1 - age);
        dot(facing * (9 + age * 17), -2 - Math.sin(age * Math.PI) * 5, 2.2 - age, CREAM);
      }
      ctx.globalAlpha = 1;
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

    // Shoots away under an egg that steps on it, and splashes.
    function butter({ now, sinceFired, facing }) {
      const skid = swing(sinceFired, 0.55);
      box(-20, -2.5, 40, 4, 2, '#ffe27a');
      at(skid * 11 * facing, 0, () => {
        ctx.scale(1 + skid * 0.25, 1 - skid * 0.4);
        box(-9, -8, 20, 7, 2.5, '#ffe27a');
        box(-9, -8, 20, 3, 1.5, '#fff2b8');
      });
      for (let i = 0; sinceFired < 0.5 && i < 6; i++) {
        const age = sinceFired / 0.5;
        ctx.globalAlpha = 1 - age;
        dot((i - 2.5) * (4 + age * 9), -4 - Math.sin(age * Math.PI) * (9 + (i % 3) * 4), 1.8, '#ffe27a');
      }
      ctx.globalAlpha = 0.8;
      box(((now * 30) % 30) - 15, -2, 7, 1.4, 0.7, WHITE);
      ctx.globalAlpha = 1;
    }

    // Holds on to an egg that wades through it, with long strings.
    function honey({ now, gap, height, facing, tug }) {
      stickyStrings(gap, height, facing, tug, HONEY_LIGHT);
      dipper(now);
      ctx.beginPath();
      ctx.moveTo(-23, 1);
      ctx.quadraticCurveTo(-23.5, -5, -16, -5);
      ctx.quadraticCurveTo(-8, -9.5 - Math.sin(now * 2) * 0.8, 0, -7);
      ctx.quadraticCurveTo(7, -8.5 + Math.sin(now * 2) * 0.8, 13, -5.4);
      ctx.quadraticCurveTo(23.5, -5.5, 23, 1);
      ctx.closePath();
      ctx.lineJoin = 'round';
      line(HONEY_DARK, 2.4);
      fill(HONEY);
      for (const [x, y, width] of [
        [-15, -2.8, 9],
        [2, -4.6, 12],
        [16, -2.4, 6]
      ]) {
        ctx.beginPath();
        ctx.moveTo(x - width / 2, y);
        ctx.quadraticCurveTo(x, y - 2.6, x + width / 2, y);
        ctx.lineCap = 'round';
        line(HONEY_LIGHT, 2);
      }
    }

    // The wooden stick that stands in the honey, with a drop that runs down it again and again.
    function dipper(now) {
      const run = (now * 0.45) % 1;
      at(5, -5, () => {
        ctx.rotate(0.32);
        box(-1.5, -31, 3, 20, 1.5, INK);
        box(-0.8, -30.4, 1.6, 20, 0.8, WOOD);
        roundRect(-6, -14, 12, 17, 5);
        line(INK, 2.4);
        fill(HONEY);
        for (let i = 0; i < 4; i++) box(-6, -12.4 + i * 3.6, 12, 1.5, 0.7, WOOD_DARK);
        box(-4, -13, 1.8, 9, 0.9, HONEY_LIGHT);
        oval(4.6, -11 + run * 11, 1.8, 2.4 + run, HONEY_LIGHT);
      });
    }

    // Shakes, and puffs out a cloud.
    function pepper({ now, sinceFired }) {
      const puff = swing(sinceFired, 0.6);
      ctx.globalAlpha = 0.5 + puff * 0.4;
      for (let i = 0; i < 11 + (puff ? 10 : 0); i++) {
        const angle = i * 2.4 + now * 0.7,
          spread = 1 + puff * 1.3;
        dot(
          Math.cos(angle) * (5 + (i % 11) * 0.8) * spread,
          -25 + Math.sin(angle * 1.3) * (7 + (i % 11) * 0.7) * spread,
          1.5 + puff,
          i % 2 ? CREAM : INK
        );
      }
      ctx.globalAlpha = 1;
      ctx.rotate(wobble(sinceFired) * 0.3);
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

    // Rattles when an egg goes over it, and scrapes shell off the one it gets.
    function grater({ gap, sinceHit }) {
      for (let i = 0; sinceHit < 0.8 && i < 9; i++) {
        const age = sinceHit / 0.8;
        ctx.globalAlpha = 1 - age;
        at(-10 - ((i * 5) % 13) * age * 1.6, -30 + i * 2 + age * age * 22, () => {
          ctx.rotate(i + age * 6);
          box(-2.4, -0.8, 4.8, 1.6, 0.8, i % 3 ? CREAM : YOLK);
        });
      }
      ctx.globalAlpha = 1;
      ctx.rotate(Math.sin(gap * 0.9) * 0.05 * closeness(gap, 40) + wobble(sinceHit) * 0.08);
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

    // Squeaks and jumps when the egg is right behind it.
    function mouse({ now, frames, facing, gap, sinceHit }) {
      const PINK = '#ff9fb0',
        stride = frames > 0 ? Math.sin(frames * 0.9) * 2 : 0,
        scared = gap < 0 && gap > -44 ? closeness(gap, 44) : 0;
      ctx.scale(facing, 1);
      if (scared > 0 || sinceHit < 0.6)
        for (const side of [-1, 0, 1]) {
          const angle = -Math.PI / 2 + side * 0.6;
          ctx.beginPath();
          ctx.moveTo(4 + Math.cos(angle) * 13, -8 + Math.sin(angle) * 13);
          ctx.lineTo(4 + Math.cos(angle) * 18, -8 + Math.sin(angle) * 18);
          ctx.lineCap = 'round';
          line(CREAM, 1.8);
        }
      ctx.translate(0, frames > 0 ? -scared * 2.4 : -Math.abs(Math.sin(now * 2.6)) * 0.7);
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

    // Flicks up under the egg that steps on it.
    function spatula({ sinceFired, facing, gap }) {
      ctx.scale(facing, 1);
      at(12, -2, () => {
        ctx.rotate(swing(sinceFired, 0.5) * 0.9 + (sinceFired > 0.5 ? closeness(gap, 40) * 0.08 : 0));
        box(-27, -2.5, 22, 4, 1.5, STEEL);
        for (const x of [-22, -17, -12]) box(x, -1.6, 3, 2, 1, HOLE);
        box(-6, -1.8, 9, 2.6, 1, STEEL_DARK);
        box(2, -3, 17, 4.6, 2.2, RED);
      });
      dot(10, 0, 2.6, INK);
    }

    // A spark, and the light is gone.
    function lights({ off, sinceFired, now }) {
      if (off && sinceFired < 0.35)
        for (let i = 0; i < 6; i++) {
          const angle = (i / 6) * TAU,
            reach = 9 + sinceFired * 40;
          ctx.globalAlpha = 1 - sinceFired / 0.35;
          dot(Math.cos(angle) * reach, -40 + Math.sin(angle) * reach, 1.8, YOLK);
        }
      if (!off) {
        ctx.globalAlpha = 0.16 + 0.05 * Math.sin(now * 2.4);
        dot(0, -40, 19, YOLK);
      }
      ctx.globalAlpha = 1;
      roundRect(-8, -52, 16, 24, 3.5);
      fill(CREAM);
      line(INK, 1.8);
      box(-3, -47, 6, 14, 2.5, '#e4cfae');
      box(-3, off ? -40 : -47, 6, 7, 2.5, off ? INK : RED);
      ctx.globalAlpha = 0.5;
      for (let y = -24; y < -2; y += 6) box(-0.9, y, 1.8, 3, 0.9, CREAM);
      ctx.globalAlpha = 1;
    }

    return {
      forks,
      burner,
      cleaver,
      chopper,
      toaster,
      pin,
      butter,
      syrup: honey,
      pepper,
      grater,
      mouse,
      spatula,
      thrower: spatula,
      lights
    };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
