// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// The card at the end: how the round went, the trap that ended it, and what to do next. Also the one that opens a friend's
// kitchen, and the one for sending it back.
(function (Trap) {
  const { WIDTH } = Trap.layout;
  const { easeOut } = Trap.math;
  const { CREAM } = Trap.colors;

  const MIDDLE = WIDTH / 2,
    TOO_SOON = 0.5, // seconds in which a tap or a key was still meant for the egg
    SLIDE_IN = 0.3; // seconds
  const LINE = 20, // heights
    PICTURE_ROW = 88,
    MAIN_BUTTON = 62,
    BUTTON = 58;

  Trap.parts.result = game => {
    const { view, state, modeAge, brush, button } = game;
    const { box, text, title, paragraph, linesOf } = brush;

    const words = () => game.theme().words;
    const isSettled = () => state.mode === 'ready' || modeAge() > TOO_SOON;
    const whenSettled = action => () => {
      if (isSettled()) action();
    };

    // {title, line, trap: the one to show, note: what it did, buttons: [name, action], the main one first}
    const cards = { ready: friendSent, over: gameOver, back: sendBack };

    function friendSent() {
      const { challenge, kitchen } = state,
        traps = game.count(kitchen.length, 'trap'),
        { goal } = words(),
        passedOn = challenge?.passes > 1 ? ` Passed on ${challenge.passes} times.` : '';
      let news = `They sent you ${traps}.`;
      if (challenge) news = challenge.beat ? `They beat these ${traps}.` : `These ${traps} beat them.`;
      return {
        title: 'A friend dares you',
        line: `${news}${passedOn} Can you ${goal[0].toLowerCase()}${goal.slice(1)}?`,
        trap: kitchen.at(-1),
        note: 'The newest trap',
        buttons: [['Play', game.launch]]
      };
    }

    function sendBack() {
      return {
        title: 'Your turn is done',
        line: `You beat your friend's ${words().place}, with your trap in it.`,
        trap: state.kitchen.at(-1),
        note: 'The trap you added',
        buttons: [
          ['Send it back', game.send],
          ['Keep going', game.goOn]
        ]
      };
    }

    function gameOver() {
      const isDaily = state.kind === 'daily',
        practice = state.kind === 'practice',
        { place, runner } = words(),
        share = [isDaily ? "Share today's result" : `Send this ${place}`, game.send],
        fresh = [state.kind === 'free' ? 'Play again' : `New ${place}`, newRound],
        // A missed friend challenge is worth another try, with the same traps and six chances.
        retry = game.canRetryChallenge(),
        again = state.kind === 'free' && !state.isFull,
        buttons = again ? [fresh, share] : [share, fresh];
      if (retry || practice) buttons.unshift([retry ? 'Retry challenge' : 'Retry practice', playAgain]);
      if (!retry && !practice) buttons.push([game.isDailyDone() ? 'Daily practice' : `Today's ${place}`, game.startDaily]);
      return {
        title: resultTitle(),
        line: resultLine(),
        trap: state.isFull ? null : state.killer,
        note: `Got the last ${runner}`,
        buttons
      };
    }

    function newRound() {
      game.newGame();
      game.launch();
    }

    function playAgain() {
      if (state.kind !== 'practice' && !game.canRetryChallenge()) return newRound();
      game.resetRound();
      game.launch();
    }

    function resultTitle() {
      if (state.isFull) return 'Full house!';
      return state.beaten ? game.count(state.beaten, 'trap') + ' beaten' : words().lost;
    }

    function resultLine() {
      const { place, runner } = words();
      if (state.kind === 'practice') return `Practice only. ${game.practiceDetail()}.`;
      if (state.isFull) return `Nothing else fits, and you have ${game.count(state.eggs, runner)} left.`;
      if (state.kind === 'daily') {
        const { day, done, streak } = game.savedDaily();
        return (day === state.day && done && streak > 1 ? `${streak} days in a row. ` : '') + `A new ${place} comes tomorrow.`;
      }
      if (state.sentTraps && !state.beatFriend) return `Your friend's ${place} still stands.`;
      return `Trap ${state.kitchen.length} was one too many.`;
    }

    function drawResult() {
      const card = cards[state.mode](),
        lines = linesOf(card.line, 326, 15.5).length,
        rows = Math.ceil((card.buttons.length - 1) / 2),
        height = 62 + lines * LINE + (card.trap ? PICTURE_ROW : 0) + MAIN_BUTTON + rows * BUTTON,
        slide = game.isCalm() ? 0 : 1 - easeOut(modeAge() / SLIDE_IN),
        top = view.height - height - 10 + slide * (height + 10);
      box(10, top, 370, height, 20, CREAM);
      title(card.title, MIDDLE, top + 31, 24);
      paragraph(card.line, MIDDLE, top + 62, 326, 15.5);
      let y = top + 62 + lines * LINE;
      if (card.trap) {
        drawTrapRow(card, y);
        y += PICTURE_ROW;
      }
      drawButtons(card.buttons, y);
      game.addHotspot(10, top, 370, height, () => {}); // a miss inside the card does nothing
    }

    function drawTrapRow({ trap, note }, y) {
      box(24, y, 342, 76, 13, game.theme().colors.card);
      game.drawLoop(trap.kind, 31, y + 7, 128, 62, Math.floor(modeAge() * 60));
      text(game.wordsFor(trap.kind).name, 260, y + 27, 17);
      paragraph(note, 260, y + 51, 190, 14.5);
    }

    function drawButtons([main, ...others], y) {
      const width = others.length > 1 ? 167 : 342,
        { card: color } = game.theme().colors;
      button(main[0], 24, y, 342, 48, whenSettled(main[1]), { isMain: true });
      others.forEach(([name, action], i) =>
        button(name, 24 + i * 175, y + MAIN_BUTTON, width, 44, whenSettled(action), { color })
      );
    }

    Object.assign(game, { drawResult, playAgain, newRound, isSettled });
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
