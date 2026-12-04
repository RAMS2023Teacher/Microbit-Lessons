// 🤖 The robot build on the student's home: three steps (learn the parts, get your challenge, design and build),
// the robot picture with a box for each part, and picking a challenge.
// Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/robot_phase.js [screenshot folder]
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');
const shots = process.argv[2] || '';
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1366, height: 2300 } })).newPage();   // tall: the whole home page in one picture
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => d.accept());
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const run = async (as, fn, args) => {
    const r = await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json();
    if (r.ok === false) throw new Error(r.error);
    return r.value;
  };
  const TEACH = 'teacher@school.org', SAM = 'sam@students.school.org';
  const D = require('../apps_script_app/fake_google').makeWorld(path.resolve(__dirname, '../../dist/apps-script')).g.DATA;
  let n = 0;
  const finish = async (who, lid, approve) => {
    const L = D.lessons[lid], api = async (action, body) => (await run(who, 'api', [`/api/lessons/${lid}/${action}`, JSON.stringify(body || {})])).body;
    await api('mission', { talk: 'We talked it over and agreed.' });
    for (let i = 0; i < L.build.length; i++) await api('step', { i, tests: L.build[i].test.map((_, k) => k), answer: L.build[i].ask ? 'my answer' : '', fields: L.build[i].fields.map(() => '7') });
    assert.ok((await api('quiz', { answers: L.quiz.map((q) => q.answer) })).quiz.passed, lid);
    const r = await api('ship', { share: 'https://makecode.microbit.org/_Phase' + String(1000 + n++), ext: L.ship.extensions.length ? [0] : [], reflect: L.ship.reflect.map(() => 'What I learned.'), submit: true });
    assert.ok(r.shipped, lid + ': ' + JSON.stringify(r.missing));
    if (approve === false) return;
    const scores = {};
    (await run(TEACH, 'reviewWork', [who, lid])).rubric.forEach((row) => { scores[row.id] = 3; });
    await run(TEACH, 'gradeWork', [who, lid, { status: 'approved', scores, feedback: 'Nice' }]);
  };
  const home = async (who) => {
    await p.goto(`${T}?as=${who || SAM}`); await p.waitForTimeout(1500);
    while (await fr().isVisible('#rp-close')) { await fr().click('#rp-close'); await p.waitForTimeout(300); }     // "your teacher approved it" pop-ups
    return fr();
  };
  const shot = async (name) => {
    if (!shots) return;
    await fr().evaluate(() => document.getElementById('robot-card').scrollIntoView());
    const box = await fr().locator('#robot-card').boundingBox(), frame = await p.locator('iframe').first().boundingBox();
    await p.screenshot({ path: `${shots}/${name}.png`, clip: { x: frame.x + box.x - 8, y: frame.y + box.y - 8, width: box.width + 16, height: Math.min(box.height + 20, 2300 - frame.y - box.y) } });
  };
  const steps = async () => fr().locator('.robot-step').evaluateAll((els) => els.map((e) => e.className.replace('robot-step ', '')).join());

  await run(TEACH, 'setup', []);
  const cls = await run(TEACH, 'createClass', ['Period 3', 'g7']);
  await run(SAM, 'joinClass', [cls.code, 'Sam K.']);

  // ---- before the basics are done: the three steps are there, step 1 is "now", and every part is locked
  let f = await home();
  assert.match(await f.textContent('#robot-card h2'), /Build your robot/);
  assert.strictEqual(await steps(), 'now,later,later');
  assert.match(await f.textContent('.robot-step.now'), /Learn the parts[\s\S]*You are here · 0 of 3 parts/);
  assert.match(await f.textContent('.robot-step[data-step="2"]'), /Get your challenge[\s\S]*🔒 after step 1/);
  assert.match(await f.textContent('.robot-step[data-step="3"]'), /Design and build[\s\S]*🔒 after step 2/);
  assert.match(await f.textContent('.robot-now'), /Step 1: Learn the parts[\s\S]*Start with the basics\. Finish the 4 basics lessons left/);
  assert.strictEqual(await f.locator('.ability-box').count(), 10);
  assert.strictEqual(await f.locator('.ability-box.locked').count(), 10);
  assert.strictEqual(await f.locator('.robot-mid svg.lab-robot .part.ghost').count(), 10, 'no part is built yet');
  assert.strictEqual(await f.locator('#robot-card [data-challenge]').count(), 0);
  await shot('phase-0-basics');

  // ---- step 1: the class's robot build is open. Each part has a box beside the robot with its lesson
  await run(TEACH, 'setRobotOpen', [cls.id, true]);
  f = await home();
  assert.match(await f.textContent('.robot-now'), /Choose a part beside the robot and do its lesson[\s\S]*Make it move and 2 more parts[\s\S]*0 of 3 parts so far/);
  // the boxes are in the same places as on the class display: five on each side of the robot
  assert.strictEqual((await f.locator('.ability-col.left .ability-box').evaluateAll((els) => els.map((e) => e.dataset.ability))).join(), 'remote,see,medic,environment,move');
  assert.strictEqual((await f.locator('.ability-col.right .ability-box').evaluateAll((els) => els.map((e) => e.dataset.ability))).join(), 'night,voice,balance,custom,avoid');
  assert.strictEqual(await f.locator('.ability-box.open').count(), 9);
  assert.match(await f.textContent('.ability-box[data-ability="avoid"]'), /🔒 Your robot needs this first: Make it move and Make it see/);
  const move = f.locator('.ability-box[data-ability="move"]');
  assert.match(await move.textContent(), /every robot needs this[\s\S]*Build a Robot ▶\s*or\s*DC Motor Robot ▶/);
  assert.match(await move.locator('a').first().getAttribute('href'), /servo-robot$/);
  // the dotted lines from the robot end beside the boxes: each box is level with its row on the picture
  const geo = await f.evaluate(() => {
    const svg = document.querySelector('.robot-mid svg').getBoundingClientRect();
    return [...document.querySelectorAll('.ability-col.left .ability-box')].map((el, i) => {
      const r = el.getBoundingClientRect(), y = svg.top + svg.height * [56, 168, 280, 392, 504][i] / 560;
      return y > r.top && y < r.bottom;
    });
  });
  assert.strictEqual(geo.join(), 'true,true,true,true,true', 'the lines meet the boxes');
  // a peek at the challenges, with nothing to pick yet
  assert.strictEqual(await f.locator('.challenge-peek .challenge-card').count(), D.courses.g7.robot.challenges.length);
  assert.strictEqual(await f.locator('.challenge-peek').getAttribute('open'), null);
  assert.match(await f.textContent('.robot-body-link'), /see how to design one/);
  assert.strictEqual(await f.locator('#robot-card .robot-body-banner').count(), 0, 'the body banner waits for step 3');
  await assert.rejects(run(SAM, 'pickRobotChallenge', ['night-guard']), /needs more abilities/);
  await shot('phase-1-learn');

  // one part built, one in progress, one with the teacher
  await finish(SAM, 'servo-robot');
  await run(SAM, 'api', ['/api/lessons/distance-detector/mission', JSON.stringify({ talk: 'We talked it over.' })]);
  await finish(SAM, 'making-music', false);
  f = await home();
  assert.match(await f.textContent('.robot-step.now'), /You are here · 2 of 3 parts/);
  assert.match(await f.textContent('.ability-box.earned[data-ability="move"]'), /✓ built[\s\S]*Build a Robot/);
  assert.match(await f.textContent('.ability-box.waiting[data-ability="voice"]'), /with your teacher/);
  assert.match(await f.textContent('.ability-box.going[data-ability="see"]'), /Distance Detector \d+% ▶/);
  assert.strictEqual(await f.locator('.robot-mid .part.built[data-part="move"]').count(), 1);
  assert.strictEqual(await f.locator('.robot-mid .part.ghost.active[data-part="see"]').count(), 1);
  await f.click('.challenge-peek summary');
  await shot('phase-1-learn-some');

  // ---- step 2: three parts, so the student gets a challenge. Only challenges the robot can do can be picked
  await finish(SAM, 'distance-detector');
  f = await home();
  assert.strictEqual(await steps(), 'done,now,later');
  assert.match(await f.textContent('.robot-now'), /Step 2: Get your challenge[\s\S]*pick the job it will do/);
  assert.strictEqual(await f.locator('.robot-now .challenge-card').count(), 6);
  assert.strictEqual(await f.locator('.challenge-card[data-id="night-guard"] [data-challenge]').count(), 1);
  assert.match(await f.textContent('.challenge-card[data-id="plant-helper"]'), /🔒 Your robot needs Sense the environment for this one/);
  assert.strictEqual(await f.locator('.challenge-card[data-id="plant-helper"] [data-challenge]').count(), 0);
  assert.strictEqual(await f.locator('.challenge-card[data-id="own"] [data-challenge]').count(), 1);
  assert.strictEqual(await f.locator('.challenge-card[data-id="night-guard"] .use.has').count(), 3);      // move, see, voice
  assert.strictEqual(await f.locator('#robot-card .robot-final-banner').count(), 0, 'Final Assembly waits for the challenge');
  await assert.rejects(run(SAM, 'pickRobotChallenge', ['plant-helper']), /needs Sense the environment/);
  await assert.rejects(run(SAM, 'pickRobotChallenge', ['nope']), /isn't on the list/);
  await shot('phase-2-challenge');

  // ---- step 3: the pick is saved, and the page says what to design and build
  await f.click('.challenge-card[data-id="night-guard"] [data-challenge]'); await p.waitForTimeout(900);
  assert.strictEqual(await steps(), 'done,done,now');
  assert.match(await f.textContent('.robot-step[data-step="2"]'), /🌙 Night guard/);
  assert.match(await f.textContent('.robot-now'), /Step 3: Design and build[\s\S]*Your challenge\s*Night guard[\s\S]*Patrol a room/);
  assert.strictEqual((await f.locator('.robot-todo .todo-num').allTextContents()).join(), 'A,B');
  assert.match(await f.locator('.robot-todo a.robot-body-banner').getAttribute('href'), /robot-body$/);
  assert.match(await f.locator('.robot-todo a.robot-final-banner').getAttribute('href'), /invent-it$/);
  f = await home();                                                   // still there after a reload
  assert.strictEqual(await steps(), 'done,done,now');
  await shot('phase-3-build');
  if (shots) await p.screenshot({ path: `${shots}/phase-3-home.png`, fullPage: true });
  // the teacher sees the pick on the student's page
  await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/teacher/classes/' + cls.id + '/students/' + SAM)}`); await p.waitForTimeout(1500);
  assert.match(await fr().textContent('.student-challenge'), /Robot challenge: 🌙 Night guard/);
  // changing it goes back to step 2
  f = await home();
  await f.click('.challenge-picked [data-challenge]'); await p.waitForTimeout(900);
  assert.strictEqual(await steps(), 'done,now,later');
  await f.click('.challenge-card[data-id="delivery-bot"] [data-challenge]'); await p.waitForTimeout(900);
  assert.match(await f.textContent('.challenge-picked'), /Delivery bot/);

  // ---- the robot is assembled
  await finish(SAM, 'invent-it');
  f = await home();
  assert.strictEqual(await steps(), 'done,done,done');
  assert.match(await f.textContent('.robot-now'), /Your robot is assembled![\s\S]*completed its challenge: 📦 Delivery bot/);
  assert.strictEqual(await f.locator('.robot-mid svg.lab-robot.powered').count(), 1);
  await assert.rejects(run(SAM, 'pickRobotChallenge', ['own']), /already assembled/);
  await shot('phase-4-done');

  // ---- the teacher's student view draws the same card, and a narrow screen stacks it
  await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/student-view/' + cls.id)}`); await p.waitForTimeout(1500);
  assert.strictEqual(await steps(), 'now,later,later');
  assert.strictEqual(await fr().locator('.ability-box.open').count(), 9);
  await p.setViewportSize({ width: 700, height: 2300 });
  f = await home();
  assert.ok(await f.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scrolling on a narrow screen');
  await shot('phase-narrow');

  assert.deepStrictEqual(errs, []);
  console.log('robot phase: ok');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
