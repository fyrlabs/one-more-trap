// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// The flow of a game: starting, today's kitchen, finishing, and what is saved.
(function (Trap) {
  const { config, kitchens } = Trap;
  const { EGGS } = config;
  const { clamp } = Trap.math;

  const PLAYED_TODAY = 'You played today. A new one comes tomorrow';

  Trap.parts.flow = game => {
    const { env, state, setMode } = game;

    const now = () => (env.date ? env.date() : new Date());
    const today = () => kitchens.dayNumber(now());

    // Players can switch a holiday look off.
    function chooseLook() {
      state.season = config.lookOn(now());
      state.look = env.store.get('holiday') === '0' ? '' : state.season;
    }

    // People who know the game skip the slow part.
    function firstKitchen() {
      if (state.best >= 14) return kitchens.readyMade(8, game.random);
      if (state.best >= 9) return kitchens.readyMade(6, game.random);
      return kitchens.starter();
    }

    // Leave `sent` out for a new kitchen. `challenge` is what came with a friend's: {beat, passes}.
    function newGame(sent, challenge) {
      chooseLook();
      Object.assign(state, {
        kitchen: sent || firstKitchen(),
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
        floor: -1,
        darkFloor: -1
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
        started = saved.day === day && kitchens.decode(saved.code);
      newGame(kitchens.daily(day));
      Object.assign(state, { kind: 'daily', sentTraps: 0, day });
      if (started) {
        Object.assign(state, { kitchen: started, eggs: saved.eggs, beaten: saved.top, log: saved.log });
        if (state.eggs < 1) return finish();
        if (saved.build) return game.offerTraps();
      }
      saveDaily();
    }

    // The field names are what players already have saved, so they stay.
    function saveDaily(extra) {
      if (state.kind !== 'daily') return;
      env.store.put('daily', {
        day: state.day,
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
        { kitchen, sentTraps, challenge } = state;
      game.openPanel('');
      if (isFriends) newGame(kitchen.slice(0, sentTraps), challenge);
      else newGame();
    }

    // Links: '#today', or '#h-' and a kitchen, whether its sender beat it (b or x), and how often it was passed on.
    function openLink(hash) {
      if (hash === '#today') {
        if (!isDailyDone()) return startDaily();
        newGame();
        return say(PLAYED_TODAY);
      }
      const [link, code, result, passes] = /^#h-([a-z]+)(?:-([bx])(\d{1,2}))?$/.exec(hash || '') || [],
        kitchen = link && kitchens.decode(code);
      if (kitchen) newGame(kitchen, result ? { beat: result === 'b', passes: +passes } : null);
      else newGame();
      if (link && !kitchen) say(`That link is broken. Here is a new ${game.theme().words.place}`);
    }

    // The round in play, for a page that reloads. Today's kitchen has its own save.
    const snapshot = () => ({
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
      const kitchen = saved && kitchens.decode(saved.code);
      if (!kitchen || saved.kind === 'daily') return;
      newGame(kitchen, saved.from);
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
      chooseLook,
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
