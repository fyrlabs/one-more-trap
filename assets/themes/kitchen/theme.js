// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// The everyday theme. A hen lays an egg at the top, and a chef waits for it at the bottom.
// A theme is one entry like this one. It supplies the pictures, the colors and the words, and never a rule. To add a
// theme, make a folder beside this one with the same entries, load it in index.html, choose its traps in src/looks.js, and
// give it its days in src/config.js.
(function (Trap) {
  const { CREAM, YOLK } = Trap.colors;

  Trap.themes.kitchen = (brush, { clock }) => {
    const { egg, splat, shellBit, carton } = Trap.kitchenEgg(brush, clock),
      { hen, chef } = Trap.kitchenPeople(brush, clock),
      { CORAL, WALLS, wall, backdrop } = Trap.kitchenRoom(brush);
    const nothing = () => {};

    return {
      words: Trap.kitchenWords,
      colors: {
        page: CORAL, // behind everything
        frame: CREAM, // the board and its shelves
        walls: WALLS,
        card: '#ffd0bb',
        faintCard: 'rgba(255,208,187,.4)',
        button: 'rgba(255,243,220,.42)', // at the top of the screen
        shadow: 'rgba(120,32,16,.28)',
        buttonShadow: 'rgba(120,32,16,.35)'
      },
      traps: Trap.kitchenTraps(brush),

      backdrop,
      wall,
      onBoard: nothing, // (left, y, width) along the top of the board

      // The one who sends the runners off, on top of the board, and the one who waits at the bottom.
      sender: hen,
      receiver: chef,
      catchAt: { x: 15, height: 14 }, // where a runner ends up, from the receiver's feet

      runner: egg,
      pack: carton,
      broken: splat,
      bits: { drawPiece: shellBit, colors: [YOLK] }, // what flies off when a runner breaks: big pieces, and small drops
      party: ['#fff3dc', YOLK, '#ff7d5e'] // the colors that fly up when one gets home
    };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
