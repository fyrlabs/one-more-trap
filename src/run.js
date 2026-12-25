// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// One run: an egg sets off, and what happens in each sixtieth of a second until it breaks or gets home.
(function (Trap) {
  const { TICK, FLOORS, newEgg, step, missWatcher, slotAt, onFloor } = Trap.rules;
  const { EGGS, FALL_FRAMES, HIT_FRAMES, HOME_JUMP } = Trap.config;
  const { LOOKS } = Trap.looks;
  const { BOARD_LEFT } = Trap.layout;
  const { lerp, UPRIGHT, postureOf } = Trap.math;

  // Seconds between one thing and the next.
  const AFTER_BREAK = 0.62,
    AFTER_LAST_EGG = 1.15,
    AFTER_WIN = 1.25,
    AFTER_PLACING = 0.5;
  const TAP_HOLD = 4, // the shortest tap counts as held this long, in frames
    EARLY_PRESS = 7, // a press longer than this before landing is ignored
    BITS_GRAVITY = 1050,
    PUFF = 'rgba(255,243,220,.55)';
  // Modes in which the next offer is worked out.
  const LOOK_AHEAD = new Set(['run', 'dead', 'won', 'back']);
  // How an egg is squashed or stretched when something happens to it. It springs back by itself.
  const SQUASH = { drop: -0.32, thud: -0.28, launch: 0.26, strain: 0.2, hit: -0.25, stiffness: 420, damping: 22 };

  Trap.parts.run = game => {
    const { env, random, view, state, setMode, modeAge } = game;

    let isMissed; // on the floor it is on, see missWatcher

    // What it is made of depends on the look.
    const newRunner = () => newEgg(LOOKS[game.lookName()].body);

    function launch() {
      for (const trap of state.kitchen) game.learn('met', trap.kind);
      Object.assign(state, {
        egg: newRunner(),
        eggBefore: null,
        floor: -1,
        fallLeft: FALL_FRAMES,
        fallFrom: { x: BOARD_LEFT + 22, y: view.boardTop - 26 },
        sincePress: 99,
        pressed: false,
        holding: false,
        firedAt: {},
        darkFloor: -1,
        spinFrames: 0,
        squash: 0,
        squashSpeed: 0,
        posture: UPRIGHT,
        scaredAt: -9
      });
      state.launchSince = state.time;
      setMode('run');
    }

    function tick() {
      state.time += TICK;
      if (state.panel) return;
      settleEffects();
      if (state.freeze > 0) {
        if (--state.freeze === 0 && state.mode !== 'run') scatter();
        return;
      }
      const waited = modeAge();
      if (LOOK_AHEAD.has(state.mode)) game.lookAhead();
      switch (state.mode) {
        case 'run':
          return state.fallLeft > 0 ? fall() : run();
        case 'dead':
          return waited > AFTER_BREAK && launch();
        case 'last':
          return waited > AFTER_LAST_EGG && game.finish();
        case 'won':
          if (state.partyDue && waited > HOME_JUMP) throwParty();
          return waited > AFTER_WIN && game.isOfferReady() && game.offerTraps();
        case 'placed':
          return waited > AFTER_PLACING && launch();
      }
    }

    function settleEffects() {
      state.shake *= 0.86;
      if (state.shake < 0.02) state.shake = 0;
      state.squashSpeed += (-state.squash * SQUASH.stiffness - state.squashSpeed * SQUASH.damping) * TICK;
      state.squash += state.squashSpeed * TICK;
      state.bits.forEach(moveBit);
      state.bits = state.bits.filter(bit => bit.life > 0);
    }

    function moveBit(bit) {
      bit.vy += BITS_GRAVITY * TICK;
      bit.x += bit.vx * TICK;
      bit.y += bit.vy * TICK;
      bit.angle += bit.turn * TICK;
      bit.life -= TICK;
      if (bit.y > bit.ground - 2 && bit.vy > 0) {
        bit.y = bit.ground - 2;
        bit.vy *= -0.35;
        bit.vx *= 0.6;
        bit.turn *= 0.5;
      }
    }

    function fall() {
      state.sincePress++;
      if (state.pressed && state.fallLeft > EARLY_PRESS) state.pressed = false;
      if (--state.fallLeft > 0) return;
      state.floor++;
      Object.assign(state.egg, newRunner());
      isMissed = missWatcher(onFloor(state.kitchen, state.floor));
      state.squash = SQUASH.drop;
      state.posture = UPRIGHT;
      game.sounds.thud();
      puff();
    }

    function run() {
      const { egg, pressed, floor } = state,
        traps = onFloor(state.kitchen, floor),
        events = [];
      state.sincePress = pressed ? 0 : state.sincePress + 1;
      state.pressed = false;
      state.eggBefore = { distance: egg.distance, height: egg.height, vy: egg.vy };
      const held = state.holding || state.sincePress < TAP_HOLD,
        result = step(egg, traps, { pressed, held }, events);
      if (egg.grounded) state.steps++;
      state.posture = postureOf(egg, state.posture);
      if (isMissed(egg)) state.scaredAt = state.time;
      for (const event of events) show(event, traps[event.index]);
      if (!egg.grounded && egg.vy > state.eggBefore.vy) state.squash = SQUASH.launch; // something threw it up
      if (state.spinFrames && egg.backward) state.spinFrames++;
      const isNear = trap => slotAt(trap.slot) > egg.distance && slotAt(trap.slot) - egg.distance < 62;
      state.worry = lerp(state.worry, traps.some(isNear) ? 1 : 0, 0.25);
      if (result.brokenBy !== undefined) breakEgg(traps[result.brokenBy]);
      else if (result === 'exit') leaveFloor();
    }

    function show({ type }, trap) {
      game.sounds[type]();
      if (type === 'dark') {
        state.darkFloor = state.floor;
        state.darkSince = state.time;
      } else if (type === 'thud') {
        state.spinFrames = 0;
        state.squash = SQUASH.thud;
        puff();
      }
      if (type === 'flip') state.spinFrames = 1;
      if (type === 'strain') {
        state.tuggedAt = state.time;
        state.squash = SQUASH.strain;
      }
      if (trap) state.firedAt[game.placeOf(trap)] = state.time;
    }

    const eggX = () => view.alongX(state.floor, state.egg.distance);
    const eggY = () => view.shelfY(state.floor) - state.egg.height;

    function leaveFloor() {
      if (state.floor === FLOORS - 1) return getHome();
      state.fallFrom = { x: eggX(), y: eggY() };
      state.fallLeft = FALL_FRAMES;
      state.eggBefore = null;
      state.darkFloor = -1;
    }

    // First it is seen against the trap that got it, flat and wide-eyed. Then it goes to pieces, see scatter.
    function breakEgg(killer) {
      state.killer = killer;
      state.eggs--;
      state.log[state.log.length - 1]++;
      state.shake = game.isCalm() ? 0 : 1;
      state.freeze = HIT_FRAMES;
      state.brokenSince = state.time;
      state.eggBefore = null;
      state.squash = SQUASH.hit;
      state.squashSpeed = 0;
      state.scaredAt = state.time - 0.2;
      game.saveDaily();
      game.sounds.crack();
      game.buzz();
      if (state.eggs > 0) return setMode('dead');
      game.sounds.over();
      setMode('last');
    }

    function scatter() {
      const which = EGGS - state.eggs - 1,
        x = eggX(),
        ground = view.shelfY(state.floor);
      state.splats.push({ x, y: ground, size: 10 + random() * 3, since: state.time, seed: random() * 9, which });
      for (let i = 0; i < 16; i++) state.bits.push({ ...brokenBit(i, x, eggY() - 10, ground), which });
    }

    // The first ones are bigger pieces of the runner. The rest is what was inside.
    function brokenBit(i, x, y, ground) {
      const isPiece = i < 7;
      return {
        x,
        y,
        vx: (random() - 0.5) * 260,
        vy: -80 - random() * 230,
        size: isPiece ? 3 + random() * 3.5 : 1.5 + random() * 2.5,
        isPiece,
        number: i,
        angle: random() * 6,
        turn: (random() - 0.5) * 16,
        life: 0.9,
        ground
      };
    }

    function getHome() {
      state.beaten = state.kitchen.length;
      state.log.push(0);
      state.homeSince = state.time;
      if (state.sentTraps) state.beatFriend = true;
      game.saveDaily({ build: 1 });
      if (state.beaten > state.best) {
        state.best = state.beaten;
        env.store.set('best', state.best);
      }
      game.sounds.win();
      state.partyDue = !game.isCalm();
      env.say(game.count(state.beaten, 'trap') + ' beaten.');
      setMode('won');
    }

    function throwParty() {
      state.partyDue = false;
      const { party, catchAt } = game.theme();
      for (let i = 0; i < 22; i++)
        state.bits.push({
          x: view.receiverX + catchAt.x,
          y: view.shelfY(FLOORS - 1) - catchAt.height - 16,
          vx: 30 + (random() - 0.4) * 230,
          vy: -120 - random() * 220,
          size: 2.5 + random() * 2.5,
          color: party[i % party.length],
          angle: random() * 6,
          turn: 8,
          life: 1.1,
          ground: Infinity
        });
    }

    // Dust where an egg lands.
    function puff() {
      if (game.isCalm()) return;
      const ground = view.shelfY(state.floor);
      for (let i = 0; i < 5; i++)
        state.bits.push({
          x: eggX(),
          y: ground - 2,
          vx: (i - 2) * 34,
          vy: -20 - random() * 40,
          size: 2 + random() * 1.5,
          color: PUFF,
          angle: 0,
          turn: 0,
          life: 0.28,
          ground
        });
    }

    Object.assign(game, { launch, tick });
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
