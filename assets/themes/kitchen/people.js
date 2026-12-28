// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// The hen that lays the eggs on top of the board, and the chef who waits for them at the bottom with a bowl.
// mood says how things are going: {sinceLaunch, sinceBreak, sinceWin} in seconds, {left} eggs, {near}: true while an egg is
// on the last floor, {isRunning}: true while one is on its way, {which} one it is, 0 to 5, and {wins}: how many traps were
// beaten.
(function (Trap) {
  const { INK, CREAM, YOLK, RED, WOOD, WOOD_DARK, WHITE } = Trap.colors;

  Trap.kitchenPeople = ({ ctx, fill, line, box, dot, oval, at }, clock) => {
    function curve(x, y, width, bend, color, thickness) {
      ctx.beginPath();
      ctx.moveTo(x - width / 2, y);
      ctx.quadraticCurveTo(x, y + bend, x + width / 2, y);
      ctx.lineCap = 'round';
      line(color, thickness);
    }

    function nest() {
      for (let straw = -3; straw < 4; straw++) {
        ctx.beginPath();
        ctx.moveTo(straw * 5 - 6, 0);
        ctx.lineTo(straw * 5 + 5, -8);
        line(straw % 2 ? WOOD : WOOD_DARK, 3);
      }
      box(-22, -6, 44, 7, 3.5, WOOD);
    }

    function henBody(bob) {
      ctx.beginPath();
      ctx.moveTo(-20, -20);
      ctx.quadraticCurveTo(-17, 2, 1, 1);
      ctx.quadraticCurveTo(17, 1, 15, -14);
      ctx.quadraticCurveTo(15, -36 + bob, 6, -36 + bob);
      ctx.quadraticCurveTo(-2, -36 + bob, -3, -24);
      ctx.quadraticCurveTo(-12, -16, -20, -20);
      ctx.closePath();
    }

    // (x, y) is the top of the board, where the nest is. An egg drops out below it.
    function hen(x, y, { sinceLaunch, sinceBreak, sinceWin, left }) {
      const isLaying = sinceLaunch < 0.3,
        isGlad = sinceWin < 1,
        isSorry = sinceBreak < 0.7,
        hop = isGlad ? Math.abs(Math.sin(sinceWin * 13)) * 5 * (1 - sinceWin) : 0,
        push = isLaying ? Math.sin((sinceLaunch / 0.3) * Math.PI) * 0.16 : 0,
        bob = Math.sin(clock() * 2.4) * 0.7;
      at(x, y, () => {
        ctx.scale(0.86, 0.86);
        nest();
        ctx.translate(0, -hop - 4);
        ctx.scale(1 + push * 0.6, 1 - push);
        henBody(bob);
        fill(WHITE);
        line(INK, 2.2);
        for (const [combX, combY] of [
          [2, -37],
          [6, -39],
          [10, -37]
        ])
          dot(combX, combY + bob, 2.9, RED);
        ctx.beginPath();
        ctx.moveTo(14, -29 + bob);
        ctx.lineTo(21, -26 + bob);
        ctx.lineTo(14, -23 + bob);
        ctx.closePath();
        fill(YOLK);
        oval(13.5, -20.5 + bob, 2, 3, RED);
        if (isGlad || isLaying) curve(9, -27 + bob, 4.6, -3.4, INK, 1.7);
        else if (isSorry) curve(9, -28.5 + bob, 4.6, 3.2, INK, 1.7);
        else oval(9, -28 + bob, 1.7, left === 1 ? 2.8 : 2.2, INK);
        if (left === 1 && !isGlad && !isLaying) curve(9, -32.5 + bob, 4, -1.4, INK, 1.2);
        oval(-3, -11, 8, 5.5, '#dcebe9', 0.25);
      });
    }

    const SKIN = '#e3a878',
      BOWL = '#f4c95d',
      BOWL_DARK = '#d9a93a';

    // (x, y) is where the chef stands. drawCaught draws the egg in the bowl, if there is one.
    function chef(x, y, { sinceBreak, sinceWin, near, left }, drawCaught) {
      const isGlad = sinceWin < 1.4,
        isSorry = sinceBreak < 0.8,
        hop = sinceWin < 1 ? Math.abs(Math.sin(sinceWin * 11)) * 4 * (1 - sinceWin) : 0,
        breath = Math.sin(clock() * 2.1) * 0.6,
        reach = near ? 2 + Math.sin(clock() * 9) * 0.8 : 0; // holds the bowl up for an egg that is coming
      at(x, y - hop, () => {
        ctx.save();
        ctx.translate(0, hop);
        for (const side of [-1, 1]) box(side * 6 - 5.5, -3, 11, 3.6, 1.8, INK);
        ctx.restore();
        for (const side of [-1, 1]) box(side * 6 - 3, -9, 6, 8, 1, '#3d5a6c');
        chefCoat(breath);
        chefHead(-1 + (near ? 1 : 0), -46 + breath, { isGlad, isSorry, near, isWorried: left === 1 });
        at(15, -20 - reach, () => bowl(drawCaught));
      });
    }

    function chefCoat(breath) {
      ctx.beginPath();
      ctx.moveTo(-14, -7);
      ctx.quadraticCurveTo(-17, -34 + breath, -7, -37 + breath);
      ctx.lineTo(6, -37 + breath);
      ctx.quadraticCurveTo(15, -34 + breath, 13, -7);
      ctx.closePath();
      fill(WHITE);
      line(INK, 2);
      for (const y of [-26, -19, -12]) dot(-4, y + breath, 1.2, INK);
      box(-7, -39 + breath, 13, 5, 2.4, RED);
    }

    function chefHead(x, y, { isGlad, isSorry, near, isWorried }) {
      at(x, y, () => {
        // The hat stands behind the head, and its band is in front.
        for (const [puffX, puffY, radius] of [
          [-7.5, -17, 7],
          [7.5, -17, 7],
          [0, -20.5, 8]
        ]) {
          dot(puffX, puffY, radius + 1.1, INK);
        }
        for (const [puffX, puffY, radius] of [
          [-7.5, -17, 7],
          [7.5, -17, 7],
          [0, -20.5, 8]
        ])
          dot(puffX, puffY, radius - 0.9, WHITE);
        dot(0, 0, 11, INK);
        dot(0, 0, 9.4, SKIN);
        box(-9.5, -14, 19, 9, 2, WHITE);
        ctx.strokeRect(-9.5, -13.5, 19, 8.5);
        const lookX = near ? 3.4 : 2;
        if (isGlad) for (const side of [-1, 1]) curve(lookX + side * 3.6, -0.6, 4, -3.2, INK, 1.6);
        else if (isSorry) for (const side of [-1, 1]) curve(lookX + side * 3.6, -1.6, 4, 2.4, INK, 1.6);
        else for (const side of [-1, 1]) oval(lookX + side * 3.6, -1, 1.3, near ? 2.3 : 1.9, INK);
        if (isGlad) {
          ctx.beginPath();
          ctx.arc(lookX, 3.2, 3.4, 0, Math.PI);
          ctx.closePath();
          fill('#8c2a35');
        } else if (near) oval(lookX, 4.8, 1.7, 2.1, '#8c2a35');
        else curve(lookX, isSorry || isWorried ? 5.6 : 4, 5, isSorry || isWorried ? -2.6 : 2.6, INK, 1.4);
        dot(lookX - 6.4, 3, 1.7, 'rgba(226,96,80,.45)');
        dot(lookX + 6, 3, 1.7, 'rgba(226,96,80,.45)');
      });
    }

    // Its middle is on (0, 0). The egg sits between the back and the front of it.
    function bowl(drawCaught) {
      oval(0, -8, 13.5, 3.6, INK);
      oval(0, -8, 12, 2.6, BOWL_DARK);
      if (drawCaught) at(0, 6, drawCaught);
      ctx.beginPath();
      ctx.moveTo(-13.5, -8);
      ctx.quadraticCurveTo(-12, 9, 0, 9);
      ctx.quadraticCurveTo(12, 9, 13.5, -8);
      ctx.quadraticCurveTo(0, -3.4, -13.5, -8);
      ctx.closePath();
      fill(BOWL);
      line(INK, 2);
      ctx.beginPath();
      ctx.moveTo(-9.5, -0.6);
      ctx.quadraticCurveTo(0, 3.4, 9.5, -0.6);
      line(CREAM, 2);
      // The near hand, and the sleeve behind it.
      ctx.beginPath();
      ctx.moveTo(-17, -10);
      ctx.quadraticCurveTo(-15, 0, -9, 4);
      ctx.lineCap = 'round';
      line(INK, 9);
      ctx.beginPath();
      ctx.moveTo(-17, -10);
      ctx.quadraticCurveTo(-15, 0, -9, 4);
      line(WHITE, 5.4);
      dot(-6.5, 5, 4.2, INK);
      dot(-6.5, 5, 2.9, SKIN);
    }

    return { hen, chef };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
