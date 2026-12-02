// The Google Classroom page: post a Maker Lab assignment to the linked Classroom class, then send draft grades.
// Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/classroom_push.js [screenshot folder]
const assert = require('assert');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => d.accept());
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const run = async (as, fn, args) => (await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json()).value;
  const TEACH = 'teacher@school.org', SAM = 'sam@students.school.org', LID = 'dodge-the-drop';
  const cid = (await run(TEACH, 'importClassroom', [[{ course_id: 'gc1', target: 'new', grade: 'g7' }]])).classes[0].id;   // serve.js has a pretend Classroom
  // assigning on the class page can post to Classroom in the same click
  await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/teacher/classes/' + cid)}`); await p.waitForTimeout(1800);
  assert.ok(await fr().isChecked('#as-gc'), 'linked classes offer "Also post them to Google Classroom"');
  await fr().check(`.as-pick[value="${LID}"]`);
  await fr().click('#as-go'); await p.waitForTimeout(2500);
  if (await fr().isVisible('#go-box')) { await Promise.all([p.waitForNavigation(), fr().click('#go-box a')]); await p.waitForTimeout(1800); }
  assert.match(await fr().textContent('main'), /Dodge the Drop[\s\S]*in Classroom/);
  // a second assignment, posted from the Google Classroom page
  await run(TEACH, 'assignLessons', [cid, ['night-light'], '', '']);
  await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/teacher/classes/' + cid + '/google-classroom')}`); await p.waitForTimeout(1800);
  assert.match(await fr().textContent('.gc-work'), /✅ 6\. Dodge the Drop[\s\S]*Night Light/);
  await fr().fill('#gc-points', '25');
  await fr().click('#gc-post-go'); await p.waitForTimeout(1500);
  assert.match(await fr().textContent('#gc-post-msg'), /Posted 1 assignment/);
  assert.match(await fr().textContent('.gc-work'), /Night Light[\s\S]*25 points/);
  // Sam does some of Dodge the Drop; the grade goes over as a draft
  await p.request.get(H + '/__run', {}).catch(() => {});
  await p.goto(`${T}?as=${SAM}`); await p.waitForTimeout(1200);
  await run(SAM, 'api', [`/api/lessons/${LID}/mission`, JSON.stringify({ talk: 'Tetris ends when the blocks reach the top.' })]);
  await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/teacher/classes/' + cid + '/google-classroom')}`); await p.waitForTimeout(1800);
  await fr().selectOption('#gc-how', 'complete');
  await fr().click('#gc-grade-go'); await p.waitForTimeout(2500);
  const res = await fr().textContent('#gc-results');
  assert.match(res, /✅ 6\. Dodge the Drop: 1 sent, 1 not started/);
  assert.match(res, /7\. Night Light: 0 sent, 2 not started/);
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/classroom-push.png', fullPage: false });
  assert.deepStrictEqual(errs, [], errs.join(' | '));
  console.log('classroom push page checks passed');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
