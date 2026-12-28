// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// The rules: what an egg does in each sixtieth of a second, and what every trap does to it. No drawing here.
//
// A trap knows nothing of other traps. Its entry below says where it is, what of it is solid, and what it does to an egg
// that comes near. The egg carries what that did to it: its height, its speed, when it arrives. So the next trap meets it
// differently, and that is all there is to a combination. Nobody has to think of it first.
//
// Each floor is played on its own. An egg's distance is counted from the wall it lands beside, and its height from the
// shelf to its underside. A theme may send off something else, such as a gift. Here it is always an egg.
(function (Trap) {
  // The numbers. Change one, here or in a trap's entry below, then run `node tools/tune.js` to see what moved.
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
    SHORT_HOP = 150, // what is left of a hop when the player lets go early
    SNEEZE = 330;
  // Times, in frames.
  const EARLY_PRESS = 7, // a press this long before landing still counts
    SHORTEST_HOLD = 4,
    SLIDE = 40,
    SNEEZE_DELAY = 24,
    FLOAT_TIME = 36;
  const TOO_MANY_THROWS = 12, // then a runner that nobody helps gives up
    NEAR_MISS = 3, // units between an egg and a trap that scare it
    NEAR_THUD = 40; // and to where something comes down beside it

  // What a runner is made of. A balloon hangs in the air a little longer.
  const BODIES = {
    egg: { hop: 430, gravity: 1500 },
    balloon: { hop: 380, gravity: 1150 }
  };

  // What comes down from the ceiling goes by a clock that starts when an egg lands on the floor, and is set so that one
  // that only walks gets there while it is down. An egg that was held up, sped up or thrown back on the way comes at
  // another moment, and may find it up. In frames, from when a walker gets there:
  const FALL = { half: 9.5, starts: -7, lands: -3, lifts: 4, clears: 8, isUp: 50, period: 76 };

  const slotAt = slot => 74 + 50 * slot;

  const newEgg = (body = 'egg') => ({
    ...BODIES[body],
    distance: START,
    height: 0,
    vy: 0,
    grounded: true,
    canShorten: false, // true while letting go still makes this hop shorter
    sinceHop: 0,
    slide: 0, // frames of butter left, which only count on the shelf
    sneezeIn: 0, // frames until the sneeze
    fired: 0, // one bit for each trap on this floor that works only once and has
    backward: false,
    frames: 0, // since landing on this floor
    pressLeft: 0, // frames for which the last press still counts
    stuck: false, // it can't hop
    slowed: false,
    ride: -1, // the place on this floor of the trap it rides on, until it is back on the shelf
    floatLeft: 0, // frames of helium
    throws: 0 // how often it was thrown back on this floor
  });

  function toss(egg, speed) {
    egg.vy = speed;
    egg.grounded = false;
    egg.canShorten = false;
  }

  // Back to where it came from, until it lands.
  function throwBack(egg, speed) {
    toss(egg, speed);
    egg.backward = true;
    egg.slide = 0;
    egg.throws++;
  }

  // Where an egg has to be for a trap to notice it.
  const onShelf = egg => egg.grounded && egg.ride < 0,
    inAir = egg => !egg.grounded,
    anywhere = () => true;

  const between = (now, from, to) => Math.max(0, Math.min(1, (now - from) / (to - from)));

  // `now` on that clock. It hangs still until its first fall.
  function fallClock(middle, frames) {
    const { starts, isUp, period } = FALL,
      first = ((middle - START) / (RUN * TICK) + starts + period) % period;
    return frames < first ? isUp : ((frames - first) % period) + starts;
  }
  const fallen = (now, from) => from * (1 - between(now, FALL.starts, FALL.lands) ** 2);

  // On a string: the first tug lifts it just over a walker's head, then it goes up slowly, in jerks.
  function reeled(middle, frames) {
    const TALL = 22,
      CLEAR = 28,
      TUGS = 5,
      up = CEILING - TALL,
      now = fallClock(middle, frames),
      part = between(now, FALL.clears, FALL.isUp) * TUGS,
      tug = Math.min(TUGS - 1, Math.floor(part)),
      pulled = (tug + 1 - (1 - Math.min(1, (part - tug) / 0.6)) ** 2) / TUGS;
    let bottom = CLEAR * between(now, FALL.lifts, FALL.clears);
    if (now < FALL.lands) bottom = fallen(now, up);
    else if (now >= FALL.clears) bottom = CLEAR + (up - CLEAR) * pulled;
    return { half: FALL.half, bottom, top: bottom + TALL, since: now - FALL.lands };
  }

  // Breaks into a heap that melts, and a new one grows.
  function regrown(middle, frames) {
    const TALL = 30,
      HEAP = 14,
      now = fallClock(middle, frames),
      since = now - FALL.lands;
    if (now < FALL.lands) {
      const bottom = fallen(now, CEILING - TALL);
      return { half: FALL.half, bottom, top: bottom + TALL, since };
    }
    if (now < FALL.clears)
      return { half: FALL.half, bottom: 0, top: HEAP * (1 - between(now, FALL.lifts, FALL.clears)), since };
    return { half: FALL.half, bottom: CEILING - TALL * between(now, FALL.clears, FALL.isUp), top: CEILING, since };
  }

  // Every trap, and all there is to it. Order matters: a trap's place in this list is part of the link format. Add new ones
  // at the end only. And once a trap is live, leave it as it is, or a kitchen that a friend sent is no longer the one they
  // beat.
  //
  // solid: the part that breaks an egg on touch, {half, bottom, top}: half its width, and where it starts and ends above
  //   the shelf. A function of (middle, frames) when that changes. `since`: frames since it hit the shelf. period: the frames
  //   after which it does the same again, if it does.
  // moves: how fast it travels, less than 0 toward the egg. waits: frames before it sets off.
  // roof: {half, height} of a place to land on. The egg then goes where the trap goes.
  // near: how far from its middle it works, or [before, behind]. when: which eggs it notices.
  // does: what it does to such an egg. Answering false means nothing this time. once: only to the first.
  // pace: how fast an egg goes that is near, with 1 as usual. holds: true if that egg can't hop.
  // says: what the game shows and plays.
  const RULES = {
    forks: { solid: { half: 12, bottom: 0, top: 15 } },
    burner: { solid: { half: 24, bottom: 0, top: 4 } },
    cleaver: { solid: reeled, period: FALL.period, says: 'chop' },
    toaster: { near: 12, when: onShelf, does: egg => toss(egg, 450), says: 'toast' },
    pin: { moves: -ROLL, solid: { half: 12, bottom: 0, top: 14 } },
    butter: {
      near: 18,
      when: onShelf,
      does(egg) {
        const isNew = egg.slide < 30;
        egg.slide = SLIDE;
        return isNew;
      },
      says: 'slip'
    },
    // An egg that comes in sliding is stopped by it, too.
    syrup: {
      near: 21,
      when: onShelf,
      pace: 0.5,
      holds: true,
      once: true,
      does: egg => (egg.slide = 0),
      says: 'stick'
    },
    pepper: {
      near: 14,
      when: egg => egg.height < 44,
      once: true,
      does: egg => (egg.sneezeIn = SNEEZE_DELAY),
      says: 'pepper'
    },
    grater: { solid: { half: 12, bottom: 0, top: 37 } },
    mouse: { moves: ROLL, solid: { half: 12, bottom: 0, top: 13 } },
    // Throws an egg back, every time.
    spatula: { near: 12, when: onShelf, does: egg => throwBack(egg, SNEEZE), says: 'flip' },
    lights: { near: [6, SHELF], when: anywhere, once: true, says: 'dark' },
    icicle: { solid: regrown, period: FALL.period, says: 'smash' },
    // Grows as it rolls.
    snowball: {
      moves: -ROLL,
      solid(middle, frames) {
        const size = Math.min(16, 7 + 8 * TICK * frames);
        return { half: size + 3, bottom: 0, top: size * 1.6 };
      }
    },
    // Hops fall short in it.
    storm: { near: 40, when: inAir, pace: 0.65, once: true, says: 'storm' },
    train: {
      moves: ROLL,
      solid: { half: FALL.half, bottom: 0, top: 12 },
      roof: { half: 18, height: 16 },
      says: 'board'
    },
    // Bounces an egg across. A press just before landing still counts as a hop of the player's own.
    dance: { near: 24, when: egg => onShelf(egg) && !egg.pressLeft, does: egg => toss(egg, 170), says: 'dance' },
    // Carries an egg up to the ceiling.
    helium: {
      near: 12,
      when: onShelf,
      does(egg) {
        toss(egg, 260);
        egg.floatLeft = FLOAT_TIME;
      },
      says: 'float'
    },
    rocket: { moves: -235, waits: 14, solid: { half: 16, bottom: 5, top: 19 } },
    // Rolls out and knocks an egg off its feet, every time.
    blower: { near: [44, 12], when: onShelf, does: egg => throwBack(egg, 153), says: 'push' },
    // A burst from above. A low pass stays clear. A rising runner can fight the gust, a falling one dives.
    downdraft: {
      overhead: true,
      near: 19,
      when: egg => inAir(egg) && egg.height > 26,
      once: true,
      does(egg) {
        // Drag pulls velocity toward the air speed, without adding another push every tick.
        egg.vy += (-315 - egg.vy) * 0.65;
      },
      says: 'gust'
    }
  };
  // Entries all get the same form, and so do solids. The fairness check looks at them millions of times, and that makes it
  // several times faster.
  const PLAIN = {
    solid: null,
    period: 0,
    moves: 0,
    waits: 0,
    roof: null,
    near: null,
    when: anywhere,
    does: null,
    once: false,
    pace: 1,
    holds: false,
    says: ''
  };
  const TRAPS = Object.keys(RULES),
    KIND = Object.fromEntries(TRAPS.map((id, kind) => [id, kind])),
    ruleOf = TRAPS.map(id => ({ ...PLAIN, ...RULES[id] }));
  const kindsThat = test => new Set(ruleOf.flatMap((rule, kind) => (test(rule) ? kind : [])));
  // Soft traps change how an egg goes, and never break one on their own.
  const SOFT = kindsThat(({ solid, does, pace }) => !solid && (does || pace !== 1)),
    MOVING = kindsThat(({ moves }) => moves),
    // These stay where they are and go by a clock that starts when an egg lands on their floor.
    TIMED = kindsThat(({ solid, moves }) => typeof solid === 'function' && !moves);

  // How far along the floor a trap is by now, and what of it is solid.
  function trapAt(kind, middle, frames) {
    const { moves, waits } = ruleOf[kind];
    return moves ? middle + moves * TICK * Math.max(0, frames - waits) : middle;
  }
  // What has rolled off the shelf hurts nobody, and isn't drawn.
  const isGone = (kind, at) => MOVING.has(kind) && (at < 12 || at >= SHELF - 14);
  const solidOf = ({ half, bottom, top, since = -1 }) => ({ half, bottom, top, since });
  solidOf({ half: 0.5, bottom: 0.5, top: 0.5, since: 0.5 }); // tells Chrome that whole numbers are not all there is
  const solids = TRAPS.map(() => Array.from({ length: SLOTS }, () => [])); // kept, for the same reason
  function solidAt(kind, slot, frames) {
    const { solid } = ruleOf[kind],
      changes = typeof solid === 'function';
    return (solids[kind][slot][changes ? frames : 0] ??= solidOf(changes ? solid(slotAt(slot), frames) : solid));
  }

  const gapTo = (egg, { kind, slot }) => egg.distance - trapAt(kind, slotAt(slot), egg.frames);
  function notices({ near, when }, egg, gap) {
    if (near === null) return false;
    const isNear = typeof near === 'number' ? Math.abs(gap) < near : gap > -near[0] && gap < near[1];
    return isNear && when(egg);
  }
  const touches = (egg, gap, { half, bottom, top }) =>
    Math.abs(gap) < half && egg.height < top && egg.height + EGG_HEIGHT > bottom;

  const isHeld = (egg, traps) =>
    traps.some(trap => ruleOf[trap.kind].holds && notices(ruleOf[trap.kind], egg, gapTo(egg, trap)));
  // Can it hop now?
  const canHop = (egg, traps) => egg.grounded && !isHeld(egg, traps);

  function hopOrSneeze(egg, input, events) {
    if (input.pressed) egg.pressLeft = EARLY_PRESS;
    else if (egg.pressLeft > 0) egg.pressLeft--;
    if (input.pressed && egg.stuck) events?.push({ type: 'strain' });
    if (egg.pressLeft > 0 && egg.grounded && !egg.stuck) {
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

  function speedOf(egg, traps, pace) {
    if (egg.backward) return -BACKWARD;
    if (egg.ride >= 0 && egg.grounded) return ruleOf[traps[egg.ride].kind].moves;
    return RUN * (egg.slide > 0 ? 1.5 : 1) * pace;
  }

  function moveAlong(egg, speed) {
    egg.distance += speed * TICK;
    egg.distance = Math.max(9, Math.min(SHELF - 12, egg.distance));
    if (egg.slide > 0 && egg.grounded) egg.slide--;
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

  function land(egg, height, ride, events) {
    egg.height = height;
    egg.ride = ride;
    egg.vy = 0;
    egg.grounded = true;
    egg.canShorten = false;
    egg.backward = false;
    egg.floatLeft = 0;
    events?.push({ type: 'thud' });
  }

  // Lands it on a roof that it comes down on.
  function landOnRoof(egg, traps, before, events) {
    if (egg.vy > 0 || egg.distance >= EDGE) return;
    const index = traps.findIndex(trap => {
      const { roof } = ruleOf[trap.kind];
      return roof && before >= roof.height && egg.height <= roof.height && Math.abs(gapTo(egg, trap)) < roof.half;
    });
    if (index < 0) return;
    const { roof, says } = ruleOf[traps[index].kind];
    land(egg, roof.height, index, events);
    events?.push({ type: says, index });
  }

  // What a trap does to an egg that is near. True when that is more than the egg can take.
  function meet(egg, trap, index, events) {
    const rule = ruleOf[trap.kind],
      at = trapAt(trap.kind, slotAt(trap.slot), egg.frames),
      gap = egg.distance - at;
    if (notices(rule, egg, gap) && !(rule.once && (egg.fired >> index) & 1)) {
      if (rule.once) egg.fired |= 1 << index;
      const vy = events && egg.vy;
      if (rule.does?.(egg) !== false && events) {
        // The renderer can follow a real deflection, including a downward gust on a player's own hop.
        const event = { type: rule.says, index };
        if (!egg.grounded && egg.vy !== vy) event.deflected = true;
        events.push(event);
      }
      if (egg.throws > TOO_MANY_THROWS) return true;
    }
    if (!rule.solid) return false;
    const solid = solidAt(trap.kind, trap.slot, egg.frames);
    if (solid.since >= 0 && solid.since < 1) events?.push({ type: rule.says, index });
    return touches(egg, gap, solid) && egg.ride !== index && !isGone(trap.kind, at);
  }

  // How far an egg's edge is from what would break it.
  function clearance(egg, trap, index) {
    const at = trapAt(trap.kind, slotAt(trap.slot), egg.frames);
    if (!ruleOf[trap.kind].solid || egg.ride === index || isGone(trap.kind, at)) return Infinity;
    const { half, bottom, top } = solidAt(trap.kind, trap.slot, egg.frames),
      along = Math.abs(egg.distance - at) - half,
      up = Math.max(egg.height - top, bottom - egg.height - EGG_HEIGHT);
    return Math.hypot(Math.max(0, along), Math.max(0, up));
  }

  const landsBeside = (egg, trap) => {
    if (!TIMED.has(trap.kind)) return false;
    const { since } = solidAt(trap.kind, trap.slot, egg.frames);
    return since >= 0 && since < 1 && Math.abs(gapTo(egg, trap)) < NEAR_THUD;
  };

  // Watches an egg on one floor. Call the answer after every step: it says whether a trap missed the egg by a hair just
  // now. A nearby slam can scare it even before a hit. Only mark a narrow escape as it pulls clear.
  function missWatcher(traps, onEscape) {
    const NOT_YET = -1, // it has to be clear of a trap first, and is not when it gets off a train
      before = traps.map(() => NOT_YET);
    return egg => {
      let isMissed = false;
      traps.forEach((trap, index) => {
        const last = before[index],
          now = clearance(egg, trap, index),
          isMiss = last !== NOT_YET && last < NEAR_MISS && now > last;
        const isWatched = now < Infinity && (now >= NEAR_MISS || (last !== NOT_YET && !isMiss));
        before[index] = isWatched ? now : NOT_YET;
        if (isMiss && now < Infinity) onEscape?.(egg);
        isMissed ||= isMiss || landsBeside(egg, trap);
      });
      return isMissed;
    };
  }

  // Moves an egg on by one step. input is {pressed, held}. Answers 'run', 'exit' or {brokenBy: the trap's place on this
  // floor}.
  function step(egg, traps, input, events) {
    egg.frames++;
    let pace = 1;
    egg.stuck = false;
    for (const trap of traps) {
      const rule = ruleOf[trap.kind];
      if (rule.pace === 1 || !notices(rule, egg, gapTo(egg, trap))) continue;
      pace *= rule.pace;
      egg.stuck ||= rule.holds;
    }
    egg.slowed = pace < 1;
    hopOrSneeze(egg, input, events);
    moveAlong(egg, speedOf(egg, traps, pace));
    if (egg.ride >= 0 && egg.grounded && egg.distance >= EDGE) toss(egg, 0); // off the end of the shelf
    if (!egg.grounded) {
      const before = egg.height;
      fly(egg);
      landOnRoof(egg, traps, before, events);
    }
    if (egg.height <= 0) {
      if (egg.distance >= EDGE) return 'exit';
      if (!egg.grounded) land(egg, 0, -1, events);
    }
    for (let index = 0; index < traps.length; index++)
      if (meet(egg, traps[index], index, events)) return { brokenBy: index };
    return 'run';
  }

  // From left to right, so that it makes no difference which one was placed first.
  const onFloor = (kitchen, floor) =>
    kitchen.filter(trap => trap.floor === floor).sort((one, other) => one.slot - other.slot);

  Trap.rules = {
    TICK,
    EARLY_PRESS,
    FLOORS,
    SLOTS,
    SHELF,
    EDGE,
    START,
    RUN_A_FRAME: RUN * TICK,
    CEILING,
    TRAPS,
    KIND,
    ruleOf,
    SOFT,
    MOVING,
    TIMED,
    slotAt,
    trapAt,
    solidAt,
    isGone,
    newEgg,
    canHop,
    step,
    missWatcher,
    onFloor
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
