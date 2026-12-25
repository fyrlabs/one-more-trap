// The same numbers on every run, so a failure can be repeated.
function randomFrom(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

module.exports = { randomFrom };
