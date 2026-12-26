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
    emoji: {
      forks: '🥳',
      burner: '🎇',
      dance: '🕺',
      cleaver: '🌟',
      toaster: '🎉',
      pin: '🪩',
      syrup: '🍰',
      helium: '🎈',
      rocket: '🚀',
      mouse: '🦔',
      blower: '📣',
      downdraft: '🌬️',
      lights: '💡'
    },
    traps: {
      forks: { name: 'Party hats', does: 'Pop any balloon they touch', tip: 'Hop over them' },
      burner: { name: 'Sparklers', does: 'Too hot to step on, and wide', tip: 'Take a long hop' },
      dance: { name: 'Dance floor', does: 'Bounces you on contact', tip: 'Bounces you' },
      cleaver: { name: 'Falling star', does: 'Falls fast, and is reeled back up', tip: 'Hop over it' },
      toaster: { name: 'Party popper', does: 'Step on it to fly high', tip: 'Shoots you up' },
      pin: { name: 'Disco ball', does: 'Rolls toward the balloon', tip: 'Rolls at you' },
      syrup: { name: 'Frosting', does: 'Slow and sticky, no hopping', tip: 'No hopping' },
      helium: { name: 'Helium', does: 'Floats you to the ceiling', tip: 'Floats you up' },
      rocket: { name: 'Rocket', does: 'Fuse burns, then it flies low', tip: 'Hop over it early' },
      mouse: { name: 'Hedgehog', does: 'Runs ahead of the balloon', tip: 'Runs ahead of you' },
      blower: { name: 'Party blower', does: 'Rolls out and pushes it back', tip: 'Hop over all of it' },
      downdraft: { name: 'Party fan', does: 'Blows high flyers down', tip: 'A gust from above' },
      lights: { name: 'Spotlight', does: 'The floor goes dark but for you', tip: 'Lights out' }
    }
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
