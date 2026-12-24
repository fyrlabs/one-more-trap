// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// Kitchens: the first one, today's one, ready-made ones, the three traps on offer, and how a kitchen fits in a link.
// A kitchen is a list of traps, each {floor, slot, kind}, in the order they were placed.
(function (Trap) {
  const { FLOORS, SLOTS, TRAPS, KIND, SOFT, onFloor } = Trap.rules;
  const { passable, spot } = Trap.fairness;

  // Link format: two letters for each trap, the spot and then the kind. Letters only, so it survives any chat app.
  const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
  const encode = kitchen => kitchen.map(trap => LETTERS[trap.floor * SLOTS + trap.slot] + LETTERS[trap.kind]).join('');

  function decode(code) {
    if (!/^([a-t][a-l]){1,20}$/.test(code || '')) return null;
    const kitchen = [],
      taken = new Set();
    for (let i = 0; i < code.length; i += 2) {
      const place = LETTERS.indexOf(code[i]);
      if (taken.has(place)) return null;
      taken.add(place);
      kitchen.push({
        floor: Math.floor(place / SLOTS),
        slot: place % SLOTS,
        kind: LETTERS.indexOf(code[i + 1])
      });
    }
    for (let floor = 0; floor < FLOORS; floor++) if (!passable(onFloor(kitchen, floor))) return null;
    return kitchen;
  }

  // The very first kitchen: one easy trap on every floor.
  const starter = () => [
    { floor: 0, slot: 2, kind: KIND.forks },
    { floor: 1, slot: 3, kind: KIND.forks },
    { floor: 2, slot: 2, kind: KIND.burner },
    { floor: 3, slot: 2, kind: KIND.forks }
  ];

  const countOf = (kitchen, kind) => kitchen.filter(trap => trap.kind === kind).length;

  // Three different traps to choose from. New kinds arrive one at a time and come first.
  // At most one soft trap is offered, and never right after another soft one.
  function offer(kitchen, random) {
    const met = Math.min(TRAPS.length, kitchen.length + 1),
      newest = met - 1,
      last = kitchen[kitchen.length - 1],
      noSoft = last && SOFT.has(last.kind),
      pool = [],
      offered = [];
    for (let kind = 0; kind < met; kind++)
      if (countOf(kitchen, kind) < 3 && !(noSoft && SOFT.has(kind))) pool.push(kind);
    if (pool.includes(newest) && !countOf(kitchen, newest)) offered.push(...pool.splice(pool.indexOf(newest), 1));
    while (offered.length < 3 && pool.length) {
      const [kind] = pool.splice(Math.floor(random() * pool.length), 1);
      if (!(SOFT.has(kind) && offered.some(other => SOFT.has(other)))) offered.push(kind);
    }
    return offered;
  }

  // A ready-made kitchen of `size` traps, spread over the floors, with `slack` frames to spare at every hop.
  // Changing how this uses `random` would change every daily kitchen.
  function readyMade(size, random, slack = 8) {
    const kitchen = [];
    const suits = kind => {
      const soft = SOFT.has(kind);
      if (countOf(kitchen, kind) > 1) return false;
      if (soft && kitchen.filter(trap => SOFT.has(trap.kind)).length * 3 >= size) return false;
      return kitchen.length >= FLOORS || !(soft || kind === KIND.cleaver || kind === KIND.lights);
    };
    for (let tries = 0; kitchen.length < size && tries < size * 30; tries++) {
      const floor = (kitchen.length + (tries > size * 8 ? Math.floor(random() * FLOORS) : 0)) % FLOORS,
        slot = Math.floor(random() * SLOTS),
        kind = Math.floor(random() * Math.min(TRAPS.length, size + 2)),
        trap = { floor, slot, kind };
      if (!suits(kind) || spot(kitchen, kind, floor, slot) !== 'open') continue;
      if (passable([...onFloor(kitchen, floor), trap], slack)) kitchen.push(trap);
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
  const daily = day => readyMade(7, seeded(day + 500), 7);

  Trap.kitchens = { encode, decode, starter, offer, readyMade, seeded, dayNumber, dateOf, daily };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
