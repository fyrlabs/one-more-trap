// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// Adding a trap: up to three are offered, the player picks one, then a spot for it. Once placed, it stays.
(function (Trap) {
  const { FLOORS, SLOTS, newEgg, step, onFloor, ruleOf } = Trap.rules;
  const { LOOKS } = Trap.looks;
  const { kitchens } = Trap;

  const PLACES = FLOORS * SLOTS;
  // Milliseconds in one frame for working out the next offer, while an egg is running and at other times.
  const WHILE_RUNNING = 2,
    WHILE_WAITING = 6;
  const LONG_AGO = 9; // seconds

  // A winged spot lets the runner pass a danger without a hop. Try only the open spots, once on selection.
  // Run the whole floor, since another trap can undo a save. Never change the offer or consume a random number.
  const NO_PRESS = { pressed: false, held: false };
  function crossesAlone(kitchen, trap, body) {
    const traps = onFloor([...kitchen, trap], trap.floor);
    if (!traps.some(({ kind }) => ruleOf[kind].solid)) return false;
    const egg = newEgg(body);
    while (egg.frames < 900) {
      const result = step(egg, traps, NO_PRESS);
      if (result !== 'run') return result === 'exit';
    }
    return false;
  }

  Trap.parts.placing = game => {
    const { env, state, setMode } = game;

    // The next offer is worked out ahead, a little in every frame, so that it is there after the win and the page never
    // stalls. `nextOffer` is {code: the kitchen it is for, work, answer}.
    let nextOffer = null;
    const isFull = () => state.kitchen.length >= PLACES;

    function lookAhead() {
      const { kitchen, kind, day } = state,
        code = game.lookName() + kitchens.encode(kitchen);
      if (isFull()) return;
      if (nextOffer?.code !== code) {
        const random = kind === 'daily' ? kitchens.seeded(day * 64 + kitchen.length) : game.random;
        nextOffer = { code, work: kitchens.offer(kitchen, random, game.lookName()), answer: null };
      }
      if (nextOffer.answer) return;
      const start = env.now ? env.now() : 0,
        time = state.mode === 'run' ? WHILE_RUNNING : WHILE_WAITING,
        late = () => !!env.now && env.now() - start > time;
      nextOffer.answer = nextOffer.work(late) || null;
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
      const body = LOOKS[game.lookName()].body,
        spots = state.spotsFor[i].map(spot =>
          spot.state === 'open' && crossesAlone(state.kitchen, { ...spot, kind }, body)
            ? { ...spot, winged: true }
            : spot
        );
      Object.assign(state, { chosen: i, spots, aim: -1 });
      game.sounds.pick();
      setMode('build');
      env.say(game.wordsFor(kind).name + '. Pick a spot. ' + wingHint());
    }

    const wingHint = () => (state.spots.some(spot => spot.winged) ? 'Wings mean no hop needed on that floor' : '');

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

    Object.assign(game, { lookAhead, isOfferReady, goOn, offerTraps, showOffer, choose, wingHint, place });
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
