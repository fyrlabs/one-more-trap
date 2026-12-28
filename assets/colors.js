// Copyright 2026 Sathvik Cheela. All rights reserved: the artwork is not under the project's Apache license.
// You may change it to suggest something for this game. See "License" in README.md.
// Colors that every theme shares. A theme adds its own for the room, the walls and the cards.
(function (Trap) {
  Trap.colors = {
    INK: '#17302f',
    CREAM: '#fff3dc',
    STEEL: '#e6eff0',
    STEEL_DARK: '#a9bfc1',
    SHELL: '#fffaf0',
    FLUSHED: '#ffe0d2', // a runner about to sneeze
    YOLK: '#ffb822',
    RED: '#d92f45',
    PINE: '#1f8f5f',
    WOOD: '#e0a164',
    WOOD_DARK: '#b97a42',
    WHITE: '#fff',
    DARK: '#062322', // a floor with the light off
    SHADE: 'rgba(23,48,47,.55)', // over the game while a panel is open
    FAINT_INK: 'rgba(23,48,47,.3)'
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
