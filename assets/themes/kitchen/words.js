// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// Everything the kitchen calls by its own name. `does` is what a player reads when choosing a trap, `tip` what they read
// after losing an egg to it.
(function (Trap) {
  Trap.kitchenWords = {
    runner: 'egg',
    pack: 'carton',
    place: 'kitchen',
    goal: 'Get one egg to the chef',
    lost: 'The kitchen wins',
    cheers: ['Caught it', 'Phew', 'Not a crack', 'In the bowl'],
    emoji: {
      forks: '🍴',
      burner: '🔥',
      cleaver: '🔪',
      chopper: '🔪',
      toaster: '🍞',
      pin: '🥖',
      butter: '🧈',
      syrup: '🍯',
      pepper: '🌶️',
      grater: '🧀',
      mouse: '🐭',
      spatula: '🥞',
      thrower: '🥞',
      lights: '💡'
    },
    traps: {
      forks: { name: 'Forks', does: 'Cracks any egg that touches it', tip: 'Hop over it' },
      burner: { name: 'Hot plate', does: 'Too hot to step on, and wide', tip: 'Take a long hop' },
      cleaver: { name: 'Cleaver', does: 'Hangs low and chops high hops', tip: 'Stay low' },
      chopper: { name: 'Cleaver', does: 'Falls fast, and is reeled back up', tip: 'Hop over it' },
      toaster: { name: 'Toaster', does: 'Pops the egg into the air', tip: 'Pops you up' },
      pin: { name: 'Rolling pin', does: 'Rolls toward the egg', tip: 'Rolls at you' },
      butter: { name: 'Butter', does: 'Makes the egg slide fast', tip: 'Makes you slide' },
      syrup: { name: 'Honey', does: 'Slow and sticky, no hopping', tip: 'No hopping' },
      pepper: { name: 'Pepper', does: 'A big sneeze, a moment later', tip: 'Makes you sneeze' },
      grater: { name: 'Grater', does: 'Much taller than forks', tip: 'Hop high' },
      mouse: { name: 'Mouse', does: 'Runs ahead of the egg', tip: 'Runs ahead of you' },
      spatula: { name: 'Spatula', does: 'Flips the egg backward', tip: 'Flips you back' },
      thrower: { name: 'Spatula', does: 'Flips the egg back, every time', tip: 'Hop over it' },
      lights: { name: 'Light switch', does: 'Turns the light off', tip: 'Lights out' }
    }
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
