// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// What everything is called at the New Year party. A balloon that pops is a broken one, so none is popped into the air.
(function (Trap) {
  Trap.newYearWords = {
    runner: 'balloon',
    pack: 'bunch',
    place: 'tower',
    goal: 'Get one balloon to the party',
    lost: 'The tower wins',
    cheers: ['Right on time', 'Phew', 'Not a pop', 'Happy New Year'],
    traps: {
      forks: { name: 'Party hats', does: 'Pop any balloon they touch', tip: 'Hop over them' },
      burner: { name: 'Dance floor', does: 'Too hot to step on, and wide', tip: 'Take a long hop' },
      cleaver: { name: 'Hanging stars', does: 'Hang low and stop high hops', tip: 'Stay low' },
      toaster: { name: 'Party popper', does: 'Shoots the balloon up high', tip: 'Shoots you up' },
      pin: { name: 'Disco ball', does: 'Rolls toward the balloon', tip: 'Rolls at you' },
      butter: { name: 'Confetti', does: 'Makes the balloon slide fast', tip: 'Makes you slide' },
      syrup: { name: 'Frosting', does: 'Slow and sticky, no hopping', tip: 'No hopping' },
      pepper: { name: 'Glitter', does: 'A big sneeze, a moment later', tip: 'Makes you sneeze' },
      grater: { name: 'Rocket', does: 'Much taller than party hats', tip: 'Hop high' },
      mouse: { name: 'Hedgehog', does: 'Runs ahead of the balloon', tip: 'Runs ahead of you' },
      spatula: { name: 'Party blower', does: 'Flips the balloon backward', tip: 'Flips you back' },
      lights: { name: 'Spotlight', does: 'Goes out and leaves it dark', tip: 'Lights out' }
    }
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
