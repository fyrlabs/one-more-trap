// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// What shows under the board: the eggs that are left, and messages. The card at the end of a round is in result.js.
(function (Trap) {
  const { EGGS } = Trap.config;
  const { WIDTH } = Trap.layout;

  const MIDDLE = WIDTH / 2,
    LINE_WIDTH = 346;

  Trap.parts.below = game => {
    const { env, view, state, brush, button } = game;
    const { thinText, title, titleLine, thinLine } = brush;

    const words = () => game.theme().words;
    const nameOf = trap => game.wordsFor(trap.kind).name;

    function drawBelowBoard() {
      const y = view.panelTop;
      if (state.mode === 'build') return drawPlacing(y);
      const broken = EGGS - state.eggs;
      game.theme().pack(y + 2, { total: EGGS, broken, running: state.mode === 'run' ? broken : -1 });
      if (state.mode === 'ready') drawStart(y);
      else drawRoundMessage(y);
    }

    function drawPlacing(y) {
      title(game.wordsFor(state.offered[state.chosen]).name, MIDDLE, y + 14, 24);
      thinText(`${game.tapOrClick()} a spot. Once placed, it stays`, MIDDLE, y + 41, 15);
      button('Pick another trap', 95, y + 62, 200, 46, game.showOffer);
    }

    // Before the first egg: what kind of kitchen this is, and how to start. A friend's has a card, in result.js.
    function drawStart(y) {
      title(startTitle(), MIDDLE, y + 84, 21);
      thinLine(startLine(), MIDDLE, y + 109, 16, LINE_WIDTH);
      const top = y + 126,
        offerDaily = state.kind === 'free' && env.store.get('played');
      const [left, width] = offerDaily ? [24, 167] : [95, 200];
      button('Play', left, top, width, 42, game.launch, { isMain: true });
      if (offerDaily)
        button(game.isDailyDone() ? 'Daily practice' : `Today's ${words().place}`, 199, top, 167, 42, game.startDaily);
    }

    function startTitle() {
      if (state.kind === 'daily') return `Today's ${words().place}`;
      if (state.kind === 'practice') return 'Daily practice';
      return words().goal;
    }

    function startLine() {
      const { kind } = state;
      if (kind === 'daily') return `${game.dayName(state.day)}. One ${words().pack}, same start for everyone`;
      if (kind === 'practice') return `${game.dayName(state.day)}. ${game.practiceDetail()}`;
      return game.howToHop();
    }

    // While playing: what broke the last egg, a cheer, or how to hop.
    function drawRoundMessage(y) {
      const { mode, killer, eggs, kitchen } = state;
      if (mode === 'dead' && killer && eggs > 1) {
        title(nameOf(killer), MIDDLE, y + 84, 19);
        thinText(game.wordsFor(killer.kind).tip, MIDDLE, y + 109, 15.5);
      } else if (mode === 'won') {
        titleLine(cheer(), MIDDLE, y + 86, 21, LINE_WIDTH);
        if (game.isHeldUp()) thinText('Finding fair spots for your next trap', MIDDLE, y + 111, 15.5);
      }
      else if (eggs === 1) title(`Last ${words().runner}`, MIDDLE, y + 86, 21);
      else if (kitchen.length < 5 || !env.store.get('played')) thinLine(game.howToHop(), MIDDLE, y + 84, 16, LINE_WIDTH);
    }

    function cheer() {
      const { sentTraps, beatFriend, beaten } = state;
      if (sentTraps && beatFriend && beaten === sentTraps) return `You beat your friend's ${words().place}`;
      return words().cheers[beaten % words().cheers.length];
    }

    Object.assign(game, { drawBelowBoard });
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
