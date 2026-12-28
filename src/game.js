// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// Puts the game together: the state everything shares, a few helpers, and the parts from the other files.
// Each part is a function that takes `game`, reads what it needs from it, and adds its own functions to it.
(function (Trap) {
  const { TRAPS } = Trap.rules;
  const { clamp } = Trap.math;

  // Saved values, wrapped so that a blocked or damaged store never stops the game.
  const wrapStore = store => ({
    ...store,
    json(key, unavailable = null) {
      let value;
      try {
        value = store.get(key, unavailable);
      } catch {
        return unavailable;
      }
      if (value === unavailable) return unavailable;
      try {
        return JSON.parse(value);
      } catch {
        return null;
      }
    },
    put: (key, value) => store.set(key, JSON.stringify(value))
  });

  const newState = env => ({
    // Which screen: ready, run, dead (an egg broke), last (the last one did), won, pick (a trap), build (a spot for it),
    // placed, back (a friend's kitchen, beaten) or over.
    mode: 'ready',
    modeSince: 0,
    time: 0, // seconds. Every `...Since` is a moment on this clock

    // The game in play. newGame in flow.js starts these over.
    kitchen: [],
    kind: 'free', // or 'friend', 'daily' or 'practice'
    day: 0, // the number of a daily kitchen
    practiceTop: 0, // recorded first result, or null if the board's result is unknown
    sentTraps: 0, // how many traps a friend's kitchen came with
    challenge: null, // what came with it: {beat, passes}
    beatFriend: false,
    askedToSendBack: false,
    eggs: 0,
    beaten: 0, // traps in the last kitchen an egg got through
    log: [], // eggs broken in each kitchen so far
    killer: null, // the trap that broke the last egg
    isFull: false,

    // The egg on its way.
    egg: null,
    eggBefore: null, // a step ago, to draw smoothly between two steps
    floor: 0,
    fallLeft: 0, // frames until it lands on the next floor
    fallFrom: null,
    clocks: [], // for each floor an egg has landed on, the frames since then
    isStill: false, // while a panel is open, and for a moment after that and after a hit
    holding: false, // the player's finger
    pressed: false,

    // Adding a trap.
    offered: [],
    chosen: -1,
    spotsFor: [], // for each trap on offer
    spots: [], // for the chosen one
    aim: -1, // what the arrow keys are on
    placed: null,

    // Only to look at.
    bits: [],
    splats: [],
    shake: 0,
    freeze: 0,
    squash: 0,
    squashSpeed: 0,
    steps: 0,
    worry: 0,
    firedAt: {}, // when a toaster or a spatula last did something
    darkFloor: -1,
    darkSince: 0,
    lightSince: Infinity, // and when it was light again
    tuggedAt: -9, // when the player last tried to hop out of honey
    scaredAt: -9, // when something last scared the egg
    escapeFrame: -99, // on this floor, when it just scraped past a trap
    trail: [], // recent positions on a flight caused by a trap
    posture: Trap.math.UPRIGHT, // see postureOf
    launchSince: -99, // moments the characters react to
    brokenSince: -99,
    homeSince: -99,
    partyDue: false,
    note: '',
    noteSince: -9,
    season: '', // the look the calendar asks for
    look: '', // the look that shows, or '' for the everyday kitchen. Stays the same until a new game

    // Settings, and the panel over the game: '', 'settings', 'help', 'about' or 'terms'.
    panel: '',
    panelBack: null, // see openPanel
    selected: -1,
    dragging: false,
    sureToRestart: false,
    pressedOn: '', // the screen the finger went down on
    touch: !!env.touch, // what the player used last: a finger, or a mouse or keyboard

    // Saved between visits.
    best: +env.store.get('best') || 0,
    met: env.store.get('met') || '',
    used: env.store.get('used') || '',
    muted: env.store.get('mute') === '1',
    volume: clamp(+(env.store.get('volume') ?? 1) || 0, 0, 1),
    vibration: env.store.get('buzz') !== '0'
  });

  // outside: everything the game needs from the page. {ctx, name, store, say, send} and, where there is one: {visit, buzz,
  // calm, touch, random, hash, date, now, audio}. The tests pass stand-ins.
  Trap.makeGame = outside => {
    const env = { ...outside, store: wrapStore(outside.store) },
      state = newState(env),
      brush = Trap.makeBrush(env.ctx),
      isCalm = () => !!env.calm?.(), // the device asks for less motion: no shake, no confetti, no drifting backgrounds
      time = { clock: () => state.time, isCalm };
    const themes = {};
    for (const [name, makeTheme] of Object.entries(Trap.themes)) themes[name] = makeTheme(brush, time);
    const game = {
      env,
      state,
      brush,
      view: Trap.makeView(),
      isCalm,
      random: env.random || Math.random,
      lookName: () => state.look || 'kitchen',
      theme: () => themes[game.lookName()],
      setMode(mode) {
        state.mode = mode;
        state.modeSince = state.time;
      },
      modeAge: () => state.time - state.modeSince,
      placeOf: trap => trap.floor + '-' + trap.slot,
      wordsFor: kind => game.theme().words.traps[TRAPS[kind]],
      buzz() {
        if (state.vibration && env.buzz) env.buzz(45);
      }
    };
    for (const addPart of Object.values(Trap.parts)) addPart(game);
    game.openLink(env.hash);
    return game;
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
