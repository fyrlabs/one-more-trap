// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// Sound: a small synth, made only after the first tap. Nothing is loaded.
(function (Trap) {
  Trap.parts.sound = game => {
    const { env, state } = game;
    let audio = null;

    // Browsers allow sound only from a tap or a key.
    function wakeSound() {
      if (!audio && env.audio) {
        try {
          audio = env.audio();
        } catch {
          return; // the game plays fine without sound
        }
      }
      if (audio?.state === 'suspended') audio.resume();
    }

    const isSilent = () => !audio || state.muted || !state.volume;

    // Slides from one pitch to another. Pitches in Hz, times in seconds.
    function tone(from, to, seconds, shape = 'sine', loudness = 0.16, delay = 0) {
      if (isSilent()) return;
      const start = audio.currentTime + delay,
        oscillator = audio.createOscillator(),
        gain = audio.createGain();
      oscillator.type = shape;
      oscillator.frequency.setValueAtTime(from, start);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + seconds);
      gain.gain.setValueAtTime(loudness * state.volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + seconds);
    }

    // Fading noise around one pitch.
    const noise = Trap.kitchens.seeded(73);
    function hiss(seconds, pitch, loudness = 0.2, delay = 0) {
      if (isSilent()) return;
      const length = Math.floor(audio.sampleRate * seconds),
        buffer = audio.createBuffer(1, length, audio.sampleRate),
        samples = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) samples[i] = (noise() * 2 - 1) * (1 - i / length);
      const source = audio.createBufferSource(),
        filter = audio.createBiquadFilter(),
        gain = audio.createGain();
      filter.type = 'bandpass';
      filter.frequency.value = pitch;
      gain.gain.value = loudness * state.volume;
      source.buffer = buffer;
      source.connect(filter).connect(gain).connect(audio.destination);
      source.start(audio.currentTime + delay);
    }

    // A small winch, one click for each tug.
    const reel = () => {
      for (let i = 0; i < 5; i++) hiss(0.02, 2900, 0.05, 0.32 + i * 0.133);
    };

    const sounds = {
      hop: () => tone(300, 620, 0.13, 'triangle', 0.17),
      thud: () => tone(150, 70, 0.07, 'sine', 0.2),
      sneeze() {
        hiss(0.12, 2600, 0.3);
        tone(500, 900, 0.1, 'triangle', 0.1);
      },
      pepper: () => hiss(0.1, 5200, 0.12),
      flip() {
        tone(500, 160, 0.3, 'triangle', 0.14);
        hiss(0.05, 1200, 0.2);
      },
      dark() {
        hiss(0.03, 3000, 0.5);
        tone(700, 90, 0.25, 'square', 0.04, 0.02);
      },
      toast() {
        tone(180, 900, 0.18, 'square', 0.06);
        hiss(0.05, 1800, 0.2);
      },
      slip: () => tone(900, 1500, 0.22, 'sine', 0.07),
      stick: () => tone(170, 95, 0.16, 'triangle', 0.12),
      strain: () => tone(130, 215, 0.14, 'triangle', 0.13),
      // These fall every second or so, so they are soft.
      chop() {
        tone(170, 60, 0.09, 'triangle', 0.13);
        hiss(0.04, 1700, 0.13);
        reel();
      },
      smash() {
        hiss(0.08, 5200, 0.12);
        tone(1700, 1100, 0.09, 'triangle', 0.04, 0.02);
      },
      gust: () => hiss(0.22, 1300, 0.24),
      storm: () => hiss(0.5, 900, 0.16),
      board() {
        tone(620, 620, 0.09, 'triangle', 0.1);
        tone(780, 780, 0.14, 'triangle', 0.1, 0.1);
      },
      dance: () => tone(260, 390, 0.1, 'square', 0.05),
      float: () => tone(330, 990, 0.5, 'sine', 0.1),
      push() {
        tone(240, 200, 0.26, 'sawtooth', 0.05);
        hiss(0.2, 1500, 0.08);
      },
      crack() {
        hiss(0.09, 2200, 0.6);
        hiss(0.22, 600, 0.35, 0.04);
        tone(240, 60, 0.25, 'triangle', 0.2, 0.03);
      },
      win: () => [523, 659, 784, 1047].forEach((pitch, i) => tone(pitch, pitch, 0.16, 'triangle', 0.14, i * 0.07)),
      pick: () => tone(420, 520, 0.06, 'triangle', 0.1),
      place() {
        tone(120, 50, 0.16, 'sine', 0.35);
        hiss(0.06, 900, 0.3);
      },
      over: () =>
        [392, 330, 262].forEach((pitch, i) => tone(pitch, pitch * 0.98, 0.22, 'triangle', 0.13, 0.25 + i * 0.16))
    };

    function toggleMute() {
      state.muted = !state.muted;
      env.store.set('mute', state.muted ? '1' : '0');
    }

    Object.assign(game, { wakeSound, sounds, toggleMute });
  };
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
