// Two partners, one Chromebook: Max ships the project from his account. Zoe opens Ship it on her own Chromebook,
// answers "Yes, with a partner", picks Max, and the same project, share link and review are hers too.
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
  assert.match(await fr().textContent('#ship-partner'), /Did you work with a partner or a group on this project\?/);
  assert.ok(await fr().isVisible('#sp-solo') && await fr().isVisible('#sp-check'), 'both answers are on Ship it');
  assert.ok(!(await fr().isChecked('#sp-solo')) && !(await fr().isChecked('#sp-check')), 'neither is chosen for her');
  assert.ok(!(await fr().isVisible('#sp-pick')), 'the picker opens only after "Yes, with a partner"');
  await fr().click('#ship-go'); await p.waitForTimeout(1200);           // she has to answer before anything is sent
  assert.match(await fr().textContent('#ship-missing'), /did you work with a partner\?/);
  await fr().check('#sp-check');
  await fr().click('#ship-go'); await p.waitForTimeout(800);            // "yes" isn't enough: she links her partner first
  assert.match(await fr().textContent('#ship-missing'), /Pick your partner at the top/);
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

  // Working alone: Ana answers "No, just me" once, ships, and isn't asked again on this Chromebook
  const ANA = 'ana@students.school.org';
  await run(ANA, 'joinClass', [cls.code, 'Ana R.']);
  await api(ANA, 'mission', { talk: 'The game ends when a drop hits you.' });
  for (let i = 0; i < L.build.length; i++) { const st = L.build[i]; await api(ANA, 'step', { i, tests: st.test.map((_, k) => k), answer: st.ask ? 'my answer' : '', fields: st.fields.map(() => '7') }); }
  await api(ANA, 'quiz', { answers: L.quiz.map((q) => q.answer) });
  await api(ANA, 'ship', { share: 'https://makecode.microbit.org/_AnaSolo1234', ext: [0], reflect: L.ship.reflect.map(() => 'A while loop waits.') });
  await p.goto(`${T}?as=${ANA}&p=${encodeURIComponent('/lessons/' + LID)}`); await p.waitForTimeout(2000);
  await fr().evaluate(() => { const s = document.querySelector('.stage[data-stage="ship"]'); if (s) s.click(); });
  await p.waitForTimeout(1000);
  await fr().click('#ship-go'); await p.waitForTimeout(1000);
  assert.match(await fr().textContent('#ship-missing'), /did you work with a partner\?/);
  assert.ok(!(await run('teacher@school.org', 'reviewQueue', [''])).queue.some((x) => x.email === ANA), 'nothing was sent before she answered');
  await fr().check('#sp-solo');
  if (shots) await p.screenshot({ path: `${shots}/partner-ship-3-solo.png` });
  await fr().click('#ship-go'); await p.waitForTimeout(2500);
  assert.ok((await run('teacher@school.org', 'reviewQueue', [''])).queue.some((x) => x.email === ANA), 'her project went to the teacher');
  assert.ok(!(await run('teacher@school.org', 'reviewQueue', [''])).queue.some((x) => x.email === ANA && x.partner), 'and she has no partner');

  // Leo sat with Ana but they forgot to say so: the teacher links them while reviewing, and the project is Leo's too
  const LEO = 'leo@students.school.org', TEACH = 'teacher@school.org';
  await run(LEO, 'joinClass', [cls.code, 'Leo P.']);
  await p.request.get(H + '/__advance?ms=90000');
  await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/teacher/review/' + LID + '/' + encodeURIComponent(ANA))}`); await p.waitForTimeout(2200);
  assert.match(await fr().textContent('.review-who'), /Ana R\./);
  assert.ok(!(await fr().isVisible('#rv-partner')), 'the picker stays out of the way until asked for');
  await fr().click('#rv-partner-open');
  await fr().click('#rv-partner-go');
  assert.match(await fr().textContent('#rv-partner-msg'), /Pick the partner first/);
  await fr().selectOption('#rv-partner-pick', LEO);
  if (shots) await p.screenshot({ path: `${shots}/partner-ship-4-teacher-links.png` });
  await fr().click('#rv-partner-go');
  await fr().waitForFunction(() => /with 👥 Leo P\./.test((document.querySelector('.review-who') || {}).textContent || ''), null, { timeout: 5000 });
  assert.match(await fr().textContent('#rv-partner-open'), /add a third person/, 'a pair can still become a group of three');
  assert.ok(!(await fr().$$eval('#rv-partner-pick option', (x) => x.map((o) => o.value))).includes(LEO), 'the partner is not offered again');
  await p.goto(`${T}?as=${LEO}&p=${encodeURIComponent('/lessons/' + LID)}`); await p.waitForTimeout(2000);
  await fr().evaluate(() => { const s = document.querySelector('.stage[data-stage="ship"]'); if (s) s.click(); });
  await p.waitForTimeout(800);
  assert.match(await fr().textContent('#ship-partner'), /Ana R\. shipped it for both of you/);
  assert.match(await fr().textContent('.review-note.submitted'), /Sent to your teacher/);
  assert.deepStrictEqual(errs, [], errs.join(' | '));
  console.log('partner ship checks passed');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
