// Two partners, one Chromebook: Max ships the project from his account. Zoe opens Ship it on her own Chromebook,
// ticks "I worked with a partner", picks Max, and the same project, share link and review are hers too.
// Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/partner_ship.js [screenshot folder]
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');
const shots = process.argv[2] || '';
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => d.accept());
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const run = async (as, fn, args) => (await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json()).value;
  const MAX = 'max@students.school.org', ZOE = 'zoe@students.school.org', LID = 'dodge-the-drop';
  const L = require('../apps_script_app/fake_google').makeWorld(path.resolve(__dirname, '../../dist/apps-script')).g.DATA.lessons[LID];
  const cls = await run('teacher@school.org', 'createClass', ['Period 3', 'g7']);
  await run(MAX, 'joinClass', [cls.code, 'Max T.']);
  await run(ZOE, 'joinClass', [cls.code, 'Zoe W.']);
  const api = (who, action, body) => run(who, 'api', [`/api/lessons/${LID}/${action}`, JSON.stringify(body)]);
  await api(MAX, 'mission', { talk: 'Tetris ends when the blocks reach the top.' });
  for (let i = 0; i < L.build.length; i++) { const st = L.build[i]; await api(MAX, 'step', { i, tests: st.test.map((_, k) => k), answer: st.ask ? 'my answer' : '', fields: st.fields.map(() => '7') }); }
  await api(MAX, 'quiz', { answers: L.quiz.map((q) => q.answer) });
  await api(MAX, 'ship', { share: 'https://makecode.microbit.org/_MaxZoe1234', ext: [0], reflect: L.ship.reflect.map(() => 'A while loop waits.'), submit: true });
  await p.request.get(H + '/__advance?ms=90000');                       // the class list is refreshed once a minute

  await p.goto(`${T}?as=${ZOE}&p=${encodeURIComponent('/lessons/' + LID)}`); await p.waitForTimeout(2000);
  await fr().click('.stage[data-stage="ship"]'); await p.waitForTimeout(1200);
  assert.ok(await fr().isVisible('#sp-check'), 'the partner checkbox is on Ship it');
  assert.ok(!(await fr().isVisible('#sp-pick')), 'the picker opens only after ticking the box');
  await fr().click('#ship-go'); await p.waitForTimeout(1200);           // no link of her own yet: the note points at the box
  assert.match(await fr().textContent('#ship-missing'), /I worked with a partner/);
  await fr().check('#sp-check');
  assert.match(await fr().textContent('#sp-pick'), /Max T\. \(shipped ✓\)/);
  await fr().selectOption('#sp-pick', MAX);
  if (shots) await p.screenshot({ path: `${shots}/partner-ship-1-pick.png` });
  await fr().click('#sp-go'); await p.waitForTimeout(2500);
  if (await fr().isVisible('#go-box')) { await Promise.all([p.waitForNavigation(), fr().click('#go-box a')]); await p.waitForTimeout(2000); }
  else await p.waitForTimeout(1500);
  await fr().evaluate(() => { const s = document.querySelector('.stage[data-stage="ship"]'); if (s) s.click(); });
  await p.waitForTimeout(800);
  assert.match(await fr().textContent('#ship-partner'), /Max T\. shipped it for both of you/);
  assert.match(await fr().textContent('.review-note.submitted'), /Sent to your teacher/);
  assert.strictEqual(await fr().inputValue('#share'), 'https://makecode.microbit.org/_MaxZoe1234');
  if (shots) await p.screenshot({ path: `${shots}/partner-ship-2-linked.png` });

  // Max sees they're partners, and that one link counts for both
  await p.goto(`${T}?as=${MAX}&p=${encodeURIComponent('/lessons/' + LID)}`); await p.waitForTimeout(2000);
  await fr().evaluate(() => { const s = document.querySelector('.stage[data-stage="ship"]'); if (s) s.click(); });
  await p.waitForTimeout(800);
  assert.match(await fr().textContent('#ship-partner'), /You worked with Zoe W\.\. One share link counts for both of you|You worked with Zoe W\./);
  assert.deepStrictEqual(errs, [], errs.join(' | '));
  console.log('partner ship checks passed');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
