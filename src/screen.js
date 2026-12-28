// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// The whole screen: draw() is where every frame starts. Also the header, the buttons, and lines that show for a moment.
(function (Trap) {
  const { FLOORS, SHELF } = Trap.rules;
  const { WIDTH, BOARD_LEFT, FLOOR_HEIGHT } = Trap.layout;
  const { TAU, clamp, easeOut, easeOutBack } = Trap.math;
  const { INK, CREAM, WHITE, SHADE } = Trap.colors;

  const NOTE_TIME = 2.4, // seconds
    MIDDLE = WIDTH / 2;

  Trap.parts.screen = game => {
    const { env, view, state, modeAge, brush } = game;
    const { ctx, box, at, setFont, widthOf, text, thinText, title, titleLine } = brush;

    // What can be pressed on this frame, the one in front first: {x, y, width, height, press}.
    const hotspots = [];
    const addHotspot = (x, y, width, height, press) => hotspots.push({ x, y, width, height, press });

    // `between` is how far the clock is between two steps, 0 to 1.
    function draw(between = 0) {
      view.between = state.isStill ? 1 : between;
      hotspots.length = 0;
      const scale = view.ratio * view.scale,
        shake = state.shake * 7;
      ctx.setTransform(scale, 0, 0, scale, view.offset * view.ratio, 0);
      if (shake) ctx.translate(Math.sin(state.time * 91) * shake, Math.cos(state.time * 77) * shake);
      game.drawKitchen();
      game.drawAction();
      const isDare = state.mode === 'ready' && state.kind === 'friend', // the board stays bright, to look at first
        isCard = ['pick', 'back', 'over'].includes(state.mode);
      if (isCard) box(BOARD_LEFT - 9, view.boardTop - 9, SHELF + 18, FLOORS * FLOOR_HEIGHT + 18, 14, SHADE);
      drawHeader();
      if (state.mode === 'pick') game.drawChooser();
      else if (isCard || isDare) game.drawResult();
      else game.drawBelowBoard();
      drawNote();
      if (state.panel) {
        hotspots.length = 0;
        game.drawPanel();
      }
    }

    // The middle of the buttons is at y - 2, and so is everything beside them.
    function drawHeader() {
      const y = view.buttonsY,
        { mode, kind } = state;
      if (mode === 'ready') titleLine(env.name, 192, y - 2, 26, 226);
      else drawCount(y);
      if ((mode === 'pick' || mode === 'build') && kind !== 'daily' && kind !== 'practice') {
        headerButton(BOARD_LEFT - 2, y - 24, 82, game.send);
        text('Send it', BOARD_LEFT + 39, y - 1, 15);
      } else if (mode !== 'ready')
        text(
          kind === 'daily' ? game.dayName(state.day) : kind === 'practice' ? 'Practice' : 'Best ' + state.best,
          BOARD_LEFT + 60,
          y - 2,
          15,
          INK,
          'left'
        );
      headerButton(WIDTH - 66, y - 24, 44, () => game.openPanel('settings'));
      drawGear(WIDTH - 44, y - 2);
    }

    // The number of traps. It grows for a moment when one is added.
    function drawCount(y) {
      const traps = state.kitchen.length,
        scale = state.mode === 'placed' ? 1 + 0.35 * (1 - easeOut(modeAge() / 0.35)) : 1;
      at(MIDDLE, y - 2, () => {
        ctx.scale(scale, scale);
        title(String(traps), 0, 0, 38);
      });
      thinText(traps === 1 ? 'trap' : 'traps', MIDDLE, y + 27, 14.5);
    }

    function headerButton(x, y, width, press) {
      box(x, y, width, 44, 13, game.theme().colors.button);
      addHotspot(x, y, width, 44, press);
    }

    function drawGear(x, y) {
      const TOOTH = [
        [7.6, -0.27],
        [10.8, -0.17],
        [10.8, 0.17],
        [7.6, 0.27]
      ]; // distance from the middle, and angle
      ctx.beginPath();
      for (let i = 0; i < 8; i++)
        for (const [radius, turn] of TOOTH) {
          const angle = (i * TAU) / 8 + turn;
          ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
        }
      ctx.closePath();
      ctx.moveTo(x + 3.5, y);
      ctx.arc(x, y, 3.5, 0, TAU, true);
      ctx.lineJoin = 'round';
      ctx.fillStyle = INK;
      ctx.fill('evenodd');
    }

    function drawNote() {
      const age = state.time - state.noteSince;
      if (age >= NOTE_TIME) return;
      const shown = Math.min(easeOutBack(age / 0.25), clamp((NOTE_TIME - age) / 0.2, 0, 1)),
        y = view.shelfY(FLOORS - 1) - 40 + (1 - shown) * 20;
      setFont(15);
      const width = widthOf(state.note) + 34;
      ctx.globalAlpha = clamp(shown, 0, 1);
      box(MIDDLE - width / 2, y, width, 40, 20, INK);
      text(state.note, MIDDLE, y + 21, 15, WHITE);
      ctx.globalAlpha = 1;
    }

    function button(words, x, y, width, height, press, { isMain = false, color = CREAM } = {}) {
      box(x, y + 4, width, height, 15, isMain ? '#0b1f1e' : game.theme().colors.buttonShadow);
      box(x, y, width, height, 15, isMain ? INK : color);
      text(words, x + width / 2, y + height / 2 + 1, 17, isMain ? WHITE : INK);
      addHotspot(x, y, width, height, press);
    }

    // Hints name what the player has in hand: a finger, or a mouse and keyboard.
    const hint = rest => (state.touch ? 'Tap ' : 'Click or press Space ') + rest;
    const howToHop = () => hint('to hop. Hold to hop further.');
    const tapOrClick = () => (state.touch ? 'Tap' : 'Click');

    Object.assign(game, { hotspots, addHotspot, draw, button, hint, howToHop, tapOrClick });
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
