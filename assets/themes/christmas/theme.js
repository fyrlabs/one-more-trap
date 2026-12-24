// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// Santa's Gift Run, for Christmas. Santa drops a gift down the chimney, and a child waits for it by the tree.
// It has the same entries as the kitchen's theme.js, where each one is explained.
(function (Trap) {
  const { YOLK, RED, WHITE } = Trap.colors;

  Trap.themes.christmas = (brush, { clock, isCalm }) => {
    const giftArt = Trap.christmasGift(brush, clock),
      { santa, child } = Trap.christmasPeople(brush, { clock, isCalm }, giftArt),
      { SKY, WALLS, wall, backdrop, lyingSnow } = Trap.christmasRoom(brush, { clock, isCalm });

    return {
      words: Trap.christmasWords,
      colors: {
        page: SKY,
        frame: '#f4fafd',
        walls: WALLS,
        card: '#f8d9d6',
        faintCard: 'rgba(248,217,214,.4)',
        button: 'rgba(255,255,255,.62)',
        shadow: 'rgba(38,78,104,.25)',
        buttonShadow: 'rgba(38,78,104,.35)'
      },
      traps: Trap.christmasTraps(brush, isCalm),

      backdrop,
      wall,
      onBoard: (left, y, width) => lyingSnow(left - 2, y, width + 4),

      sender: santa,
      receiver: child,
      catchAt: { x: 19, height: 0 },

      runner: giftArt.gift,
      pack: giftArt.sled,
      broken: giftArt.tornPaper,
      bits: { drawPiece: giftArt.scrap, colors: [YOLK, WHITE, RED] },
      party: [WHITE, YOLK, '#ff9db4', '#74b9f0']
    };
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
