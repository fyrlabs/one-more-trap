// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// Short names for the canvas calls that drawing needs all the time.
(function (Trap) {
  const { TAU, clamp } = Trap.math;
  const { INK, WHITE } = Trap.colors;

  const CAPITALS = 0.742; // how tall a capital of Bowlby One is, for its size

  Trap.makeBrush = ctx => {
    const fill = color => {
      ctx.fillStyle = color;
      ctx.fill();
    };
    const line = (color, width) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    };
    const roundRect = (x, y, width, height, radius) => {
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, radius);
    };
    const box = (x, y, width, height, radius, color) => {
      roundRect(x, y, width, height, radius);
      fill(color);
    };
    const circle = (x, y, radius) => {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
    };
    const dot = (x, y, radius, color) => {
      circle(x, y, radius);
      fill(color);
    };
    const oval = (x, y, radiusX, radiusY, color, turn = 0) => {
      ctx.beginPath();
      ctx.ellipse(x, y, radiusX, radiusY, turn, 0, TAU);
      fill(color);
    };

    // Moves to (x, y) for the length of `draw`, and puts everything back afterwards.
    const at = (x, y, draw) => {
      ctx.save();
      ctx.translate(x, y);
      draw();
      ctx.restore();
    };

    // What more than one look needs, so that a scare or a skid reads the same in all of them.
    //
    // An eye that is wide open. shock: 0 to 1, how wide.
    const wideEye = (x, y, shock) => {
      dot(x, y, 2 + shock * 2.4, INK);
      dot(x, y, 1 + shock * 2.2, WHITE);
      dot(x + 0.5, y, 1.7 - shock * 0.5, INK);
    };
    // Behind a runner that skids, whose feet are at (x, y). They flicker with `steps`, any number that goes up.
    const speedLines = (x, y, facing, steps) => {
      for (let i = 0; i < 5; i++) {
        const length = 12 + 11 * Math.abs(Math.sin(steps * 0.45 + i * 2.1)),
          near = x - facing * (12 + (i % 2) * 5);
        ctx.beginPath();
        ctx.moveTo(near, y - 3 - i * 4.6);
        ctx.lineTo(near - facing * length, y - 3 - i * 4.6);
        ctx.lineCap = 'round';
        line(`rgba(255,255,255,${i % 2 ? 0.35 : 0.6})`, 2);
      }
    };
    // From a puddle around (0, 0) to a runner that is `ahead` of it, until they snap. tug: 0 to 1 while it tries to hop.
    const stickyStrings = (ahead, height, facing, tug, color) => {
      const SNAP = 50;
      if (ahead < -30 || ahead > SNAP || height > 14) return;
      for (let i = 0; i < 3; i++) {
        const root = clamp(ahead - 12 - i * 8, -21, 21 - i * 9),
          end = ahead - 7,
          top = height + 4 + i * 6 + tug * 5;
        ctx.beginPath();
        ctx.moveTo(root * facing, -2);
        ctx.quadraticCurveTo(((root + end) / 2) * facing, -top * 0.3, end * facing, -top);
        ctx.lineCap = 'round';
        line(color, (clamp(3.2 - (end - root) * 0.05, 1, 2.8) + tug * 0.8) * clamp((SNAP - ahead) / 12, 0.1, 1));
      }
    };

    const setFont = (size, weight = 700, font = 'Rubik') => {
      ctx.font = `${weight} ${size}px "${font}", system-ui, sans-serif`;
    };
    const widthOf = words => ctx.measureText(words).width;
    const write = (words, x, y, color, align, baseline = 'middle') => {
      ctx.textAlign = align;
      ctx.textBaseline = baseline;
      ctx.fillStyle = color;
      ctx.fillText(words, x, y);
    };
    // All text is placed by its middle.
    const text = (words, x, y, size, color = INK, align = 'center') => {
      setFont(size);
      write(words, x, y, color, align);
    };
    const thinText = (words, x, y, size) => {
      setFont(size, 500);
      write(words, x, y, INK, 'center');
    };
    // Headings are placed by the middle of their capitals. Browsers don't agree on where the middle of this lettering is.
    const title = (words, x, y, size) => {
      setFont(size, 400, 'Bowlby One');
      write(words, x, y + (size * CAPITALS) / 2, INK, 'center', 'alphabetic');
    };
    // One line, made smaller only if it would be wider than `width`.
    const thinLine = (words, x, y, size, width) => {
      setFont(size, 500);
      thinText(words, x, y, size * Math.min(1, width / widthOf(words)));
    };
    const titleLine = (words, x, y, size, width) => {
      setFont(size, 400, 'Bowlby One');
      title(words, x, y, size * Math.min(1, width / widthOf(words)));
    };
    const linesOf = (words, width, size) => {
      setFont(size, 500);
      const lines = [''];
      for (const word of words.split(' ')) {
        const longer = (lines.at(-1) + ' ' + word).trim();
        if (lines.at(-1) && widthOf(longer) > width) lines.push(word);
        else lines[lines.length - 1] = longer;
      }
      return lines;
    };
    // As many lines as it takes, starting at y.
    const paragraph = (words, x, y, width, size) =>
      linesOf(words, width, size).forEach((line, i) => thinText(line, x, y + i * (size + 1.5), size));

    return {
      ctx,
      fill,
      line,
      roundRect,
      box,
      circle,
      dot,
      oval,
      at,
      wideEye,
      speedLines,
      stickyStrings,
      setFont,
      widthOf,
      text,
      thinText,
      title,
      thinLine,
      titleLine,
      linesOf,
      paragraph
    };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
