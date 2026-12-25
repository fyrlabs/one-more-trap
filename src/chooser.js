// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// The "Pick a trap" panel, and the little loops in it that show what each trap does.
(function (Trap) {
  const { TRAPS, CEILING, START, RUN_A_FRAME, TIMED, ruleOf, newEgg, step, slotAt, trapAt, solidAt } = Trap.rules;
  const { LOOKS } = Trap.looks;
  const { EGGS, HIT_FRAMES } = Trap.config;
  const { WIDTH } = Trap.layout;
  const { TAU, clamp, lerp, easeOut, swing, UPRIGHT, postureOf } = Trap.math;
  const { INK, CREAM } = Trap.colors;

  const SLOT = 2, // the trap stands in the middle of the floor
    MIDDLE = slotAt(SLOT),
    SHELF_EDGE = 5,
    LONGEST = 260, // frames
    TOO_SOON = 0.3; // seconds in which a tap was still meant for the egg

  // The egg in a loop knows nothing and runs straight on. from: where it starts. hopAt and hold: some traps need a hop to
  // show what they do. throws: how often it lets itself be thrown back before that hop. shift: moves the picture to keep
  // everything in view.
  const LOOPS = {
    grater: { hopAt: -30, hold: 5 },
    mouse: { from: -46, shift: -14 },
    spatula: { shift: 16, throws: 2, hopAt: -34, hold: 5 },
    syrup: { hopAt: -4, hold: 4 },
    storm: { from: -96, hopAt: -52, hold: 6 },
    train: { from: -54, shift: -22, hopAt: -38, hold: 9 },
    helium: { shift: -20 },
    blower: { from: -92, shift: 12, throws: 2, hopAt: -52, hold: 9 }
  };
  const loopOf = kind => ({ from: -84, hopAt: Infinity, hold: 0, shift: 0, throws: 0, ...LOOPS[TRAPS[kind]] });

  // Plays the real rules on a floor with only this trap. Answers {frames, breaks}.
  function record(kind, body) {
    const { from, hopAt, hold, throws } = loopOf(kind),
      traps = [{ floor: 0, slot: SLOT, kind }],
      egg = { ...newEgg(body), distance: MIDDLE + from },
      frames = [];
    if (TIMED.has(kind)) {
      // It goes by the time since the egg landed on the floor.
      egg.frames = Math.round((egg.distance - START) / RUN_A_FRAME);
      egg.distance = START + egg.frames * RUN_A_FRAME;
    }
    let sinceHop = -1,
      firedAt = null,
      tuggedAt = -99,
      posture = UPRIGHT;
    while (frames.length < LONGEST && egg.distance < MIDDLE + 96) {
      const events = [],
        gap = egg.distance - trapAt(kind, MIDDLE, egg.frames);
      if (sinceHop < 0 && gap >= hopAt && egg.throws >= throws && egg.grounded) sinceHop = 0;
      const input = { pressed: sinceHop === 0, held: sinceHop >= 0 && sinceHop < hold },
        result = step(egg, traps, input, events);
      if (sinceHop >= 0) sinceHop++;
      if (events.some(event => event.index === 0)) firedAt = frames.length;
      if (events.some(event => event.type === 'strain')) tuggedAt = frames.length;
      posture = postureOf(egg, posture);
      frames.push({
        ...egg,
        posture,
        x: egg.distance - MIDDLE,
        firedAt,
        tuggedAt
      });
      if (result !== 'run') return { frames, breaks: true };
    }
    return { frames, breaks: false };
  }

  const recordings = {};
  const recordingOf = (kind, body) => (recordings[body + kind] ??= record(kind, body));

  Trap.parts.chooser = game => {
    const { view, state, modeAge, brush } = game;
    const { ctx, line, roundRect, box, at, text, title, paragraph } = brush;

    // One trap at work on a small piece of shelf. `count`: frames since the panel opened. These play with less motion too:
    // they are small, and they are how a player learns what a trap does.
    function drawLoop(kind, x, y, width, height, count) {
      const { frames, breaks } = recordingOf(kind, LOOKS[game.lookName()].body),
        pause = ruleOf[kind].period || (breaks ? 48 : 14), // long enough to see it go up again
        index = count % (frames.length + pause),
        isOver = index >= frames.length,
        frame = frames[Math.min(index, frames.length - 1)],
        hasFired = frame.firedAt !== null,
        sinceFired = hasFired ? (index - frame.firedAt) / 60 : 9,
        after = isOver ? index - frames.length : 0, // frames
        isHitting = isOver && breaks && after < HIT_FRAMES,
        trapFrames = frame.frames + (breaks ? Math.max(0, after - HIT_FRAMES) : after),
        trapX = trapAt(kind, MIDDLE, trapFrames) - MIDDLE,
        sinceHit = isOver && breaks ? after / 60 : 9,
        tug = isOver ? 0 : swing((index - frame.tuggedAt) / 60, 0.3),
        isDark = ruleOf[kind].says === 'dark' && hasFired && !isOver,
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
      at(trapX, 0, () =>
        game.drawTrapAt(kind, {
          now: state.time,
          sinceFired,
          hasFired,
          sinceHit,
          frames: trapFrames,
          solid: ruleOf[kind].solid && solidAt(kind, SLOT, trapFrames),
          isRidden: frame.ride >= 0,
          tug,
          gap: frame.x - trapX,
          height: frame.height,
          off: isDark
        })
      );
      if (isDark)
        game.drawDarkness(-200, -120, 400, 121, frame.x, -frame.height - 14, lerp(200, 30, easeOut(sinceFired / 0.25)));
      if (!isOver || isHitting) drawLoopEgg(kind, frame, sinceFired, tug, isHitting && { squash: -0.25, shock: 1 });
      else if (breaks)
        game.theme().broken({
          x: frame.x,
          y: 0,
          size: 10,
          seed: kind,
          which: kind % EGGS,
          since: state.time - sinceHit + HIT_FRAMES / 60
        });
      ctx.restore();
    }

    function drawLoopEgg(kind, frame, sinceFired, tug, extra) {
      game.drawRunner(frame, frame.x, -frame.height, tug, {
        facing: 1,
        walk: frame.frames - 1,
        ...frame.posture,
        which: kind % EGGS,
        spin: frame.backward ? clamp(sinceFired / 0.45, 0, 1) * TAU : 0,
        ...extra
      });
    }

    function drawChooser() {
      const ROW = 113,
        height = 59 + state.offered.length * ROW,
        y = view.height - height - 10;
      box(10, y, 370, height, 20, CREAM);
      title('Pick a trap', WIDTH / 2, y + 27, 22);
      state.offered.forEach((kind, i) => drawOffer(kind, i, y + 50 + i * ROW));
    }

    function drawOffer(kind, i, y) {
      const { name, does } = game.wordsFor(kind),
        isNew = !game.knows('used', kind); // words only for a trap that this player hasn't placed yet
      box(20, y, 350, 105, 14, game.theme().colors.card);
      if (state.aim === i) line(INK, 3);
      drawLoop(kind, 28, y + 8, 172, 89, Math.floor(modeAge() * 60));
      text(name, 285, y + (isNew ? 32 : 53), 18);
      if (isNew) paragraph(does, 285, y + 56, 146, 14.5);
      game.addHotspot(20, y, 350, 105, () => modeAge() > TOO_SOON && game.choose(i));
    }

    Object.assign(game, { drawChooser, drawLoop });
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
