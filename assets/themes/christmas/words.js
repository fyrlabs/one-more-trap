// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// What everything is called in Santa's Gift Run.
(function (Trap) {
  Trap.christmasWords = {
    runner: 'gift',
    pack: 'sled',
    place: 'house',
    goal: 'Get one gift to the tree',
    lost: 'The house wins',
    cheers: ['Delivered', 'Phew', 'Not a crease', 'Special delivery'],
    emoji: {
      forks: '🌿',
      burner: '🔥',
      icicle: '🧊',
      toaster: '🎁',
      snowball: '⛄',
      butter: '⛸️',
      syrup: '🍬',
      storm: '❄️',
      grater: '💂',
      train: '🚂',
      thrower: '⚖️',
      lights: '💡'
    },
    traps: {
      forks: { name: 'Holly', does: 'Prickly leaves that rip a gift', tip: 'Hop over it' },
      burner: { name: 'Fireplace', does: 'Too hot to step on, and wide', tip: 'Take a long hop' },
      icicle: { name: 'Icicles', does: 'One drops in front of the gift', tip: 'Make a small hop' },
      toaster: { name: 'Pop-up toy', does: 'Pops the gift into the air', tip: 'Pops you up' },
      snowball: { name: 'Snowball', does: 'Grows as it rolls at the gift', tip: 'Hop it early' },
      butter: { name: 'Ice', does: 'Makes the gift slide fast', tip: 'Makes you slide' },
      syrup: { name: 'Sticky candy', does: 'Slow and sticky, no hopping', tip: 'No hopping' },
      storm: { name: 'Snow globe', does: 'Hops fall short in its storm', tip: 'Hops fall short' },
      grater: { name: 'Nutcracker', does: 'Tall, and it snaps its jaw', tip: 'Hop high' },
      train: { name: 'Toy train', does: 'Drives ahead. Ride on its roof', tip: 'Land on its roof' },
      thrower: { name: 'Seesaw', does: 'Flips the gift back, every time', tip: 'Hop over it' },
      lights: { name: 'Fairy lights', does: 'Go out and leave it dark', tip: 'Lights out' }
    }
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
