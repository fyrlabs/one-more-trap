# One More Trap

A hen lays an egg. A chef waits below with a bowl. Everything in between is trying to break it.

Get one egg to the chef, add a trap, do it again, and send your kitchen to a friend.

<p align="center">
  <img src="docs/clip-kitchen.gif" width="32%" alt="Looping clip of the kitchen: an egg hops over the traps and lands in the chef's bowl, the player picks a rolling pin and puts it on the top shelf, and the next egg runs into it and cracks.">
  <img src="docs/clip-christmas.gif" width="32%" alt="A round in Santa's Gift Run: a gift hops down a snowy house to a child by the tree, the player adds icicles, and one of them drops in front of the next gift, which tears.">
  <img src="docs/clip-newyear.gif" width="32%" alt="A round at the New Year party: a balloon hops down a tower to a guest under a clock, fireworks go off, the player adds a disco ball, and the next balloon runs into it and pops.">
</p>
<p align="center"><b>Left:</b> the kitchen, all year. <b>Middle:</b> Santa's Gift Run, December 1 to 30. <b>Right:</b> the New Year party, December 31 to January 3. Each look has traps of its own.</p>

The twelve traps of each look:

<p align="center">
  <img src="docs/traps-kitchen.png" width="32%" alt="Forks, hot plate, cleaver, toaster, rolling pin, butter, syrup, pepper, grater, mouse, spatula and light switch, each beside an egg">
  <img src="docs/traps-christmas.png" width="32%" alt="Holly, fireplace, icicles, pop-up toy, snowball, ice, sticky candy, snow globe, nutcracker, toy train, seesaw and fairy lights, each beside a gift">
  <img src="docs/traps-newyear.png" width="32%" alt="Party hats, sparklers, dance floor, hanging stars, party popper, disco ball, frosting, helium, rocket, hedgehog, party blower and spotlight, each beside a balloon">
</p>

A one-thumb browser game. Plain JavaScript on a canvas, with no build step and no server. Visits to onemoretrap.com are counted with [GoatCounter](https://www.goatcounter.com), without cookies. Other copies of the game send nothing.

## Run it

Open `index.html`, or serve the folder with any static server. It works from a subfolder too.

## Try two combinations

Open `index.html#n-bdcafqhs` and press Play. Leave the first floor alone. The party popper carries the balloon over the hats. On the second floor, hold as you land, before the dance floor bounces you into the rocket. Try `index.html#k-bdca` for the toaster and forks.

A winged plus marks a spot where the runner can pass the dangers on that floor without a hop. The game tries the whole floor with no input when you pick a trap. A trail follows a toss, and two blue drops mean a close shave.

## How it fits together

```
index.html      the page, and the list of scripts in the order they load
src/            the code
assets/         the themes, the lettering, the icon and the link preview
docs/           the pictures in this README
test/  tools/   checks, and scripts that redraw the pictures or set the site's address
```

In `src/`, one job to a file, in the order they load:

| File | What it does |
| --- | --- |
| `config.js`, `math.js` | Holiday looks and their dates, and small sums |
| `rules.js` | What an egg does in each sixtieth of a second, and what every trap does to it |
| `looks.js` | How each look plays: its twelve traps, and what its runner is made of |
| `fairness.js` | Can a person get through this floor? Keeps unfair spots off the board |
| `kitchens.js` | Links, today's kitchen, and up to three traps on offer, each with a spot that is fair |
| `view.js`, `brush.js` | Where everything goes on the screen, and short names for canvas calls |
| `sound.js` | A small synth. No sound files |
| `flow.js`, `placing.js`, `run.js` | Starting and finishing a game, adding a trap, and one run of an egg |
| `sharing.js` | The words and the link a player sends |
| `board.js`, `screen.js`, `below.js` | Draw the kitchen, the whole screen, and what is under the board |
| `result.js` | The card at the end of a round |
| `chooser.js`, `panels.js`, `settings.js` | The "Pick a trap" panel, how to play, about, terms and settings |
| `input.js` | Turns touches, clicks and keys into moves |
| `game.js` | The state everything shares. Puts the parts together |
| `page.js`, `style.css` | Connect the game to the web page |

The scripts are plain files, not modules, so the game also opens straight from the folder. Most of them add a few functions to one shared `game` object. The pictures and the words are in `assets/themes/`, one folder to a theme.

A kitchen lives after the `#` in its link: a letter for its look, then two letters per trap, one for the spot and one for the kind. So a friend gets the same traps on any day. Add new kinds at the end of the list in `src/rules.js`, and leave a kind as it is once it is live, so a link stays the kitchen that somebody beat.

## Themes

A theme is what the game looks like and what it calls things: who sends the egg off, who waits for it, the room, the colors, and a drawing, a name, an emoji and a tip for each of its twelve traps. `src/looks.js` says which twelve those are. A trap does what the thing it looks like would do: a dance floor bounces a balloon, an icicle drops, a toy train can be ridden.

- `assets/themes/kitchen/`, the everyday one: a hen lays the egg, and a chef catches it in a bowl.
- `assets/themes/christmas/`, Santa's Gift Run, December 1 to 30: Santa drops a gift down the chimney, and a child waits for it by the tree.
- `assets/themes/newyear/`, the New Year party, December 31 to January 3: a host blows up a balloon at the top of a tower, and a guest waits for it under the clock.

A holiday theme shows on its own days, by the player's calendar. The days are in one short list, `LOOKS`, at the top of `src/config.js`. Players can switch it off in settings. Today's kitchen has the look of the day for everyone.

To add one, make a folder with a `theme.js` that has the same entries as the kitchen's, list its files in `index.html`, give it its days in `LOOKS`, and its link letter and twelve traps in `src/looks.js`. A drawing has to be as big as the part that counts, and has to move when a runner meets it.

## Contribute

Check the code, or suggest a design, an idea or a new trap. Open an issue: there is a short "Suggest a trap" form, and blank issues are fine too.

If you build a trap yourself:

- Add an entry at the **end** of `RULES` in `src/rules.js`. It holds all there is to the trap.
- Put it in a look in `src/looks.js`, in place of another. Links that hold the one that goes no longer open, so do this before the look is live.
- Give it a name and an emoji in `words.js`, and a drawing in `traps.js`, in that look's theme.
- Give it a loop in `src/chooser.js` if running straight into it doesn't show what it does.
- Never change or reorder the traps that are already there. Links people have sent depend on them.
- `npm test` must pass. When it lists floors that changed and you meant that, run `npm run record`.

## Test it

```
npm install
npm test
```

The same tests run on GitHub for every pull request.

`test/fair.js` builds kitchens the way players do and sends a steady but human player through every floor. It fails if any floor is close to impossible.

`node test/wings.js` builds eight-trap routes with seeds 1 to 40 in each look. It checks the wings, links and fair spots, then counts floors and whole routes that need no hop. With random choices, 9 of 160 New Year floors needed no hop. Favoring saves raised that to 52. Both still required input on every route in this sample.

For a longer check, run `node test/fair.js 90 2027`. These are simulated players. On `#n-aqcs`, the last safe start for a half-second hold is 10 frames after landing, down from 26 with the rocket alone (`#n-cs`). The timing test is in `test/feedback.js`.

`npm run pictures` redraws the icon, the link preview and the pictures above from the game itself. `node tools/readme.js newyear` redraws the pictures of one look.

`node test/sim.js christmas 6 0 30` plays 30 games each with simulated players: the Christmas look, six eggs, first kitchen.

## License

| What | Terms |
| --- | --- |
| The code: everything not listed below | [Apache License 2.0](LICENSE). Keep the [NOTICE](NOTICE) file with it. |
| The artwork: everything in `assets/themes/`, `assets/colors.js`, `assets/icon.png`, `assets/preview.png`, the pictures in `docs/`, and the look of the characters, the traps and the kitchen | All rights reserved |
| The name "One More Trap" | All rights reserved |
| The lettering in `assets/fonts/`: Bowlby One and Rubik | SIL Open Font License, with both texts in that folder |

**Drawing something for this game?** You may copy and change the artwork to prepare a contribution here. What you draw stays yours, and by sending it you let One More Trap use, change and publish it as part of the game.

**Made your own version?** Please give it its own name and art, and please link back to [onemoretrap.com](https://onemoretrap.com). The link is a request, not a condition.
