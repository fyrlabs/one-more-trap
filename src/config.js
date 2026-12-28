// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// What someone running their own copy may want to change: holiday looks and their dates, where the code lives, and
// where visits are counted.
(function (Trap) {
  // Holiday looks, by the player's own calendar. To move one, change its days: month-day, first and last both included.
  // A look may run past the end of the year. The first one that fits the day is used.
  // A new name needs a theme of that name, in assets/themes/. On all other days it is the everyday kitchen.
  const LOOKS = [
    { name: 'christmas', first: '12-01', last: '12-30' },
    { name: 'newyear', first: '12-31', last: '01-03' }
  ];

  function lookOn(date, looks = LOOKS) {
    const day = [date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
    const fits = ({ first, last }) => (first <= last ? first <= day && day <= last : first <= day || day <= last);
    return (looks.find(fits) || { name: '' }).name;
  }

  Trap.config = {
    lookOn,
    SOURCE: 'https://github.com/fyrlabs/one-more-trap', // the feedback and contribute links go here
    // Visits are counted with GoatCounter, and only on this site, so other copies of the game send nothing.
    COUNTER: { site: 'onemoretrap.com', address: 'https://onemoretrap.goatcounter.com/count' },
    EGGS: 6, // in a carton
    FALL_FRAMES: 22, // how long an egg takes to drop to the next shelf, in sixtieths of a second
    TRAIL_FRAMES: 20, // how much of a toss stays visible
    HIT_FRAMES: 5, // how long everything holds still when an egg hits a trap
    HOME_JUMP: 0.36 // seconds from the last shelf into the bowl
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
