// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// The flow of a game: starting, today's kitchen, finishing, and what is saved.
(function (Trap) {
  const { config, kitchens } = Trap;
  const { byLetter } = Trap.looks;
  const { EGGS } = config;
  const { clamp } = Trap.math;

  const PLAYED_TODAY = 'You played today. A new one comes tomorrow';

  Trap.parts.flow = game => {
    const { env, state, setMode } = game;

    const now = () => (env.date ? env.date() : new Date());
    const today = () => kitchens.dayNumber(now());

    // A game of the player's own has the look of the day, unless they switched holiday looks off. Today's kitchen has it
    // for everyone, and a friend's comes with the look it was made in.
    const wantsHoliday = () => env.store.get('holiday') !== '0';
    const lookNow = () => (wantsHoliday() ? config.lookOn(now()) : '');
    function toggleHoliday() {
      env.store.set('holiday', wantsHoliday() ? '0' : '1');
      if (state.kind === 'free' && state.mode === 'ready') newGame(); // otherwise from the next game on
    }

    // People who know the game skip the slow part.
    function firstKitchen(look) {
      if (state.best >= 14) return kitchens.readyMade(8, game.random, { look });
      if (state.best >= 9) return kitchens.readyMade(6, game.random, { look });
      return kitchens.starter(look);
    }

    // Leave `sent` out for a new kitchen. {look} comes with it, and so does {challenge} with a friend's: {beat, passes}.
    function newGame(sent, { look = lookNow(), challenge } = {}) {
      Object.assign(state, {
        season: config.lookOn(now()),
        look: look === 'kitchen' ? '' : look,
        kitchen: sent || firstKitchen(look || 'kitchen'),
        kind: sent ? 'friend' : 'free',
        sentTraps: sent ? sent.length : 0,
        challenge: challenge || null,
        beatFriend: false,
        askedToSendBack: false,
        isFull: false,
        eggs: EGGS,
        beaten: 0,
        log: [0],
        splats: [],
        bits: [],
        placed: null,
        offered: [],
        chosen: -1,
        spots: [],
        egg: null,
        killer: null,
        firedAt: {},
        clocks: [],
        floor: -1,
        darkFloor: -1,
        freeze: 0
      });
      setMode('ready');
    }

    // Today's kitchen: one carton a day, and everyone starts from the same one.
    const savedDaily = () => env.store.json('daily') || {};
    const isDailyDone = () => savedDaily().day === today() && !!savedDaily().done;

    function startDaily() {
      if (isDailyDone()) return say(PLAYED_TODAY);
      const day = today(),
        saved = savedDaily(),
        isStarted = saved.day === day,
        look = (isStarted ? saved.look : config.lookOn(kitchens.dateOf(day))) || 'kitchen',
        started = isStarted && kitchens.decode(saved.code, look);
      newGame(started || kitchens.daily(day, look), { look });
      Object.assign(state, { kind: 'daily', sentTraps: 0, day });
      if (started) {
        Object.assign(state, { eggs: saved.eggs, beaten: saved.top, log: saved.log });
        if (state.eggs < 1) return finish();
        if (saved.build) return game.goOn();
      }
      saveDaily();
    }

    // The field names are what players already have saved, so they stay.
    function saveDaily(extra) {
      if (state.kind !== 'daily') return;
      env.store.put('daily', {
        day: state.day,
        look: state.look,
        code: kitchens.encode(state.kitchen),
        eggs: state.eggs,
        top: state.beaten,
        log: state.log,
        streak: dailyStreak(),
        ...extra
      });
    }

    // Days in a row, not counting one that isn't finished.
    function dailyStreak() {
      const { day, done, streak } = savedDaily();
      return day === state.day || (done && day === state.day - 1) ? streak : 0;
    }

    function finish(isFull = false) {
      state.isFull = isFull;
      env.store.set('played', '1');
      if (state.kind === 'daily' && !savedDaily().done) saveDaily({ done: 1, streak: dailyStreak() + 1 });
      setMode('over');
      env.say(`You got through ${game.count(state.beaten, 'trap')}.`);
    }

    // Which kinds this player has met in a kitchen, and which they have placed ('used'). Kept as letters, a for the first.
    const letterOf = kind => String.fromCharCode(97 + kind);
    const knows = (list, kind) => state[list].includes(letterOf(kind));
    function learn(list, kind) {
      if (knows(list, kind)) return;
      state[list] += letterOf(kind);
      env.store.set(list, state[list]);
    }

    // A line that shows for a moment.
    function say(words) {
      state.note = words;
      state.noteSince = state.time;
      env.say(words);
    }

    // Back to the first egg. A friend's kitchen starts over as it was sent. Asks twice when there is something to lose.
    function restart() {
      if (state.beaten && state.mode !== 'over' && !state.sureToRestart) {
        state.sureToRestart = true;
        return;
      }
      const isFriends = state.kind === 'friend',
        { kitchen, sentTraps, challenge } = state,
        look = game.lookName();
      game.openPanel('');
      if (isFriends) newGame(kitchen.slice(0, sentTraps), { look, challenge });
      else newGame();
    }

    // Links: '#today', or the letter of a look, a kitchen, whether its sender beat it (b or x), and how often it was passed
    // on, such as '#c-caiamb-b2'.
    function openLink(hash) {
      if (hash === '#today') {
        if (!isDailyDone()) return startDaily();
        newGame();
        return say(PLAYED_TODAY);
      }
      const [link, letter, code, result, passes] = /^#([a-z])-([a-zA-Z]+)(?:-([bx])(\d{1,2}))?$/.exec(hash || '') || [],
        look = link && byLetter(letter),
        kitchen = look && kitchens.decode(code, look);
      if (kitchen) newGame(kitchen, { look, challenge: result && { beat: result === 'b', passes: +passes } });
      else newGame();
      if (link && !kitchen) say(`That link is broken. Here is a new ${game.theme().words.place}`);
    }

    // The round in play, for a page that reloads. Today's kitchen has its own save.
    const snapshot = () => ({
      look: game.lookName(),
      code: kitchens.encode(state.kitchen),
      kind: state.kind,
      eggs: state.eggs,
      top: state.beaten,
      friend: state.sentTraps,
      beat: state.beatFriend,
      asked: state.askedToSendBack,
      from: state.challenge,
      log: state.log
    });
    function restore(saved) {
      const kitchen = saved && kitchens.decode(saved.code, saved.look);
      if (!kitchen || saved.kind === 'daily') return;
      newGame(kitchen, { look: saved.look, challenge: saved.from });
      Object.assign(state, {
        kind: saved.kind === 'friend' ? 'friend' : 'free',
        eggs: clamp(Math.floor(saved.eggs) || 1, 1, EGGS),
        beaten: Math.floor(saved.top) || 0,
        sentTraps: Math.floor(saved.friend) || 0,
        beatFriend: !!saved.beat,
        askedToSendBack: !!saved.asked,
        log: Array.isArray(saved.log) ? saved.log : [0]
      });
    }

    Object.assign(game, {
      wantsHoliday,
      lookNow,
      toggleHoliday,
      newGame,
      startDaily,
      savedDaily,
      isDailyDone,
      saveDaily,
      finish,
      knows,
      learn,
      say,
      restart,
      openLink,
      snapshot,
      restore
    });
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
