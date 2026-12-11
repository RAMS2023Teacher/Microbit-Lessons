// 🛠️ Design your robot's body: the robot card and the lessons page have a big button to the page. The page is a design
// mission in five steps: the starter robot with a button that opens it in CAD Studio in a new tab, every mount with its
// picture, and a box to tick on each step (remembered in the browser). A 6th grader (no robot course) has no such page.
// Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/robot_body.js [screenshot folder]
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');
const shots = process.argv[2] || '';
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1366, height: 1000 } })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const run = async (as, fn, args) => (await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json()).value;
  const TEACH = 'teacher@school.org', SAM = 'sam@students.school.org', SIX = 'six@students.school.org';
  const D = require('../apps_script_app/fake_google').makeWorld(path.resolve(__dirname, '../../dist/apps-script')).g.DATA;
  await run(TEACH, 'setup', []);
  const cls = await run(TEACH, 'createClass', ['Period 3', 'g7']), cls6 = await run(TEACH, 'createClass', ['Period 1', 'g6']);
  await run(SAM, 'joinClass', [cls.code, 'Sam K.']);
  await run(SIX, 'joinClass', [cls6.code, 'Six G.']);

  // while the student does their lessons, the robot card on the home page has a link (the big banner comes in step 4:
  // tests/browser/robot_phase.js)
  await run(TEACH, 'setRobotOpen', [cls.id, true]);
  await run(SAM, 'robotTeam', ['solo']);
  await run(SAM, 'pickRobotChallenge', ['own']);
  await run(SAM, 'planRobot', [['servo-robot', 'night-light', 'making-music']]);
  await p.goto(`${T}?as=${SAM}`); await p.waitForTimeout(1500);
  // the lessons are bench lessons: nothing about the body yet. The link comes with Final Assembly, in step 4
  assert.strictEqual(await fr().locator('#robot-card a.robot-body-link').count(), 0);
  assert.match(await fr().textContent('#robot-card'), /Each lesson teaches one part on a test stand/);
  if (shots) await fr().locator('#robot-card').screenshot({ path: `${shots}/robot-body-1-card.png` });

  // the page
  await p.goto(`${T}?as=${SAM}&p=${encodeURIComponent('/robot-body')}`); await p.waitForTimeout(1500);
  assert.match(await fr().textContent('h1'), /Design your robot's body/);
  assert.strictEqual(await fr().locator('.body-step').count(), 5);
  assert.match(await fr().textContent('#body-progress'), /0 of 5 steps done/);
  const cad = fr().locator('#body-cad');
  assert.strictEqual(await cad.getAttribute('href'), D.robot_body.cad);
  assert.strictEqual(await cad.getAttribute('target'), '_blank');
  assert.strictEqual(await fr().locator('.mount-card').count(), D.robot_body.mounts.length);
  const loaded = await fr().evaluate(() => Array.prototype.every.call(document.querySelectorAll('.body-hero img, .mount-card img'), (i) => i.complete && i.naturalWidth > 100));
  assert.ok(loaded, 'every picture loads');
  assert.match(await fr().textContent('.mount-grid'), /Geared motor mount[\s\S]*Holds: A yellow geared motor[\s\S]*Size: 3 × 3 VEX holes/);
  // ticking a step is remembered when the page is opened again
  await fr().locator('.body-step[data-step="1"] .body-check input').check();
  assert.match(await fr().textContent('#body-progress'), /1 of 5 steps done/);
  if (shots) await p.screenshot({ path: `${shots}/robot-body-2-page.png`, fullPage: true });
  await p.goto(`${T}?as=${SAM}&p=${encodeURIComponent('/robot-body')}`); await p.waitForTimeout(1500);
  assert.ok(await fr().locator('.body-step[data-step="1"] .body-check input').isChecked(), 'the tick is still there');
  assert.ok(!(await fr().locator('.body-step[data-step="2"] .body-check input').isChecked()));
  for (const n of [2, 3, 4, 5]) await fr().locator('.body-step[data-step="' + n + '"] .body-check input').check();
  assert.match(await fr().textContent('#body-progress'), /All 5 steps done/);
  await p.setViewportSize({ width: 420, height: 900 }); await p.waitForTimeout(400);
  const wide = await fr().evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 2, 'no sideways scrolling on a narrow screen (' + wide + ')');
  await p.setViewportSize({ width: 1366, height: 1000 });

  // the lessons that need a chassis point here
  await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/lessons/dc-robot')}`); await p.waitForTimeout(1500);
  assert.match(await fr().locator('.need-list').innerHTML(), /Design the body<\/a>/);
  // the lessons page has the button too
  await p.goto(`${T}?as=${SAM}&p=${encodeURIComponent('/lessons')}`); await p.waitForTimeout(1500);
  assert.strictEqual(await fr().locator('.lesson-group + p a[href*="robot-body"]').count(), 1);
  await p.goto(`${T}?as=${SIX}&p=${encodeURIComponent('/lessons')}`); await p.waitForTimeout(1500);
  assert.strictEqual(await fr().locator('a[href*="robot-body"]').count(), 0, 'not in a course without a robot');

  // a course without a robot has no body page
  await p.goto(`${T}?as=${SIX}&p=${encodeURIComponent('/robot-body')}`); await p.waitForTimeout(1200);
  assert.match(await fr().textContent('main'), /couldn't find that page/);
  // the teacher gets to it from the class page
  await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/teacher/classes/' + cls.id)}`); await p.waitForTimeout(1500);
  assert.match(await fr().textContent('.robot-open'), /The robot's body: starter model and mounts/);
  assert.deepStrictEqual(errs, []);
  console.log('robot body checks passed');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
