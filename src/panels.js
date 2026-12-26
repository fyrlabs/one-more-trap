// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// The panels that open over the game: how to play, about and terms. Settings has its own file.
(function (Trap) {
  const { ruleOf, solidAt } = Trap.rules;
  const { LOOKS } = Trap.looks;
  const { WIDTH } = Trap.layout;
  const { INK, CREAM, SHADE } = Trap.colors;

  const MIDDLE = WIDTH / 2,
    PAUSE_AFTER = 40; // frames before the egg moves on

  // Keep these words true to what the code does.
  const ABOUT = [
    ['The game', ({ goal, place }) => `${goal}, then add a trap and do it again. A whole ${place} fits in a link.`],
    ['Privacy', 'No account, ads or cookies. We count visits, not who you are. Your scores stay on this device.'],
    ['Sharing', ({ place }) => `A link you send holds the ${place} and whether you beat it. Nothing about you.`],
    ['Join in', 'Check the code, or suggest a design, an idea or a new trap.']
  ];
  // For fun. Nobody is asked to accept them.
  const TERMS = [
    "Have fun. That's the main one.",
    'Things will break. They knew the risks.',
    "You added that trap, so you can't blame us.",
    '"Just one more" is never just one more.',
    "It's free and comes as it is."
  ];

  Trap.parts.panels = game => {
    const { env, view, state, brush } = game;
    const { ctx, line, roundRect, box, at, setFont, widthOf, text, thinText, title, thinLine, paragraph } = brush;

    // Opening a panel pauses the round. Closing it gives the player a moment before the egg moves on.
    // back: the panel to go back to and the row that was selected there, {from, selected}.
    function openPanel(name, back = null) {
      if (!name && state.mode === 'run') state.freeze = PAUSE_AFTER;
      Object.assign(state, {
        panel: name,
        panelBack: back,
        selected: -1,
        sureToRestart: false,
        dragging: false,
        holding: false,
        pressed: false
      });
      game.sounds.pick();
      if (name) env.say(spoken[name]());
    }
    const closePanel = () => openPanel('');

    // One step back: to the panel this one was opened from, or to the game.
    function goBack() {
      const { from = '', selected = -1 } = state.panelBack || {};
      openPanel(from);
      state.selected = selected;
    }

    const words = () => game.theme().words;
    const about = () => ABOUT.map(([heading, text]) => [heading, typeof text === 'function' ? text(words()) : text]);

    const spoken = {
      settings: () => game.settingsAloud(),
      help: () => `How to play. ${game.howToHop()} ${words().goal}. After every win, you add one more trap.`,
      about: () =>
        about()
          .map(lines => lines.join('. '))
          .join(' '),
      terms: () => 'Terms and conditions. ' + TERMS.join(' ')
    };
    const drawings = { settings: () => game.drawSettings(), help: drawHelp, about: drawAbout, terms: drawTerms };
    const drawPanel = () => drawings[state.panel]();

    // Darkens the game and draws an empty panel in the middle. Answers its top.
    function drawEmptyPanel(x, width, height) {
      const y = (view.height - height) / 2;
      ctx.fillStyle = SHADE;
      ctx.fillRect(view.left, 0, view.width, view.height);
      box(x, y, width, height, 20, CREAM);
      return y;
    }

    function drawCross(x, y) {
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 6, y - 6);
      ctx.lineTo(x + 6, y + 6);
      ctx.moveTo(x + 6, y - 6);
      ctx.lineTo(x - 6, y + 6);
      line(INK, 3);
    }

    function drawBackArrow(x, y) {
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 8, y);
      ctx.lineTo(x - 7, y);
      ctx.moveTo(x - 1, y - 6.5);
      ctx.lineTo(x - 7.5, y);
      ctx.lineTo(x - 1, y + 6.5);
      line(INK, 3);
    }

    // The cross, the arrow back if there is something to go back to, and what a tap does everywhere else. Comes last, so
    // that whatever is on the panel gets a tap first.
    function addPanelButtons(x, y, width, height) {
      const TOUCH = 60, // 44 points on the smallest phones
        MIDDLE_OF_BUTTON = 29;
      drawCross(x + width - MIDDLE_OF_BUTTON, y + MIDDLE_OF_BUTTON);
      game.addHotspot(x + width - TOUCH, y - 4, TOUCH, TOUCH, closePanel);
      if (state.panelBack) {
        drawBackArrow(x + MIDDLE_OF_BUTTON, y + MIDDLE_OF_BUTTON);
        game.addHotspot(x, y - 4, TOUCH, TOUCH, goBack);
      }
      game.addHotspot(x, y, width, height, () => {}); // a miss inside the panel does nothing
      game.addHotspot(view.left, 0, view.width, view.height, goBack);
    }

    // How to play, with every trap this player has met.
    function drawHelp() {
      const { kinds } = LOOKS[game.lookName()],
        ROW = 66,
        height = 192 + Math.ceil(kinds.length / 2) * ROW,
        y = drawEmptyPanel(10, 370, height),
        met = kinds.filter(kind => game.knows('met', kind)).length;
      title('How to play', MIDDLE, y + 30, 22);
      [
        game.howToHop(),
        `${words().goal}. You have six ${words().runner}s.`,
        'After every win, you add one more trap.',
        `Then send your ${words().place} to a friend.`
      ].forEach((words, i) => thinLine(words, MIDDLE, y + 62 + i * 22, 15, 346));
      text(`Traps you've met: ${met} of ${kinds.length}`, MIDDLE, y + 160, 16);
      kinds.forEach((kind, i) => drawTrapCard(kind, 20 + (i % 2) * 178, y + 178 + Math.floor(i / 2) * ROW));
      addPanelButtons(10, y, 370, height);
    }

    function drawTrapCard(kind, x, y) {
      const { name, does } = game.wordsFor(kind),
        { colors } = game.theme(),
        hasMet = game.knows('met', kind);
      box(x, y, 172, 60, 11, hasMet ? colors.card : colors.faintCard);
      if (!hasMet) {
        ctx.globalAlpha = 0.35;
        box(x + 6, y + 6, 48, 48, 7, colors.walls[0]);
        ctx.globalAlpha = 1;
        text('?', x + 30, y + 31, 22, CREAM);
        thinText('Not met yet', x + 113, y + 31, 13.5);
        return;
      }
      drawTrapPicture(kind, x + 6, y + 6);
      text(name, x + 113, y + 15, 14);
      paragraph(does, x + 113, y + 32, 108, 12.5);
    }

    function drawTrapPicture(kind, x, y) {
      const hangs = ruleOf[kind].overhead || (ruleOf[kind].solid && solidAt(kind, 0, 0).bottom > 40),
        isTall = ruleOf[kind].says === 'dark';
      ctx.save();
      roundRect(x, y, 48, 48, 7);
      ctx.clip();
      ctx.fillStyle = game.theme().colors.walls[1];
      ctx.fillRect(x, y, 48, 48);
      at(x + 24, y + (hangs ? 90 : 44), () => {
        if (isTall) ctx.scale(0.8, 0.8);
        game.drawTrapAt(kind, { now: state.time });
      });
      ctx.restore();
    }

    function drawAbout() {
      const ROW = 101,
        height = 68 + ABOUT.length * ROW,
        y = drawEmptyPanel(35, 320, height);
      title('About', MIDDLE, y + 30, 22);
      about().forEach(([heading, words], i) => {
        const top = y + 60 + i * ROW;
        box(47, top, 296, 93, 13, game.theme().colors.card);
        text(heading, MIDDLE, top + 19, 16.5);
        paragraph(words, MIDDLE, top + 42, 268, 14.5);
      });
      addPanelButtons(35, y, 320, height);
    }

    function drawTerms() {
      const ROW = 66,
        height = 72 + TERMS.length * ROW,
        y = drawEmptyPanel(35, 320, height);
      title('Terms and conditions', MIDDLE, y + 30, 16.5);
      TERMS.forEach((words, i) => {
        const top = y + 62 + i * ROW;
        box(47, top, 296, 58, 13, game.theme().colors.card);
        title(String(i + 1), 72, top + 30, 22);
        setFont(15.5, 500);
        const oneLine = widthOf(words) <= 230;
        paragraph(words, 214, top + (oneLine ? 30 : 21), 230, 15.5);
      });
      addPanelButtons(35, y, 320, height);
    }

    Object.assign(game, { openPanel, closePanel, goBack, drawPanel, drawEmptyPanel, addPanelButtons });
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
