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

  // For drawings that react. swing: from 0 up to 1 and back to 0 in `seconds`. wobble: a shake that dies away.
  // closeness: 1 when the gap is 0, down to 0 at `reach` on either side.
  const swing = (since, seconds) => (since < seconds ? Math.sin(clamp(since / seconds, 0, 1) * Math.PI) : 0);
  const wobble = (since, seconds = 0.5) => (since < seconds ? Math.sin(since * 45) * (1 - since / seconds) : 0);
  const closeness = (gap, reach) => Math.max(0, 1 - Math.abs(gap) / reach);

  // How a runner holds itself, from one frame to the next. skids: its feet have slipped out from under it. When it hops off
  // something slippery they stay out until it lands. lean: in radians, back when it skids, and into whatever slows it down.
  const UPRIGHT = { lean: 0, skids: false };
  function postureOf({ slide, slowed, grounded, backward }, before) {
    const skids = grounded ? slide > 0 : before.skids && !backward,
      lean = skids ? (grounded ? -0.42 : -0.62) : slowed ? 0.22 : 0;
    return { lean: lerp(before.lean, lean, 0.3), skids };
  }

  Trap.math = { TAU, clamp, lerp, easeOut, easeOutBack, swing, wobble, closeness, UPRIGHT, postureOf };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
