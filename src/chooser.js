// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// The "Pick a trap" panel, and the little loops in it that show what each trap does.
(function (Trap) {
  const { TRAPS, CEILING, newEgg, step, slotAt, pinAt, mouseAt } = Trap.rules;
  const { EGGS } = Trap.config;
  const { WIDTH } = Trap.layout;
  const { TAU, clamp, lerp, easeOut } = Trap.math;
  const { INK, CREAM } = Trap.colors;

  const SLOT = 2, // the trap stands in the middle of the floor
    MIDDLE = slotAt(SLOT),
    SHELF_EDGE = 5,
    STILL_FRAME = 12, // shown when nothing should move
    TOO_SOON = 0.3; // seconds in which a tap was still meant for the egg

  // The egg in a loop knows nothing and runs straight on. from: where it starts. hopAt and hold: some traps need a hop to
  // show what they do. shift: moves the picture to keep everything in view.
  const LOOPS = {
    cleaver: { hopAt: -45, hold: 30 },
    grater: { hopAt: -30, hold: 5 },
    mouse: { from: -46, shift: -14 },
    spatula: { shift: 16 }
  };
  const loopOf = kind => ({ from: -84, hopAt: Infinity, hold: 0, shift: 0, ...LOOPS[TRAPS[kind]] });

  // Plays the real rules on a floor with only this trap. Answers {frames, breaks}.
  function record(kind) {
    const { from, hopAt, hold } = loopOf(kind),
      traps = [{ floor: 0, slot: SLOT, kind }],
      egg = { ...newEgg(), distance: MIDDLE + from },
      frames = [];
    let sinceHop = -1,
      firedAt = null;
    while (frames.length < 240 && egg.distance < MIDDLE + 96) {
      const events = [];
      if (sinceHop < 0 && egg.distance - MIDDLE >= hopAt) sinceHop = 0;
      const input = { pressed: sinceHop === 0, held: sinceHop >= 0 && sinceHop < hold },
        result = step(egg, traps, input, events);
      if (sinceHop >= 0) sinceHop++;
      if (events.some(event => event.index === 0)) firedAt = frames.length;
      frames.push({ ...egg, x: egg.distance - MIDDLE, firedAt });
      if (result !== 'run') return { frames, breaks: true };
    }
    return { frames, breaks: false };
  }
  const recordings = [];
  const recordingOf = kind => (recordings[kind] ??= record(kind));

  Trap.parts.chooser = game => {
    const { view, state, modeAge, brush } = game;
    const { ctx, line, roundRect, box, at, text, title, paragraph } = brush;

    // One trap at work on a small piece of shelf. `count`: frames since the panel opened, or -1 for a still picture.
    function drawLoop(kind, x, y, width, height, count) {
      const { frames, breaks } = recordingOf(kind),
        pause = breaks ? 48 : 14,
        index = count < 0 ? STILL_FRAME : count % (frames.length + pause),
        isOver = index >= frames.length,
        frame = frames[Math.min(index, frames.length - 1)],
        sinceFired = frame.firedAt === null ? 9 : (index - frame.firedAt) / 60,
        isDark = TRAPS[kind] === 'lights' && frame.firedAt !== null && !isOver,
        scale = (height - SHELF_EDGE) / CEILING;
      ctx.save();
      roundRect(x, y, width, height, 9);
      ctx.clip();
      ctx.fillStyle = game.theme().colors.walls[1];
      ctx.fillRect(x, y, width, height);
      ctx.fillStyle = game.theme().colors.frame;
      ctx.fillRect(x, y + height - SHELF_EDGE, width, SHELF_EDGE);
      ctx.translate(x + width / 2 + loopOf(kind).shift * scale, y + height - SHELF_EDGE);
      ctx.scale(scale, scale);
      at(movedBy(kind, frame.frames), 0, () =>
        game.drawTrapAt(kind, { now: state.time, sinceFired, frames: count < 0 ? 0 : frame.frames, off: isDark })
      );
      if (isDark)
        game.drawDarkness(-200, -120, 400, 121, frame.x, -frame.height - 14, lerp(200, 30, easeOut(sinceFired / 0.25)));
      if (!isOver) drawLoopEgg(kind, frame, index, sinceFired);
      else if (breaks)
        game.theme().broken({
          x: frame.x,
          y: 0,
          size: 10,
          seed: kind,
          which: kind % EGGS,
          since: state.time - (index - frames.length) / 60
        });
      ctx.restore();
    }

    function movedBy(kind, frames) {
      if (TRAPS[kind] === 'pin') return pinAt(0, frames);
      return TRAPS[kind] === 'mouse' ? mouseAt(0, frames) : 0;
    }

    function drawLoopEgg(kind, frame, index, sinceFired) {
      const sneezing = frame.sneezeIn > 0;
      game.theme().runner(frame.x + (sneezing ? Math.sin(index) : 0), -frame.height, {
        airborne: !frame.grounded,
        vy: frame.vy,
        walk: frame.frames - 1,
        worry: sneezing ? 1 : 0,
        flushed: sneezing,
        which: kind % EGGS,
        spin: frame.backward ? clamp(sinceFired / 0.45, 0, 1) * TAU : 0
      });
    }

    function drawChooser() {
      const HEIGHT = 398,
        y = view.height - HEIGHT - 10;
      box(10, y, 370, HEIGHT, 20, CREAM);
      title('Pick a trap', WIDTH / 2, y + 27, 22);
      state.offered.forEach((kind, i) => drawOffer(kind, i, y + 50 + i * 113));
    }

    function drawOffer(kind, i, y) {
      const { name, does } = game.wordsFor(kind),
        fitsNowhere = game.fitsNowhere(i),
        isStill = fitsNowhere || state.calm;
      box(20, y, 350, 105, 14, game.theme().colors.card);
      if (state.aim === i) line(INK, 3);
      ctx.globalAlpha = fitsNowhere ? 0.4 : 1;
      drawLoop(kind, 28, y + 8, 172, 89, isStill ? -1 : Math.floor(modeAge() * 60));
      ctx.globalAlpha = 1;
      // Words only for a trap this player hasn't placed yet, or when the pictures stand still.
      const isNew = !game.knows('used', kind);
      let words = isNew || state.calm ? does : '';
      if (fitsNowhere) words = 'No fair spot left';
      text(name, 285, y + (words ? 32 : 53), 18);
      if (words) paragraph(words, 285, y + 56, 146, 14.5);
      game.addHotspot(20, y, 350, 105, () => modeAge() > TOO_SOON && game.choose(i));
    }

    Object.assign(game, { drawChooser, drawLoop });
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
