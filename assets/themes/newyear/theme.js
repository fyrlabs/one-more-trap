// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// The New Year party. A host at the top blows up a balloon and lets it go, and a guest waits for it under the clock.
// It has the same entries as the kitchen's theme.js, where each one is explained.
(function (Trap) {
  const { YOLK, WHITE } = Trap.colors;

  Trap.themes.newyear = (brush, { clock, isCalm }) => {
    const balloonArt = Trap.newYearBalloon(brush, { clock, isCalm }),
      { host, guest } = Trap.newYearPeople(brush, { clock, isCalm }, balloonArt),
      { SKY, WALLS, wall, backdrop, bulbs } = Trap.newYearRoom(brush, { clock, isCalm });

    return {
      words: Trap.newYearWords,
      colors: {
        page: SKY,
        frame: '#fff0c9',
        walls: WALLS,
        card: '#e2d8fa',
        faintCard: 'rgba(226,216,250,.45)',
        button: 'rgba(255,255,255,.55)',
        shadow: 'rgba(62,42,120,.28)',
        buttonShadow: 'rgba(62,42,120,.35)'
      },
      traps: Trap.newYearTraps(brush, isCalm),

      backdrop,
      wall,
      onBoard: bulbs,

      sender: host,
      receiver: guest,
      catchAt: { x: 20, height: 0 },

      runner: balloonArt.balloon,
      pack: balloonArt.bunch,
      broken: balloonArt.popped,
      bits: { drawPiece: balloonArt.scrap, colors: [YOLK, '#ff8fb1', '#7fe0b8', WHITE] },
      party: [YOLK, '#ff8fb1', '#7fe0b8', '#8fd3ff', WHITE]
    };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
