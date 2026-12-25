// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// The settings panel.
(function (Trap) {
  const { SOURCE } = Trap.config;
  const { WIDTH } = Trap.layout;
  const { clamp, lerp } = Trap.math;
  const { INK, PINE, WHITE, FAINT_INK } = Trap.colors;

  const ROW = 52,
    BAR = { left: 190, right: 322 }; // the volume slider

  Trap.parts.settings = game => {
    const { env, state, brush } = game;
    const { ctx, line, box, dot, text, title } = brush;

    const saveSwitch = (key, isOn) => env.store.set(key, isOn ? '1' : '0');

    // Each row is a switch, a slider, an action, a panel to open or a link to another site.
    function settingsRows() {
      const rows = [
        { type: 'switch', name: 'Sound', isOn: !state.muted, press: game.toggleMute },
        { type: 'slider', name: 'Volume' },
        env.buzz && { type: 'switch', name: 'Vibration', isOn: state.vibration, press: toggleVibration },
        { type: 'switch', name: 'Less motion', isOn: state.calm, press: toggleCalm },
        state.season && { type: 'switch', name: holidayLabel(), isOn: game.wantsHoliday(), press: game.toggleHoliday },
        // Today's kitchen can't be started over: it is one carton a day.
        state.kind !== 'daily' && { type: 'action', name: restartLabel(), press: game.restart },
        { type: 'panel', name: 'How to play', press: () => openFromHere('help') },
        { type: 'panel', name: 'About and privacy', press: () => openFromHere('about') },
        { type: 'panel', name: 'Terms and conditions', press: () => openFromHere('terms') },
        { type: 'link', name: 'Send feedback', press: () => env.visit?.(SOURCE + '/issues') },
        { type: 'link', name: 'Contribute on GitHub', press: () => env.visit?.(SOURCE) }
      ];
      return rows.filter(Boolean);
    }

    const openFromHere = name => game.openPanel(name, { from: 'settings', selected: state.selected });
    const restartLabel = () => (state.sureToRestart ? `${game.tapOrClick()} again to start over` : 'Restart');

    const holidayLabel = () => (state.look === game.lookNow() ? 'Holiday look' : 'Holiday look, next game');

    function toggleVibration() {
      state.vibration = !state.vibration;
      saveSwitch('buzz', state.vibration);
      game.buzz();
    }
    function toggleCalm() {
      state.calm = !state.calm;
      saveSwitch('calm', state.calm);
    }

    function pressRow(i) {
      const row = settingsRows()[i];
      if (!row?.press) return;
      if (row.type !== 'action') state.sureToRestart = false;
      row.press();
      game.sounds.pick();
      if (row.type === 'switch') env.say(`${row.name} ${row.isOn ? 'off' : 'on'}`);
    }

    // 0 to 1, in steps of a twentieth. Changing it also turns the sound back on.
    function setVolume(volume) {
      state.volume = clamp(Math.round(volume * 20) / 20, 0, 1);
      env.store.set('volume', state.volume);
      if (state.muted) game.toggleMute();
    }
    const isOnSlider = x => x > BAR.left - 24;
    const slideVolumeTo = x => setVolume((x - BAR.left) / (BAR.right - BAR.left));
    const volumeAloud = () => `Volume ${Math.round(state.volume * 100)} percent`;

    function settingsAloud() {
      const rows = settingsRows().map((row, i) => {
        if (row.type === 'slider') return `${i + 1}: ${volumeAloud()}.`;
        const setting = row.type === 'switch' ? (row.isOn ? ', on' : ', off') : '';
        return `${i + 1}: ${row.name}${setting}.`;
      });
      return 'Settings. ' + rows.join(' ');
    }

    function drawSettings() {
      const rows = settingsRows(),
        height = 66 + rows.length * ROW,
        y = game.drawEmptyPanel(35, 320, height);
      title('Settings', WIDTH / 2, y + 30, 22);
      rows.forEach((row, i) => drawRow(row, i, y + 56 + i * ROW));
      game.addPanelButtons(35, y, 320, height);
    }

    function drawRow(row, i, y) {
      const middle = y + 23;
      box(47, y, 296, 46, 12, game.theme().colors.card);
      if (state.selected === i) line(INK, 3);
      text(row.name, 63, middle + 1, 16.5, INK, 'left');
      controls[row.type]?.(middle, row);
      game.hotspots.push({
        x: 47,
        y,
        width: 296,
        height: 46,
        isSlider: row.type === 'slider',
        press: () => pressRow(i)
      });
    }

    const controls = {
      switch(y, { isOn }) {
        box(281, y - 13, 46, 26, 13, isOn ? PINE : FAINT_INK);
        dot(isOn ? 314 : 294, y, 10, WHITE);
      },
      slider(y) {
        const x = lerp(BAR.left, BAR.right, state.volume),
          color = state.muted ? FAINT_INK : PINE;
        box(BAR.left, y - 3, BAR.right - BAR.left, 6, 3, FAINT_INK);
        box(BAR.left, y - 3, x - BAR.left, 6, 3, color);
        dot(x, y, 11.5, color);
        dot(x, y, 9, WHITE);
      },
      panel(y) {
        startArrow();
        ctx.moveTo(314, y - 7);
        ctx.lineTo(321, y);
        ctx.lineTo(314, y + 7);
        line(INK, 3);
      },
      link(y) {
        startArrow();
        ctx.moveTo(310, y + 6);
        ctx.lineTo(321, y - 5);
        ctx.moveTo(313, y - 5.5);
        ctx.lineTo(321.5, y - 5.5);
        ctx.lineTo(321.5, y + 3);
        line(INK, 3);
      }
    };
    function startArrow() {
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
    }

    Object.assign(game, {
      settingsRows,
      pressRow,
      setVolume,
      isOnSlider,
      slideVolumeTo,
      volumeAloud,
      settingsAloud,
      drawSettings
    });
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
