// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// The host, who blows up the balloons at the top, and a guest who waits under the clock. For `mood`, see the kitchen's
// people.js. The clock is only there to look at: nobody has to hurry.
(function (Trap) {
  const { TAU, clamp, easeOut, easeOutBack } = Trap.math;
  const { INK, CREAM, YOLK, STEEL, WOOD, WOOD_DARK, WHITE } = Trap.colors;

  const PINK = '#ff8fb1',
    JACKET = '#2b9c92',
    HAIR = '#2c2230',
    CURLS = '#7a3f2c',
    HOST_SKIN = '#a26a47',
    GUEST_SKIN = '#f0bd93',
    MOUTH = '#8c2a35',
    BLUSH = 'rgba(226,96,80,.4)';

  // balloonArt: what balloon.js makes. isCalm(): true for players who asked for less motion.
  Trap.newYearPeople = ({ ctx, fill, line, roundRect, box, dot, oval, at }, { clock, isCalm }, balloonArt) => {
    function curve(x, y, width, bend, thickness) {
      ctx.beginPath();
      ctx.moveTo(x - width / 2, y);
      ctx.quadraticCurveTo(x, y + bend, x + width / 2, y);
      ctx.lineCap = 'round';
      line(INK, thickness);
    }

    // A thick bent line with an outline and a hand at its end.
    function arm(from, bend, to, width, color, hand) {
      for (const [strokeColor, strokeWidth] of [
        [INK, width + 3],
        [color, width]
      ]) {
        ctx.beginPath();
        ctx.moveTo(...from);
        ctx.quadraticCurveTo(...bend, ...to);
        ctx.lineCap = 'round';
        line(strokeColor, strokeWidth);
      }
      dot(...to, width / 2 + 1.7, INK);
      dot(...to, width / 2 + 0.4, hand);
    }

    function face(x, y, { isGlad, isSorry, isWide, isWorried }) {
      for (const side of [-1, 1]) {
        if (isGlad) curve(x + side * 3.4, y + 0.8, 4, -3, 1.6);
        else oval(x + side * 3.4, y, 1.35, isWide ? 2.3 : 1.9, INK);
        if (isSorry || isWorried) curve(x + side * 3.4, y - 3.7, 3.4, -0.9, 1.2);
        dot(x + side * 5.4, y + 3.4, 1.5, BLUSH);
      }
      if (isGlad) {
        ctx.beginPath();
        ctx.arc(x, y + 2.9, 3, 0, Math.PI);
        ctx.closePath();
        fill(MOUTH);
      } else if (isWide || isSorry) oval(x, y + 4.7, 1.4, 1.7, MOUTH);
      else curve(x, y + 4, 4.4, 2.2, 1.4);
    }

    // The hatch that balloons drop through.
    function hatch() {
      roundRect(-23, -9, 46, 10, 2.5);
      line(INK, 2.6);
      fill('#7a5ad6');
      for (let x = -18; x < 20; x += 9) dot(x, -4, 1.7, YOLK);
      box(-24, -10.4, 48, 3.4, 1.7, YOLK);
    }

    // Its handle goes down while a balloon is filled.
    function pump(push) {
      ctx.beginPath();
      ctx.moveTo(-4, -4);
      ctx.quadraticCurveTo(-14, 4, -20, -2);
      line(INK, 3);
      box(-9, -3, 18, 4, 1.5, INK);
      box(-1.6, -28 + push, 3.2, 14, 0, STEEL);
      roundRect(-5, -17, 10, 15, 2);
      line(INK, 2.4);
      fill(YOLK);
      box(-5, -11, 10, 2.4, 0, PINK);
      roundRect(-8, -31 + push, 16, 4.4, 2);
      line(INK, 2.2);
      fill(PINK);
    }

    function hostBody() {
      for (const side of [-1, 1]) {
        box(side * 5 - 3.4, -9, 6.8, 9, 1, '#3b3560');
        box(side * 5.6 - 5, -2.6, 10, 3.6, 1.8, INK);
      }
      ctx.beginPath();
      ctx.moveTo(-11, -7);
      ctx.quadraticCurveTo(-13, -21, -6, -22);
      ctx.lineTo(6, -22);
      ctx.quadraticCurveTo(13, -21, 11, -7);
      ctx.closePath();
      line(INK, 3);
      fill(JACKET);
      ctx.beginPath();
      ctx.moveTo(-4.4, -22);
      ctx.lineTo(0, -11);
      ctx.lineTo(4.4, -22);
      ctx.closePath();
      fill(WHITE);
      for (const [x, y] of [
        [-7.4, -12],
        [7.4, -14],
        [-6, -17.4],
        [6.4, -9.6]
      ])
        dot(x, y, 0.8, '#a6ece4');
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -19);
        ctx.lineTo(side * 4.4, -21.4);
        ctx.lineTo(side * 4.4, -16.6);
        ctx.closePath();
        ctx.lineJoin = 'round';
        line(INK, 1.8);
        fill(YOLK);
      }
    }

    function hostHead(mood) {
      const isGlad = mood.sinceWin < 1.2,
        isSorry = mood.sinceBreak < 0.7;
      at(0, -28, () => {
        dot(0, 0, 10, INK);
        dot(0, 0, 8.5, HOST_SKIN);
        ctx.beginPath();
        ctx.arc(0, 0, 8.6, Math.PI * 1.02, Math.PI * 1.98);
        ctx.quadraticCurveTo(0, -6.4, -8.6, -0.6);
        ctx.closePath();
        fill(HAIR);
        for (const side of [-1, 1]) dot(side * 7.6, -2, 2.2, HAIR);
        face(-1, 0.4, { isGlad, isSorry, isWide: mood.near, isWorried: mood.left === 1 });
        at(2, -7, () => {
          ctx.rotate(0.16);
          partyHat();
        });
      });
    }

    function partyHat() {
      const cone = () => {
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.quadraticCurveTo(0, 2.2, 6, 0);
        ctx.lineTo(0, -11.5);
        ctx.closePath();
        ctx.lineJoin = 'round';
      };
      cone();
      line(INK, 3);
      ctx.save();
      cone();
      fill(PINK);
      ctx.clip();
      for (const y of [-1.6, -6.6]) {
        ctx.beginPath();
        ctx.moveTo(-7, y + 1.6);
        ctx.lineTo(7, y - 1.6);
        line(YOLK, 1.9);
      }
      ctx.restore();
      dot(0, -11.6, 2.6, INK);
      dot(0, -11.6, 1.6, WHITE);
    }

    // (x, y) is the top of the board, where the hatch is. The next balloon is blown up over it.
    function host(x, y, mood) {
      const { sinceLaunch, sinceWin, sinceBreak, isRunning, left, which } = mood,
        isGlad = sinceWin < 1.1,
        hop = sinceWin < 1 && !isCalm() ? Math.abs(Math.sin(sinceWin * 13)) * 3 * (1 - sinceWin) : 0,
        hasBalloon = !isRunning && left > 0 && !isGlad && sinceBreak > 0.12,
        filling = clamp(Math.min(sinceBreak - 0.12, sinceWin - 1.1) / 0.4, 0, 1),
        push = hasBalloon && filling < 1 && !isCalm() ? Math.abs(Math.sin(filling * Math.PI * 2)) * 8 : 0,
        wave = isRunning ? clamp(1 - (sinceLaunch - 0.15) / 0.3, 0, 1) : 0;
      at(x, y, () => {
        if (hasBalloon)
          balloonArt.balloon(0, -9, {
            which,
            legs: false,
            scale: isCalm() ? 1 : 0.25 + 0.75 * easeOutBack(filling),
            worry: left === 1 ? 1 : 0
          });
        hatch();
        at(61, 0, () => pump(push));
        at(34, -hop, () => {
          hostBody();
          hostHead(mood);
          if (isGlad)
            for (const side of [-1, 1])
              arm([side * 9, -18], [side * 15, -19], [side * 15, -28], 4.4, JACKET, HOST_SKIN);
          else {
            arm([9, -18], [15, -13], [21, -28 + push], 4.4, JACKET, HOST_SKIN);
            arm([-9, -18], [-14, -11 - wave * 6], [-12 - wave * 5, -8 - wave * 14], 4.4, JACKET, HOST_SKIN);
          }
        });
      });
    }

    // As tall as the floor lets it be. minutes: how many are left until twelve.
    function tallClock(minutes, isStriking) {
      box(-14, -4, 28, 5, 1.5, INK);
      roundRect(-11, -58, 22, 55, 2);
      line(INK, 2.4);
      fill(WOOD_DARK);
      box(-7, -46, 14, 38, 2, '#5b3a22');
      const swinging = isCalm() ? 0 : Math.sin(clock() * 2.6) * 0.16;
      at(0, -46, () => {
        ctx.rotate(swinging);
        box(-0.8, 0, 1.6, 27, 0, YOLK);
        dot(0, 28, 3.6, YOLK);
      });
      at(isStriking && !isCalm() ? Math.sin(clock() * 40) * 0.5 : 0, -65, () => {
        dot(0, 0, 16, INK);
        dot(0, 0, 14.4, WOOD);
        dot(0, 0, 11.6, CREAM);
        for (let i = 0; i < 12; i++) {
          const angle = (i / 12) * TAU;
          dot(Math.cos(angle) * 9.6, Math.sin(angle) * 9.6, i % 3 ? 0.55 : 1, INK);
        }
        const hand = (turn, length, width) => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.sin(turn) * length, -Math.cos(turn) * length);
          ctx.lineCap = 'round';
          line(INK, width);
        };
        hand((-minutes / 720) * TAU, 5.6, 2.4);
        hand((-minutes / 60) * TAU, 8.8, 1.6);
        dot(0, 0, 1.5, INK);
      });
      balloonArt.sparkle(0, -82.5, 5.2, INK);
      balloonArt.sparkle(0, -82.5, 3.6, YOLK);
    }

    function guestBody(breath) {
      for (const side of [-1, 1]) box(side * 4.4 - 4.4, -3.4, 8.8, 4.4, 2.2, INK);
      ctx.beginPath();
      ctx.moveTo(-10, -3);
      ctx.quadraticCurveTo(-9, -21 + breath, 0, -22 + breath);
      ctx.quadraticCurveTo(9, -21 + breath, 10, -3);
      ctx.closePath();
      ctx.lineJoin = 'round';
      line(INK, 3);
      fill(PINK);
      for (const [x, y] of [
        [-5, -7],
        [0, -10.4],
        [5, -7],
        [-2.6, -15],
        [3, -15.4]
      ])
        dot(x, y + breath, 1, '#ffe3ec');
    }

    function guestHead(y, mood) {
      at(0, y, () => {
        for (const [radius, color] of [
          [4.8, INK],
          [3.4, CURLS]
        ])
          for (const side of [-1, 1]) dot(side * 9, 2.4, radius, color);
        dot(0, 0, 11, INK);
        dot(0, 0, 9.5, CURLS);
        oval(0.6, 1.4, 7.8, 7.4, GUEST_SKIN);
        face(mood.near ? 2 : 1.2, 0.8, {
          isGlad: mood.sinceWin < 1.8,
          isSorry: mood.sinceBreak < 0.8,
          isWide: mood.near,
          isWorried: mood.left === 1
        });
        paperCrown();
      });
    }

    function paperCrown() {
      ctx.beginPath();
      ctx.moveTo(-8, -6);
      ctx.lineTo(-8.6, -14);
      ctx.lineTo(-4.2, -10);
      ctx.lineTo(0, -16);
      ctx.lineTo(4.2, -10);
      ctx.lineTo(8.6, -14);
      ctx.lineTo(8, -6);
      ctx.quadraticCurveTo(0, -8.6, -8, -6);
      ctx.closePath();
      ctx.lineJoin = 'round';
      line(INK, 2.6);
      fill(YOLK);
    }

    // The balloon that got here floats up on its string.
    function floatingBalloon({ sinceWin }, hand, drawCaught) {
      const up = easeOut((sinceWin - 0.5) / 0.6) * 27,
        sway = isCalm() ? 0 : Math.sin(clock() * 1.8) * 1.6 * (up / 27),
        x = 20 + sway;
      if (up > 0) {
        ctx.beginPath();
        ctx.moveTo(x, -up - 3);
        ctx.quadraticCurveTo(x + 2, -up * 0.5 - 4, ...hand);
        line(CREAM, 1.6);
      }
      at(x, -up, () => drawCaught({ legs: up <= 0 }));
    }

    // (x, y) is where the guest stands. drawCaught draws the balloon that got here, if there is one.
    function guest(x, y, mood, drawCaught) {
      const { sinceWin, near } = mood,
        isGlad = sinceWin < 1.8,
        isSorry = mood.sinceBreak < 0.8,
        hop = sinceWin < 1.1 && !isCalm() ? Math.abs(Math.sin(sinceWin * 11)) * 5 * (1.1 - sinceWin) : 0,
        breath = isCalm() ? 0 : Math.sin(clock() * 2.1) * 0.5;
      at(x, y, () => {
        at(-3, 0, () => tallClock(drawCaught ? 0 : near ? 2 : 5, isGlad && !!drawCaught));
        at(-3, -hop, () => {
          guestBody(breath);
          guestHead(-31 + breath, mood);
          const lift = isGlad ? 1 : near ? 0.6 : 0;
          if (drawCaught) {
            floatingBalloon(mood, [15, -19], drawCaught);
            arm([7, -17], [13, -13], [15, -19], 3.8, PINK, GUEST_SKIN);
            arm([-7, -17], [-13, -14], [-12, -9 - lift * 15], 3.8, PINK, GUEST_SKIN);
          } else
            for (const side of [-1, 1])
              if (isSorry) arm([side * 7, -17], [side * 11, -15], [side * 5.5, -20], 3.8, PINK, GUEST_SKIN);
              else
                arm(
                  [side * 7, -17],
                  [side * (12 + lift * 2), -14],
                  [side * (10.6 + lift * 3), -9 - lift * 15],
                  3.8,
                  PINK,
                  GUEST_SKIN
                );
        });
      });
    }

    return { host, guest };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
