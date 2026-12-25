// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// The twelve traps of the New Year party. Each stands in for one of the kitchen's, see its traps.js, and does the same
// thing. So each is as wide and as tall as that one: what a player sees has to be what the balloon hits.
// Nothing here burns or is for grown-ups only: the rocket is not lit.
(function (Trap) {
  const { TAU, clamp, easeOut } = Trap.math;
  const { INK, CREAM, STEEL_DARK, YOLK, RED, WOOD, WHITE } = Trap.colors;

  const PINK = '#ff8fb1',
    MINT = '#7fe0b8',
    BLUE = '#74c4f5',
    VIOLET = '#a98af0',
    PAPERS = [YOLK, PINK, MINT, BLUE, WHITE];

  // Goes from 0 up to 1 and back to 0 in `seconds`.
  const swing = (since, seconds) => (since < seconds ? Math.sin(clamp(since / seconds, 0, 1) * Math.PI) : 0);

  Trap.newYearTraps = ({ ctx, fill, line, roundRect, box, circle, dot, oval, at }, isCalm) => {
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
    function partyHats() {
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

    // Tiles that light up, and heat above them. Flat, because a balloon that is off the floor is safe.
    function danceFloor({ now }) {
      const time = isCalm() ? 0 : now;
      ctx.globalAlpha = 0.6;
      for (const side of [-1, 0, 1]) {
        ctx.beginPath();
        for (let rise = 0; rise < 13; rise += 2) {
          const x = side * 13 + Math.sin(time * 6 + rise * 0.55 + side) * 2;
          if (rise) ctx.lineTo(x, -9 - rise);
          else ctx.moveTo(x, -9);
        }
        ctx.lineCap = 'round';
        line('#ffc9a8', 1.9);
      }
      ctx.globalAlpha = 1;
      box(-24, -6, 48, 7, 2, INK);
      for (let i = 0; i < 6; i++) {
        const glow = 0.5 + 0.5 * Math.sin(time * 3 + i * 1.9);
        box(-22 + i * 7.4, -5, 6.6, 4, 1, `rgb(255,${Math.round(78 + 110 * glow)},${Math.round(40 + 20 * glow)})`);
        box(-22 + i * 7.4, -5, 6.6, 1.3, 0.6, 'rgba(255,255,255,.4)');
      }
    }

    // Cardboard stars on strings. The safe gap is below them.
    function hangingStars({ now }) {
      at(0, -94, () => {
        const sway = isCalm() ? 0 : Math.sin(now * 1.9) * 0.03;
        for (const [x, y, reach, color] of [
          [-7.5, 11.5, 7.5, PINK],
          [7.5, 13, 7.5, BLUE],
          [0, 23, 10.5, YOLK]
        ])
          at(x, 0, () => {
            ctx.rotate(sway * (1 + y / 20));
            ctx.beginPath();
            ctx.moveTo(0, -1);
            ctx.lineTo(0, y);
            line(CREAM, 1.4);
            starShape(0, y, reach);
            line(INK, 2.8);
            fill(color);
            starShape(0, y, reach * 0.5);
            fill('rgba(255,255,255,.45)');
          });
        box(-14, -2, 28, 4, 2, INK);
      });
    }

    // Lies on its tip with its open end up. It goes off when a balloon steps on it.
    function partyPopper({ now, sinceFired }) {
      const blast = clamp(sinceFired / 0.6, 0, 1),
        kick = swing(sinceFired, 0.25);
      if (blast < 1)
        for (let i = 0; i < 14; i++) {
          const angle = -Math.PI / 2 + (i - 5.5) * 0.14,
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
        const sway = isCalm() ? 0 : Math.sin(now * 3) * 0.8;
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
        ctx.globalAlpha = isCalm() ? 1 : 0.6 + 0.4 * Math.sin(now * 3);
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

    // Flat, loose bits of paper, and some that slide along the top.
    function confetti({ now }) {
      const COLORS = [YOLK, PINK, '#35b98a', '#4a9be0', VIOLET, WHITE];
      const bit = (x, y, turn, color) =>
        at(x, y, () => {
          ctx.rotate(turn);
          box(-2.2, -1.2, 4.4, 2.4, 0.5, color);
        });
      for (let i = 0; i < 40; i++) {
        const layer = i % 4,
          across = ((i * 0.618034) % 1) * 2 - 1,
          half = 21 - layer * 3;
        bit(across * half, -0.4 - layer * 1.25, Math.sin(i * 5.1) * 0.5, COLORS[(i * 5 + (i >> 2)) % COLORS.length]);
      }
      const slide = isCalm() ? 8 : now * 30;
      for (let i = 0; i < 3; i++) {
        const x = ((slide + i * 15) % 44) - 22;
        bit(x, -5.4 - (1 - (x / 22) ** 2) * 2.4, x * 0.25, COLORS[i]);
      }
    }

    // Thick and piped, with sprinkles in it.
    function frosting({ now }) {
      const breath = isCalm() ? 0 : Math.sin(now * 2) * 0.7;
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

    // A jar with its lid off. The glitter above it is what makes a balloon sneeze.
    function glitter({ now }) {
      const time = isCalm() ? 0 : now;
      for (let i = 0; i < 16; i++) {
        const x = Math.sin(i * i * 1.7) * 11 + Math.sin(time * 1.4 + i * 2) * 1.5,
          y = -20 - ((i * 0.618034 + time * 0.08) % 1) * 22,
          size = 1.5 + (i % 3) * 0.6;
        ctx.globalAlpha = isCalm() ? 0.9 : 0.6 + 0.35 * Math.sin(time * 3 + i * 1.7);
        polygon([
          [x, y - size * 1.5],
          [x + size, y],
          [x, y + size * 1.5],
          [x - size, y]
        ]);
        fill([YOLK, PINK, WHITE][i % 3]);
      }
      ctx.globalAlpha = 1;
      roundRect(-7.5, -14, 15, 15, 3.4);
      line(INK, 2.6);
      fill('#d9f1ff');
      ctx.save();
      roundRect(-7.5, -14, 15, 15, 3.4);
      ctx.clip();
      box(-8, -9, 16, 12, 0, '#c9a4ff');
      for (let i = 0; i < 9; i++) dot(-6 + ((i * 5.3) % 12.4), -7 + (i % 3) * 2.8, 0.9, [YOLK, WHITE, PINK][i % 3]);
      ctx.restore();
      box(-8.4, -16.4, 16.8, 3.6, 1.6, INK);
      box(-7, -15.6, 14, 1.8, 0.9, YOLK);
    }

    // Twice as tall as the party hats. It needs a high hop. It stands ready for midnight and is not lit.
    function rocket() {
      polygon([
        [-11, 1],
        [-7.5, -5],
        [7.5, -5],
        [11, 1]
      ]);
      line(INK, 2.4);
      fill(WOOD);
      for (const side of [-1, 1]) {
        polygon([
          [side * 5, -17],
          [side * 11, -6],
          [side * 5, -8]
        ]);
        line(INK, 2.6);
        fill(YOLK);
      }
      const tube = () => roundRect(-6, -26, 12, 20, 1.6);
      tube();
      line(INK, 2.8);
      ctx.save();
      tube();
      fill(RED);
      ctx.clip();
      for (const y of [-25, -17, -9]) {
        ctx.beginPath();
        ctx.moveTo(-8, y + 3);
        ctx.lineTo(8, y - 3);
        line(WHITE, 2.8);
      }
      ctx.restore();
      polygon([
        [-8.4, -25],
        [0, -38],
        [8.4, -25]
      ]);
      line(INK, 2.8);
      fill(BLUE);
      starShape(0, -29, 3);
      fill(WHITE);
    }

    // In a party hat. Runs off in the same direction as the balloon, and its back is all spines.
    function hedgehog({ now, frames, facing }) {
      const stride = frames > 0 ? Math.sin(frames * 0.9) * 2.4 : 0,
        bob = frames > 0 ? Math.abs(Math.sin(frames * 0.45)) * 0.9 : isCalm() ? 0 : Math.sin(now * 3) * 0.3;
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
      const spines = [[8, -11.5]];
      for (let i = 0; i <= 14; i++) {
        const angle = -0.95 - (i / 14) * 2.35,
          reach = i % 2 ? 9.4 : 13.6;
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

    // Lies coiled up. It rolls out against the balloon that steps on it.
    function partyBlower({ sinceFired, facing }) {
      const out = swing(sinceFired, 0.5);
      ctx.scale(facing, 1);
      at(6, -3, () => {
        ctx.rotate(out * 0.72);
        const length = 9 + out * 25,
          curl = 4.4 - out * 1.6;
        const paper = () => {
          ctx.beginPath();
          ctx.moveTo(0, 0.6);
          ctx.lineTo(-length, 0.6);
          ctx.arc(-length, 0.6 - curl, curl, Math.PI / 2, Math.PI * 2.1);
          ctx.arc(-length + curl * 0.3, 0.6 - curl, curl * 0.45, 0.2, Math.PI * 1.5);
        };
        ctx.lineCap = ctx.lineJoin = 'round';
        paper();
        line(INK, 5.4);
        paper();
        line(PINK, 2.8);
        ctx.setLineDash([2.6, 3.4]);
        paper();
        line(WHITE, 2.8);
        ctx.setLineDash([]);
      });
      polygon([
        [4, -6.4],
        [19, -3.6],
        [19, -0.4],
        [4, 1]
      ]);
      line(INK, 2.4);
      fill(MINT);
      box(17, -4.6, 4.6, 5, 1.6, INK);
      box(18, -3.6, 2.6, 3, 1, YOLK);
    }

    // On a rail at the ceiling. A balloon that passes the dotted line puts it out, and the whole floor with it.
    function spotlight({ now, off }) {
      if (!off) {
        polygon([
          [-6, -30],
          [6, -30],
          [13, 0],
          [-13, 0]
        ]);
        fill(`rgba(255,226,130,${isCalm() ? 0.24 : 0.22 + 0.04 * Math.sin(now * 2)})`);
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

    return {
      forks: partyHats,
      burner: danceFloor,
      cleaver: hangingStars,
      toaster: partyPopper,
      pin: discoBall,
      butter: confetti,
      syrup: frosting,
      pepper: glitter,
      grater: rocket,
      mouse: hedgehog,
      spatula: partyBlower,
      lights: spotlight
    };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
