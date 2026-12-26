# Trap mechanics

Each row groups skins that use one rule. Names in different columns can mean exactly the same behavior. The egg and gift both jump at 430 with gravity 1500. The balloon jumps at 380 with gravity 1150. All travel at 158 units/s on a clear shelf. The simulation steps at 60 Hz. Heights are measured from the shelf, and positive vertical speeds point up. Unlisted motion stays unchanged.

| Link ID and rule | New Year | Kitchen | Christmas | Physical effect and visual response |
| --- | --- | --- | --- | --- |
| 0 `forks` | Party hats | Forks | Holly | Fixed 24 wide, 15 high. Cones lift, tines jab or leaves spread. |
| 1 `burner` | Sparklers | Hot plate | Fireplace | Fixed 48 wide, 4 high. Sparks or flames flare as the runner passes. |
| 2 `cleaver` | Falling star | Cleaver | — | Drops on a 76-frame clock. A 22-high obstacle reels up in jerks after impact. |
| 3 `toaster` | Party popper | Toaster | Pop-up toy | Shelf contact launches at +450. Confetti fires, toast springs or the lid opens. |
| 4 `pin` | Disco ball¹ | Rolling pin | — | Rolls toward the runner at 80 from the start. A 24 × 14 obstacle with spinning facets or rolling wood. |
| 5 `butter` | — | Butter | Ice | Accelerates immediately to 1.5× pace for 40 grounded ticks. Speed carries through flight. Feet skid, butter slips or ice cracks. |
| 6 `syrup` | Frosting | Honey | Sticky candy | Halves shelf speed, blocks takeoff while inside and clears a slide on first contact. Strings stretch and the runner strains. |
| 7 `pepper` | — | Pepper | — | Below 44, primes a +330 sneeze 24 ticks later, even in flight. Shaker rattles and puffs. |
| 8 `grater` | — | Grater | Nutcracker | Fixed 24 wide, 37 high. Grater rattles or jaws snap. |
| 9 `mouse` | Hedgehog | Mouse | — | Runs away at 80, 13 high. Spines rise or mouse jumps as the gap closes. |
| 10 `spatula` | — | Spatula | Seesaw | Every shelf contact flips the runner back at −170 horizontally and +330 vertically. The lever kicks and the runner turns over. |
| 11 `lights` | Spotlight | Light switch | Fairy lights | Visibility only. The switch trips and a moving pool of light follows the runner. |
| 12 `icicle` | — | — | Icicle | Same 76-tick clock as the cleaver. Shatters into a 14-high melting heap and regrows overhead. |
| 13 `snowball` | — | — | Snowball | Rolls toward the gift at 80. Radius grows from 7 to 16 at 8 units/s, visibly widening and raising the contact area. |
| 14 `storm` | — | — | Snow globe | Airborne forward pace ×0.65 within 40. Blowing snow thickens. |
| 15 `train` | — | — | Toy train | Drives away at 80. Side contact breaks, landing on the 16-high roof carries the gift. The train whistles. |
| 16 `dance` | Dance floor | — | — | Repeated +170 low bounces unless a press is buffered. Tiles compress and ripple. |
| 17 `helium` | Helium | — | — | Launches at +260 with 0.3× gravity for up to 36 ticks. A tank fills the balloon as it rises. |
| 18 `rocket` | Rocket | — | — | Waits 14 ticks, then flies toward the balloon at 235. Fuse and exhaust mark takeoff. Contact band is 5–19 high and 32 wide. |
| 19 `blower` | Party blower | — | — | Unrolls up to 44 ahead of its center. Repeats a low backward push at −170 horizontally and +153 vertically. |
| 20 `downdraft` | Party fan² | — | — | Within 19 horizontally and above 26, pulls vertical speed 65% toward −315 once. The fan spins up and its ribbons straighten with the gust. |

¹ The Disco ball remains playable in links, saved routes, seeded starts and daily choices. ² The fan takes that place in free and friend offers. Each of those rosters has twelve choices. The help collection covers all thirteen New Year IDs. New links containing ID 20 require an updated client.

## Why change one slot?

No two entries in any one roster were exact copies. The closest New Year overlap was two low hazards coming toward the player. In the middle slot the Disco ball and Rocket allowed 29 and 27 consecutive long-press starts respectively. Their arrival times differ, but both ask for an early hop. The fan instead acts on existing vertical speed. It ignores ground travel, has no knowledge of other traps and never changes the player's controls.

The popper and helium both reach the ceiling, but differ in lift, gravity and landing time. The dance floor can bounce repeatedly. Each gives a different timing problem. In the Kitchen and Christmas sets the three fixed contact rules share a collision check, with a meaningful difference between width and height. In the middle slot a seven-tick tap offers 14, 9 and 4 start frames for low, wide and tall respectively. The train adds a rideable roof to pursuit. The light switch and its skins change visibility only. No further roster cuts were made.

## Verification

The single and pair records in `test/record` include the old rules in their original order. New Year adds only the new rule and its ordered pairs. `test/feedback.js` checks unassisted launches, narrowed timing windows, changes of landing time, neutral placement, separate daily choices and reduced motion. `test/discovery.js` uses the real offer and checks every open placement, including choices a deliberately greedy simulated player would make. Fully automatic routes are possible. Samples measure outcomes under a particular policy and cannot establish a maximum or a population rate.

- `node test/discovery.js 701 40 newyear` sampled seeds 701–740. Random play crossed 6 of 160 floors unassisted at eight traps and 4 at fourteen. The greedy test player crossed 48 and 35 respectively. Neither sample produced a fully automatic route. A separate replay using the original offers with seed 132 verifies **all four floors without a tap at fourteen traps**. The seed drives offers only in that replay. The ten choices also matter.
- `node test/fair.js 90 87331` passed. It checked 1,804 Kitchen, 319 Christmas and 565 New Year floor configurations, including the versions without soft traps. The lowest observed success rates over 60 simulated attempts were 73%, 72% and 78% respectively. Counts vary with CPU speed.
- In Chromium 158 mobile emulation, a 390 × 844 touch run and an 844 × 390 reduced-motion keyboard run placed the same fan and reached the same collision. Both exercised touch dragging and help, with no page scroll or JavaScript errors. The launch trail reached 20 samples in portrait and stayed empty with reduced motion. These were browser checks, with no physical phone or Safari testing.
- `taskset -c 0,1 npm test` passed all 84 tests. The CPU limit kept the short timed samples above their minimum while other checks ran. An earlier concurrent run sampled too few floors. The test thresholds are unchanged.
- Compared against `0a52781` in a separate checkout, each theme matched days 1–400 byte for byte and 400 ready-made codes with seeds 9085–9484 cycling through sizes 7, 8, 12, 13 and 6. Days 8–11 and every tenth day also matched 301 daily offers per theme, including spot states, taking the first open spot of the first card through 14 traps. These checks cover the sampled paths, not every possible continuation.
