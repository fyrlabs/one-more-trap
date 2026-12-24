// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// Where everything goes. The game draws in its own units: the screen is always 390 wide in the middle, and taller or wider
// than that when the window is.
(function (Trap) {
  const { FLOORS, SHELF, slotAt } = Trap.rules;

  const WIDTH = 390,
    MIN_HEIGHT = 722, // below this everything shrinks
    BOARD_LEFT = 24,
    FLOOR_HEIGHT = 104;

  Trap.layout = { WIDTH, BOARD_LEFT, FLOOR_HEIGHT };

  Trap.makeView = () => {
    const view = {
      ratio: 1, // screen dots to one of the page's pixels
      scale: 1, // the page's pixels to one of the game's units
      offset: 0, // the page's pixels to the left of the 390
      left: 0, // the edge of the screen: 0, or less when there is room beside the board
      width: WIDTH,
      height: MIN_HEIGHT,
      buttonsY: 38, // middle of the buttons at the top
      boardTop: 110,
      panelTop: 544, // under the board
      senderX: BOARD_LEFT + 22, // on top of the board, over the hole that runners drop through
      receiverX: BOARD_LEFT + 20, // on the bottom floor
      between: 0, // how far the clock is between two steps, 0 to 1

      resize(pageWidth, pageHeight, ratio) {
        view.ratio = ratio;
        view.scale = Math.min(pageWidth / WIDTH, pageHeight / MIN_HEIGHT);
        view.offset = (pageWidth - WIDTH * view.scale) / 2;
        view.left = -view.offset / view.scale;
        view.width = pageWidth / view.scale;
        view.height = pageHeight / view.scale;
        // Spare height goes above and below the board.
        const spare = Math.max(0, view.height - 710);
        view.boardTop = Math.max(110, 98 + spare * 0.4); // 110 keeps the buttons off the top edge
        view.buttonsY = view.boardTop - 72 - Math.min(12, spare * 0.12);
        view.panelTop = view.boardTop + FLOORS * FLOOR_HEIGHT + 18 + Math.min(18, spare * 0.15);
      },

      fromPage: (pageX, pageY) => [(pageX - view.offset) / view.scale, pageY / view.scale],

      ceilingY: floor => view.boardTop + floor * FLOOR_HEIGHT,
      shelfY: floor => view.boardTop + floor * FLOOR_HEIGHT + 94,
      // Eggs run to the right on the first floor, to the left on the next, and so on.
      facing: floor => (floor % 2 ? -1 : 1),
      alongX: (floor, distance) => (floor % 2 ? BOARD_LEFT + SHELF - distance : BOARD_LEFT + distance),
      slotX: ({ floor, slot }) => view.alongX(floor, slotAt(slot))
    };
    return view;
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
