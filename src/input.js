// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// Turns touches, clicks and keys into moves.
(function (Trap) {
  const HOP_KEYS = [' ', 'ArrowUp'];
  const isConfirm = key => key === 'Enter' || key === ' ';

  // 1 for the arrows that go on, -1 for the ones that go back, 0 for any other key.
  function directionOf(key) {
    if (key === 'ArrowRight' || key === 'ArrowDown') return 1;
    return key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 0;
  }
  // The next place in a list that goes around. -1 is before the first one.
  function move(index, direction, length) {
    if (index < 0) return direction > 0 ? 0 : length - 1;
    return (index + direction + length) % length;
  }

  Trap.parts.input = game => {
    const { env, view, state } = game;

    const hotspotAt = (x, y) =>
      game.hotspots.find(spot => x >= spot.x && x <= spot.x + spot.width && y >= spot.y && y <= spot.y + spot.height);

    // Changes with every new screen, so a click counts only on the screen where the finger went down.
    const screenId = () => [state.mode, state.modeSince, state.panel].join();

    // pageX and pageY are left out when a key was pressed.
    function press(pageX, pageY) {
      game.wakeSound();
      state.pressedOn = screenId();
      if (pageX !== undefined) {
        const [x, y] = view.fromPage(pageX, pageY),
          hotspot = hotspotAt(x, y);
        state.dragging = state.panel === 'settings' && !!hotspot?.isSlider && game.isOnSlider(x);
        if (state.dragging) game.slideVolumeTo(x);
        if (hotspot) return;
      }
      if (state.panel) return;
      // A key starts the round from anywhere. A finger or a mouse has the Play button.
      if (state.mode === 'ready') return pageX === undefined && game.launch();
      if (state.mode === 'run') state.holding = state.pressed = true;
    }

    function drag(pageX, pageY) {
      if (state.dragging) game.slideVolumeTo(view.fromPage(pageX, pageY)[0]);
    }

    function release() {
      state.holding = false;
      if (state.dragging) game.sounds.pick(); // lets the player hear the new volume
      state.dragging = false;
    }

    function click(pageX, pageY) {
      if (state.pressedOn !== screenId()) return;
      const [x, y] = view.fromPage(pageX, pageY),
        hotspot = hotspotAt(x, y);
      if (hotspot) return hotspot.press();
      if (state.mode === 'build') game.place(spotNear(x, y));
    }

    const spotNear = (x, y) =>
      state.spots.find(spot => {
        const shelf = view.shelfY(spot.floor);
        return spot.state === 'open' && Math.abs(x - view.slotX(spot)) <= 25 && y < shelf + 5 && y > shelf - 95;
      });

    // Answers true when the key did something, so that the page leaves it alone.
    function pressKey(key, isRepeat) {
      if (isRepeat) return key === ' ';
      if (state.panel) return panelKey(key);
      if (key === 's' || key === '?' || key === 'h') return did(game.openPanel, key === 's' ? 'settings' : 'help');
      if (state.mode === 'pick') return pickKey(key) || otherKey(key);
      if (state.mode === 'build') return buildKey(key);
      return otherKey(key);
    }
    function releaseKey(key) {
      if (HOP_KEYS.includes(key)) release();
    }

    function did(action, ...values) {
      action(...values);
      return true;
    }

    function panelKey(key) {
      if (state.panel === 'settings' && settingsKey(key)) return true;
      if (['Escape', 'Backspace', 'Enter', ' '].includes(key)) game.goBack();
      if (['?', 'h', 's'].includes(key)) game.closePanel();
      return key !== 'Tab';
    }

    function settingsKey(key) {
      const rows = game.settingsRows(),
        direction = directionOf(key),
        isSideways = key === 'ArrowLeft' || key === 'ArrowRight';
      if (/^[0-9]$/.test(key)) return did(game.pressRow, key === '0' ? 9 : +key - 1);
      if (isSideways && rows[state.selected]?.type === 'slider') {
        game.setVolume(state.volume + direction * 0.1);
        game.sounds.pick();
        return did(env.say, game.volumeAloud());
      }
      if (direction) {
        state.selected = move(state.selected, direction, rows.length);
        return true;
      }
      if (isConfirm(key) && state.selected >= 0) return did(game.pressRow, state.selected);
      return false;
    }

    function pickKey(key) {
      const direction = directionOf(key);
      if (direction) {
        state.aim = move(state.aim, direction, state.offered.length);
        const { name, does } = game.wordsFor(state.offered[state.aim]);
        return did(env.say, `${name}. ${does}`);
      }
      if (isConfirm(key)) return did(game.choose, state.aim);
      return offerKey(key);
    }

    const offerKey = key => ['1', '2', '3'].includes(key) && did(game.choose, +key - 1);

    function buildKey(key) {
      if (offerKey(key)) return true;
      if (key === 'Escape' || key === 'Backspace') return did(game.showOffer);
      const direction = directionOf(key),
        open = [...state.spots.keys()].filter(i => state.spots[i].state === 'open');
      if (!open.length) return false;
      if (direction) {
        state.aim = open[move(open.indexOf(state.aim), direction, open.length)];
        const { floor, slot } = state.spots[state.aim];
        env.say(`Floor ${floor + 1}, spot ${slot + 1}.`);
        return true;
      }
      return isConfirm(key) && did(game.place, state.spots[state.aim]);
    }

    function resultKey(key) {
      if (!game.isSettled()) return HOP_KEYS.includes(key); // still meant for the egg
      if (isConfirm(key)) return did(state.mode === 'back' ? game.goOn : game.playAgain);
      if (key === 'c') return did(game.send);
      if (key === 'n' && (game.canRetryChallenge() || state.kind === 'practice')) return did(game.newRound);
      if (state.mode === 'over' && key === 'd') return did(game.startDaily);
      return HOP_KEYS.includes(key);
    }

    function otherKey(key) {
      const { mode } = state;
      if (key === 'm') return did(game.toggleMute);
      if (mode === 'back' || mode === 'over') return resultKey(key);
      if (mode === 'ready' && key === 'd') return did(game.startDaily);
      if (mode === 'ready' && key === 'Enter') return did(press);
      return HOP_KEYS.includes(key) && did(press);
    }

    Object.assign(game, { press, drag, release, click, pressKey, releaseKey });
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
