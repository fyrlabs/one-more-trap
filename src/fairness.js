// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// Fairness: can a person get through this floor? Keeps impossible spots off the board and broken kitchens out of links.
(function (Trap) {
  const { FLOORS, SLOTS, ruleOf, SOFT, TIMED, MOVING, newEgg, canHop, step, onFloor } = Trap.rules;
  const { LOOKS } = Trap.looks;

  const SLACK = 5; // frames for which every hop must work in a row (5 frames = 83 ms)
  const FAIR_ODDS = 0.8;
  const CLOSE = 2; // spots
  const HOLDS = [4, 9, 30]; // a tap, a short press and a long one, in frames
  const LONG_HOLD = 30;
  const NO_PRESS = { pressed: false, held: false };
  // Longest stretch to look ahead, in frames. Far more than any floor takes.
  const MAX_HOP = 200,
    MAX_WALK = 400;

  // No plan counts on a trap that throws an egg back each time. A player who misses gets another try, and that is a gift.
  const isThrownBack = egg => egg.throws > 0;

  // Presses now, holds for `hold` frames and rides the hop out. Answers the egg at its next landing, 'exit' or 'broken'.
  function hop(from, traps, hold) {
    const egg = { ...from };
    for (let i = 0; i < MAX_HOP; i++) {
      const result = step(egg, traps, { pressed: i === 0, held: i < hold });
      if (result === 'exit') return 'exit';
      if (result !== 'run' || isThrownBack(egg)) return 'broken';
      if (egg.grounded) return egg;
    }
    return 'broken';
  }

  // What happens to an egg nobody helps. `eggs` holds a copy for every frame in which it could hop, and null for the rest.
  function walk(from, traps) {
    const egg = { ...from },
      eggs = [];
    for (let i = 0; i < MAX_WALK; i++) {
      eggs.push(canHop(egg, traps) ? { ...egg } : null);
      const result = step(egg, traps, NO_PRESS);
      if (isThrownBack(egg)) return { eggs, exits: false };
      if (result !== 'run') return { eggs, exits: result === 'exit' };
    }
    return { eggs, exits: false };
  }

  // What the clock has to say about the future: nothing on a floor where nothing changes. If all that changes does the same
  // again after a period, then only how far into the first one it is, or into any of the later ones.
  function clockOf(traps) {
    const changing = traps.filter(({ kind }) => MOVING.has(kind) || TIMED.has(kind));
    if (!changing.length) return () => 0;
    const [period, ...others] = new Set(changing.map(({ kind }) => ruleOf[kind].period));
    if (!period || others.length) return egg => egg.frames;
    return ({ frames }) => (frames < period ? frames : period + (frames % period));
  }

  // Two eggs with the same key have the same future, so each is worked out once and kept in `memo`. A ride on a train is
  // told apart less finely, because it can be left at any moment and has so many futures.
  function keyOf(egg, distance, time) {
    return [distance, egg.slide, egg.sneezeIn, egg.fired, egg.ride < 0 ? time : `on ${egg.ride} ${time >> 2}`].join();
  }

  // The outer limit of what can be played at all, and what a link may hold: at every hop, some press works for `slack`
  // frames in a row, all the way to the edge. plan(egg) answers {ok, free, wait, hold}: `free` when no hop is needed,
  // otherwise press after `wait` frames and hold for `hold`.
  // `late()` may stop the work when time is up. Call again with the same `memo` to carry on from there. Every call gets at
  // least one answer further, however slow the device.
  function planner(traps, slack, memo = new Map(), late) {
    const clock = clockOf(traps),
      known = memo.size;

    const survives = (egg, hold) => {
      const next = hop(egg, traps, hold);
      return next === 'exit' || (next !== 'broken' && plan(next).ok);
    };

    function plan(egg) {
      const key = keyOf(egg, Math.round(egg.distance / (egg.ride < 0 ? 0.5 : 6)), clock(egg));
      if (memo.has(key)) return memo.get(key);
      if (memo.size > known && late?.()) throw late;
      const { eggs, exits } = walk(egg, traps);
      const best = exits ? { ok: true, free: true, wait: 0, hold: 0 } : widestWindow(eggs);
      memo.set(key, best);
      return best;
    }

    // Aims for the middle of the longest stretch of frames in which the same press works.
    function widestWindow(eggs) {
      const best = { ok: false, wait: 0, hold: 0 };
      let widest = 0;
      for (const hold of HOLDS) {
        let width = 0;
        eggs.forEach((egg, frame) => {
          width = egg && survives(egg, hold) ? width + 1 : 0;
          if (width < slack || width <= widest) return;
          widest = width;
          Object.assign(best, { ok: true, wait: frame - Math.floor(width / 2), hold });
        });
      }
      return best;
    }

    return { plan };
  }

  // How likely is someone who knows what this floor wants to get through it? Works back from the edge: each landing is
  // worth the best hop that can follow it. A quick tap lasts 80 to 150 ms.
  // How often a press is -4 to 4 frames off, for a steady thumb: about 30 ms.
  const STEADY = [0.03, 0.07, 0.12, 0.17, 0.22, 0.17, 0.12, 0.07, 0.03];
  // The same from -7 to 7 frames, for a hurried one: about 50 ms.
  const HURRIED = [0.01, 0.02, 0.03, 0.06, 0.08, 0.11, 0.12, 0.14, 0.12, 0.11, 0.08, 0.06, 0.03, 0.02, 0.01];
  const TAP = [
    [5, 0.3],
    [7, 0.5],
    [9, 0.2]
  ]; // how long a tap lasts, and how often
  const LONG_PRESS = [[LONG_HOLD, 1]];

  // bestHop(egg) answers {odds, wait: the frame to aim for, long: a long hop or a tap}. `late` works as in planner.
  function steadyPlayer(traps, memo = new Map(), late, misses = STEADY) {
    const clock = clockOf(traps),
      known = memo.size,
      furthest = (misses.length - 1) / 2;

    function oddsAfter(egg, hold) {
      const next = hop(egg, traps, hold);
      if (next === 'exit') return 1;
      return next === 'broken' ? 0 : bestHop(next).odds;
    }

    function bestHop(from) {
      const key = keyOf(from, Math.round(from.distance / (from.ride < 0 ? 1 : 6)), clock(from));
      if (memo.has(key)) return memo.get(key);
      if (memo.size > known && late?.()) throw late;
      const best = { odds: 0, wait: 1e9, long: false };
      const { eggs, exits } = walk(from, traps);
      if (exits) best.odds = 1;
      for (const press of [TAP, LONG_PRESS]) {
        if (best.odds > 0.99) break;
        const oddsAt = eggs.map(egg =>
          egg ? press.reduce((sum, [hold, share]) => sum + share * oddsAfter(egg, hold), 0) : 0
        );
        for (let wait = 0; wait < oddsAt.length; wait++) {
          // A press just before landing counts as one on landing.
          const odds = misses.reduce(
            (sum, share, i) => sum + share * (oddsAt[Math.max(0, wait + i - furthest)] || 0),
            0
          );
          if (odds > best.odds) Object.assign(best, { odds, wait, long: press === LONG_PRESS });
        }
      }
      memo.set(key, best);
      return best;
    }

    return { bestHop };
  }

  // Answers are kept, and so is unfinished work: `work(memo)` may throw `late`, and is carried on at the next call.
  // Until then the answer is undefined.
  const answers = new Map();
  function remember(key, late, work) {
    const kept = answers.get(key);
    if (kept !== undefined && !(kept instanceof Map)) return kept;
    const memo = kept || new Map();
    answers.set(key, memo);
    try {
      const answer = work(memo);
      answers.set(key, answer);
      return answer;
    } catch (reason) {
      if (reason !== late) throw reason;
    }
  }
  const floorKey = (body, traps) => [body, ...traps.map(({ slot, kind }) => `${slot}:${kind}`).sort()].join();

  // Two traps close together leave no time to think, so they must also work for a hurried thumb. This keeps forks from
  // standing right behind syrup, where an egg gets loose too late for a calm hop.
  function closePairs(traps) {
    const pairs = [];
    for (const one of traps)
      for (const other of traps) if (other.slot > one.slot && other.slot - one.slot <= CLOSE) pairs.push([one, other]);
    return pairs;
  }

  // A trap that travels toward the start needs some shelf ahead of it, and so does one that travels away from it.
  function tooClose(kind, slot) {
    const { moves } = ruleOf[kind];
    return moves < 0 ? slot < 2 : moves > 0 && slot > 1;
  }

  // The answers for one body, since a balloon gets over things an egg does not.
  function fairnessFor(body) {
    const start = () => newEgg(body);
    const passable = (traps, slack = SLACK, late) =>
      remember(slack + '|' + floorKey(body, traps), late, memo => planner(traps, slack, memo, late).plan(start()).ok);
    const oddsOf = (traps, late) =>
      remember(floorKey(body, traps), late, memo => steadyPlayer(traps, memo, late).bestHop(start()).odds);
    const hurriedOdds = (traps, late) =>
      remember(
        'hurried|' + floorKey(body, traps),
        late,
        memo => steadyPlayer(traps, memo, late, HURRIED).bestHop(start()).odds
      );

    // A floor a player may build. A steady player must get through it 8 times in 10, and must be able to do it by hopping
    // alone: a floor whose dangerous traps only work out because a harmless one throws the egg clear feels impossible. See
    // closePairs for the rest. Stricter than `passable`, so links made before this rule still open.
    function fair(traps, late) {
      const dangerous = traps.filter(trap => !SOFT.has(trap.kind));
      for (const some of dangerous.length < traps.length ? [dangerous, traps] : [traps]) {
        const odds = oddsOf(some, late);
        if (odds === undefined) return undefined;
        if (odds < FAIR_ODDS) return false;
      }
      for (const pair of closePairs(traps)) {
        const odds = hurriedOdds(pair, late);
        if (odds === undefined) return undefined;
        if (odds < FAIR_ODDS) return false;
      }
      return passable(traps, SLACK, late);
    }

    // Can this trap go here? 'open', 'taken', 'cruel' (it would make the floor unfair), or undefined if `late` stopped it.
    function spot(kitchen, kind, floor, slot, late) {
      if (kitchen.some(trap => trap.floor === floor && trap.slot === slot)) return 'taken';
      if (tooClose(kind, slot)) return 'cruel';
      const isFair = fair(onFloor([...kitchen, { floor, slot, kind }], floor), late);
      if (isFair === undefined) return undefined;
      return isFair ? 'open' : 'cruel';
    }
    function spots(kitchen, kind) {
      const all = [];
      for (let floor = 0; floor < FLOORS; floor++)
        for (let slot = 0; slot < SLOTS; slot++) all.push({ floor, slot, state: spot(kitchen, kind, floor, slot) });
      return all;
    }

    return { passable, oddsOf, fair, spot, spots };
  }

  const byBody = {};
  const fairnessOf = look => (byBody[LOOKS[look].body] ??= fairnessFor(LOOKS[look].body));

  Trap.fairness = { SLACK, planner, steadyPlayer, of: fairnessOf };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
