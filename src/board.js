// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// Draws the board: the kitchen's shelves, the traps and the eggs in motion.
(function (Trap) {
  const { FLOORS, SHELF, START, CEILING, TRAPS, ruleOf, slotAt, trapAt, solidAt, isGone, onFloor } = Trap.rules;
  const { EGGS, FALL_FRAMES, TRAIL_FRAMES, HOME_JUMP } = Trap.config;
  const { BOARD_LEFT, FLOOR_HEIGHT } = Trap.layout;
  const { TAU, clamp, lerp, easeOut, swing } = Trap.math;
  const { CREAM, YOLK, DARK, INK, WHITE } = Trap.colors;

  const GAP = 44; // the hole at the end of a shelf

  Trap.parts.board = game => {
    const { view, state, modeAge, brush } = game;
    const { ctx, fill, line, roundRect, box, circle, dot, oval } = brush;

    function drawKitchen() {
      const theme = game.theme(),
        mood = moodNow();
      theme.backdrop(view, view.boardTop + FLOORS * FLOOR_HEIGHT - 26, mood);
      drawFrame(theme);
      for (let floor = 0; floor < FLOORS; floor++) {
        drawWall(floor, mood);
        if (floor < FLOORS - 1) drawGap(floor);
      }
      // The hole that runners come through.
      ctx.fillStyle = theme.colors.walls[0];
      ctx.fillRect(BOARD_LEFT + 2, view.boardTop - 9, 40, 9);
    }

    function drawFrame({ colors, onBoard }) {
      const left = BOARD_LEFT - 9,
        top = view.boardTop - 9,
        width = SHELF + 18,
        height = FLOORS * FLOOR_HEIGHT + 18;
      box(left + 7, top + 8, width, height, 14, colors.shadow);
      box(left, top, width, height, 14, colors.frame);
      onBoard(left, top, width);
    }

    const floorShape = floor => roundRect(BOARD_LEFT, view.ceilingY(floor), SHELF, CEILING, floor ? 3 : 7);

    function drawWall(floor, mood) {
      ctx.save();
      floorShape(floor);
      ctx.clip();
      game.theme().wall(floor, BOARD_LEFT, view.ceilingY(floor), SHELF, mood);
      ctx.restore();
    }

    // Where the egg drops to the next floor, with a small arrow above it.
    function drawGap(floor) {
      const left = floor % 2 ? BOARD_LEFT : BOARD_LEFT + SHELF - GAP,
        top = view.ceilingY(floor),
        middle = left + GAP / 2,
        bob = Math.sin(state.time * 4) * 1.5;
      ctx.fillStyle = game.theme().colors.walls[floor + 1];
      ctx.fillRect(left, top + CEILING, GAP, 10);
      ctx.beginPath();
      ctx.moveTo(middle - 5, top + 80 + bob);
      ctx.lineTo(middle + 5, top + 80 + bob);
      ctx.lineTo(middle, top + 87 + bob);
      ctx.closePath();
      fill('rgba(255,243,220,.9)');
    }

    function drawAction() {
      const theme = game.theme(),
        mood = moodNow(),
        isHome = ['won', 'pick', 'build', 'placed', 'back'].includes(state.mode);
      state.splats.forEach(theme.broken);
      theme.receiver(view.receiverX, view.shelfY(FLOORS - 1), mood, isHome ? drawCaught : undefined);
      if (state.mode === 'run' && !state.fallLeft && state.trail.length > 1 && !game.isCalm()) drawTrail();
      state.kitchen.forEach(drawTrap);
      if (state.mode === 'build') state.spots.forEach(drawSpot);
      if (state.darkFloor >= 0 && !['pick', 'build', 'placed'].includes(state.mode)) drawDark();
      if (state.mode === 'run' && state.fallLeft > 0) drawFallingEgg();
      else if (state.mode === 'run' || isHitting()) drawRunningEgg();
      if (state.mode === 'won' && modeAge() < HOME_JUMP) drawArrivingEgg();
      theme.sender(view.senderX, view.boardTop - 9, mood); // in front of an egg that is on its way out
      state.bits.forEach(drawBit);
      ctx.globalAlpha = 1;
    }

    // Which of the six is on its way, 0 to 5. In some themes no two look the same.
    const whichEgg = () => EGGS - state.eggs - (isHitting() ? 1 : 0);

    // An egg has just run into a trap, and has not gone to pieces yet.
    const isBroken = () => ['dead', 'last'].includes(state.mode);
    const isHitting = () => isBroken() && state.freeze > 0;

    // Frames since an egg landed on this floor. They go on after it broke there or left, so that nothing that rolls, flies or
    // falls stops in its tracks or jumps back to where it began.
    const framesOn = floor =>
      state.mode === 'run' || state.mode === 'won' || isBroken() ? state.clocks[floor] || 0 : 0;

    // What the characters react to.
    const moodNow = () => ({
      sinceLaunch: state.time - state.launchSince,
      sinceBreak: state.time - state.brokenSince,
      sinceWin: state.time - state.homeSince,
      left: state.eggs,
      which: whichEgg(),
      wins: state.beaten,
      isRunning: state.mode === 'run',
      near: state.mode === 'run' && state.floor === FLOORS - 1
    });

    function drawTrap(trap) {
      const frames = framesOn(trap.floor),
        eggIsHere = frames > 0 && trap.floor === state.floor && !state.fallLeft && state.mode !== 'won',
        // Between two steps, like the runner.
        now = frames && frames - 1 + view.between,
        along = trapAt(trap.kind, slotAt(trap.slot), now);
      if (isGone(trap.kind, along)) return;
      let x = view.alongX(trap.floor, along),
        y = view.shelfY(trap.floor),
        scale = 1;
      if (trap === state.placed && state.mode === 'placed') {
        const landing = clamp(modeAge() / 0.16, 0, 1),
          bounce = clamp((modeAge() - 0.16) / 0.2, 0, 1);
        y -= (1 - landing * landing) * 60;
        scale = landing < 1 ? 1.25 : 1 + Math.sin(bounce * Math.PI) * 0.22;
      }
      brush.at(x, y, () => {
        ctx.scale(scale, scale);
        drawTrapAt(trap.kind, {
          // Frames to touchdown, including zero on the active floor.
          incoming: state.mode === 'run' && trap.floor === state.floor + (state.fallLeft ? 1 : 0) ? state.fallLeft : null,
          now: state.time + trap.slot, // so that two of a kind don't move together
          sinceFired: state.time - (state.firedAt[game.placeOf(trap)] ?? -9),
          hasFired: game.placeOf(trap) in state.firedAt,
          sinceHit: trap === state.killer && isBroken() ? state.time - state.brokenSince : 9,
          frames,
          solid: ruleOf[trap.kind].solid && solidAt(trap.kind, trap.slot, frames),
          isRidden: eggIsHere && state.egg.grounded && onFloor(state.kitchen, trap.floor)[state.egg.ride] === trap,
          tug: eggIsHere ? swing(state.time - state.tuggedAt, 0.3) : 0,
          gap: eggIsHere ? state.egg.distance - along : -999,
          height: eggIsHere ? state.egg.height : 0,
          facing: view.facing(trap.floor),
          off: trap.floor === state.darkFloor && state.lightSince > state.time
        });
      });
      if (state.mode === 'ready' && state.challenge && trap === state.kitchen.at(-1)) drawRing(x, y);
    }

    // Draws a trap on (0, 0). See the theme's traps.js for what `pose` can hold.
    function drawTrapAt(kind, pose) {
      game.theme().traps[TRAPS[kind]]({
        now: 0,
        calm: game.isCalm(),
        incoming: null,
        waits: ruleOf[kind].waits,
        facing: 1,
        sinceFired: 9,
        hasFired: false,
        sinceHit: 9,
        frames: 0,
        solid: ruleOf[kind].solid && solidAt(kind, 0, 0),
        gap: -999,
        height: 0,
        isRidden: false,
        tug: 0,
        off: false,
        ...pose
      });
    }

    // Around the trap a friend added.
    function drawRing(x, y) {
      const part = (state.time * 0.9) % 1;
      circle(x, y - 16, 20 + part * 16);
      ctx.globalAlpha = 1 - part;
      line(YOLK, 4);
      ctx.globalAlpha = 1;
    }

    function drawSpot(spot, i) {
      if (spot.state !== 'open') return;
      const x = view.slotX(spot),
        y = view.shelfY(spot.floor),
        aimed = i === state.aim,
        glow = 0.5 + 0.5 * Math.sin(state.time * 5 - spot.floor * 0.7 - spot.slot * 0.4);
      roundRect(x - 20, y - 46, 40, 44, 11);
      fill(aimed ? 'rgba(255,184,34,.55)' : `rgba(255,243,220,${0.13 + glow * 0.13})`);
      ctx.setLineDash([5, 4]);
      line(aimed ? YOLK : CREAM, aimed ? 3 : 2);
      ctx.setLineDash([]);
      if (spot.winged) {
        // Keep the plus and the same touch target. Wings distinguish a free crossing even without color.
        for (const side of [-1, 1])
          brush.at(x, y - 24, () => {
            ctx.scale(side, 1);
            ctx.beginPath();
            ctx.moveTo(6, -3);
            ctx.lineTo(18, -9);
            ctx.quadraticCurveTo(19, -3, 14, -2);
            ctx.quadraticCurveTo(15, 3, 7, 5);
            ctx.closePath();
            line(INK, 3);
            fill(WHITE);
          });
        dot(x, y - 24, 10, INK);
      }
      box(x - 7, y - 25.5, 14, 3, 1.5, CREAM);
      box(x - 1.5, y - 31, 3, 14, 1.5, CREAM);
    }

    // The light is off: only a circle around the egg can be seen.
    function drawDark() {
      const floor = state.darkFloor,
        x = view.alongX(floor, state.egg.distance),
        y = view.shelfY(floor) - state.egg.height - 14,
        opens = (state.time - state.lightSince) / 0.3,
        radius = lerp(300, 46, easeOut((state.time - state.darkSince) / 0.25) - clamp(opens, 0, 1));
      if (opens >= 1) return;
      ctx.save();
      floorShape(floor);
      ctx.clip();
      drawDarkness(BOARD_LEFT, view.ceilingY(floor), SHELF, CEILING, x, y, radius);
      circle(x, y, radius + 3);
      line('rgba(6,35,34,.5)', 8);
      ctx.restore();
    }

    // Everything in a box but a circle.
    function drawDarkness(left, top, width, height, x, y, radius) {
      ctx.beginPath();
      ctx.rect(left, top, width, height);
      ctx.arc(x, y, radius, 0, TAU, true);
      ctx.fillStyle = DARK;
      ctx.fill('evenodd');
    }

    // Wide eyes, for a while after something scared it.
    const shockNow = () => clamp((0.6 - (state.time - state.scaredAt)) * 8, 0, 1);

    function drawFallingEgg() {
      const { floor, fallFrom, fallLeft } = state,
        part = 1 - (fallLeft - view.between) / FALL_FRAMES,
        top = fallFrom.y,
        bottom = view.shelfY(floor + 1),
        // It goes on as fast as it came over the edge, or picks up speed if it only stepped off.
        steady = clamp((fallFrom.speed * FALL_FRAMES) / 60 / (bottom - top), 0, 1);
      game
        .theme()
        .runner(
          lerp(fallFrom.x, view.alongX(floor + 1, START), easeOut(part)),
          lerp(top, bottom, lerp(part * part, part, steady)),
          {
            facing: floor < 0 ? 1 : view.facing(floor),
            airborne: true,
            vy: -300,
            worry: 0.6,
            squash: 0.12,
            lean: state.posture.lean * (1 - part),
            skids: state.posture.skids && part < 0.5,
            shock: shockNow(),
            which: whichEgg()
          }
        );
    }

    // Trace the flight that actually happened. Draw behind the traps and under any darkness.
    function drawTrail() {
      const { trail, floor, egg } = state,
        shelf = view.shelfY(floor),
        colors = game.theme().party,
        fade = egg.vy < 0 ? Math.min(1, egg.height / 12) : 1;
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1],
          b = trail[i],
          strength = 1 - (trail.length - i) / TRAIL_FRAMES;
        ctx.globalAlpha = fade * strength;
        ctx.beginPath();
        ctx.moveTo(view.alongX(floor, a.distance), shelf - a.height - 10);
        ctx.lineTo(view.alongX(floor, b.distance), shelf - b.height - 10);
        line(colors[Math.floor((egg.frames - trail.length + i) / 4) % colors.length], 1 + strength * 4);
      }
      ctx.restore();
    }

    // A pair of sweat drops hangs just behind the runner. Keep it clear of the next hazard.
    function drawEscape(x, y, age) {
      const flick = game.isCalm() ? 0 : easeOut(age / 12);
      brush.at(x, y, () => {
        ctx.scale(-view.facing(state.floor), 1);
        ctx.globalAlpha = clamp((24 - age) / 7, 0, 1);
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(13, side * 2);
          ctx.quadraticCurveTo(23 + flick * 6, side * 2, 21 + flick * 5, side * 7);
          ctx.quadraticCurveTo(19 + flick * 5, side * 11, 13, side * 2);
          line(INK, 2.5);
          fill('#89edff');
          dot(20 + flick * 5, side * 5, 1.2, WHITE);
        }
      });
    }

    function drawRunningEgg() {
      const { egg, floor } = state,
        before = state.eggBefore || egg,
        distance = lerp(before.distance, egg.distance, view.between),
        height = lerp(before.height, egg.height, view.between),
        shelf = view.shelfY(floor),
        tug = egg.stuck ? swing(state.time - state.tuggedAt, 0.3) : 0;
      ctx.globalAlpha = 0.22;
      oval(view.alongX(floor, distance), shelf + 0.5, 9 - height * 0.06, 2, '#04302d');
      ctx.globalAlpha = 1;
      const x = view.alongX(floor, distance),
        y = shelf - height,
        age = egg.frames - state.escapeFrame;
      if (!isHitting() && age < 24) drawEscape(x, y - 13, age);
      drawRunner(egg, x, y, tug, {
        facing: view.facing(floor),
        walk: state.steps,
        squash: state.squash,
        ...state.posture,
        worry: state.worry,
        shock: shockNow(),
        which: whichEgg()
      });
    }

    // How a runner looks after what the rules have done to it. Also for the cards.
    function drawRunner(egg, x, y, tug, pose) {
      const sneezing = egg.sneezeIn > 0,
        trembles = sneezing || tug > 0;
      if (egg.slide > 0) brush.speedLines(x, y, pose.facing, egg.frames);
      game.theme().runner(x + (trembles ? Math.sin(egg.frames) : 0), y - tug * 4, {
        airborne: !egg.grounded,
        vy: egg.vy,
        flushed: sneezing,
        happy: egg.ride >= 0 && egg.grounded,
        ...pose,
        worry: trembles ? 1 : pose.skids ? Math.max(0.6, pose.worry || 0) : pose.worry
      });
    }

    // From the end of the last shelf in one jump.
    function drawArrivingEgg() {
      const { catchAt, runner } = game.theme(),
        part = modeAge() / HOME_JUMP,
        shelf = view.shelfY(FLOORS - 1);
      runner(
        lerp(view.alongX(FLOORS - 1, state.egg.distance), view.receiverX + catchAt.x, part),
        shelf - catchAt.height * part - Math.sin(part * Math.PI) * 34,
        { facing: -1, airborne: true, happy: true, which: whichEgg() }
      );
    }

    // Drawn by the receiver, around (0, 0) where a runner ends up. The receiver can add to the pose.
    function drawCaught(pose) {
      if (state.mode === 'won' && modeAge() < HOME_JUMP) return;
      const settling = state.mode === 'won' ? Math.max(0, 1 - (modeAge() - HOME_JUMP) / 0.4) : 0;
      game.theme().runner(0, Math.sin(settling * 9) * settling * 3, {
        facing: 1,
        legs: false,
        happy: true,
        which: whichEgg(),
        ...pose
      });
    }

    function drawBit(bit) {
      const { bits } = game.theme();
      ctx.globalAlpha = clamp(bit.life * 3, 0, 1);
      if (bit.isPiece) bits.drawPiece(bit);
      else dot(bit.x, bit.y, bit.size, bit.color || bits.colors[bit.number % bits.colors.length]);
    }

    Object.assign(game, { drawKitchen, drawAction, drawTrapAt, drawRunner, drawDarkness });
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
