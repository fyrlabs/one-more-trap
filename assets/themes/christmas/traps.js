// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// The twelve traps of the snowy house. Each does what the thing itself would do: see src/looks.js for which rule that is,
// and src/rules.js for the rule. What a player sees has to be what the gift hits, so keep to those sizes.
(function (Trap) {
  const { TAU, clamp, lerp, swing, wobble, closeness } = Trap.math;
  const { snowballSize, TRAIN_ROOF } = Trap.rules;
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

  Trap.christmasTraps = ({ ctx, fill, line, roundRect, box, circle, dot, oval, at }, isCalm) => {
    // Three prickly leaves and berries. Low: a short hop clears them.
    // The leaves spread their prickles at a gift that comes near.
    function holly({ now, gap, sinceHit }) {
      const near = Math.max(closeness(gap, 40), sinceHit < 0.6 ? 1 : 0),
        sway = isCalm() ? 0 : Math.sin(now * 2.4) * 0.03;
      ctx.rotate(wobble(sinceHit) * 0.14);
      for (const [turn, length, color] of [
        [-0.95, 15, PINE],
        [0.95, 15, PINE],
        [0, 17.5, PINE_LIGHT]
      ])
        at(0, 0, () => {
          ctx.rotate(turn * (1 - near * 0.16) + sway * (turn ? Math.sign(turn) : 1));
          const leaf = () => {
            ctx.beginPath();
            ctx.moveTo(0, 0);
            const tips = 3;
            for (const side of [1, -1])
              for (let i = 0; i <= tips; i++) {
                const step = side > 0 ? i : tips - i,
                  along = -2.5 - ((length - 2.5) * step) / tips;
                if (step === tips) {
                  if (side > 0) ctx.lineTo(0, along);
                  continue;
                }
                const wide = 4.6 + near * 1.8 - step * 0.7;
                const spine = [side * wide, along - 1.2],
                  dip = [side * 2.6, along - 3.4];
                for (const [x, y] of side > 0 ? [spine, dip] : [dip, spine]) ctx.lineTo(x, y);
              }
            ctx.closePath();
          };
          ctx.lineJoin = 'miter';
          leaf();
          line(INK, 2.4);
          fill(color);
          ctx.beginPath();
          ctx.moveTo(0, -2);
          ctx.lineTo(0, -length + 3.5);
          line('rgba(255,255,255,.4)', 1);
        });
      for (const [x, y] of [
        [-3.4, -2.6],
        [3.4, -2.6],
        [0, -5.4]
      ]) {
        dot(x, y, 3.5, INK);
        dot(x, y, 2.5, RED);
        dot(x - 0.8, y - 0.8, 0.7, WHITE);
      }
    }

    // A wide grate of embers. The flames are low, because a gift that is off the floor is safe.
    // They leap up at a gift that passes.
    function fireplace({ now, gap, sinceHit }) {
      const near = Math.max(closeness(gap, 46), sinceHit < 1 ? 1 - sinceHit : 0),
        time = isCalm() && !near ? 0 : now;
      for (let i = 0; i < 6; i++) {
        const x = -17.5 + i * 7,
          height = (6 + Math.sin(time * 8 + i * 2.1) * 1.8 + (i % 2) * 2) * (1 + near * 0.9);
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

    // The long one comes loose just before a gift gets there, and stays stuck in the shelf. The others keep hanging, so only
    // a small hop fits between them. A crack in the shelf shows where it lands.
    function icicles({ now, gap, sinceFired, hasFired, sinceHit }) {
      const LONG = 30,
        fall = hasFired ? clamp(sinceFired / 0.13, 0, 1) : 0,
        near = hasFired ? 0 : closeness(gap, 90),
        shake = Math.sin(now * 46) * near * 1.1;
      const icicle = (x, top, length, width, isBroken) => {
        const shape = () => {
          ctx.beginPath();
          ctx.moveTo(x - width / 2, top);
          if (isBroken)
            for (const [across, up] of [
              [-0.25, -3.5],
              [0, 1.5],
              [0.28, -2]
            ])
              ctx.lineTo(x + across * width, top + up);
          ctx.lineTo(x + width / 2, top);
          ctx.lineTo(x + 0.6, top + length);
          ctx.lineTo(x - 0.6, top + length);
          ctx.closePath();
        };
        ctx.lineJoin = 'round';
        shape();
        line(INK, 2.6);
        fill(ICE);
        ctx.beginPath();
        ctx.moveTo(x - width * 0.2, top + 3);
        ctx.lineTo(x - 0.3, top + length * 0.72);
        line(WHITE, 1.5);
      };
      ctx.beginPath();
      ctx.moveTo(-8, 0.4);
      for (const [x, y] of [
        [-4, -1.6],
        [-1, 0.6],
        [2, -1.8],
        [5, 0.2],
        [8, -1]
      ])
        ctx.lineTo(x, y);
      ctx.lineCap = 'round';
      line(ICE_LIGHT, 1.8);
      if (hasFired) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-30, -96, 60, 97);
        ctx.clip();
        const lands = -14;
        at(0, 0, () => {
          ctx.rotate(wobble(sinceHit) * 0.12 + (fall === 1 ? wobble(sinceFired - 0.13, 0.4) * 0.1 : 0));
          icicle(0, lerp(-93, lands, fall * fall), LONG, 9.5, true);
        });
        ctx.restore();
        const burst = clamp((sinceFired - 0.13) / 0.35, 0, 1);
        if (fall === 1 && burst < 1) {
          ctx.globalAlpha = 1 - burst;
          for (let i = 0; i < 6; i++)
            dot((i - 2.5) * (4 + burst * 5), -2 - Math.sin(burst * Math.PI) * (5 + (i % 3) * 3), 1.6, WHITE);
          ctx.globalAlpha = 1;
        }
      } else icicle(shake, -93, LONG, 8.5);
      at(0, -94, () => {
        ctx.rotate((isCalm() ? 0 : Math.sin(now * 2.2) * 0.012) + wobble(sinceHit) * 0.1);
        for (const [x, length, width] of [
          [-10, 11.5, 6],
          [10, 12.5, 6]
        ])
          icicle(x, 2, length, width);
        box(-16, -3, 32, 8, 4, WHITE);
        for (const [x, radius] of [
          [-11, 4],
          [0, 4],
          [11, 4]
        ])
          dot(x, 3.5, radius, WHITE);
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

    // Rolls toward the gift and picks up snow on its way, so a gift that waits for it meets a big one.
    function snowball({ frames, facing, now, sinceHit }) {
      const size = snowballSize(frames),
        scale = size / 8.3;
      if (frames > 0)
        for (let i = 0; i < 5; i++) {
          const age = (frames * 0.05 + i * 0.2) % 1;
          ctx.globalAlpha = 0.8 * (1 - age);
          dot(facing * (size + age * 20), -2 - Math.sin(age * Math.PI) * 7, 2.6 - age, WHITE);
        }
      ctx.globalAlpha = 1;
      const lean = frames || isCalm() ? 0 : Math.sin(now * 2.2) * 0.12;
      at(0, -size, () => {
        dot(0, 0, size + 1.5, INK);
        dot(0, 0, size, WHITE);
        ctx.rotate(((-frames * 80) / 60 / size) * facing + lean + wobble(sinceHit) * 0.3);
        ctx.scale(scale, scale);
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
    // It cracks under a gift, and splinters fly.
    function ice({ now, sinceFired, hasFired, facing }) {
      for (let i = 0; sinceFired < 0.5 && i < 7; i++) {
        const age = sinceFired / 0.5;
        ctx.globalAlpha = 1 - age;
        at(facing * (-8 + i * 3 + age * 14), -5 - Math.sin(age * Math.PI) * (8 + (i % 3) * 4), () => {
          ctx.rotate(i + age * 5);
          box(-1.8, -1.2, 3.6, 2.4, 0.3, ICE_LIGHT);
        });
      }
      ctx.globalAlpha = 1;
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
      if (hasFired) {
        const long = Math.min(1, sinceFired / 0.2) * 15;
        ctx.beginPath();
        ctx.moveTo(-long, -2);
        for (let x = -12; x <= long; x += 5) ctx.lineTo(x, x % 2 ? -3.4 : -0.6);
        line(INK, 0.9);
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
    // Pulls threads from a gift that wades through it.
    function stickyCandy({ now, gap, height, facing }) {
      if (Math.abs(gap) < 36 && height < 14)
        for (const root of [-7, -1, 6]) {
          const feet = gap * facing,
            thin = clamp((36 - Math.abs(gap)) / 14, 0, 1);
          ctx.beginPath();
          ctx.moveTo(clamp(feet + root * 2.2, -19, 19), -2);
          ctx.quadraticCurveTo(feet + root * 1.6, -3, feet + root * 0.6, -4 - height);
          ctx.lineCap = 'round';
          line(CANDY_LIGHT, 3 * thin);
        }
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

    // Snow blows all around it, against the gift, and a hop through that falls short. It snows harder once a gift is in it.
    function snowGlobe({ now, sinceFired, gap, facing }) {
      const inside = Math.abs(gap) < 40 ? 1 : 0,
        gust = Math.max(inside, 1 - clamp(sinceFired / 1.2, 0, 1)),
        time = isCalm() && !gust ? 0 : now,
        AREA = 40;
      for (let i = 0; i < 16 + gust * 16; i++) {
        const along = (i * 0.618034 + time * (0.35 + gust * 1.1)) % 1,
          x = facing * (AREA - along * AREA * 2),
          y = -8 - ((i * 0.37) % 1) * 66 + Math.sin(along * 6 + i) * 4;
        ctx.globalAlpha = Math.min(1, Math.min(along, 1 - along) * 6) * (0.55 + gust * 0.4);
        dot(x, y, 1.2 + (i % 3) * 0.5, WHITE);
        if (gust && i % 4 === 0) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + facing * 7, y - 2, x + facing * 14, y);
          ctx.lineCap = 'round';
          line(WHITE, 1.6);
        }
      }
      ctx.globalAlpha = 1;
      ctx.rotate(inside ? Math.sin(now * 34) * 0.07 : wobble(sinceFired) * 0.2);
      dot(0, -12, 9.6, INK);
      dot(0, -12, 8.1, '#8fd0ee');
      ctx.save();
      circle(0, -12, 8.1);
      ctx.clip();
      oval(0, -4.9, 9, 3.6, WHITE);
      ctx.beginPath();
      ctx.moveTo(0, -17.5);
      ctx.lineTo(4, -7);
      ctx.lineTo(-4, -7);
      ctx.closePath();
      fill(PINE);
      for (let i = 0; i < 6; i++) {
        const angle = i * 1.9 + time * (1 + gust * 8);
        dot(Math.cos(angle) * 5.6, -12 + Math.sin(angle * 1.2) * 5.6, 0.9, WHITE);
      }
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, -12, 6, Math.PI * 1.05, Math.PI * 1.4);
      ctx.lineCap = 'round';
      line(WHITE, 1.6);
      roundRect(-7.5, -4, 15, 5, 1.6);
      line(INK, 1.8);
      fill(WOOD);
    }

    // A wooden soldier, twice as tall as the holly. It needs a high hop.
    // Snaps its jaw at a gift that goes over it.
    function nutcracker({ now, gap, sinceHit }) {
      const near = Math.max(closeness(gap, 52), sinceHit < 0.7 ? 1 : 0),
        chomp =
          near > 0
            ? Math.abs(Math.sin(now * 13)) * 3.2 * Math.min(1, near * 2)
            : isCalm()
              ? 0
              : Math.max(0, Math.sin(now * 1.6) - 0.9) * 18;
      ctx.rotate(wobble(sinceHit) * 0.12);
      // Boots, legs and coat.
      for (const x of [-4.4, 4.4]) {
        roundRect(x - 3.1, -7, 6.2, 8, 1.4);
        line(INK, 2.2);
        fill(INK);
      }
      roundRect(-7.6, -17.5, 15.2, 12, 2.4);
      line(INK, 2.6);
      fill(RED);
      box(-7.6, -9, 15.2, 2.2, 0, WHITE);
      for (const y of [-15, -11.6]) dot(0, y, 1.1, YOLK);
      for (const side of [-1, 1]) {
        roundRect(side * 9.6 - 1.9, -16.6, 3.8, 9.4, 1.8);
        line(INK, 2);
        fill(RED);
        dot(side * 9.6, -6.6, 1.8, '#f6cfa6');
      }
      // The jaw goes down, the head stays.
      roundRect(-6.4, -29, 12.8, 12.4, 3);
      line(INK, 2.6);
      fill(COAL);
      at(0, chomp, () => {
        box(-5.2, -21.6, 10.4, 4.4, 1.6, WHITE);
        for (const x of [-3.2, 0, 3.2]) box(x - 1.2, -23.2, 2.4, 2.4, 0.4, WHITE);
      });
      roundRect(-6.4, -30, 12.8, 7, 2.4);
      fill('#f6cfa6');
      for (const x of [-2.9, 2.9]) dot(x, -27.4, 1.15, INK);
      ctx.beginPath();
      ctx.moveTo(-5.4, -23.6);
      ctx.quadraticCurveTo(0, -26.4, 5.4, -23.6);
      ctx.lineCap = 'round';
      line(COAL, 2);
      for (const x of [-3.2, 0, 3.2]) box(x - 1.2, -23.4, 2.4, 1.9, 0.4, WHITE);
      // A tall hat.
      roundRect(-5.8, -37.6, 11.6, 8.6, 1.6);
      line(INK, 2.4);
      fill(BLUE);
      box(-7, -31, 14, 2.4, 1, YOLK);
      dot(0, -34.6, 1.6, YOLK);
    }

    // Drives off in the same direction as the gift. Its roof is flat, and a gift that lands on it rides along.
    // It whistles when the gift is right behind it.
    function toyTrain({ now, frames, facing, gap, height, sinceHit }) {
      const isGoing = frames > 0,
        turn = frames * 0.35,
        rides = Math.abs(gap) < 19 && height === TRAIN_ROOF,
        behind = (gap < 0 && gap > -48 && !rides) || sinceHit < 0.6;
      ctx.scale(facing, 1);
      for (let i = 0; (!isCalm() || isGoing) && i < 4; i++) {
        const age = (now * 1.1 + i / 4) % 1;
        ctx.globalAlpha = 0.7 * (1 - age);
        dot(17.5 - age * (isGoing ? 24 : 5), -19 - age * 12, 1.6 + age * (rides ? 3.4 : 2.2), WHITE);
      }
      ctx.globalAlpha = 1;
      if (behind)
        for (const side of [-1, 0, 1]) {
          const angle = -Math.PI / 2 + side * 0.6;
          ctx.beginPath();
          ctx.moveTo(17 + Math.cos(angle) * 5, -18 + Math.sin(angle) * 5);
          ctx.lineTo(17 + Math.cos(angle) * 10, -18 + Math.sin(angle) * 10);
          ctx.lineCap = 'round';
          line(WHITE, 1.8);
        }
      ctx.translate(0, isGoing && !rides ? -Math.abs(Math.sin(turn)) * 0.7 : 0);
      // The boiler, in front of the cab.
      roundRect(8, -11, 10, 8, 2);
      line(INK, 2.4);
      fill(RED);
      roundRect(14.4, -17, 4.4, 6.4, 0.8);
      line(INK, 2);
      fill(YOLK);
      dot(18.6, -6.6, 1.7, YOLK);
      roundRect(-14.5, -13.4, 23.5, 10.6, 1.6);
      line(INK, 2.4);
      fill(PINE_LIGHT);
      for (const x of [-11.6, -4, 3.4]) box(x, -11, 4.6, 4.2, 1, CREAM);
      box(-14, -5.2, 23, 1.8, 0, YOLK);
      // The roof: a landing place.
      roundRect(-17, -TRAIN_ROOF, 28.6, 3.4, 1.5);
      line(INK, 2.2);
      fill(rides ? YOLK : WHITE);
      for (const x of [-10, -1, 8, 15])
        at(x, -2, () => {
          ctx.rotate(turn);
          dot(0, 0, 3.1, INK);
          box(-2, -0.6, 4, 1.2, 0.6, CREAM);
          box(-0.6, -2, 1.2, 4, 0.6, CREAM);
        });
    }

    // The end that a gift steps on goes up, every time.
    function seesaw({ sinceFired, facing }) {
      ctx.scale(facing, 1);
      if (sinceFired < 0.35)
        for (const side of [-1, 0, 1]) {
          const angle = -2 + side * 0.4,
            reach = 14 + sinceFired * 40;
          ctx.beginPath();
          ctx.moveTo(-14 + Math.cos(angle) * reach, -6 + Math.sin(angle) * reach);
          ctx.lineTo(-14 + Math.cos(angle) * (reach + 6), -6 + Math.sin(angle) * (reach + 6));
          ctx.lineCap = 'round';
          line(WHITE, 1.8);
        }
      ctx.beginPath();
      ctx.moveTo(3, -5);
      ctx.lineTo(9, 1);
      ctx.lineTo(-3, 1);
      ctx.closePath();
      ctx.lineJoin = 'round';
      line(INK, 2.2);
      fill(YOLK);
      at(3, -4, () => {
        ctx.rotate(-0.15 + swing(sinceFired, 0.5) * 0.8);
        roundRect(-18, -1.6, 34, 3.6, 1.6);
        line(INK, 2);
        fill(PINE_LIGHT);
        box(-18, -1.6, 9, 3.6, 1.6, WHITE);
        box(9, -3.6, 5, 4.4, 1.2, '#ff9db4');
      });
    }

    // A plug in its socket. A gift that passes the dotted line pulls it out, and the lights on that floor go off.
    function fairyLights({ now, off, sinceFired }) {
      if (off && sinceFired < 0.35)
        for (let i = 0; i < 6; i++) {
          const angle = (i / 6) * TAU,
            reach = 7 + sinceFired * 40;
          ctx.globalAlpha = 1 - sinceFired / 0.35;
          dot(Math.cos(angle) * reach, -50 + Math.sin(angle) * reach, 1.7, YOLK);
        }
      ctx.globalAlpha = 1;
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
      forks: holly,
      burner: fireplace,
      icicle: icicles,
      toaster: popUpToy,
      snowball,
      butter: ice,
      syrup: stickyCandy,
      storm: snowGlobe,
      grater: nutcracker,
      train: toyTrain,
      thrower: seesaw,
      lights: fairyLights
    };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
