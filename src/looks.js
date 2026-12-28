// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// The looks of the game, and how each plays: what its runner is made of, and its traps in the order players meet
// them. A trap does what the thing it looks like would do, so the looks do not play the same.
(function (Trap) {
  const { KIND } = Trap.rules;
  const kinds = ids => ids.split(' ').map(id => KIND[id]);

  // letter: starts a link, so a friend gets the same traps, whatever the day. Never change one. Once a look is live, a trap
  // that is taken out of it breaks every link that holds one.
  const LOOKS = {
    kitchen: {
      letter: 'k',
      body: 'egg',
      kinds: kinds('forks burner cleaver toaster pin butter syrup pepper grater mouse spatula lights')
    },
    christmas: {
      letter: 'c',
      body: 'egg',
      kinds: kinds('forks burner icicle toaster snowball butter syrup storm grater train spatula lights')
    },
    newyear: {
      letter: 'n',
      body: 'balloon',
      // All link IDs stay valid. Seeded starts and daily offers use the original twelve.
      original: kinds('forks burner dance cleaver toaster pin syrup helium rocket mouse blower lights'),
      get kinds() {
        return [...this.original, KIND.downdraft];
      },
      choices: kinds('forks burner dance cleaver toaster downdraft syrup helium rocket mouse blower lights')
    }
  };
  const FIRST_LETTER = 'h'; // links from before looks had traps of their own. They open in the kitchen

  const byLetter = letter =>
    letter === FIRST_LETTER ? 'kitchen' : Object.keys(LOOKS).find(name => LOOKS[name].letter === letter);

  Trap.looks = { LOOKS, byLetter };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
