// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// Santa, who drops the gifts down the chimney, and a child who waits by the tree. For `mood`, see the kitchen's people.js.
// Nobody cries over a torn gift, and nothing here is about how Christmas works.
(function (Trap) {
  const { clamp, easeOutBack } = Trap.math;
  const { INK, CREAM, YOLK, RED, WOOD, WOOD_DARK, WHITE } = Trap.colors;

  const SKIN = '#e3a878',
    PYJAMAS = '#ffcf4d',
    PYJAMAS_DARK = '#eab23a',
    BEARD_SHADE = '#dfeaf0',
    MITTEN = '#2b6a4d',
    MOUTH = '#8c2a35',
    BLUSH = 'rgba(226,96,80,.45)';

  // giftArt: what gift.js makes. isCalm(): true for players who asked for less motion.
  Trap.christmasPeople = ({ ctx, fill, line, roundRect, box, dot, oval, at }, { clock, isCalm }, giftArt) => {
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
      dot(...to, width / 2 + 1.9, INK);
      dot(...to, width / 2 + 0.6, hand);
    }

    function eyes(x, y, apart, { isGlad, isSorry, isWide }) {
      for (const side of [-1, 1]) {
        if (isGlad) curve(x + side * apart, y + 0.8, 3.8, -3, 1.6);
        else oval(x + side * apart, y, 1.3, isWide ? 2.2 : 1.8, INK);
        if (isSorry) curve(x + side * apart, y - 3.6, 3.4, -0.8, 1.2);
      }
    }

    function chimney() {
      roundRect(-22, -14, 44, 15, 1);
      fill('#a8523f');
      ctx.fillStyle = 'rgba(255,240,220,.28)';
      for (const [brickX, brickY] of [
        [-20, -12],
        [-8, -12],
        [4, -12],
        [-14, -6],
        [-2, -6],
        [10, -6]
      ])
        ctx.fillRect(brickX, brickY, 10, 4);
      roundRect(-22, -14, 44, 15, 1);
      line(INK, 2);
      ctx.beginPath();
      ctx.moveTo(-25, -13);
      ctx.quadraticCurveTo(-26, -19, -19, -18);
      ctx.quadraticCurveTo(0, -21, 19, -18);
      ctx.quadraticCurveTo(26, -19, 25, -13);
      ctx.quadraticCurveTo(19, -8, 13, -13);
      ctx.quadraticCurveTo(5, -9, -2, -13);
      ctx.quadraticCurveTo(-10, -7, -16, -13);
      ctx.quadraticCurveTo(-21, -9, -25, -13);
      ctx.closePath();
      line(INK, 2);
      fill(WHITE);
    }

    function sack() {
      at(8, -21, () => giftArt.gift(0, 0, { legs: false, scale: 0.62, which: 4, happy: true }));
      ctx.beginPath();
      ctx.moveTo(-7, -23);
      ctx.quadraticCurveTo(-17, -8, -12, 0);
      ctx.lineTo(16, 0);
      ctx.quadraticCurveTo(22, -9, 13, -23);
      ctx.quadraticCurveTo(3, -19, -7, -23);
      ctx.closePath();
      line(INK, 3.4);
      fill(WOOD);
      box(1, -13, 8, 7, 1.5, WOOD_DARK);
    }

    function santaBody() {
      for (const side of [-1, 1]) box(side * 6 - 5, -4, 10, 5, 2, INK);
      ctx.beginPath();
      ctx.moveTo(-13.5, -4);
      ctx.quadraticCurveTo(-15, -25, 0, -26);
      ctx.quadraticCurveTo(15, -25, 13.5, -4);
      ctx.closePath();
      line(INK, 3.4);
      fill(RED);
      box(-13.5, -13, 27, 4.4, 0, INK);
      box(-3, -13.7, 6, 5.8, 1.4, YOLK);
      box(-14.5, -6.5, 29, 4.6, 2.3, WHITE);
    }

    function santaHead(mood) {
      const isGlad = mood.sinceWin < 1.2,
        isSorry = mood.sinceBreak < 0.7;
      // A beard all around, the face on top of it, and the hat above.
      dot(0, -27, 10.6, INK);
      dot(0, -27, 9, WHITE);
      oval(-0.6, -29.6, 7, 5.6, SKIN);
      eyes(-1, -29.8, 3.2, { isGlad, isSorry, isWide: mood.near });
      dot(-1, -27, 1.9, '#d98262');
      oval(-4.4, -24.8, 3.8, 1.9, BEARD_SHADE, -0.25);
      oval(2.4, -24.8, 3.8, 1.9, BEARD_SHADE, 0.25);
      if (isGlad) oval(-1, -22, 2.2, 1.9, MOUTH);
      else if (isSorry) oval(-1, -22, 1.3, 1.3, MOUTH);
      ctx.beginPath();
      ctx.moveTo(-8.5, -35);
      ctx.quadraticCurveTo(-5, -46, 5, -44);
      ctx.quadraticCurveTo(13, -42, 13.5, -33);
      ctx.quadraticCurveTo(9.5, -37.5, 8, -35);
      ctx.closePath();
      ctx.lineJoin = 'round';
      line(INK, 3.2);
      fill(RED);
      roundRect(-10.4, -37.4, 20, 5, 2.5);
      line(INK, 2.4);
      fill(WHITE);
      dot(13.6, -31.8, 3.9, INK);
      dot(13.6, -31.8, 2.7, WHITE);
    }

    // (x, y) is the top of the board, where the chimney is. Santa holds the next gift over it.
    function santa(x, y, mood) {
      const { sinceLaunch, sinceWin, sinceBreak, isRunning, left, which } = mood,
        hop = sinceWin < 1 && !isCalm() ? Math.abs(Math.sin(sinceWin * 13)) * 3 * (1 - sinceWin) : 0,
        hasGift = !isRunning && left > 0 && sinceWin > 1.1 && sinceBreak > 0.25,
        reach = isRunning ? clamp(1 - (sinceLaunch - 0.15) / 0.3, 0, 1) : hasGift ? 1 : 0,
        lift = hasGift ? 1 - easeOutBack((Math.min(sinceBreak - 0.25, sinceWin - 1.1) || 0) / 0.25) : 0;
      at(x, y, () => {
        at(66, 0, sack);
        if (hasGift) giftArt.gift(0, -17 + lift * 4, { which, worry: left === 1 ? 1 : 0, facing: 1 });
        chimney();
        at(33, -hop, () => {
          santaBody();
          santaHead(mood);
          if (sinceWin < 1.1)
            for (const side of [-1, 1]) arm([side * 11, -18], [side * 17, -20], [side * 17, -29], 5, RED, MITTEN);
          else {
            arm([11, -19], [16, -14], [12, -9], 5, RED, MITTEN);
            arm([-10, -19], [-16, -12 - reach * 3], [-13 - reach * 8, -8 - reach * 13], 5, RED, MITTEN);
          }
        });
      });
    }

    // Behind the child. It is part of the room, so its colors are deeper than those of the traps.
    function bigTree() {
      box(-3.5, -10, 7, 10, 1, WOOD_DARK);
      for (const [top, bottom, half] of [
        [-50, -8, 19],
        [-64, -30, 15],
        [-76, -48, 11]
      ]) {
        ctx.beginPath();
        ctx.moveTo(0, top);
        ctx.quadraticCurveTo(half * 0.4, (top + bottom) / 2, half, bottom);
        ctx.quadraticCurveTo(0, bottom + 5, -half, bottom);
        ctx.quadraticCurveTo(-half * 0.4, (top + bottom) / 2, 0, top);
        ctx.closePath();
        fill(MITTEN);
      }
      const lights = [YOLK, '#ff9db4', '#74b9f0', CREAM];
      for (const [i, [lightX, lightY]] of [
        [-5, -58],
        [5, -52],
        [-9, -38],
        [1, -36],
        [10, -33],
        [-13, -16],
        [13, -14]
      ].entries()) {
        ctx.globalAlpha = isCalm() ? 1 : 0.7 + 0.3 * Math.sin(clock() * 2.4 + i * 1.7);
        dot(lightX, lightY, 2.1, lights[i % lights.length]);
      }
      ctx.globalAlpha = 1;
      star(0, -78, 6);
    }

    function star(x, y, radius) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2 - Math.PI / 2,
          reach = i % 2 ? radius * 0.48 : radius;
        ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
      }
      ctx.closePath();
      ctx.lineJoin = 'round';
      line(INK, 2.4);
      fill(YOLK);
    }

    // In pyjamas with a hood and small ears, so there is no hair to draw.
    function childBody(breath) {
      for (const side of [-1, 1]) {
        roundRect(side * 4.6 - 4, -5, 8.5, 5.5, 2.6);
        line(INK, 2.8);
        fill(PYJAMAS_DARK);
      }
      ctx.beginPath();
      ctx.moveTo(-9, -4);
      ctx.quadraticCurveTo(-11, -21 + breath, 0, -22 + breath);
      ctx.quadraticCurveTo(11, -21 + breath, 9, -4);
      ctx.closePath();
      line(INK, 3);
      fill(PYJAMAS);
      for (const y of [-14, -9]) dot(1, y, 1, INK);
    }

    function childHead(y, { isGlad, isSorry, near, isWorried }) {
      const lookX = near ? 2.6 : 1.4;
      at(0, y, () => {
        for (const side of [-1, 1]) {
          dot(side * 8, -8.4, 4.6, INK);
          dot(side * 8, -8.4, 3.1, PYJAMAS_DARK);
        }
        dot(0, 0, 12, INK);
        dot(0, 0, 10.4, PYJAMAS);
        oval(0.6, 1.2, 8.2, 7.4, SKIN);
        eyes(lookX, 0.2, 3.3, { isGlad, isSorry: isSorry || isWorried, isWide: near });
        for (const side of [-1, 1]) dot(lookX + side * 5, 3.6, 1.5, BLUSH);
        if (isGlad) {
          ctx.beginPath();
          ctx.arc(lookX, 3, 3, 0, Math.PI);
          ctx.closePath();
          fill(MOUTH);
        } else if (near || isSorry) oval(lookX, 4.8, 1.4, 1.7, MOUTH);
        else curve(lookX, 4, 4.4, 2.2, 1.4);
      });
    }

    // (x, y) is where the child stands. drawCaught draws the gift that got here, if there is one. It opens by itself.
    function child(x, y, mood, drawCaught) {
      const { sinceWin, sinceBreak, near, left } = mood,
        isGlad = sinceWin < 1.6,
        isSorry = sinceBreak < 0.8,
        hop = sinceWin < 1.1 && !isCalm() ? Math.abs(Math.sin(sinceWin * 11)) * 5 * (1.1 - sinceWin) : 0,
        breath = isCalm() ? 0 : Math.sin(clock() * 2.1) * 0.5;
      at(x, y, () => {
        at(-3, 0, bigTree);
        if (drawCaught) at(19, 0, () => openGift(mood, drawCaught));
        at(-3, -hop, () => {
          childBody(breath);
          childHead(-30 + breath, { isGlad, isSorry, near, isWorried: left === 1 });
          const lift = isGlad ? 1 : near ? 0.62 : 0;
          for (const side of [-1, 1]) {
            if (isSorry && !isGlad) arm([side * 7, -17], [side * 11, -15], [side * 5.5, -20], 4, PYJAMAS, SKIN);
            else
              arm(
                [side * 7.5, -17],
                [side * (12 + lift * 2), -14],
                [side * (11 + lift * 3), -9 - lift * 15],
                4,
                PYJAMAS,
                SKIN
              );
          }
        });
      });
    }

    function openGift({ sinceWin, wins }, drawCaught) {
      const open = clamp((sinceWin - 0.55) / 0.2, 0, 1);
      if (open > 0)
        at(0, -8 - 13 * easeOutBack((sinceWin - 0.55) / 0.35), () => {
          ctx.scale(open, open);
          giftArt.toy(wins);
        });
      drawCaught({ open });
    }

    return { santa, child };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
