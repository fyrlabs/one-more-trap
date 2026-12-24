// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// Small sums used all over the place.
(function (Trap) {
  const TAU = Math.PI * 2;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const lerp = (from, to, part) => from + (to - from) * part;

  // Both start fast and settle. easeOutBack goes a little too far first, like something landing with a bounce.
  const easeOut = part => 1 - Math.pow(1 - clamp(part, 0, 1), 3);
  const easeOutBack = part => {
    const overshoot = 1.9,
      left = clamp(part, 0, 1) - 1;
    return 1 + (overshoot + 1) * left * left * left + overshoot * left * left;
  };

  Trap.math = { TAU, clamp, lerp, easeOut, easeOutBack };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
