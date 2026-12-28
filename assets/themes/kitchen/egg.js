// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// The egg, its carton, and what is left when things go wrong.
(function (Trap) {
  const { TAU, clamp, lerp, easeOutBack } = Trap.math;
  const { INK, SHELL, FLUSHED, YOLK, WHITE } = Trap.colors;

  // clock(): the game's time in seconds.
  Trap.kitchenEgg = ({ ctx, fill, line, box, dot, oval, at, wideEye }, clock) => {
    function eggOutline() {
      ctx.beginPath();
      ctx.moveTo(0, -23);
      ctx.bezierCurveTo(6.5, -23, 10.2, -14, 10.2, -8.5);
      ctx.bezierCurveTo(10.2, -2.6, 5.6, 0.6, 0, 0.6);
      ctx.bezierCurveTo(-5.6, 0.6, -10.2, -2.6, -10.2, -8.5);
      ctx.bezierCurveTo(-10.2, -14, -6.5, -23, 0, -23);
      ctx.closePath();
    }

    function eggLegs(walk, airborne, skids) {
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
          footX = side * 2.2 + reach,
          footY = -1.2 + lift + (airborne ? 1 : 0);
        ctx.beginPath();
        ctx.moveTo(side * 2.8, -5);
        ctx.lineTo(footX, footY);
        ctx.lineTo(footX + 3, footY);
        ctx.lineCap = ctx.lineJoin = 'round';
        line(INK, 2.3);
      }
    }

    function eggMouth(worry, airborne, happy) {
      if (happy) {
        ctx.beginPath();
        ctx.arc(3.8, -7.6, 2.2, 0.15, Math.PI - 0.15);
        line(INK, 1.4);
      } else if (worry > 0.4 || airborne) oval(3.9, -6.2, 1.1 + worry * 0.6, 1.3 + worry * 0.9, INK);
      else {
        ctx.beginPath();
        ctx.moveTo(2.6, -6.5);
        ctx.lineTo(5.2, -6.5);
        line(INK, 1.3);
      }
    }

    function eggEyes(worry, blinking, shock) {
      if (shock > 0) return [0.3, 7].forEach(x => wideEye(x, -12.6, shock));
      const y = -11.5 - worry,
        height = (2.5 + worry * 0.8) * (blinking ? 0.15 : 1);
      oval(1, y, 1.7 + worry * 0.5, height, INK);
      oval(6.4, y, 1.6 + worry * 0.5, height, INK);
      if (blinking) return;
      dot(1.6, y - 1, 0.7, WHITE);
      dot(6.9, y - 1, 0.7, WHITE);
    }

    // (x, y) is the underside. facing: 1 is right. walk: steps taken so far. squash: above 0 is taller, below 0 flatter.
    // spin: how far around, in radians. worry: 0 to 1. shock: 0 to 1, after something that missed it by a hair.
    // lean: in radians, above 0 is forward. skids: on butter. flushed: about to sneeze.
    function egg(x, y, pose = {}) {
      const { facing = 1, scale = 1, squash = 0, walk = 0, worry = 0, shock = 0, vy = 0, spin = 0, lean = 0 } = pose,
        { airborne = false, happy = false, legs = true, flushed = false, skids = false } = pose;
      at(x, y, () => {
        ctx.scale(scale * facing, scale);
        if (spin) {
          ctx.translate(0, -15);
          ctx.rotate(-spin);
          ctx.translate(0, 15);
        }
        if (legs) eggLegs(walk, airborne, skids);
        ctx.translate(0, -4);
        ctx.scale(1 - squash * 0.8, 1 + squash);
        const sway = airborne ? 0 : Math.sin(walk * 0.62) * 0.05;
        ctx.rotate(clamp(vy / 2600, -0.16, 0.16) * -1 + sway + lean);
        eggOutline();
        line(INK, 3.4);
        eggOutline();
        fill(flushed ? FLUSHED : SHELL);
        ctx.save();
        eggOutline();
        ctx.clip();
        oval(-7, -1, 9, 7, 'rgba(240,170,120,.38)');
        ctx.restore();
        eggEyes(worry, worry < 0.4 && !airborne && (clock() * 0.37 + x * 0.01) % 1 > 0.965, shock);
        eggMouth(Math.max(worry, shock), airborne, happy);
      });
    }

    // A broken egg. since: when it broke. seed: any number, so that no two look the same.
    function splat({ x, y, size, since, seed }) {
      const radius = size * easeOutBack((clock() - since) / 0.22);
      at(x, y, () => {
        ctx.beginPath();
        ctx.moveTo(-radius * 1.9, 1);
        for (let i = 0; i <= 8; i++) {
          const part = i / 8;
          ctx.quadraticCurveTo(
            lerp(-1.9, 1.9, part - 0.06) * radius,
            -4 - Math.sin(seed + i * 2.3) * 1.6,
            lerp(-1.9, 1.9, part) * radius,
            -2.4 - Math.sin(part * Math.PI) * 1.8
          );
        }
        ctx.lineTo(radius * 1.9, 1);
        ctx.closePath();
        fill('rgba(255,252,244,.94)');
        ctx.beginPath();
        ctx.ellipse(0, -3, radius * 0.62, radius * 0.42, 0, Math.PI, TAU);
        ctx.closePath();
        fill(YOLK);
        oval(-radius * 0.2, -3 - radius * 0.24, radius * 0.14, radius * 0.08, WHITE);
      });
    }

    function shellBit({ x, y, size, angle }) {
      at(x, y, () => {
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(-size, 0);
        ctx.lineTo(-size * 0.3, -size);
        ctx.lineTo(size, -size * 0.3);
        ctx.lineTo(size * 0.5, size * 0.7);
        ctx.closePath();
        line(INK, 1.4);
        fill(SHELL);
      });
    }

    // The carton with the eggs that are left, in the middle of the screen. `running` is the place of the one on its way.
    function carton(y, { total, broken, running }) {
      const CUP = 41.5,
        width = 262,
        x = (390 - width) / 2,
        isLast = total - broken === 1;
      box(x + 4, y + 26, width, 32, 11, 'rgba(120,32,16,.28)');
      box(x, y + 4, width, 24, 8, '#8a6a58');
      for (let i = 0; i < total; i++) {
        const cupX = x + 27 + i * CUP;
        oval(cupX, y + 20, 14, 5, '#5d4438');
        if (i < broken) emptyShell(cupX, y);
        else if (i !== running) egg(cupX, y + 29, { legs: false, scale: 1.12, worry: isLast ? 1 : 0 });
      }
      ctx.beginPath();
      ctx.moveTo(x, y + 23);
      for (let i = 0; i < total; i++) {
        const left = x + 6.2 + i * CUP;
        ctx.lineTo(left, y + 21);
        ctx.quadraticCurveTo(left + 20.7, y + 31, left + CUP, y + 21);
      }
      ctx.lineTo(x + width, y + 23);
      ctx.lineTo(x + width - 5, y + 48);
      ctx.quadraticCurveTo(x + width - 6, y + 54, x + width - 13, y + 54);
      ctx.lineTo(x + 13, y + 54);
      ctx.quadraticCurveTo(x + 6, y + 54, x + 5, y + 48);
      ctx.closePath();
      fill('#b08f7a');
      ctx.fillStyle = 'rgba(70,40,25,.16)';
      for (let i = 1; i < total; i++) ctx.fillRect(x + 5 + i * CUP, y + 25, 3, 28);
    }

    function emptyShell(x, y) {
      ctx.beginPath();
      ctx.moveTo(x - 9, y + 20);
      for (let i = 0; i < 7; i++) ctx.lineTo(x - 9 + i * 3, y + (i % 2 ? 10 : 14));
      ctx.lineTo(x + 9, y + 20);
      ctx.closePath();
      fill('#f3e2cb');
    }

    return { egg, splat, shellBit, carton };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
