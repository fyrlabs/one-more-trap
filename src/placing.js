// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// Adding a trap: three are offered, the player picks one, then a spot for it. Once placed, it stays.
(function (Trap) {
  const { FLOORS, SLOTS } = Trap.rules;
  const { fairness, kitchens } = Trap;

  const PLACES = FLOORS * SLOTS,
    THINKING_TIME = 6; // milliseconds in one frame

  Trap.parts.placing = game => {
    const { env, state, setMode } = game;

    function offerTraps() {
      const { kitchen, kind, day } = state;
      if (kind === 'friend' && !state.askedToSendBack && kitchen.length > state.sentTraps) {
        state.askedToSendBack = true;
        env.say('You beat your own trap. Send it back, or keep going.');
        return setMode('back');
      }
      if (kitchen.length >= PLACES) return game.finish(true);
      const random = kind === 'daily' ? kitchens.seeded(day * 64 + kitchen.length) : game.random;
      state.offered = kitchens.offer(kitchen, random);
      state.spotsFor = state.offered.map(() => []);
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

    const isWorkedOut = i => state.spotsFor[i].length === PLACES;
    const fitsNowhere = i => isWorkedOut(i) && !state.spotsFor[i].some(spot => spot.state === 'open');

    // Works out where each trap may go, a few milliseconds at a time so the page never stalls, the chosen trap first.
    // Answers true when all of it is done.
    function findSpots() {
      const start = env.now ? env.now() : 0,
        late = () => !!env.now && env.now() - start > THINKING_TIME,
        order = state.offered.map((_, i) => i).sort((a, b) => (b === state.chosen) - (a === state.chosen));
      for (const i of order)
        while (!isWorkedOut(i)) {
          const place = state.spotsFor[i].length,
            floor = Math.floor(place / SLOTS),
            slot = place % SLOTS,
            answer = fairness.spot(state.kitchen, state.offered[i], floor, slot, late);
          if (!answer) return false;
          state.spotsFor[i].push({ floor, slot, state: answer });
          if (late()) return false;
        }
      return true;
    }

    function lookForSpots() {
      if (!findSpots()) return;
      if (state.offered.every((_, i) => fitsNowhere(i))) return game.finish(true);
      if (state.mode === 'build' && fitsNowhere(state.chosen)) {
        const kind = state.offered[state.chosen];
        showOffer();
        sayNoSpot(kind);
      }
    }

    const sayNoSpot = kind => game.say(`No fair spot left for ${game.wordsFor(kind).name.toLowerCase()}`);

    function choose(i) {
      const kind = state.offered[i];
      if (kind === undefined || i === state.chosen) return;
      if (fitsNowhere(i)) return sayNoSpot(kind);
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
      state.shake = state.calm ? 0 : 0.5;
      game.learn('used', trap.kind);
      game.saveDaily();
      game.sounds.place();
      setMode('placed');
    }

    Object.assign(game, { offerTraps, showOffer, fitsNowhere, lookForSpots, choose, place });
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
