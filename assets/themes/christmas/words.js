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
    traps: {
      forks: { name: 'Candy canes', does: 'Rip any gift that touches them', tip: 'Hop over them' },
      burner: { name: 'Fireplace', does: 'Too hot to step on, and wide', tip: 'Take a long hop' },
      cleaver: { name: 'Icicles', does: 'Hang low and stop high hops', tip: 'Stay low' },
      toaster: { name: 'Pop-up toy', does: 'Pops the gift into the air', tip: 'Pops you up' },
      pin: { name: 'Snowball', does: 'Rolls toward the gift', tip: 'Rolls at you' },
      butter: { name: 'Ice', does: 'Makes the gift slide fast', tip: 'Makes you slide' },
      syrup: { name: 'Sticky candy', does: 'Slow and sticky, no hopping', tip: 'No hopping' },
      pepper: { name: 'Snow globe', does: 'A big shiver, a moment later', tip: 'Makes you shiver' },
      grater: { name: 'Little tree', does: 'Much taller than candy canes', tip: 'Hop high' },
      mouse: { name: 'Toy train', does: 'Runs ahead of the gift', tip: 'Runs ahead of you' },
      spatula: { name: 'Seesaw', does: 'Flips the gift backward', tip: 'Flips you back' },
      lights: { name: 'Fairy lights', does: 'Go out and leave it dark', tip: 'Lights out' }
    }
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
