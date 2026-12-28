// Copyright 2026 Sathvik Cheela. SPDX-License-Identifier: Apache-2.0
// Connects the game to the web page: canvas, clock, input events, saved values and the share sheet. Loaded last.
(function (Trap) {
  const { TICK } = Trap.rules;
  const LONGEST_FRAME = 0.1, // seconds. After a longer gap, such as a sleeping tab, the game just carries on
    MAX_RATIO = 3;

  const byId = id => document.getElementById(id);
  const canvas = byId('game'),
    sharePanel = byId('share'),
    spoken = byId('say');
  const isTouchFirst = matchMedia('(pointer: coarse)').matches,
    lessMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // A browser may refuse to keep anything. The game then plays on without saves.
  const SAVED = 'one-more-trap-';
  const store = {
    get(key, unavailable = null) {
      try {
        return localStorage.getItem(SAVED + key);
      } catch {
        return unavailable;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(SAVED + key, value);
        return true;
      } catch {
        return false; // play on without a save
      }
    }
  };

  // Sharing: the device's own share sheet on phones, otherwise a small panel with copy and direct links.
  const address = () => (document.querySelector('meta[property="og:url"]')?.content || location.href).split('#')[0];

  function share(message) {
    if (!navigator.share || !isTouchFirst) return openSharePanel(message);
    navigator.share({ text: message.text, url: address() + message.link }).catch(error => {
      if (error?.name !== 'AbortError') openSharePanel(message); // AbortError: the player closed the sheet
    });
  }

  function openSharePanel({ title, text, link }) {
    const url = address() + link,
      everything = text + '\n' + url,
      [firstLine] = text.split('\n'),
      encode = encodeURIComponent;
    byId('share-title').textContent = title;
    byId('words').value = everything;
    byId('copy').textContent = 'Copy message and link';
    byId('to-whatsapp').href = 'https://wa.me/?text=' + encode(everything);
    byId('to-x').href = `https://x.com/intent/post?text=${encode(text)}&url=${encode(url)}`;
    byId('to-reddit').href = `https://www.reddit.com/submit?url=${encode(url)}&title=${encode(firstLine)}`;
    sharePanel.hidden = false;
    byId('copy').focus();
  }

  function closeSharePanel() {
    sharePanel.hidden = true;
    canvas.focus();
  }

  async function copyMessage() {
    const words = byId('words');
    try {
      await navigator.clipboard.writeText(words.value);
      byId('copy').textContent = 'Copied';
    } catch {
      words.focus();
      words.select();
      byId('copy').textContent = game.state.touch
        ? 'Press and hold the text to copy'
        : 'The text is selected, ready to copy';
    }
  }

  byId('copy').onclick = copyMessage;
  byId('close').onclick = closeSharePanel;
  sharePanel.onclick = event => {
    if (event.target === sharePanel) closeSharePanel();
  };

  const game = Trap.makeGame({
    ctx: canvas.getContext('2d'),
    name: document.title,
    hash: location.hash,
    store,
    send: share,
    say(words) {
      spoken.textContent = words;
    },
    visit(url) {
      Object.assign(document.createElement('a'), { href: url, target: '_blank', rel: 'noopener' }).click();
    },
    // Computers may have the call but nothing to shake.
    buzz: navigator.vibrate && isTouchFirst ? ms => navigator.vibrate(ms) : null,
    now: () => performance.now(),
    audio: () => new (window.AudioContext || window.webkitAudioContext)(),
    calm: () => lessMotion.matches,
    touch: isTouchFirst
  });
  Trap.game = game;

  function fitCanvas() {
    const { clientWidth: width, clientHeight: height } = canvas,
      ratio = Math.min(MAX_RATIO, window.devicePixelRatio || 1);
    if (!width || !height) return;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    game.view.resize(width, height, ratio);
  }
  new ResizeObserver(fitCanvas).observe(canvas);
  fitCanvas();

  // Pull down to refresh. Only while no round is in play, so a finger that slips while hopping never ends one.
  const PULL = 110, // how far, in the page's pixels
    pullSign = byId('pull');
  let pull = null; // where the finger went down, and how far it has pulled: {x, y, far}

  function startPull({ pointerType, clientX: x, clientY: y }) {
    const isBetweenRounds = !game.state.panel && ['ready', 'over'].includes(game.state.mode);
    pull = pointerType === 'touch' && isBetweenRounds ? { x, y, far: 0 } : null;
  }
  function movePull({ clientX, clientY }) {
    if (!pull) return;
    const down = clientY - pull.y;
    pull.far = down > Math.abs(clientX - pull.x) ? Math.min(down, PULL) : 0;
    pullSign.hidden = pull.far < 10;
    pullSign.dataset.ready = pull.far === PULL;
    pullSign.style.transform = `translate(-50%, ${pull.far * 0.7}px) rotate(${pull.far * 2}deg)`;
  }
  function endPull(isLetGo) {
    if (isLetGo && pull?.far === PULL) return location.reload();
    pull = null;
    pullSign.hidden = true;
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.pointerType) game.state.touch = event.pointerType !== 'mouse'; // a laptop may have both
    if (!event.isPrimary || event.button) return;
    startPull(event);
    game.press(event.offsetX, event.offsetY);
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // the finger is already gone
    }
  });
  canvas.addEventListener('pointermove', event => {
    if (!event.isPrimary) return;
    movePull(event);
    game.drag(event.offsetX, event.offsetY);
  });
  for (const name of ['pointerup', 'pointercancel'])
    canvas.addEventListener(name, event => {
      if (!event.isPrimary) return;
      endPull(name === 'pointerup');
      game.release();
    });
  canvas.addEventListener('click', event => game.click(event.offsetX, event.offsetY));
  canvas.addEventListener('contextmenu', event => event.preventDefault());

  addEventListener('keydown', event => {
    if (!sharePanel.hidden) {
      if (event.key === 'Escape') closeSharePanel();
      return;
    }
    if (event.metaKey || event.ctrlKey || !game.pressKey(event.key, event.repeat)) return;
    game.state.touch = false;
    event.preventDefault();
  });
  addEventListener('keyup', event => game.releaseKey(event.key));
  addEventListener('blur', game.release);
  addEventListener('hashchange', () => game.openLink(location.hash));

  // Asks for the lettering now, because a canvas does not. Until it is here, another font stands in.
  for (const font of ['400 20px "Bowlby One"', '700 20px Rubik', '500 20px Rubik'])
    document.fonts?.load(font).catch(() => {});

  // Some browsers and apps carry the page's color on around it, so it follows the look.
  let pageColor = '';
  function colorPage() {
    const { page } = game.theme().colors;
    if (page === pageColor) return;
    pageColor = page;
    for (const { style } of [document.documentElement, document.body]) style.background = page;
    document.querySelector('meta[name="theme-color"]').content = page;
  }
  colorPage();

  // Counts the visit: the page before this one, the screen's width, and the tag of a link that ends in ?ref=x. Nothing
  // else: the kitchen in the link stays out, and so does whatever other sites add to it.
  const { site, address: counter } = Trap.config.COUNTER;
  if (location.hostname === site) {
    const visit = new URLSearchParams({ p: '/', t: document.title, r: document.referrer, s: screen.width }),
      [ref] = /^[\w-]{1,20}$/.exec(new URLSearchParams(location.search).get('ref') || '') || [];
    if (ref) visit.set('q', '?ref=' + ref);
    navigator.sendBeacon?.(`${counter}?${visit}`);
  }

  // The game moves in steps of a sixtieth of a second, whatever the screen's own speed.
  let before = 0,
    due = 0;
  function frame(now) {
    due += Math.min(LONGEST_FRAME, (now - before) / 1000 || 0);
    before = now;
    for (; due >= TICK; due -= TICK) game.tick();
    game.draw(due / TICK);
    colorPage();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})((globalThis.OneMoreTrap ??= { parts: {}, themes: {} }));
