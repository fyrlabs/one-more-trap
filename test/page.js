// Runs the page's own wiring (pointer, click, keys, frames, sharing) against a stand-in for the browser.
const assert = require('assert'),
  fs = require('fs'),
  path = require('path'),
  test = require('node:test'),
  vm = require('vm');
const { files, ROOT } = require('./load.js');
const { createCanvas } = require('./stage.js');

const SITE = 'https://example.com/play/egg/'; // a subfolder, as on GitHub Pages
const FRAME = 1000 / 120; // a fast screen
// Always the same day, one without a holiday look.
class Today extends Date {
  constructor(...values) {
    super(...(values.length ? values : [2027, 5, 1]));
  }
}
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

// phone: a touch screen. share: what the device's own share sheet answers, if it has one. siteAddress: og:url.
// host: the site it is played on.
function openPage(options) {
  const { phone = false, share, canCopy = true, siteAddress = '' } = options,
    { host = 'example.com', hash = '', search = '' } = options;
  const canvas = createCanvas(390, 760),
    canvasEvents = {},
    windowEvents = {},
    elements = {},
    saved = {},
    sent = { visits: [] };
  let nextFrame,
    now = 0;

  const byId = id =>
    (elements[id] ??= {
      hidden: id === 'share' || id === 'pull',
      textContent: '',
      value: '',
      style: {},
      dataset: {},
      focus() {},
      select() {}
    });
  elements.game = Object.assign(canvas, {
    clientWidth: 390,
    clientHeight: 760,
    addEventListener: (name, listener) => (canvasEvents[name] = listener),
    setPointerCapture() {},
    focus() {}
  });
  const window = {
    Date: Today,
    JSON,
    Math,
    Promise,
    console,
    performance,
    devicePixelRatio: 1,
    document: {
      documentElement: { style: {} },
      body: { style: {} },
      title: 'One More Trap',
      referrer: 'https://friend.test/',
      getElementById: byId,
      querySelector: () => ({ content: siteAddress }),
      fonts: { load: () => Promise.resolve() }
    },
    location: {
      hash,
      search,
      href: SITE + search + hash,
      hostname: host,
      reload: () => (sent.reloads = (sent.reloads || 0) + 1)
    },
    screen: { width: 390 },
    URLSearchParams,
    localStorage: {
      getItem: key => saved[key] ?? null,
      setItem: (key, value) => {
        saved[key] = value;
      }
    },
    navigator: {
      sendBeacon: address => sent.visits.push(address),
      share:
        share &&
        (message => {
          sent.shared = message;
          return share();
        }),
      clipboard: canCopy
        ? {
            writeText: async words => {
              sent.copied = words;
            }
          }
        : undefined
    },
    matchMedia: query => ({ matches: query.includes('coarse') && phone }),
    ResizeObserver: class {
      observe() {}
    },
    addEventListener: (name, listener) => (windowEvents[name] = listener),
    requestAnimationFrame: callback => (nextFrame = callback)
  };
  window.window = window.globalThis = window;
  vm.createContext(window);
  for (const file of files) vm.runInContext(read(file), window, file);

  const run = seconds => {
    for (const end = now + seconds * 1000; now < end; now += FRAME) nextFrame(now);
  };
  const tap = (x, y) => {
    const event = { isPrimary: true, button: 0, offsetX: x, offsetY: y, pointerId: 1, preventDefault() {} };
    canvasEvents.pointerdown(event);
    run(0.03);
    canvasEvents.pointerup(event);
    canvasEvents.click(event);
  };
  // A finger that goes down, moves and lets go.
  const drag = (from, to) => {
    const event = ([x, y]) => ({
      isPrimary: true,
      button: 0,
      pointerType: 'touch',
      offsetX: x,
      offsetY: y,
      clientX: x,
      clientY: y
    });
    canvasEvents.pointerdown(event(from));
    canvasEvents.pointermove(event(to));
    canvasEvents.pointerup(event(to));
  };
  const press = key => {
    windowEvents.keydown({ key, preventDefault() {} });
    run(0.05);
    windowEvents.keyup({ key });
  };
  const goTo = hash => {
    window.location.hash = hash;
    windowEvents.hashchange();
    run(0.2);
  };
  return { byId, saved, sent, run, tap, drag, press, goTo };
}

// Starts a round, loses every egg and taps "Send this kitchen".
async function loseAndSend(options) {
  const page = openPage(options);
  page.run(0.3);
  page.tap(195, 710); // Play
  page.run(45);
  assert.match(page.byId('say').textContent, /got through 0 traps/);
  page.run(0.5);
  page.tap(195, 640);
  await settled();
  return page;
}
const settled = () => new Promise(resolve => setImmediate(resolve));

test('nothing loads from another site, as About promises', () => {
  const page = read('index.html').replace(/<meta property="og:[^>]*>/g, ''),
    style = read('src/style.css');
  assert.doesNotMatch(page, /(src|href)="?(https?:)?\/\//);
  assert.doesNotMatch(page + style, /url\((https?:)?\/\/|@import/);
  for (const file of files)
    assert.doesNotMatch(read(file), /fetch\(|XMLHttpRequest|WebSocket|new Image|document\.cookie/, file);
  assert.deepStrictEqual(
    files.filter(file => read(file).includes('sendBeacon')),
    ['src/page.js']
  );
});

test('a visit is counted once, without the kitchen, and only on the site itself', () => {
  const { visits } = openPage({ host: 'onemoretrap.com', hash: '#h-caiambra-x1' }).sent;
  assert.strictEqual(visits.length, 1);
  const { origin, pathname, searchParams } = new URL(visits[0]);
  assert.strictEqual(origin + pathname, 'https://onemoretrap.goatcounter.com/count');
  assert.deepStrictEqual(Object.fromEntries(searchParams), {
    p: '/',
    t: 'One More Trap',
    r: 'https://friend.test/',
    s: '390'
  });
  assert.strictEqual(openPage({}).sent.visits.length, 0);

  const tagSent = search => new URL(openPage({ host: 'onemoretrap.com', search }).sent.visits[0]).searchParams.get('q');
  assert.strictEqual(tagSent('?ref=x'), '?ref=x');
  assert.strictEqual(tagSent('?fbclid=who-this-is&ref=facebook'), '?ref=facebook');
  assert.strictEqual(tagSent('?fbclid=who-this-is'), null);
  assert.strictEqual(tagSent('?ref=not%20a%20tag'), null);
});

test('every file the page asks for is there', () => {
  const asked = [...read('index.html').matchAll(/(?:src|href)="([^"]+)"/g)].map(match => match[1]),
    fromStyle = [...read('src/style.css').matchAll(/url\(([^)]+)\)/g)].map(match => path.join('src', match[1]));
  assert(fromStyle.length);
  for (const file of [...asked, ...fromStyle]) assert(fs.existsSync(path.join(ROOT, file)), file + ' is missing');
  assert.strictEqual(files.at(-1), 'src/page.js');
});

test('a phone shares through its own sheet, with the words and the link apart', async () => {
  const page = await loseAndSend({ phone: true, share: () => Promise.resolve() });
  assert.match(page.sent.shared.text, /all six/);
  assert.strictEqual(page.sent.shared.url, SITE + '#k-caiambra-x1');
  assert(page.byId('share').hidden);

  page.run(0.5);
  page.tap(100, 700); // Play again starts a run at once
  page.run(1.2);
  page.press('m');
  assert.strictEqual(page.saved['one-more-trap-mute'], '1');
  page.press(' ');
  page.goTo('#h-cahanbdd');
  assert.match(page.byId('say').textContent, /./);
});

test('pulling down refreshes, but never during a round', () => {
  const page = openPage({ phone: true });
  page.run(0.3);
  page.drag([200, 200], [200, 260]); // not far enough
  page.drag([100, 200], [350, 330]); // sideways
  page.drag([200, 400], [200, 200]); // up
  assert.strictEqual(page.sent.reloads, undefined);
  assert(page.byId('pull').hidden);
  page.tap(195, 710); // Play
  page.drag([200, 200], [200, 400]);
  assert.strictEqual(page.sent.reloads, undefined);

  const waiting = openPage({ phone: true });
  waiting.run(0.3);
  waiting.drag([200, 200], [200, 400]);
  assert.strictEqual(waiting.sent.reloads, 1);
});

test('nothing else opens when the player closes the sheet', async () => {
  const page = await loseAndSend({ phone: true, share: () => Promise.reject({ name: 'AbortError' }) });
  assert(page.byId('share').hidden);
});

test('where the sheet is not allowed, a panel opens instead', async () => {
  const page = await loseAndSend({
    phone: true,
    share: () => Promise.reject({ name: 'NotAllowedError' }),
    siteAddress: 'https://game.test/x/'
  });
  const link = 'https://game.test/x/#k-caiambra-x1',
    words = page.byId('words').value,
    linkTo = id => new URL(page.byId(id).href).searchParams;
  assert(!page.byId('share').hidden);
  assert(words.endsWith(link));
  assert.strictEqual(linkTo('to-whatsapp').get('text'), words);
  assert.strictEqual(linkTo('to-x').get('url'), link);
  assert(linkTo('to-x').get('text').length < 250);
  assert.strictEqual(linkTo('to-reddit').get('url'), link);

  await page.byId('copy').onclick();
  assert.strictEqual(page.sent.copied, words);
  assert.strictEqual(page.byId('copy').textContent, 'Copied');
  page.press('Escape');
  assert(page.byId('share').hidden);
});

test('when copying is blocked, the words are selected instead', async () => {
  const page = await loseAndSend({ canCopy: false });
  assert(!page.byId('share').hidden);
  await page.byId('copy').onclick();
  assert.match(page.byId('copy').textContent, /selected/);
});
