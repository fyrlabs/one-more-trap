# One More Trap

A hen lays an egg. A chef waits below with a bowl. Everything in between is trying to break it.

Get one egg to the chef, add a trap, do it again, and send your kitchen to a friend.

<p align="center">
  <img src="docs/clip-kitchen.gif" width="32%" alt="Looping clip of the kitchen: an egg hops over the traps and lands in the chef's bowl, the player picks a rolling pin and puts it on the top shelf, and the next egg runs into it and cracks.">
  <img src="docs/clip-christmas.gif" width="32%" alt="The same round in Santa's Gift Run: a gift hops down a snowy house to a child by the tree, the player adds a snowball, and the next gift runs into it and tears.">
  <img src="docs/clip-newyear.gif" width="32%" alt="The same round at the New Year party: a balloon hops down a tower to a guest under a clock, fireworks go off, the player adds a disco ball, and the next balloon runs into it and pops.">
</p>
<p align="center"><b>Left:</b> the kitchen, all year. <b>Middle:</b> Santa's Gift Run, December 1 to 30. <b>Right:</b> the New Year party, December 31 to January 3. The same round, in three looks.</p>

The twelve traps, in all three:

<p align="center">
  <img src="docs/traps-kitchen.png" width="32%" alt="Forks, hot plate, cleaver, toaster, rolling pin, butter, syrup, pepper, grater, mouse, spatula and light switch, each beside an egg">
  <img src="docs/traps-christmas.png" width="32%" alt="Candy canes, fireplace, icicles, pop-up toy, snowball, ice, sticky candy, snow globe, little tree, toy train, seesaw and fairy lights, each beside a gift">
  <img src="docs/traps-newyear.png" width="32%" alt="Party hats, dance floor, hanging stars, party popper, disco ball, confetti, frosting, glitter, rocket, hedgehog, party blower and spotlight, each beside a balloon">
</p>

A one-thumb browser game. Plain JavaScript on a canvas, with no build step and no server. Visits to onemoretrap.com are counted with [GoatCounter](https://www.goatcounter.com), without cookies. Other copies of the game send nothing.

## Run it

Open `index.html`, or serve the folder with any static server. It works from a subfolder too.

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
| `fairness.js` | Can a person get through this floor? Keeps unfair spots off the board |
| `kitchens.js` | Links, today's kitchen, and the three traps on offer |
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

A kitchen lives after the `#` in its link: two letters per trap, one for the spot and one for the kind. Add new kinds at the end of the list in `src/rules.js` and never change how an old one behaves, so every link already sent keeps working.

## Themes

A theme is what the game looks like and what it calls things: who sends the egg off, who waits for it, the room, the colors, and a drawing, a name and a tip for each of the twelve traps. It never changes a rule, so a link opens the same kitchen in every theme.

- `assets/themes/kitchen/`, the everyday one: a hen lays the egg, and a chef catches it in a bowl.
- `assets/themes/christmas/`, Santa's Gift Run, December 1 to 30: Santa drops a gift down the chimney, and a child waits for it by the tree.
- `assets/themes/newyear/`, the New Year party, December 31 to January 3: a host blows up a balloon at the top of a tower, and a guest waits for it under the clock.

A holiday theme shows on its own days, by the player's calendar. The days are in one short list, `LOOKS`, at the top of `src/config.js`. Players can switch it off in settings.

To add one, make a folder with a `theme.js` that has the same entries as the kitchen's, list its files in `index.html`, and give it its days in `LOOKS`. A trap may look like anything, as long as the drawing is as big as the part that counts.

## Contribute

Check the code, or suggest a design, an idea or a new trap. Open an issue: there is a short "Suggest a trap" form, and blank issues are fine too.

If you build a trap yourself:

- Add it at the **end** of `TRAPS` in `src/rules.js`, and its rule to `TOUCH` below it.
- Give it a name in `words.js` and a drawing in `traps.js` in every theme, and an emoji in `src/sharing.js`.
- Never change or reorder the traps that are already there. Links people have sent depend on them.
- `node test/fair.js` must pass. It checks that no kitchen a player can build is close to impossible.

## Test it

```
npm install
npm test
```

The same tests run on GitHub for every pull request.

`test/fair.js` builds kitchens the way players do and sends a steady but human player through every floor. It fails if any floor is close to impossible.

`npm run pictures` redraws the icon, the link preview and the pictures above from the game itself. `node tools/readme.js newyear` redraws the pictures of one look.

`node test/sim.js 6 0 30` plays 30 games each with simulated players: six eggs, first kitchen.

## License

| What | Terms |
| --- | --- |
| The code: everything not listed below | [Apache License 2.0](LICENSE). Keep the [NOTICE](NOTICE) file with it. |
| The artwork: everything in `assets/themes/`, `assets/colors.js`, `assets/icon.png`, `assets/preview.png`, the pictures in `docs/`, and the look of the characters, the traps and the kitchen | All rights reserved |
| The name "One More Trap" | All rights reserved |
| The lettering in `assets/fonts/`: Bowlby One and Rubik | SIL Open Font License, with both texts in that folder |

**Drawing something for this game?** You may copy and change the artwork to prepare a contribution here. What you draw stays yours, and by sending it you let One More Trap use, change and publish it as part of the game.

**Made your own version?** Please give it its own name and art, and please link back to [onemoretrap.com](https://onemoretrap.com). The link is a request, not a condition.
