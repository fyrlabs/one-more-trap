// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// The rules: what an egg does in each sixtieth of a second, and what every trap does to it. No drawing here.
// Each floor is played on its own. An egg's distance is counted from the wall it lands beside, and its height from the
// shelf to its underside. A theme may send off something else, such as a gift. Here it is always an egg.
(function (Trap) {
  const TICK = 1 / 60, // seconds in one step
    FLOORS = 4,
    SLOTS = 5; // places for a trap on each floor
  const SHELF = 342, // length of a floor
    EDGE = 298, // where the shelf ends and the egg drops
    START = 22, // where an egg lands
    CEILING = 94,
    EGG_HEIGHT = 25;
  // Speeds, in units a second.
  const RUN = 158,
    BACKWARD = 170,
    ROLL = 80, // the rolling pin and the mouse
    WIND = 0.65, // part of its speed that a runner keeps in a storm
    PUSH = 170, // a party blower
    SHORT_HOP = 150, // what is left of a hop when the player lets go early
    TOAST = 450,
    SNEEZE = 330,
    BOUNCE = 170, // on a dance floor
    HELIUM = 260;
  // Times, in frames.
  const EARLY_PRESS = 7, // a press this long before landing still counts
    SHORTEST_HOLD = 4,
    SLIDE = 40,
    SNEEZE_DELAY = 24,
    PUSH_TIME = 16,
    FLOAT_TIME = 36,
    FUSE = 9;
  const TOO_MANY_THROWS = 12; // then a runner that nobody helps gives up

  // What a runner is made of. A balloon hangs in the air a little longer.
  const BODIES = {
    egg: { hop: 430, gravity: 1500 },
    balloon: { hop: 380, gravity: 1150 }
  };

  // Order matters: a trap's place in this list is part of the link format. Add new ones at the end only, and never
  // change how an old one behaves, or kitchens people already sent will change.
  const TRAPS = [
    'forks',
    'burner',
    'cleaver',
    'toaster',
    'pin',
    'butter',
    'syrup',
    'pepper',
    'grater',
    'mouse',
    'spatula', // throws a runner back once. Only in kitchens made before 'thrower'
    'lights',
    'thrower', // throws back every time
    'icicle', // drops in front of the runner and stays there
    'snowball', // grows as it rolls
    'storm', // hops fall short in it
    'train', // drives ahead. A runner can ride on its roof
    'dance', // bounces a runner across
    'helium', // carries a runner up to the ceiling
    'rocket', // flies over low, toward the runner
    'blower' // rolls out and pushes a runner back
  ];
  const KIND = Object.fromEntries(TRAPS.map((id, kind) => [id, kind]));
  // Soft traps never break an egg on their own.
  const SOFT = new Set(
    ['toaster', 'butter', 'syrup', 'pepper', 'spatula', 'thrower', 'storm', 'dance', 'helium', 'blower'].map(
      id => KIND[id]
    )
  );
  // These are somewhere else at every moment, so timing matters on a floor that has one.
  const MOVING = new Set(['pin', 'mouse', 'snowball', 'train', 'rocket'].map(id => KIND[id]));

  const slotAt = slot => 74 + 50 * slot;
  const pinAt = (middle, frames) => middle - ROLL * TICK * frames;
  const mouseAt = (middle, frames) => middle + ROLL * TICK * frames;
  const rocketAt = (middle, frames) => middle - 235 * TICK * Math.max(0, frames - FUSE);
  // How far a moving trap is from the wall now, and where any other one stands.
  function trapAt(kind, middle, frames) {
    if (kind === KIND.pin || kind === KIND.snowball) return pinAt(middle, frames);
    if (kind === KIND.mouse || kind === KIND.train) return mouseAt(middle, frames);
    return kind === KIND.rocket ? rocketAt(middle, frames) : middle;
  }
  const snowballSize = frames => Math.min(16, 7 + 8 * TICK * frames);
  const TRAIN = { half: 15, roof: 16 };

  const newEgg = (body = 'egg') => ({
    ...BODIES[body],
    distance: START,
    height: 0,
    vy: 0,
    grounded: true,
    canShorten: false, // true while letting go still makes this hop shorter
    sinceHop: 0,
    slide: 0, // frames of butter left
    sneezeIn: 0, // frames until the sneeze
    fired: 0, // one bit for each trap on this floor that works only once and has
    backward: false,
    frames: 0, // since landing on this floor
    pressLeft: 0, // frames for which the last press still counts
    stuck: false,
    riding: false, // on the roof of a train
    pushLeft: 0, // frames of being pushed back
    floatLeft: 0, // frames of helium
    throws: 0 // how often it was thrown or pushed back on this floor
  });

  const isAt = (egg, trap, kind, reach) => trap.kind === kind && Math.abs(egg.distance - slotAt(trap.slot)) < reach;
  const isIn = (egg, traps, kind, reach) => traps.some(trap => isAt(egg, trap, kind, reach));
  const inSyrup = (egg, traps) => !egg.riding && isIn(egg, traps, KIND.syrup, 21);
  // On the shelf itself, where traps on the floor can get at it.
  const isOnShelf = egg => egg.grounded && !egg.riding;
  // Can it hop now?
  const canHop = (egg, traps) => egg.grounded && !egg.pushLeft && !inSyrup(egg, traps);

  function toss(egg, speed) {
    egg.vy = speed;
    egg.grounded = false;
    egg.riding = false;
    egg.canShorten = false;
  }

  function firstTime(egg, index) {
    if ((egg.fired >> index) & 1) return false;
    egg.fired |= 1 << index;
    return true;
  }

  // What each trap does. `gap` is how far the egg is from the middle of the trap, `index` the trap's place on this floor.
  // Returning true breaks the egg. `events` collects moments worth showing, and is left out when only testing.
  const TOUCH = {
    forks: (egg, gap) => gap < 12 && egg.height < 15,
    burner: (egg, gap) => gap < 24 && egg.height < 4,
    cleaver: (egg, gap) => gap < 14 && egg.height > 40,
    grater: (egg, gap) => gap < 12 && egg.height < 37,
    pin(egg, gap, middle) {
      const at = pinAt(middle, egg.frames);
      return at > -20 && Math.abs(egg.distance - at) < 12 && egg.height < 14;
    },
    mouse(egg, gap, middle) {
      const at = mouseAt(middle, egg.frames);
      return at < SHELF - 14 && Math.abs(egg.distance - at) < 12 && egg.height < 13;
    },
    toaster(egg, gap, middle, index, events) {
      if (gap >= 12 || !isOnShelf(egg)) return;
      toss(egg, TOAST);
      events?.push({ type: 'toast', index });
    },
    butter(egg, gap, middle, index, events) {
      if (gap >= 18 || !isOnShelf(egg)) return;
      if (egg.slide < 30) events?.push({ type: 'slip', index });
      egg.slide = SLIDE;
    },
    syrup() {}, // see inSyrup: it acts before the egg moves
    pepper(egg, gap, middle, index, events) {
      if (gap >= 14 || egg.height >= 44 || !firstTime(egg, index)) return;
      egg.sneezeIn = SNEEZE_DELAY;
      events?.push({ type: 'pepper', index });
    },
    spatula(egg, gap, middle, index, events) {
      if (gap >= 12 || !isOnShelf(egg) || !firstTime(egg, index)) return;
      toss(egg, SNEEZE);
      egg.backward = true;
      events?.push({ type: 'flip', index });
    },
    lights(egg, gap, middle, index, events) {
      if (egg.distance <= middle - 6 || !firstTime(egg, index)) return;
      events?.push({ type: 'dark', index });
    },
    thrower(egg, gap, middle, index, events) {
      if (gap >= 12 || !isOnShelf(egg)) return;
      if (++egg.throws > TOO_MANY_THROWS) return true;
      toss(egg, SNEEZE);
      egg.backward = true;
      events?.push({ type: 'flip', index });
    },
    // One drops just before the runner gets there. The others keep hanging, so only a small hop fits between them.
    icicle(egg, gap, middle, index, events) {
      if (egg.distance > middle - 34 && firstTime(egg, index)) events?.push({ type: 'drop', index });
      return (gap < 11 && egg.height < 15) || (gap < 14 && egg.height > 56);
    },
    snowball(egg, gap, middle) {
      const at = pinAt(middle, egg.frames),
        size = snowballSize(egg.frames);
      return at > -20 && Math.abs(egg.distance - at) < size + 3 && egg.height < size * 1.6;
    },
    storm(egg, gap, middle, index, events) {
      if (gap < 40 && firstTime(egg, index)) events?.push({ type: 'storm', index });
    },
    // Past the end of the shelf, a runner that rode along just drops.
    train(egg, gap, middle) {
      const at = mouseAt(middle, egg.frames);
      return !egg.riding && egg.distance < EDGE && Math.abs(egg.distance - at) < TRAIN.half - 2 && egg.height < 12;
    },
    // A press just before landing still counts as a hop of the player's own.
    dance(egg, gap, middle, index, events) {
      if (gap >= 24 || !isOnShelf(egg) || egg.pressLeft > 0) return;
      toss(egg, BOUNCE);
      events?.push({ type: 'dance', index });
    },
    helium(egg, gap, middle, index, events) {
      if (gap >= 12 || !isOnShelf(egg)) return;
      toss(egg, HELIUM);
      egg.floatLeft = FLOAT_TIME;
      events?.push({ type: 'float', index });
    },
    rocket(egg, gap, middle) {
      const at = rocketAt(middle, egg.frames);
      return at > -20 && Math.abs(egg.distance - at) < 14 && egg.height > 4 && egg.height < 40;
    },
    blower(egg, gap, middle, index, events) {
      if (egg.distance < middle - 44 || egg.distance > middle + 12 || !isOnShelf(egg) || egg.pushLeft) return;
      if (++egg.throws > TOO_MANY_THROWS) return true;
      egg.pushLeft = PUSH_TIME;
      events?.push({ type: 'push', index });
    }
  };
  const touchOf = TRAPS.map(id => TOUCH[id]);

  function hopOrSneeze(egg, traps, input, events) {
    if (input.pressed) egg.pressLeft = EARLY_PRESS;
    else if (egg.pressLeft > 0) egg.pressLeft--;
    const wasStuck = egg.stuck;
    egg.stuck = egg.grounded && inSyrup(egg, traps);
    if (egg.stuck && !wasStuck)
      events?.push({ type: 'stick', index: traps.findIndex(trap => isAt(egg, trap, KIND.syrup, 21)) });
    if (egg.pressLeft > 0 && canHop(egg, traps)) {
      toss(egg, egg.hop);
      egg.canShorten = true;
      egg.sinceHop = 0;
      egg.pressLeft = 0;
      events?.push({ type: 'hop' });
    }
    // Letting go shortens a hop, but never below a small one: a tap that lands early still has to clear forks.
    if (egg.canShorten && ++egg.sinceHop > SHORTEST_HOLD && !input.held && egg.vy > SHORT_HOP) {
      egg.vy = SHORT_HOP;
      egg.canShorten = false;
    }
    if (egg.sneezeIn > 0 && --egg.sneezeIn === 0) {
      toss(egg, SNEEZE);
      events?.push({ type: 'sneeze' });
    }
  }

  function speedOf(egg, traps) {
    if (egg.backward) return -BACKWARD;
    if (egg.pushLeft > 0) return -PUSH;
    if (egg.riding) return ROLL;
    const isSlowed = !egg.grounded && isIn(egg, traps, KIND.storm, 40);
    return RUN * (egg.slide > 0 ? 1.5 : 1) * (egg.stuck ? 0.5 : 1) * (isSlowed ? WIND : 1);
  }

  function moveAlong(egg, traps) {
    egg.distance += speedOf(egg, traps) * TICK;
    if (egg.pushLeft > 0) egg.pushLeft--;
    egg.distance = Math.max(9, Math.min(SHELF - 12, egg.distance));
    if (egg.slide > 0) egg.slide--;
  }

  // Lands it on the roof of a train that it comes down on.
  function board(egg, traps, before, events) {
    if (egg.vy > 0 || before < TRAIN.roof || egg.height > TRAIN.roof) return;
    const index = traps.findIndex(
      ({ kind, slot }) =>
        kind === KIND.train && Math.abs(egg.distance - mouseAt(slotAt(slot), egg.frames)) < TRAIN.half + 3
    );
    if (index < 0 || egg.distance >= EDGE) return;
    touchDown(egg, events);
    egg.height = TRAIN.roof;
    egg.riding = true;
    events?.push({ type: 'board', index });
  }

  function fly(egg) {
    egg.vy -= egg.gravity * (egg.floatLeft > 0 ? 0.3 : 1) * TICK;
    if (egg.floatLeft > 0) egg.floatLeft--;
    egg.height += egg.vy * TICK;
    if (egg.height > CEILING - EGG_HEIGHT) {
      egg.height = CEILING - EGG_HEIGHT;
      egg.vy = Math.min(0, egg.vy);
    }
  }

  function touchDown(egg, events) {
    egg.height = 0;
    egg.vy = 0;
    egg.grounded = true;
    egg.canShorten = false;
    egg.backward = false;
    egg.floatLeft = 0;
    events?.push({ type: 'thud' });
  }

  // Moves an egg on by one step. input is {pressed, held}. Answers 'run', 'exit' or {brokenBy: the trap's place on this
  // floor}.
  function step(egg, traps, input, events) {
    egg.frames++;
    hopOrSneeze(egg, traps, input, events);
    moveAlong(egg, traps);
    if (egg.riding && egg.distance >= EDGE) toss(egg, 0); // off the end of the shelf
    if (!egg.grounded) {
      const before = egg.height;
      fly(egg);
      board(egg, traps, before, events);
    }
    if (egg.height <= 0) {
      if (egg.distance >= EDGE) return 'exit';
      if (!egg.grounded) touchDown(egg, events);
    }
    for (let index = 0; index < traps.length; index++) {
      const trap = traps[index],
        middle = slotAt(trap.slot),
        gap = Math.abs(egg.distance - middle);
      if (touchOf[trap.kind](egg, gap, middle, index, events)) return { brokenBy: index };
    }
    return 'run';
  }

  const onFloor = (kitchen, floor) => kitchen.filter(trap => trap.floor === floor);

  Trap.rules = {
    TICK,
    FLOORS,
    SLOTS,
    SHELF,
    EDGE,
    START,
    CEILING,
    TRAPS,
    KIND,
    SOFT,
    MOVING,
    slotAt,
    trapAt,
    snowballSize,
    TRAIN_ROOF: TRAIN.roof,
    newEgg,
    canHop,
    step,
    onFloor
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
