// 🃏 Code cards: every lesson a team turns in gives it a card of code. The page shows the stack; tapping a card turns
// it over (the code, a Copy button, how to use it). The lesson says which card it gives and, once shipped, that the
// team earned it. The robot build and Build help link to the deck.
// Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/code_cards.js [screenshot folder]
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');
const shots = process.argv[2] || '';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const run = async (as, fn, args) => { const r = await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json(); if (r.ok === false) throw new Error(fn + ': ' + r.error); return r.value; };
  const TEACH = 'teacher@school.org', SAM = 'sam@students.school.org';
  const D = require('../apps_script_app/fake_google').makeWorld(path.resolve(__dirname, '../../dist/apps-script')).g.DATA;
  const C = D.code_cards, R = D.courses.g7.robot, card = (id) => C.cards.filter((c) => c.id === id)[0];
  let n = 0;
  const finish = async (who, lid) => {          // do a whole lesson and turn it in (not approved: the card comes at turn-in)
    const L = D.lessons[lid], api = async (action, body) => (await run(who, 'api', [`/api/lessons/${lid}/${action}`, JSON.stringify(body || {})])).body;
    await api('mission', { talk: 'We talked it over and agreed.' });
    for (let i = 0; i < L.build.length; i++) await api('step', { i, tests: L.build[i].test.map((_, k) => k), answer: L.build[i].ask ? 'my answer' : '', fields: L.build[i].fields.map(() => '7') });
    await api('quiz', { answers: L.quiz.map((q) => q.answer) });
    const r = await api('ship', { share: 'https://makecode.microbit.org/_Deck' + String(1000 + n++), ext: L.ship.extensions.length ? [0] : [], reflect: L.ship.reflect.map(() => 'What I learned.'), submit: true });
    assert.ok(r.shipped, lid);
  };
  const go = async (who, pth) => { await p.goto(`${T}?as=${who}&p=${encodeURIComponent(pth)}`); await p.waitForTimeout(1800); return fr(); };
  const shot = async (name) => { if (shots) await p.screenshot({ path: path.join(shots, name + '.png'), fullPage: true }); };
  await run(TEACH, 'setup', []);
  const cls = await run(TEACH, 'createClass', ['Period 3', 'g7']);
  await run(SAM, 'joinClass', [cls.code, 'Sam K.']);

  // ---- a new student: one card (the free one), the basics to earn next, the rest folded away
  let f = await go(SAM, '/code-cards');
  assert.match(await f.textContent('#deck-count'), new RegExp('1\\s*of ' + C.cards.length + ' cards'));
  assert.strictEqual(await f.locator('#my-cards .code-card').count(), 1);
  assert.strictEqual(await f.locator('#next-cards .code-card.locked').count(), R.basics.length);
  assert.strictEqual(await f.locator('#other-cards .code-card.locked').count(), C.cards.length - 1 - R.basics.length);
  assert.ok(!(await f.locator('#other-cards .code-card').first().isVisible()), 'the cards they did not choose are folded');
  // a locked card shows no code, and it is a link to the lesson that gives it
  assert.strictEqual(await f.locator('#next-cards pre, #next-cards .starter').count(), 0);
  assert.match(await f.locator('#next-cards .code-card').first().getAttribute('href'), /lessons(%2F|\/)name-badge/);
  assert.match(await f.locator('#next-cards .code-card').first().textContent(), new RegExp('Not yet[\\s\\S]*Finish ' + D.lessons['name-badge'].title));

  // ---- the lesson says which card it gives
  f = await go(SAM, '/lessons/name-badge');
  assert.match(await f.textContent('#card-prize'), new RegExp('Finish this lesson to earn a code card:\\s*' + card('name-badge').icon + ' ' + card('name-badge').name));

  // ---- turn lessons in: the cards stack up
  for (const l of R.basics) await finish(SAM, l);
  f = await go(SAM, '/lessons/name-badge');          // a lesson that is turned in opens on its last page
  assert.match(await fr().textContent('#card-earned'), new RegExp('You earned a code card\\s*' + card('name-badge').icon + ' ' + card('name-badge').name));
  assert.match(await fr().locator('#card-earned').getAttribute('href'), /code-cards(%2F|\/)name-badge/);

  await run(SAM, 'robotTeam', ['solo']);
  await run(SAM, 'pickRobotChallenge', ['delivery-bot', '']);
  await run(SAM, 'planRobot', [['dc-robot', 'distance-detector', 'making-music']]);
  await finish(SAM, 'distance-detector');
  f = await go(SAM, '/code-cards');
  const have = 1 + R.basics.length + 1;
  assert.match(await f.textContent('#deck-count'), new RegExp(have + '\\s*of ' + C.cards.length));
  assert.strictEqual(await f.locator('#my-cards .code-card').count(), have);
  assert.deepStrictEqual((await f.locator('#next-cards .code-card b').allTextContents()).sort(), [card('dc-robot').name, card('making-music').name].sort());
  // each card says what kind it is, and the key under the stack explains the kinds on show
  assert.match(await f.locator('#my-cards .code-card').first().textContent(), /PLAN/);
  assert.match(await f.textContent('.card-key'), /SENSE[\s\S]*The robot finds something out/);
  await shot('cards-1-deck');

  // ---- turn a card over: its code, three tips, and a Copy button that copies every line
  await f.click('[data-card="traffic-light"]'); await p.waitForTimeout(300);
  f = fr();
  assert.strictEqual((await f.textContent('#cards-title')).trim(), card('traffic-light').name);
  assert.strictEqual(await f.textContent('.starter pre'), card('traffic-light').code);
  assert.strictEqual(await f.locator('.card-use li').count(), card('traffic-light').use.length);
  assert.match(await f.textContent('.card-n'), new RegExp('Card \\d+ of ' + have));
  await f.click('[data-copy]'); await p.waitForTimeout(300);
  assert.match(await f.textContent('[data-copy]'), /Copied|Ctrl\+C/);
  assert.strictEqual(await f.locator('.base-pick').count(), 0, 'no motor choice on a card that is the same for every robot');
  // flip through the stack with the buttons under the card
  await f.locator('.help-nav [data-card]').last().click(); await p.waitForTimeout(300);
  assert.notStrictEqual((await fr().textContent('#cards-title')).trim(), card('traffic-light').name);
  await fr().click('.help-top [data-card=""]'); await p.waitForTimeout(300);
  assert.strictEqual(await fr().locator('#my-cards').count(), 1, 'back to the stack');

  // ---- a card whose code depends on the motors opens on the team's motors (a DC robot here), and can be switched
  f = await go(SAM, '/code-cards/distance-detector');
  assert.strictEqual((await f.textContent('#cards-title')).trim(), card('distance-detector').name, 'the link from the lesson opens the card');
  assert.strictEqual(await f.getAttribute('.base-pick [aria-pressed="true"]', 'data-base'), 'dc');
  assert.strictEqual(await f.textContent('.starter pre'), card('distance-detector').codes.dc);
  await f.click('.base-pick [data-base="servo"]'); await p.waitForTimeout(300);
  assert.strictEqual(await fr().textContent('.starter pre'), card('distance-detector').codes.servo);
  await shot('cards-2-open');

  // ---- the robot build and Build help link to the deck, with the count
  f = await go(SAM, '/robot');
  assert.match(await f.locator('a[href*="code-cards"]').first().textContent(), new RegExp('My code cards \\(' + have + '\\)'));
  f = await go(SAM, '/robot-help');
  assert.match(await f.locator('.help-tile[href*="code-cards"]').textContent(), new RegExp('My code cards\\s*' + have + ' cards'));
  f = await go(SAM, '/');
  assert.match(await f.locator('a.cards-link').first().textContent(), new RegExp('My code cards \\(' + have + '\\)'));

  // ---- the teacher sees every card open
  f = await go(TEACH, '/code-cards');
  assert.strictEqual(await f.locator('#my-cards .code-card').count(), C.cards.length);
  assert.match(await f.textContent('.page-head'), /Teacher view/);

  // ---- a phone: two cards across, nothing wider than the screen, and the code scrolls inside its box
  await p.setViewportSize({ width: 390, height: 800 });
  f = await go(SAM, '/code-cards');
  assert.ok(await f.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'the stack fits a phone');
  await f.click('[data-card="distance-detector"]'); await p.waitForTimeout(300);
  assert.ok(await fr().evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'an open card fits a phone');
  await shot('cards-3-phone');

  assert.deepStrictEqual(errs, []);
  console.log('PASS: a card for each lesson turned in, the stack, an open card with its code, the motor choice, and the links');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
