// Reviewing quickly: the teacher stays on one page. Approve shows the next project at once (it was fetched while they
// read the first), the save finishes behind it, and the last one ends on "All caught up".
// Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/review_fast.js
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  let navs = 0; p.on('framenavigated', (f) => { if (f === p.mainFrame()) navs++; });
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const run = async (as, fn, args) => (await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json()).value;
  const LID = 'dodge-the-drop', TEACH = 'teacher@school.org', KIDS = [['ana@students.school.org', 'Ana B.'], ['ben@students.school.org', 'Ben C.'], ['cy@students.school.org', 'Cy D.']];
  const L = require('../apps_script_app/fake_google').makeWorld(path.resolve(__dirname, '../../dist/apps-script')).g.DATA.lessons[LID];
  const cls = await run(TEACH, 'createClass', ['Period 3', 'g7']);
  for (const [e, n] of KIDS) {
    await run(e, 'joinClass', [cls.code, n]);
    const api = (action, body) => run(e, 'api', [`/api/lessons/${LID}/${action}`, JSON.stringify(body)]);
    await api('mission', { talk: 'Tetris ends when the blocks reach the top.' });
    for (let i = 0; i < L.build.length; i++) { const st = L.build[i]; await api('step', { i, tests: st.test.map((_, k) => k), answer: st.ask ? 'my answer' : '', fields: st.fields.map(() => '7') }); }
    await api('quiz', { answers: L.quiz.map((q) => q.answer) });
    await api('ship', { share: 'https://makecode.microbit.org/_Proj' + n.replace(/\W/g, '') + '123', ext: [0], reflect: L.ship.reflect.map(() => 'A while loop waits.'), submit: true });
    await p.request.get(H + '/__advance?ms=2000');
  }
  await p.request.get(H + '/__advance?ms=90000');
  await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/teacher/review/' + LID + '/' + encodeURIComponent(KIDS[0][0]))}`); await p.waitForTimeout(2200);
  assert.match(await fr().textContent('.review-who'), /Ana B\./);
  assert.match(await fr().textContent('#rv-skip'), /2 left/);
  const start = navs;
  const score = async () => { for (const row of ['works', 'concept', 'own']) await fr().click(`.rubric-row[data-row="${row}"] .level-btn[data-score="3"]`); };
  await score();
  await fr().click('.seg-btn[data-view="sim"]');                       // remembered for the next project
  const t0 = Date.now();
  await fr().click('#rb-approve');
  await fr().waitForFunction(() => /Ben C\./.test((document.querySelector('.review-who') || {}).textContent || ''), null, { timeout: 4000 });
  console.log('next project shown after', Date.now() - t0, 'ms');
  assert.match(await fr().getAttribute('#mc-embed', 'src'), /---run\?id=_ProjBenC123/, 'kept the simulator view');
  assert.strictEqual(await fr().$$eval('.level-btn[aria-pressed="true"]', (x) => x.length), 0, 'a fresh rubric');
  await p.waitForTimeout(1200);
  assert.match(await fr().textContent('#rv-status'), /Approved for Ana B\./);
  // quick comments: a tap adds the sentence, another tap takes it out; your own comment can be saved as a button
  await fr().click('.quick-chip >> text=Add an extension and test it');
  assert.match(await fr().inputValue('#rb-feedback'), /^Add an extension and test it, so the project is your own\.$/);
  await fr().click('.quick-chip >> text=Add an extension and test it');
  assert.strictEqual(await fr().inputValue('#rb-feedback'), '');
  await fr().fill('#rb-feedback', 'The drop never speeds up.');
  await fr().click('#rb-quick-save');
  assert.match(await fr().textContent('#rb-quick'), /My comments[\s\S]*The drop never speeds up\./);
  await fr().click('.quick-chip >> text=Part of the mission is missing');
  assert.match(await fr().inputValue('#rb-feedback'), /speeds up\. Part of the mission is missing/);
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/quick-comments.png' });
  await fr().click('#rb-return');
  await fr().waitForFunction(() => /Cy D\./.test((document.querySelector('.review-who') || {}).textContent || ''), null, { timeout: 4000 });
  assert.ok(!(await fr().$('#rv-skip')), 'the last one has nothing to skip to');
  assert.match(await fr().textContent('#rb-quick'), /The drop never speeds up\./, 'my saved comment is offered on the next project');
  await score();
  await fr().click('#rb-approve');
  await p.waitForTimeout(1500);
  assert.match(await fr().textContent('main'), /All caught up/);
  assert.strictEqual(navs, start, 'no page loads between projects');
  await p.request.get(H + '/__advance?ms=90000');
  const q = await run(TEACH, 'reviewQueue', ['']);
  assert.strictEqual(q.queue.length, 0, 'all three were saved');
  const ana = await run(TEACH, 'reviewWork', [KIDS[0][0], LID, true]), ben = await run(TEACH, 'reviewWork', [KIDS[1][0], LID, true]);
  assert.ok(ana.status === 'approved' && ana.review.total === 9 && ben.status === 'returned' && /speeds up/.test(ben.review.feedback));
  assert.deepStrictEqual(errs, [], errs.join(' | '));
  console.log('fast review checks passed');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
