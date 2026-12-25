// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// Short names for the canvas calls that drawing needs all the time.
(function (Trap) {
  const { TAU } = Trap.math;
  const { INK } = Trap.colors;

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
