// 🛠️ Build the body: the robot card links to the page; the page shows the starter robot, every mount with its picture,
// and a button that opens the starter model in CAD Studio in a new tab. A 6th grader (no robot course) has no such page.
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

  // the robot card on the home page has the link
  await p.goto(`${T}?as=${SAM}`); await p.waitForTimeout(1500);
  const link = fr().locator('.robot-body-link a');
  assert.match(await link.textContent(), /Build the body/);
  if (shots) await fr().locator('#robot-card').screenshot({ path: `${shots}/robot-body-1-card.png` });

  // the page
  await p.goto(`${T}?as=${SAM}&p=${encodeURIComponent('/robot-body')}`); await p.waitForTimeout(1500);
  assert.match(await fr().textContent('h1'), /Build your robot's body/);
  const cad = fr().locator('#body-cad');
  assert.strictEqual(await cad.getAttribute('href'), D.robot_body.cad);
  assert.strictEqual(await cad.getAttribute('target'), '_blank');
  assert.strictEqual(await fr().locator('.mount-card').count(), D.robot_body.mounts.length);
  const loaded = await fr().evaluate(() => Array.prototype.every.call(document.querySelectorAll('.body-hero img, .mount-card img'), (i) => i.complete && i.naturalWidth > 100));
  assert.ok(loaded, 'every picture loads');
  assert.match(await fr().textContent('.mount-grid'), /Geared motor mount[\s\S]*Holds: A yellow geared motor[\s\S]*Size: 3 × 3 VEX holes/);
  if (shots) await p.screenshot({ path: `${shots}/robot-body-2-page.png`, fullPage: true });
  await p.setViewportSize({ width: 420, height: 900 }); await p.waitForTimeout(400);
  const wide = await fr().evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 2, 'no sideways scrolling on a narrow screen (' + wide + ')');
  await p.setViewportSize({ width: 1366, height: 1000 });

  // the lessons that need a chassis point here
  await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/lessons/dc-robot')}`); await p.waitForTimeout(1500);
  assert.match(await fr().locator('.need-list').innerHTML(), /Build the body<\/a>/);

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
