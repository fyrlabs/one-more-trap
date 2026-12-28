// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// Kitchens: the first one, today's one, ready-made ones, the three traps on offer, and how a kitchen fits in a link.
// A kitchen is a list of traps, each {floor, slot, kind}, in the order they were placed.
(function (Trap) {
  const { FLOORS, SLOTS, SOFT, ruleOf, onFloor } = Trap.rules;
  const { LOOKS } = Trap.looks;
  const { fairness } = Trap;

  // Link format: two letters for each trap, the spot and then the kind. Letters only, so it survives any chat app. That
  // leaves room for 52 kinds.
  const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const encode = kitchen => kitchen.map(trap => LETTERS[trap.floor * SLOTS + trap.slot] + LETTERS[trap.kind]).join('');

  function decode(code, look = 'kitchen') {
    if (!/^([a-t][a-zA-Z]){1,20}$/.test(code || '')) return null;
    const { kinds } = LOOKS[look],
      kitchen = [],
      taken = new Set();
    for (let i = 0; i < code.length; i += 2) {
      const place = LETTERS.indexOf(code[i]);
      const kind = LETTERS.indexOf(code[i + 1]);
      if (taken.has(place) || !kinds.includes(kind)) return null;
      taken.add(place);
      kitchen.push({
        floor: Math.floor(place / SLOTS),
        slot: place % SLOTS,
        kind
      });
    }
    for (let floor = 0; floor < FLOORS; floor++) if (!fairness.of(look).passable(onFloor(kitchen, floor))) return null;
    return kitchen;
  }

  // The very first kitchen: one easy trap on every floor.
  function starter(look = 'kitchen') {
    const [first, second] = LOOKS[look].kinds;
    return [
      { floor: 0, slot: 2, kind: first },
      { floor: 1, slot: 3, kind: first },
      { floor: 2, slot: 2, kind: second },
      { floor: 3, slot: 2, kind: first }
    ];
  }

  const countOf = (kitchen, kind) => kitchen.filter(trap => trap.kind === kind).length;

  function shuffled(list, random) {
    const rest = [...list],
      result = [];
    while (rest.length) result.push(...rest.splice(Math.floor(random() * rest.length), 1));
    return result;
  }

  // The order in which to try the kinds for the next offer. New kinds arrive one at a time and come first. The usual ones
  // are there up to three times, and no soft one comes right after another. `rest` fills up an offer that would be short.
  function candidates(kitchen, random, kinds) {
    const met = kinds.slice(0, kitchen.length + 1),
      newest = met.at(-1),
      last = kitchen.at(-1),
      noSoft = last && SOFT.has(last.kind),
      isUsual = kind => countOf(kitchen, kind) < 3 && !(noSoft && SOFT.has(kind)),
      isNew = isUsual(newest) && !countOf(kitchen, newest),
      usual = shuffled(
        met.filter(kind => isUsual(kind) && !(isNew && kind === newest)),
        random
      );
    if (isNew) usual.unshift(newest);
    return {
      usual,
      rest: shuffled(
        kinds.filter(kind => !usual.includes(kind)),
        random
      )
    };
  }

  // Up to three different traps to choose from, each with its spots, and at least one of those is open. None at all means
  // that nothing fits any more. At most one of them is soft, unless the offer would be short.
  // Working this out takes a while, so it goes in steps: call the answer until it gives {offered, spotsFor}. That is as soon
  // as every trap has an open spot. Call it again until all of `spotsFor` is there, see isWhole. `late()` says when to stop
  // for now, and `first` is the trap on offer whose spots matter most.
  const PLACES = FLOORS * SLOTS;
  const isWhole = ({ spotsFor }) => spotsFor.every(spots => spots.length === PLACES);

  function offer(kitchen, random, look = 'kitchen', daily = false) {
    const { kinds, choices = kinds, original = kinds } = LOOKS[look],
      { usual, rest } = candidates(kitchen, random, daily ? original : choices),
      { spot } = fairness.of(look),
      offered = [],
      spotsFor = [];
    let spots = [],
      isChosen = false;

    // Adds the next spot for this trap to `list`. Answers false when it is late.
    function addSpot(list, kind, late) {
      const floor = Math.floor(list.length / SLOTS),
        slot = list.length % SLOTS,
        state = spot(kitchen, kind, floor, slot, late);
      if (state) list.push({ floor, slot, state });
      return !!state;
    }

    // Is there an open spot for the first trap in the list? Answers false when it is late.
    function tryNext(list, late) {
      while (spots.length < PLACES && spots.at(-1)?.state !== 'open') if (!addSpot(spots, list[0], late)) return false;
      const kind = list.shift();
      if (spots.at(-1).state === 'open') {
        offered.push(kind);
        spotsFor.push(spots);
      }
      spots = [];
      return true;
    }

    const isSecondSoft = kind => SOFT.has(kind) && offered.some(other => SOFT.has(other));
    // To fill up: first a kind that is still to come, then one more soft one, and a fourth of the same only at the end.
    function lastResort(kind) {
      if (countOf(kitchen, kind) >= 3) return 2;
      return isSecondSoft(kind) || (SOFT.has(kind) && SOFT.has(kitchen.at(-1)?.kind)) ? 1 : 0;
    }

    function chooseTraps(late) {
      while (offered.length < 3 && usual.length) {
        if (isSecondSoft(usual[0])) rest.push(usual.shift());
        else if (!tryNext(usual, late)) return false;
      }
      while (offered.length < 3 && rest.length) {
        if (!spots.length) rest.sort((one, other) => lastResort(one) - lastResort(other));
        if (!tryNext(rest, late)) return false;
      }
      return true;
    }

    return (late, first = -1) => {
      isChosen ||= chooseTraps(late);
      if (!isChosen) return;
      const order = offered.map((_, i) => i).sort((a, b) => (b === first) - (a === first));
      for (const i of order)
        while (spotsFor[i].length < PLACES) if (!addSpot(spotsFor[i], offered[i], late)) return { offered, spotsFor };
      return { offered, spotsFor };
    };
  }

  // A ready-made kitchen of `size` traps, spread over the floors, with `slack` frames to spare at every hop.
  // Changing how this uses `random` would change every daily kitchen.
  function readyMade(size, random, { slack = 8, look = 'kitchen' } = {}) {
    const kitchen = [],
      { kinds, original = kinds } = LOOKS[look],
      { spot, passable } = fairness.of(look);
    const suits = kind => {
      const soft = SOFT.has(kind);
      if (countOf(kitchen, kind) > 1) return false;
      if (soft && kitchen.filter(trap => SOFT.has(trap.kind)).length * 3 >= size) return false;
      const { solid, period } = ruleOf[kind];
      return kitchen.length >= FLOORS || (solid && !period); // the first ones are easy to understand
    };
    for (let tries = 0; kitchen.length < size && tries < size * 30; tries++) {
      const floor = (kitchen.length + (tries > size * 8 ? Math.floor(random() * FLOORS) : 0)) % FLOORS,
        slot = Math.floor(random() * SLOTS),
        kind = original[Math.floor(random() * Math.min(original.length, size + 2))],
        trap = { floor, slot, kind };
      if (!suits(kind) || spot(kitchen, kind, floor, slot) !== 'open') continue;
      if (passable(onFloor([...kitchen, trap], floor), slack)) kitchen.push(trap);
    }
    return kitchen;
  }

  // Random numbers that come out the same for the same seed, on every device (mulberry32).
  function seeded(seed) {
    let state = (seed * 2654435761) >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let mixed = state;
      mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
      mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Daily kitchens are numbered from 24 December 2026, by the player's own calendar.
  const FIRST_DAY = [2026, 11, 24],
    MS_A_DAY = 24 * 60 * 60 * 1000;
  const dayNumber = date =>
    Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(...FIRST_DAY)) / MS_A_DAY) + 1;
  const dateOf = day => new Date(FIRST_DAY[0], FIRST_DAY[1], FIRST_DAY[2] + day - 1);
  const daily = (day, look) => readyMade(7, seeded(day + 500), { slack: 7, look });

  Trap.kitchens = { encode, decode, starter, offer, isWhole, readyMade, seeded, dayNumber, dateOf, daily };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
