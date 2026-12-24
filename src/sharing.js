// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// Sharing: the words and the link a player sends. The share sheet itself is in page.js.
(function (Trap) {
  const { FLOORS, SLOTS, TRAPS } = Trap.rules;
  const { encode, dateOf } = Trap.kitchens;

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // A friend may see another theme, so a message names nothing that only one theme has.
  const EMOJI = {
    forks: '🍴',
    burner: '🔥',
    cleaver: '🔪',
    toaster: '🍞',
    pin: '🥖',
    butter: '🧈',
    syrup: '🍯',
    pepper: '🌶️',
    grater: '🧀',
    mouse: '🐭',
    spatula: '🥞',
    lights: '💡'
  };
  const BROKEN = '💥',
    HOME = '⭐';

  // The kitchen in emoji, a line for each floor, drawn the way it looks: eggs run to the left on every other one.
  function picture(kitchen) {
    const lines = [];
    for (let floor = 0; floor < FLOORS; floor++) {
      const line = Array(SLOTS).fill('▫️');
      for (const trap of kitchen) if (trap.floor === floor) line[trap.slot] = EMOJI[TRAPS[trap.kind]];
      lines.push((floor % 2 ? line.reverse() : line).join(''));
    }
    return lines.join('\n');
  }

  Trap.parts.sharing = game => {
    const { env, state } = game;

    const count = (n, thing) => `${n} ${thing}${n === 1 ? '' : 's'}`;

    function dayName(day) {
      const date = dateOf(day);
      return `${MONTHS[date.getMonth()]} ${date.getDate()}`;
    }

    // Today's result, in the order it happened.
    const resultLine = () => state.log.map(broken => BROKEN.repeat(broken)).join(HOME);

    function link(beat) {
      const passes = Math.min(99, (state.challenge?.passes || 0) + 1);
      return `#h-${encode(state.kitchen)}-${beat ? 'b' : 'x'}${passes}`;
    }

    function dare(beat) {
      const addedOne = state.kitchen.length > state.sentTraps;
      if (state.kind !== 'friend')
        return beat ? 'I got through this. Can you?' : 'I lost all six tries on this. Can you get through?';
      if (!state.beatFriend) return 'This one beat me too. Can you get through?';
      if (!addedOne) return 'I got through this. Can you?';
      return beat ? 'I beat yours and added a trap. Your turn.' : 'I beat yours, but not the trap I added. Can you?';
    }

    // {title, text, link}: the words, and the part of the address after the site's own.
    function message() {
      if (state.kind === 'daily') {
        const result = state.beaten ? `I beat ${count(state.beaten, 'trap')}` : 'it beat me';
        return {
          title: "Share today's result",
          text: `${env.name}, ${dayName(state.day)}: ${result}\n${resultLine()}`,
          link: '#today'
        };
      }
      const beat = state.beaten === state.kitchen.length,
        signature = `${env.name}, ${count(state.kitchen.length, 'trap')}`;
      return {
        title: state.mode === 'back' ? 'Send it back' : 'Send it to a friend',
        text: [dare(beat), picture(state.kitchen), signature].join('\n\n'),
        link: link(beat)
      };
    }

    const send = () => env.send(message());

    Object.assign(game, { count, dayName, message, send });
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
