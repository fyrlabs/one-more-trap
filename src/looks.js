// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// The looks of the game, and how each plays: what its runner is made of, and its twelve traps in the order players meet
// them. A trap does what the thing it looks like would do, so the looks do not play the same.
(function (Trap) {
  const { KIND } = Trap.rules;
  const kinds = ids => ids.split(' ').map(id => KIND[id]);

  // letter: starts a link, so a friend gets the same traps, whatever the day. Never change one, and never take a trap that
  // was already in a look out of `kinds` without adding it to `retired`: links people have sent depend on them.
  const LOOKS = {
    kitchen: {
      letter: 'k',
      body: 'egg',
      kinds: kinds('forks burner chopper toaster pin butter syrup pepper grater mouse thrower lights'),
      retired: kinds('cleaver spatula')
    },
    christmas: {
      letter: 'c',
      body: 'egg',
      kinds: kinds('forks burner icicle toaster snowball butter syrup storm grater train thrower lights'),
      retired: []
    },
    newyear: {
      letter: 'n',
      body: 'balloon',
      kinds: kinds('forks burner dance chopper toaster pin syrup helium rocket mouse blower lights'),
      retired: []
    }
  };
  const FIRST_LETTER = 'h'; // links from before looks had traps of their own. They open in the kitchen, and play the same

  const byLetter = letter =>
    letter === FIRST_LETTER ? 'kitchen' : Object.keys(LOOKS).find(name => LOOKS[name].letter === letter);

  Trap.looks = { LOOKS, byLetter };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
