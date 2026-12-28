// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// Adding a trap: up to three are offered, the player picks one, then a spot for it. Once placed, it stays.
(function (Trap) {
  const { FLOORS, SLOTS } = Trap.rules;
  const { kitchens } = Trap;

  const PLACES = FLOORS * SLOTS;
  // Milliseconds in one step for working out the next offer: while an egg is running, at other times, and when the player
  // waits for nothing else. Always less than a step lasts, or a slow phone would fall further and further behind.
  const WHILE_RUNNING = 2,
    WHILE_WAITING = 6,
    WHILE_HELD_UP = 12;
  const LONG_AGO = 9; // seconds

  Trap.parts.placing = game => {
    const { env, state, setMode } = game;

    // The next offer is worked out ahead, a little in every frame, so that it is there after the win and the page never
    // stalls. `nextOffer` is {code: the kitchen it is for, work, answer}.
    let nextOffer = null;
    const isFull = () => state.kitchen.length >= PLACES;

    function lookAhead() {
      const { kitchen, kind, day } = state,
        daily = kind === 'daily' || kind === 'practice',
        code = [game.lookName(), daily ? day : '', kitchens.encode(kitchen)].join();
      if (isFull()) return;
      if (nextOffer?.code !== code) {
        const random = daily ? kitchens.seeded(day * 64 + kitchen.length) : game.random;
        nextOffer = { code, work: kitchens.offer(kitchen, random, game.lookName(), daily), answer: null };
      }
      if (nextOffer.answer && kitchens.isWhole(nextOffer.answer)) return;
      const start = env.now ? env.now() : 0,
        time = state.mode === 'run' ? WHILE_RUNNING : game.isHeldUp() ? WHILE_HELD_UP : WHILE_WAITING,
        late = () => !!env.now && env.now() - start > time;
      nextOffer.answer = nextOffer.work(late, state.chosen) || null;
    }
    const isOfferReady = () => isFull() || !!nextOffer?.answer;

    // On to the next offer without another win.
    function goOn() {
      setMode('won');
      state.modeSince -= LONG_AGO;
    }

    function offerTraps() {
      if (state.kind === 'friend' && !state.askedToSendBack && state.kitchen.length > state.sentTraps) {
        state.askedToSendBack = true;
        env.say('You beat your own trap. Send it back, or keep going.');
        return setMode('back');
      }
      if (isFull() || !nextOffer.answer.offered.length) return game.finish(true);
      Object.assign(state, nextOffer.answer);
      showOffer();
    }

    // Nothing is chosen, and no spots show, until the player picks a trap.
    function showOffer() {
      Object.assign(state, { chosen: -1, spots: [], aim: -1 });
      setMode('pick');
      const list = state.offered.map((kind, i) => {
        const { name, does } = game.wordsFor(kind);
        return `${i + 1}: ${name}. ${does}.`;
      });
      env.say('Pick a trap. ' + list.join(' '));
    }

    function choose(i) {
      const kind = state.offered[i];
      if (kind === undefined || i === state.chosen) return;
      Object.assign(state, { chosen: i, spots: state.spotsFor[i], aim: -1 });
      game.sounds.pick();
      setMode('build');
      env.say(game.wordsFor(kind).name + '. Pick a spot.');
    }

    function place(spot) {
      if (spot?.state !== 'open') return;
      const trap = { floor: spot.floor, slot: spot.slot, kind: state.offered[state.chosen] };
      state.kitchen.push(trap);
      state.placed = trap;
      state.shake = game.isCalm() ? 0 : 0.5;
      game.learn('used', trap.kind);
      game.saveDaily();
      game.sounds.place();
      setMode('placed');
    }

    Object.assign(game, { lookAhead, isOfferReady, goOn, offerTraps, showOffer, choose, place });
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
