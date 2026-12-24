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
    HOP = 430,
    SHORT_HOP = 150, // what is left of a hop when the player lets go early
    TOAST = 450,
    SNEEZE = 330,
    GRAVITY = 1500;
  // Times, in frames.
  const EARLY_PRESS = 7, // a press this long before landing still counts
    SHORTEST_HOLD = 4,
    SLIDE = 40,
    SNEEZE_DELAY = 24;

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
    'spatula',
    'lights'
  ];
  const KIND = Object.fromEntries(TRAPS.map((id, kind) => [id, kind]));
  // Soft traps never break an egg on their own.
  const SOFT = new Set(['toaster', 'butter', 'syrup', 'pepper', 'spatula'].map(id => KIND[id]));
  // These are somewhere else at every moment, so timing matters on a floor that has one.
  const MOVING = new Set([KIND.pin, KIND.mouse]);

  const slotAt = slot => 74 + 50 * slot;
  const pinAt = (middle, frames) => middle - ROLL * TICK * frames;
  const mouseAt = (middle, frames) => middle + ROLL * TICK * frames;

  const newEgg = () => ({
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
    stuck: false
  });

  function inSyrup(egg, traps) {
    for (const trap of traps)
      if (trap.kind === KIND.syrup && Math.abs(egg.distance - slotAt(trap.slot)) < 21) return true;
    return false;
  }

  function toss(egg, speed) {
    egg.vy = speed;
    egg.grounded = false;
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
      if (gap >= 12 || !egg.grounded) return;
      toss(egg, TOAST);
      events?.push({ type: 'toast', index });
    },
    butter(egg, gap, middle, index, events) {
      if (gap >= 18 || !egg.grounded) return;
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
      if (gap >= 12 || !egg.grounded || !firstTime(egg, index)) return;
      toss(egg, SNEEZE);
      egg.backward = true;
      events?.push({ type: 'flip', index });
    },
    lights(egg, gap, middle, index, events) {
      if (egg.distance <= middle - 6 || !firstTime(egg, index)) return;
      events?.push({ type: 'dark', index });
    }
  };
  const touchOf = TRAPS.map(id => TOUCH[id]);

  function hopOrSneeze(egg, traps, input, events) {
    if (input.pressed) egg.pressLeft = EARLY_PRESS;
    else if (egg.pressLeft > 0) egg.pressLeft--;
    egg.stuck = egg.grounded && inSyrup(egg, traps);
    if (egg.grounded && egg.pressLeft > 0 && !egg.stuck) {
      toss(egg, HOP);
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

  function moveAlong(egg) {
    egg.distance += egg.backward ? -BACKWARD * TICK : RUN * (egg.slide > 0 ? 1.5 : 1) * (egg.stuck ? 0.5 : 1) * TICK;
    egg.distance = Math.max(9, Math.min(SHELF - 12, egg.distance));
    if (egg.slide > 0) egg.slide--;
  }

  function fly(egg) {
    egg.vy -= GRAVITY * TICK;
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
    events?.push({ type: 'thud' });
  }

  // Moves an egg on by one step. input is {pressed, held}. Answers 'run', 'exit' or {brokenBy: the trap's place on this
  // floor}.
  function step(egg, traps, input, events) {
    egg.frames++;
    hopOrSneeze(egg, traps, input, events);
    moveAlong(egg);
    if (!egg.grounded) fly(egg);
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
    pinAt,
    mouseAt,
    newEgg,
    inSyrup,
    step,
    onFloor
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
