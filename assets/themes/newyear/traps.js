// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// The traps of the New Year party. Each does what the thing itself would do: see src/looks.js for which rule that is,
// and src/rules.js for the rule. What a player sees has to be what the balloon hits, so keep to those sizes.
(function (Trap) {
  const { TAU, clamp, easeOut, swing, wobble, closeness } = Trap.math;
  const { FALL_FRAMES } = Trap.config;
  const { INK, CREAM, STEEL_DARK, YOLK, RED, WHITE } = Trap.colors;

  const PINK = '#ff8fb1',
    MINT = '#7fe0b8',
    BLUE = '#74c4f5',
    VIOLET = '#a98af0',
    PAPERS = [YOLK, PINK, MINT, BLUE, WHITE];

  Trap.newYearTraps = ({ ctx, fill, line, roundRect, box, circle, dot, oval, at, stickyStrings }) => {
    function polygon(points) {
      ctx.beginPath();
      for (const [x, y] of points) ctx.lineTo(x, y);
      ctx.closePath();
      ctx.lineJoin = 'round';
    }

    function starShape(x, y, reach, inner = 0.45, turn = 0) {
      polygon(
        Array.from({ length: 10 }, (_, i) => {
          const angle = (i / 10) * TAU - Math.PI / 2 + turn,
            radius = i % 2 ? reach * inner : reach;
          return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
        })
      );
    }

    // Low, like the forks: a short hop clears them.
    function partyHats({ gap, sinceHit }) {
      ctx.translate(0, -closeness(gap, 24) * 2.4);
      ctx.rotate(wobble(sinceHit) * 0.14);
      for (const [x, height, color, trim] of [
        [-7, 15.5, PINK, WHITE],
        [7, 15.5, BLUE, WHITE],
        [0, 19, YOLK, RED]
      ]) {
        const cone = () =>
          polygon([
            [x - 5, 0],
            [x, -height],
            [x + 5, 0]
          ]);
        cone();
        line(INK, 3);
        ctx.save();
        cone();
        fill(color);
        ctx.clip();
        for (const y of [-3, -8.6, -14]) {
          ctx.beginPath();
          ctx.moveTo(x - 7, y + 2);
          ctx.lineTo(x + 7, y - 2);
          line(trim, 1.7);
        }
        ctx.restore();
      }
      box(-12, -1.6, 24, 2.8, 1.4, INK);
    }

    // A row of them, wide and low, because a balloon that is off the floor is safe.
    // The sparks fly higher when a balloon passes.
    function sparklers({ now, gap, sinceHit }) {
      const near = Math.max(closeness(gap, 50), sinceHit < 1 ? 1 - sinceHit : 0),
        time = now;
      box(-23, -3, 46, 4, 1.6, INK);
      for (let i = 0; i < 5; i++) {
        const x = -18 + i * 9;
        box(x - 0.9, -8, 1.8, 6, 0.8, STEEL_DARK);
        for (let ray = 0; ray < 7; ray++) {
          const angle = (ray / 7) * TAU + i + Math.floor(time * 9 + i) * 0.7,
            reach = 3.4 + ((ray * 5 + Math.floor(time * 11) * 3 + i) % 4) * (0.9 + near * 1.5);
          ctx.beginPath();
          ctx.moveTo(x, -8.5);
          ctx.lineTo(x + Math.cos(angle) * reach, -8.5 + Math.sin(angle) * reach * 0.8);
          ctx.lineCap = 'round';
          line(ray % 2 ? '#ffd35c' : '#ff9a3c', 1.4);
        }
        dot(x, -8.5, 2.3, WHITE);
      }
      for (let i = 0; near > 0 && i < 8; i++) {
        const age = (time * 1.8 + i * 0.37) % 1;
        ctx.globalAlpha = near * (1 - age);
        dot(-20 + ((i * 11) % 41), -10 - age * 20, 1.4, '#ffd35c');
      }
      ctx.globalAlpha = 1;
    }

    // It hurts nobody: its tiles spring up and every balloon that lands on it dances across.
    // The tile under the balloon lights up and sinks in, and notes fly off.
    function danceFloor({ now, gap, height, sinceFired, facing, calm }) {
      const TILES = [PINK, YOLK, BLUE, MINT, VIOLET, PINK],
        near = closeness(gap, 60),
        time = now,
        beat = calm ? 0 : Math.floor(time * (near ? 6 : 2)),
        x = gap * facing;
      for (let i = 0; !calm && sinceFired < 0.8 && i < 2; i++) {
        const age = clamp(sinceFired / 0.8 - i * 0.08, 0, 1);
        ctx.globalAlpha = 1 - age;
        at((i - 0.5) * 20 + Math.sin(age * 7 + i) * 3, -14 - age * 34, () => {
          oval(0, 0, 3, 2.3, CREAM);
          box(1.6, -9.6, 1.5, 10, 0.6, CREAM);
          box(1.6, -9.6, 5.4, 2.6, 0.8, CREAM);
        });
      }
      ctx.globalAlpha = 1;
      box(-25, -5, 50, 6, 2, INK);
      TILES.forEach((color, i) => {
        const left = -23.4 + i * 7.9,
          under = Math.abs(x - left - 3.6) < 7 && height < 5 && sinceFired < 0.12,
          // A bounce travels out from the tile at the balloon's feet.
          wave = sinceFired - Math.abs(x - left - 3.6) / 260,
          lift = !calm && wave > 0 ? swing(wave, 0.18) * 3 : 0,
          top = -6.6 + (under ? 2 : -lift);
        box(left, top, 7.2, 5.4, 1.2, color);
        if (under || lift || (i + beat) % 2 === 0)
          box(left, top, 7.2, 5.4, 1.2, under ? WHITE : 'rgba(255,255,255,.55)');
      });
    }

    // A big cardboard star. It falls, bumps on the floor, and is reeled back up on its string.
    function fallingStar({ now, solid, sinceHit }) {
      const { bottom, since } = solid,
        isUp = since < -4 || since >= 53,
        turn = isUp || since < 8 ? 0 : since * 0.35;
      ctx.beginPath();
      ctx.moveTo(0, -92);
      ctx.lineTo(0, -bottom - 20);
      line(CREAM, 1.3);
      box(-7, -95, 14, 5, 2, INK);
      at(7, -92, () => {
        ctx.rotate(turn);
        box(-0.8, -0.8, 5.4, 1.6, 0.8, CREAM);
        dot(4.6, 0, 1.6, PINK);
      });
      for (let i = 0; since >= 0 && since < 12 && i < 6; i++) {
        const angle = Math.PI + (i / 5) * Math.PI,
          reach = 15 + since * 1.2;
        ctx.globalAlpha = 1 - since / 12;
        dot(Math.cos(angle) * reach, -4 + Math.sin(angle) * reach * 0.7, 1.7, [YOLK, PINK, WHITE][i % 3]);
      }
      ctx.globalAlpha = 1;
      const sway = isUp ? Math.sin(now * 1.9) * 0.08 : since >= 11 ? Math.sin(since * 0.3) * 0.12 : 0;
      at(0, -bottom - 10.6, () => {
        ctx.rotate(sway + (bottom === 0 ? wobble(since / 60, 0.25) * 0.14 : 0) + wobble(sinceHit) * 0.1);
        starShape(0, 0.8, 11.6, 0.52);
        line(INK, 3);
        fill(YOLK);
        starShape(0, 0.8, 6, 0.52);
        fill('#fff0b8');
      });
    }

    // Lies on its tip with its open end up. It goes off when a balloon steps on it.
    function partyPopper({ now, sinceFired, calm, facing }) {
      const blast = clamp(sinceFired / 0.6, 0, 1),
        kick = swing(sinceFired, 0.25);
      ctx.scale(facing, 1);
      if (!calm && blast < 1)
        for (let i = 0; i < 8; i++) {
          const angle = -Math.PI / 2 + (i - 2.5) * 0.2,
            reach = easeOut(blast) * (30 + (i % 4) * 9);
          ctx.globalAlpha = Math.min(1, (1 - blast) * 2.4);
          at(3 + Math.cos(angle) * reach, -10 + Math.sin(angle) * reach + blast * blast * 12, () => {
            ctx.rotate(i + blast * 5);
            box(-2, -1.2, 4, 2.4, 0.6, PAPERS[i % PAPERS.length]);
          });
        }
      ctx.globalAlpha = 1;
      at(-11, -1 + kick, () => {
        ctx.rotate(-0.42);
        // Paper that peeks out of the open end: longer when it goes off.
        const sway = Math.sin(now * 3) * 0.8;
        for (const [y, bend, color] of [
          [-5, -7, MINT],
          [0, 5, YOLK],
          [5, -5, PINK]
        ]) {
          const paper = () => {
            ctx.beginPath();
            ctx.moveTo(18, y * 0.7);
            ctx.quadraticCurveTo(23 + kick * 3, y + bend + sway, 26 + kick * 5, y * 1.2);
          };
          ctx.lineCap = 'round';
          paper();
          line(INK, 4.2);
          paper();
          line(color, 2.3);
        }
        const cone = () =>
          polygon([
            [0, -1.2],
            [18, -7.4],
            [18, 7.4],
            [0, 1.2]
          ]);
        cone();
        line(INK, 3);
        ctx.save();
        cone();
        fill(VIOLET);
        ctx.clip();
        for (const x of [4, 10.4, 16.8]) {
          ctx.beginPath();
          ctx.moveTo(x - 2, -9);
          ctx.lineTo(x + 1, 9);
          line(YOLK, 2.6);
        }
        ctx.restore();
        oval(18, 0, 2.8, 8.4, INK);
        oval(18.2, 0, 1.3, 6.4, '#5a3fa8');
      });
    }

    // Rolls toward the balloon.
    function discoBall({ now, frames, facing }) {
      const turn = ((-frames * 80) / 60 / 9) * facing;
      at(0, -9, () => {
        dot(0, 0, 9.9, INK);
        ctx.save();
        circle(0, 0, 8.4);
        fill('#b9c6e8');
        ctx.clip();
        ctx.rotate(turn);
        const tints = [WHITE, '#d9e2f8', '#93a3d2', PINK, '#d9e2f8', '#93a3d2', BLUE];
        for (let row = -2; row <= 2; row++)
          for (let column = -2; column <= 2; column++)
            box(column * 4 - 1.7, row * 4 - 1.7, 3.4, 3.4, 0.5, tints[(row * 3 + column * 5 + 21) % tints.length]);
        ctx.restore();
        ctx.beginPath();
        ctx.arc(0, 0, 6.6, Math.PI * 1.05, Math.PI * 1.4);
        ctx.lineCap = 'round';
        line(WHITE, 1.9);
        // Glints beside it, so that it never looks like a stone.
        ctx.globalAlpha = 0.6 + 0.4 * Math.sin(now * 3);
        for (const [x, y, size] of [
          [-9.6, -10.6, 4.6],
          [11, -8.4, 3.4]
        ]) {
          polygon(
            Array.from({ length: 8 }, (_, i) => {
              const reach = i % 2 ? size * 0.28 : size;
              return [x + Math.cos((i * TAU) / 8) * reach, y + Math.sin((i * TAU) / 8) * reach];
            })
          );
          fill(WHITE);
        }
        ctx.globalAlpha = 1;
      });
    }

    // Thick and piped, with sprinkles in it.
    // Pulls threads from a balloon that wades through it.
    function frosting({ now, gap, height, facing, tug }) {
      stickyStrings(gap, height, facing, tug, '#ffd6e3');
      const breath = Math.sin(now * 2) * 0.7;
      ctx.beginPath();
      ctx.moveTo(-23, 1);
      ctx.quadraticCurveTo(-24, -5, -17, -5);
      ctx.quadraticCurveTo(-14, -10 - breath, -8, -6.4);
      ctx.quadraticCurveTo(-1, -12, 5, -6.4 + breath * 0.5);
      ctx.quadraticCurveTo(11, -9.6 + breath, 16, -5);
      ctx.quadraticCurveTo(24, -5, 23, 1);
      ctx.closePath();
      ctx.lineJoin = 'round';
      line(INK, 2.6);
      fill('#ffb3cb');
      for (const [x, y, width] of [
        [-14, -3, 8],
        [-1, -4.6, 11],
        [13, -2.8, 8]
      ]) {
        ctx.beginPath();
        ctx.moveTo(x - width / 2, y);
        ctx.quadraticCurveTo(x, y - 3.6, x + width / 2, y);
        ctx.lineCap = 'round';
        line('#fff0f5', 2);
      }
      for (const [x, y, turn, color] of [
        [-18, -1.4, 0.4, '#4a9be0'],
        [-8, -1.6, -0.7, YOLK],
        [4, -1.2, 0.9, '#35b98a'],
        [9, -4, -0.3, VIOLET],
        [18, -1.6, 0.6, YOLK]
      ])
        at(x, y, () => {
          ctx.rotate(turn);
          box(-1.7, -0.7, 3.4, 1.4, 0.7, color);
        });
    }

    // Fills any balloon that rolls over it, and that floats up to the ceiling.
    function heliumTank({ now, sinceFired, sinceHit }) {
      const hiss = swing(sinceFired, 0.7);
      for (let i = 0; i < (hiss ? 10 : 3); i++) {
        const age = (now * (hiss ? 2.4 : 0.5) + i * 0.317) % 1;
        ctx.globalAlpha = (1 - age) * (hiss ? 0.9 : 0.5);
        circle(Math.sin(i * 2.3 + age * 4) * (3 + age * 6), -25 - age * (hiss ? 42 : 16), 1.4 + age * 1.8);
        line(WHITE, 1.3);
      }
      ctx.globalAlpha = 1;
      ctx.rotate(wobble(sinceFired, 0.7) * 0.12 + wobble(sinceHit) * 0.12);
      ctx.scale(1 + hiss * 0.05, 1 - hiss * 0.05);
      const tank = () => roundRect(-8.5, -19, 17, 20, 6.5);
      tank();
      line(INK, 2.8);
      ctx.save();
      tank();
      fill(BLUE);
      ctx.clip();
      box(-9, -5.4, 18, 3, 0, WHITE);
      box(-7, -17, 2.6, 13, 1.3, 'rgba(255,255,255,.6)');
      ctx.restore();
      // A small balloon on it says what it is for.
      oval(1.6, -11.6, 3.4, 4, INK);
      oval(1.6, -11.6, 2.4, 3, PINK);
      ctx.beginPath();
      ctx.moveTo(1.6, -7.8);
      ctx.lineTo(1.2, -5.6);
      line(INK, 1);
      box(-2.6, -23, 5.2, 4.4, 1, INK);
      box(-5.4, -22.4, 10.8, 1.8, 0.9, RED);
      box(-1.3, -25.4, 2.6, 3.4, 0.8, STEEL_DARK);
    }

    // Ready on two small wheels, with its nose toward the balloon. It takes off soon after the balloon lands on this floor,
    // and shoots along just above the shelf.
    function rocket({ now, frames, facing, sinceHit, waits, incoming, calm }) {
      const flies = clamp(1 - (waits - frames) / 8, 0, 1),
        sizzle = (incoming !== null || frames > 0) && frames <= waits;
      ctx.scale(-facing, 1); // now it flies to the right
      ctx.globalAlpha = 1 - flies;
      for (const x of [-8, 6]) {
        dot(x, -2.4, 3.6, INK);
        dot(x, -2.4, 1.5, CREAM);
      }
      ctx.globalAlpha = 1;
      at(sizzle && !calm ? Math.sin(now * 70) * 0.8 : 0, -12, () => {
        ctx.rotate(wobble(sinceHit) * 0.2);
        // Light the fuse as the balloon drops in. It burns down to the motor on the last waiting frame.
        if (sizzle) {
          const left = (waits - frames + (incoming ?? 0)) / (waits + FALL_FRAMES),
            x = -14 - 12 * left,
            y = -18 * left;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-14, 0);
          ctx.quadraticCurveTo(x, 0, x, y);
          line(INK, 4);
          line(CREAM, 1.8);
          starShape(x, y, 8, 0.48);
          line(INK, 2.5);
          fill(YOLK);
          dot(x, y, 3, WHITE);
        }
        if (frames > waits && !calm)
          for (let i = 0; i < 10; i++) {
            const age = (frames * 0.09 + i / 10) % 1;
            ctx.globalAlpha = 1 - age;
            dot(
              -15 - age * (10 + flies * 34),
              Math.sin(i * 2.4) * (1.5 + age * 4),
              (3.6 - age * 2) * (0.5 + flies * 0.5),
              i % 3 ? '#ffd35c' : WHITE
            );
          }
        ctx.globalAlpha = 1;
        for (const side of [-1, 1]) {
          polygon([
            [-6, side * 3],
            [-15, side * 7.4],
            [-13, side * 2]
          ]);
          line(INK, 2.6);
          fill(YOLK);
        }
        const tube = () => roundRect(-14, -5, 20, 10, 1.6);
        tube();
        line(INK, 2.8);
        ctx.save();
        tube();
        fill(RED);
        ctx.clip();
        for (const x of [-12, -5, 2]) {
          ctx.beginPath();
          ctx.moveTo(x + 3, -8);
          ctx.lineTo(x - 3, 8);
          line(WHITE, 2.6);
        }
        ctx.restore();
        polygon([
          [5, -6.6],
          [16, 0],
          [5, 6.6]
        ]);
        line(INK, 2.8);
        fill(BLUE);
      });
    }

    // In a party hat. Runs off in the same direction as the balloon, and its back is all spines.
    // It bristles when the balloon is right behind it.
    function hedgehog({ now, frames, facing, gap, sinceHit }) {
      const stride = frames > 0 ? Math.sin(frames * 0.9) * 2.4 : 0,
        bob = frames > 0 ? Math.abs(Math.sin(frames * 0.45)) * 0.9 : Math.sin(now * 3) * 0.3;
      ctx.scale(facing, 1);
      for (const [x, side] of [
        [-6, 1],
        [5, -1]
      ]) {
        ctx.beginPath();
        ctx.moveTo(x, -3);
        ctx.lineTo(x + stride * side, 0.6);
        ctx.lineTo(x + stride * side + 2, 0.6);
        ctx.lineCap = ctx.lineJoin = 'round';
        line(INK, 2.4);
      }
      ctx.translate(0, -bob);
      const bristle = gap < 0 || sinceHit < 0.6 ? closeness(gap, 50) * 4 : 0,
        spines = [[8, -11.5]];
      for (let i = 0; i <= 14; i++) {
        const angle = -0.95 - (i / 14) * 2.35,
          reach = i % 2 ? 9.4 : 13.6 + bristle;
        spines.push([-2 + Math.cos(angle) * reach, -4 + Math.sin(angle) * reach * 0.88]);
      }
      spines.push([-9, -1.4], [7, -1.4]);
      polygon(spines);
      line(INK, 2.6);
      fill('#8a5a44');
      for (const [x, y] of [
        [-8, -6],
        [-4, -10],
        [-3, -5],
        [1, -9]
      ]) {
        ctx.beginPath();
        ctx.moveTo(x + 1.6, y + 1);
        ctx.lineTo(x - 1.2, y - 1.6);
        line('#d9a98a', 1.5);
      }
      // The face.
      ctx.beginPath();
      ctx.moveTo(4, -11);
      ctx.quadraticCurveTo(10, -11, 14.6, -4.4);
      ctx.quadraticCurveTo(14, -1.2, 5, -1.2);
      ctx.quadraticCurveTo(0.6, -6, 4, -11);
      ctx.closePath();
      line(INK, 2.2);
      fill('#f3cfa8');
      dot(14.4, -4.6, 1.8, INK);
      dot(8, -6.6, 1.25, INK);
      at(3.4, -11.6, () => {
        ctx.rotate(-0.12);
        polygon([
          [-3.6, 0.6],
          [0, -8],
          [3.6, 0.6]
        ]);
        line(INK, 2.2);
        fill(PINK);
        dot(0, -7.8, 1.5, YOLK);
      });
    }

    // It lies curled up. When a balloon comes near on the floor, it rolls out and pushes that back, every time.
    function partyBlower({ now, sinceFired, facing }) {
      const REACH = 46,
        out = swing(sinceFired, 0.5),
        breath = Math.max(0, Math.sin(now * 2.2)) * 0.09,
        length = 5 + Math.max(Math.min(1, out * 1.5), breath) * (REACH - 5),
        curl = 7 - Math.min(1, out * 1.5) * 3.6;
      ctx.scale(facing, 1);
      for (let i = 0; out > 0.2 && i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-length - 7, -14 + i * 6);
        ctx.lineTo(-length - 12 - out * 4, -16 + i * 8);
        ctx.lineCap = 'round';
        line(WHITE, 1.8);
      }
      const paper = () => {
        ctx.beginPath();
        ctx.moveTo(6, -5);
        ctx.lineTo(6 - length, -5);
        ctx.arc(6 - length, -5 - curl, curl, Math.PI / 2, Math.PI * 2.1);
        ctx.arc(6 - length + curl * 0.3, -5 - curl, curl * 0.5, 0.2, Math.PI * 1.5);
      };
      ctx.lineCap = ctx.lineJoin = 'round';
      paper();
      line(INK, 7.4);
      paper();
      line(PINK, 4.6);
      ctx.lineCap = 'butt';
      ctx.setLineDash([4, 5]);
      paper();
      line(WHITE, 4.6);
      ctx.setLineDash([]);
      polygon([
        [4, -10],
        [18, -6.6],
        [18, -2.4],
        [4, 0.4]
      ]);
      line(INK, 2.4);
      fill(MINT);
      box(16.4, -8, 5, 7, 1.8, INK);
      box(17.6, -6.6, 2.8, 4.2, 1.2, YOLK);
    }

    // On a rail at the ceiling. A balloon that passes the dotted line puts it out, and the whole floor with it.
    function spotlight({ now, off, sinceFired }) {
      if (off && sinceFired < 0.35)
        for (let i = 0; i < 6; i++) {
          const angle = (i / 6) * TAU,
            reach = 7 + sinceFired * 40;
          ctx.globalAlpha = 1 - sinceFired / 0.35;
          dot(Math.cos(angle) * reach, -33 + Math.sin(angle) * reach, 1.7, YOLK);
        }
      ctx.globalAlpha = 1;
      if (!off) {
        polygon([
          [-6, -30],
          [6, -30],
          [13, 0],
          [-13, 0]
        ]);
        fill(`rgba(255,226,130,${0.22 + 0.04 * Math.sin(now * 2)})`);
      }
      box(-9, -95, 18, 4, 2, INK);
      box(-1.6, -94, 3.2, 38, 0, INK);
      at(0, -44, () => {
        ctx.beginPath();
        ctx.arc(0, 0, 10.5, Math.PI, TAU);
        line(INK, 3);
        ctx.beginPath();
        ctx.moveTo(-6, -8);
        ctx.quadraticCurveTo(0, -12, 6, -8);
        ctx.lineTo(9, 10);
        ctx.lineTo(-9, 10);
        ctx.closePath();
        ctx.lineJoin = 'round';
        line(INK, 3);
        fill(VIOLET);
        box(-5.6, -4, 11, 2, 1, 'rgba(255,255,255,.5)');
        for (const x of [-10.5, 10.5]) dot(x, 0, 2, STEEL_DARK);
        box(-11, 8.5, 22, 5.5, 2, INK);
        box(-9, 10, 18, 3, 1.5, off ? '#5b5570' : '#ffe27a');
      });
      ctx.globalAlpha = 0.6;
      for (let y = -24; y < -2; y += 6) box(-0.9, y, 1.8, 3, 0.9, CREAM);
      ctx.globalAlpha = 1;
    }

    // A ceiling fan in a striped housing. The ribbons kick straight down with the actual gust.
    function partyFan({ now, gap, sinceFired, calm }) {
      const blast = calm ? Number(sinceFired < 0.3) : swing(sinceFired, 0.42),
        near = closeness(gap, 38),
        turn = calm ? 0 : now * 3 + 5 * easeOut(sinceFired / 0.42);
      at(0, -80, () => {
        ctx.lineCap = 'round';
        box(-5, -14, 10, 8, 2, INK);
        box(-18, -10, 36, 21, 8, INK);
        box(-16, -8, 32, 17, 6, VIOLET);
        for (const side of [-1, 1]) {
          const x = side * 12,
            flutter = calm ? 0 : Math.sin(now * 7 + side) * 3;
          dot(x, 0, 2, blast || near > 0.4 ? WHITE : YOLK);
          ctx.beginPath();
          ctx.moveTo(x, 10);
          ctx.bezierCurveTo(x + flutter, 16, x + side * 6 * (1 - blast), 18, x + flutter, 21 + blast * 10);
          line(INK, 4);
          line(side < 0 ? PINK : MINT, 2);
        }
        dot(0, 0, 10, INK);
        at(0, 0, () => {
          ctx.rotate(turn);
          for (const color of [BLUE, MINT, WHITE]) {
            ctx.rotate(TAU / 3);
            oval(0, -5, 2.6, 3.6, color, 0.5);
          }
          dot(0, 0, 2.5, YOLK);
        });
        if (blast) {
          ctx.globalAlpha = blast;
          for (const x of [-6, 0, 6]) {
            ctx.beginPath();
            ctx.moveTo(x, 14);
            ctx.quadraticCurveTo(x, 22, x * 1.5, (x ? 26 : 31) + 10 * blast);
            line(WHITE, 1.8);
          }
        }
      });
    }

    return {
      downdraft: partyFan,
      forks: partyHats,
      burner: sparklers,
      dance: danceFloor,
      cleaver: fallingStar,
      toaster: partyPopper,
      pin: discoBall,
      syrup: frosting,
      helium: heliumTank,
      rocket,
      mouse: hedgehog,
      blower: partyBlower,
      lights: spotlight
    };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
