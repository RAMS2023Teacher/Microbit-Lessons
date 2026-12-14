// 🤖 The robot build, like one long lesson with four steps: choose your team, pick your challenge, choose your lessons
// (then do them), design and build. The home page shows the steps and what to do now; the page /robot does each step.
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
  const TEACH = 'teacher@school.org', SAM = 'sam@students.school.org', AVA = 'ava@students.school.org', BEN = 'ben@students.school.org';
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
  const robot = async (who) => {
    await p.goto(`${T}?as=${who || SAM}&p=${encodeURIComponent('/robot')}`); await p.waitForTimeout(1500);
    while (await fr().isVisible('#rp-close')) { await fr().click('#rp-close'); await p.waitForTimeout(300); }
    return fr();
  };
  const shot = async (name, sel) => {
    if (!shots) return;
    sel = sel || '#robot-card';
    await fr().evaluate((q) => document.querySelector(q).scrollIntoView(), sel);
    const box = await fr().locator(sel).boundingBox(), frame = await p.locator('iframe').first().boundingBox();
    await p.screenshot({ path: `${shots}/${name}.png`, clip: { x: frame.x + box.x - 8, y: frame.y + box.y - 8, width: box.width + 16, height: Math.min(box.height + 20, 2300 - frame.y - box.y) } });
  };
  const steps = async () => fr().locator('.robot-step').evaluateAll((els) => els.map((e) => e.className.replace('robot-step ', '')).join());
  const tabs = async () => fr().locator('#robot-stages .stage').evaluateAll((els) => els.map((e) => (e.classList.contains('here') ? 'here' : e.classList.contains('done') ? 'done' : e.disabled ? 'locked' : 'open')).join());

  await run(TEACH, 'setup', []);
  const cls = await run(TEACH, 'createClass', ['Period 3', 'g7']);
  await run(SAM, 'joinClass', [cls.code, 'Sam K.']);
  await run(AVA, 'joinClass', [cls.code, 'Ava R.']);
  await run(BEN, 'joinClass', [cls.code, 'Ben T.']);

  // ---- before the basics are done: the four steps are there, all locked, and the page says to finish the basics
  let f = await home();
  assert.match(await f.textContent('#robot-card h2'), /Build your robot/);
  assert.strictEqual(await steps(), 'later,later,later,later');
  assert.match(await f.textContent('.robot-step[data-step="1"]'), /Choose your team[\s\S]*🔒 after the basics/);
  assert.match(await f.textContent('.robot-step[data-step="2"]'), /Pick your challenge[\s\S]*🔒 after step 1/);
  assert.match(await f.textContent('.robot-step[data-step="3"]'), /Learn your parts[\s\S]*🔒 after step 2/);
  assert.match(await f.textContent('.robot-step[data-step="4"]'), /Assemble your robot[\s\S]*🔒 after step 3/);
  assert.match(await f.textContent('.robot-now'), /First: the basics[\s\S]*Finish the 4 basics lessons left/);
  assert.strictEqual(await f.locator('#robot-card .robot-open').count(), 0);
  assert.strictEqual(await f.locator('.robot-pic svg.lab-robot .part.ghost').count(), 10, 'no part is built yet');
  await shot('phase-0-basics');
  f = await robot();
  assert.match(await f.textContent('#robot-view'), /First: the basics/);
  assert.strictEqual(await tabs(), 'locked,locked,locked,locked');

  // ---- step 1: the class's robot build is open. The home page says where to start; the page has the team choices
  await run(TEACH, 'setRobotOpen', [cls.id, true]);
  f = await home();
  assert.strictEqual(await steps(), 'now,later,later,later');
  assert.match(await f.textContent('.robot-now'), /Step 1: Choose your team[\s\S]*Who will you build your robot with\?/);
  await shot('phase-1-home');
  await f.click('#robot-card .robot-open'); await p.waitForTimeout(1500);
  f = fr();
  assert.match(await f.textContent('h1'), /Build your robot/);
  assert.strictEqual(await tabs(), 'here,locked,locked,locked');
  assert.match(await f.textContent('#robot-view'), /Step 1: Choose your team[\s\S]*With a partner or a group of 3[\s\S]*On my own/);
  assert.strictEqual((await f.locator('#team-pick option').allTextContents()).join(), 'Pick a classmate…,Ava R.,Ben T.');
  assert.strictEqual(await f.locator('.robot-next').count(), 0, 'no Next until the team is chosen');
  await f.click('[data-act="team-add"]'); await p.waitForTimeout(300);
  assert.match(await f.textContent('.robot-msg'), /Pick a classmate from the list first/);
  await shot('step-1-team', '#main');
  await f.selectOption('#team-pick', AVA);
  await f.click('[data-act="team-add"]'); await p.waitForTimeout(1200);
  assert.match(await f.textContent('.team-now'), /Your team\s*You and Ava R\.[\s\S]*Leave this team/);
  assert.strictEqual((await f.locator('#team-pick option').allTextContents()).join(), 'Add a third person…,Ben T.');
  assert.strictEqual(await tabs(), 'here,open,locked,locked');
  // the team names its robot and itself, on the same step. The names are shared and go on the class leaderboard
  assert.match(await f.textContent('.names-box'), /Name your robot and your team[\s\S]*class leaderboard/);
  await f.fill('#robot-name', 'Sparky'); await f.fill('#team-name', 'The Bolts');
  await f.click('[data-act="names-save"]'); await p.waitForTimeout(1200);
  assert.match(await f.textContent('.names-msg'), /Saved/);
  assert.strictEqual(await f.inputValue('#robot-name'), 'Sparky');
  await shot('step-1-team-chosen', '#main');
  await f.click('.robot-next button'); await p.waitForTimeout(300);

  // ---- step 2: every challenge can be picked. It comes before the lessons
  assert.strictEqual(await tabs(), 'done,here,locked,locked');
  // on the later steps a line shows the names, with a way back to change them; the box itself is gone
  assert.match(await f.textContent('.names-line'), /Robot: Sparky · Team: The Bolts/);
  assert.strictEqual(await f.locator('.names-box').count(), 0);
  assert.strictEqual(await f.getAttribute('.names-line [data-act="go"]', 'data-view'), '1');
  assert.match(await f.textContent('#robot-view'), /Step 2: Pick your challenge[\s\S]*Your whole team gets the same challenge/);
  assert.strictEqual(await f.locator('.challenge-card').count(), 6);
  assert.strictEqual(await f.locator('.challenge-card [data-act="brief"]').count(), 6);
  assert.strictEqual(await f.locator('.challenge-card svg.course-map').count(), 6, 'every card shows its course');
  assert.match(await f.textContent('.challenge-card[data-id="night-guard"]'), /Needs Make it see or See in the dark/);
  assert.strictEqual(await f.locator('[data-act="challenge"]').count(), 0, 'a challenge is picked from its own page, after reading it');
  await assert.rejects(run(SAM, 'pickRobotChallenge', ['nope']), /isn't on the list/);
  await shot('step-2-challenge', '#main');
  // a challenge in full: the story, the course, what the robot does and what counts as a pass
  await f.click('.challenge-card[data-id="night-guard"] [data-act="brief"]'); await p.waitForTimeout(300);
  assert.match(await f.textContent('.brief'), /Night guard[\s\S]*A museum closes for the night[\s\S]*What your robot does[\s\S]*Drive one lap around the treasure[\s\S]*You pass when[\s\S]*Level up/);
  assert.strictEqual(await f.locator('.brief-pass li').count(), 3);
  assert.match(await f.locator('.brief svg.course-map').getAttribute('aria-label'), /A map of the course, seen from above\. The museum/);
  assert.match(await f.textContent('.brief svg.course-map'), /START[\s\S]*the treasure[\s\S]*about 1\.2 m/);
  assert.ok(await f.locator('.brief svg.course-map .cm-wall').count() >= 4, 'the course is drawn with walls');
  assert.match(await f.textContent('.brief-setup'), /To set up this course[\s\S]*Masking tape/);
  await shot('step-2-brief', '#main');
  await f.click('[data-act="brief"][data-id=""]'); await p.waitForTimeout(300);
  assert.strictEqual(await f.locator('.challenge-card').count(), 6, 'back to all the challenges');
  // the environment robot is picked with a sensor
  await f.click('.challenge-card[data-id="plant-helper"] [data-act="brief"]'); await p.waitForTimeout(300);
  assert.strictEqual(await f.locator('.brief-option').count(), 6);
  assert.match(await f.textContent('.brief-options'), /Choose your sensor[\s\S]*Soil humidity sensor[\s\S]*Lesson that teaches it: Plant Doctor[\s\S]*Hall magnetic sensor[\s\S]*Lesson that teaches it: Pick a Sensor/);
  await f.click('[data-act="challenge"]'); await p.waitForTimeout(300);
  assert.match(await f.textContent('.robot-msg'), /Choose your sensor first/);
  await shot('step-2-environment', '#main');
  await f.click('[data-act="brief"][data-id=""]'); await p.waitForTimeout(300);
  await f.click('.challenge-card[data-id="night-guard"] [data-act="brief"]'); await p.waitForTimeout(300);
  await f.click('[data-act="challenge"]'); await p.waitForTimeout(1200);

  // ---- step 3, choosing: a tick box for each lesson. The list checks itself as they tick
  assert.strictEqual(await tabs(), 'done,done,here,locked');
  assert.match(await f.textContent('#robot-view'), /Step 3: Learn your parts[\s\S]*You need Make it move and at least 2 more parts[\s\S]*Your challenge\s*Night guard/);
  assert.strictEqual(await f.locator('.plan-ability').count(), 10);
  assert.strictEqual(await f.locator('.plan-ability').first().getAttribute('data-ability'), 'move', 'the part every robot needs comes first');
  assert.match(await f.textContent('.plan-ability[data-ability="move"]'), /every robot needs this[\s\S]*Two ways to build it\. Choose one:[\s\S]*Servo Motors[\s\S]*DC Motors/);
  assert.match(await f.textContent('.plan-ability[data-ability="see"]'), /⭐ your challenge needs one of these/);
  assert.match(await f.textContent('.plan-ability[data-ability="voice"]'), /⭐ fits your challenge/);
  assert.match(await f.textContent('.plan-ability[data-ability="avoid"]'), /It needs Make it move and Make it see too/);
  assert.strictEqual((await f.locator('#plan-check li').allTextContents()).join(' | '), '⬜ 🦿 Make it move | ⬜ 2 more parts (you chose 0) | ⬜ A part your challenge needs: Make it see or See in the dark');
  await f.click('#plan-save'); await p.waitForTimeout(900);
  assert.match(await f.textContent('.robot-msg'), /Every robot needs Make it move\. Choose Servo Motors or DC Motors\./);
  for (const id of ['servo-robot', 'distance-detector', 'making-music']) await f.check(`.plan-lesson input[value="${id}"]`);
  assert.strictEqual((await f.locator('#plan-check li').allTextContents()).join(' | '), '✅ 🦿 Make it move | ✅ 2 more parts (you chose 2) | ✅ A part your challenge needs: Make it see or See in the dark');
  await shot('step-3-choose', '#main');
  await f.click('#plan-save'); await p.waitForTimeout(1200);
  // ---- step 3, doing: the lessons they chose, as a to-do list
  assert.match(await f.textContent('#robot-view'), /Step 3: Learn your parts[\s\S]*0 of 3 lessons done/);
  assert.strictEqual((await f.locator('.plan-row').evaluateAll((els) => els.map((e) => e.dataset.lesson))).join(), 'servo-robot,distance-detector,making-music');
  // one lesson is the one to do now: the motors first. The others are a checklist under it
  assert.match(await f.locator('a.robot-next-lesson').getAttribute('href'), /servo-robot$/);
  assert.match(await f.textContent('a.robot-next-lesson'), /Do this lesson now[\s\S]*Servo Motors/);
  assert.match(await f.textContent('.plan-row.now[data-lesson="servo-robot"]'), /👉 now/);
  assert.match(await f.locator('.plan-row[data-lesson="making-music"] a.btn').getAttribute('href'), /making-music$/);
  assert.strictEqual(await tabs(), 'done,done,here,locked');
  await shot('step-3-todo', '#main');

  // the home page has the same list, and the teammate got the challenge and the lessons too
  f = await home();
  assert.strictEqual(await steps(), 'done,done,now,later');
  assert.match(await f.textContent('.robot-step[data-step="1"]'), /With Ava R\./);
  assert.match(await f.textContent('.robot-step[data-step="2"]'), /🌙 Night guard/);
  assert.match(await f.textContent('.robot-step.now'), /You are here · 0 of 3 lessons done/);
  assert.match(await f.textContent('.robot-now'), /Step 3: Learn your parts/);
  assert.strictEqual(await f.locator('#robot-card .plan-row').count(), 3);
  assert.match(await f.textContent('.robot-names'), /Robot: Sparky · Team: The Bolts/);
  // the challenge can be changed: the home page links straight to step 2, and another brief has "Switch"
  await f.click('#robot-card a.challenge-change'); await p.waitForTimeout(1500);
  f = fr();
  assert.match(await f.textContent('#robot-view'), /Step 2: Your challenge[\s\S]*Night guard[\s\S]*Want a different one\?/);
  await f.click('.challenge-card[data-id="robot-pet"] [data-act="brief"]'); await p.waitForTimeout(300);
  assert.match(await f.textContent('[data-act="challenge"]'), /Switch to this challenge/);
  await f.click('[data-act="challenge"]'); await p.waitForTimeout(1200);
  assert.match(await f.textContent('#robot-view'), /Step 3: Learn your parts[\s\S]*0 of 3 lessons done/, 'the lessons they chose still fit, so they stand');
  f = await home(AVA);
  assert.match(await f.textContent('.robot-step[data-step="2"]'), /Robot pet/, 'the whole team switches');
  assert.match(await f.textContent('.robot-names'), /Robot: Sparky · Team: The Bolts/, 'and shares the names');
  await run(SAM, 'pickRobotChallenge', ['night-guard']);
  f = await home();
  assert.match(await f.textContent('.robot-step[data-step="2"]'), /🌙 Night guard/);
  f = await home(AVA);
  assert.strictEqual(await steps(), 'done,done,now,later');
  assert.match(await f.textContent('.robot-step[data-step="1"]'), /With Sam K\./);
  assert.strictEqual(await f.locator('#robot-card .plan-row').count(), 3);

  // one part built, one in progress, one with the teacher. Sam does the work; it saves for Ava too
  await finish(SAM, 'servo-robot');
  await run(SAM, 'api', ['/api/lessons/distance-detector/mission', JSON.stringify({ talk: 'We talked it over.' })]);
  await finish(SAM, 'making-music', false);
  f = await home();
  assert.match(await f.textContent('.robot-step.now'), /You are here · 2 of 3 lessons done/);
  assert.match(await f.textContent('.plan-row.done[data-lesson="servo-robot"]'), /✓ built/);
  assert.match(await f.textContent('.plan-row.waiting[data-lesson="making-music"]'), /with your teacher/);
  assert.match(await f.textContent('.plan-row.going.now[data-lesson="distance-detector"]'), /👉 now/);
  assert.match(await f.textContent('a.robot-next-lesson'), /Distance Detector[\s\S]*Keep going \d+% ▶/);
  assert.strictEqual(await f.locator('.robot-pic .part.built[data-part="move"]').count(), 1);
  assert.strictEqual(await f.locator('.robot-pic .part.ghost.active[data-part="see"]').count(), 1);
  assert.match(await f.textContent('.robot-chips'), /Make it move ✓[\s\S]*Make it see[\s\S]*Give it a voice ⏳/);
  await shot('phase-3-lessons');
  f = await home(AVA);
  assert.match(await f.textContent('.plan-row.done[data-lesson="servo-robot"]'), /✓ built/);
  // in a robot lesson, the partner box shows the robot team
  await p.goto(`${T}?as=${AVA}&p=${encodeURIComponent('/lessons/distance-detector')}`); await p.waitForTimeout(1800);
  assert.match(await fr().textContent('#partner-box'), /Your robot team: you and Sam K\.[\s\S]*saves for both of you[\s\S]*Do this lesson on my own/);

  // changing the lessons: what is turned in stays ticked and can't be taken out
  f = await robot();
  await f.click('[data-act="plan-edit"]'); await p.waitForTimeout(300);
  assert.strictEqual(await f.locator('.plan-lesson input[value="servo-robot"]').isDisabled(), true);
  assert.strictEqual(await f.locator('.plan-lesson input[value="distance-detector"]').isDisabled(), false);
  assert.match(await f.textContent('.plan-ability[data-ability="move"]'), /✓ built/);
  await f.click('[data-act="plan-cancel"]'); await p.waitForTimeout(300);
  assert.match(await f.textContent('#robot-view'), /Step 3: Learn your parts/);

  // ---- step 4: every lesson they chose is turned in, so they design and build
  await finish(SAM, 'distance-detector');
  f = await home();
  assert.strictEqual(await steps(), 'done,done,done,now');
  assert.match(await f.textContent('.robot-step[data-step="3"]'), /3 of 3 lessons done/);
  assert.match(await f.textContent('.robot-now'), /Step 4: Assemble your robot[\s\S]*Your challenge\s*Night guard[\s\S]*Patrol a room/);
  assert.match(await f.locator('#robot-card a.robot-body-link').getAttribute('href'), /robot-body$/);
  assert.match(await f.locator('#robot-card a.robot-final-banner').getAttribute('href'), /invent-it$/);
  await shot('phase-4-build');
  if (shots) await p.screenshot({ path: `${shots}/phase-4-home.png`, fullPage: true });
  f = await robot();
  assert.strictEqual(await tabs(), 'done,done,done,here');
  assert.match(await f.textContent('#robot-view'), /Step 4: Assemble your robot[\s\S]*Your team builds one robot together[\s\S]*Your challenge[\s\S]*Night guard[\s\S]*You pass when/);
  assert.strictEqual(await f.locator('#robot-view .brief svg.course-map').count(), 1, 'the course is on the page while they build');
  await shot('step-4-build', '#main');
  // the teacher sees the team, the challenge and the lessons on the student's page
  await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/teacher/classes/' + cls.id + '/students/' + SAM)}`); await p.waitForTimeout(1500);
  assert.match(await fr().textContent('.student-team'), /Robot team: with Ava R\./);
  assert.match(await fr().textContent('.student-challenge:not(.student-team):not(.student-plan):not(.student-names)'), /Robot challenge: 🌙 Night guard/);
  assert.match(await fr().textContent('.student-names'), /Robot name: Sparky\s*Team name: The Bolts[\s\S]*remove these names/i);
  assert.match(await fr().textContent('.student-plan'), /Lessons they chose:[\s\S]*Servo Motors[\s\S]*Distance Detector[\s\S]*Making Music/);
  // changing the challenge: back to step 2, and the team gets the new one
  f = await robot();
  await f.click('.brief-title [data-act="go"]'); await p.waitForTimeout(300);
  assert.match(await f.textContent('.challenge-card.picked'), /Night guard[\s\S]*✓ Your challenge/);
  await f.click('.challenge-card[data-id="delivery-bot"] [data-act="brief"]'); await p.waitForTimeout(300);
  await f.click('[data-act="challenge"]'); await p.waitForTimeout(1200);
  assert.match(await f.textContent('#robot-view'), /You turned in every lesson you chose/);
  await f.click('.robot-next button'); await p.waitForTimeout(300);
  assert.match(await f.textContent('.brief h3'), /Delivery bot/);
  f = await home(AVA);
  assert.match(await f.textContent('.robot-now'), /Step 4: Assemble your robot[\s\S]*Delivery bot/);
  // a challenge their lessons can't do sends them back to choose (the soil sensor needs Plant Doctor)
  f = await robot();
  await f.click('#robot-stages .stage[data-view="2"]'); await p.waitForTimeout(300);
  await f.click('.challenge-card[data-id="plant-helper"] [data-act="brief"]'); await p.waitForTimeout(300);
  await f.check('.brief-option input[value="soil"]');
  await f.click('[data-act="challenge"]'); await p.waitForTimeout(1200);
  assert.match(await f.textContent('.plan-problem'), /Your challenge, Environment robot, needs Sense the environment\. Choose it too\./);
  assert.strictEqual(await tabs(), 'done,done,here,locked');
  await f.click('.challenge-picked [data-act="go"]'); await p.waitForTimeout(300);          // "See the course" opens the challenge they picked
  assert.match(await f.textContent('.brief h3'), /Environment robot/);
  assert.strictEqual(await f.locator('.brief-option input[value="soil"]').isChecked(), true);
  await f.click('[data-act="brief"][data-id=""]'); await p.waitForTimeout(300);
  await f.click('.challenge-card[data-id="delivery-bot"] [data-act="brief"]'); await p.waitForTimeout(300);
  await f.click('[data-act="challenge"]'); await p.waitForTimeout(1200);

  // ---- the robot is assembled
  await finish(SAM, 'invent-it');
  f = await home();
  assert.strictEqual(await steps(), 'done,done,done,done');
  assert.match(await f.textContent('.robot-now'), /Your robot is assembled![\s\S]*completed its challenge: 📦 Delivery bot/);
  assert.strictEqual(await f.locator('.robot-pic svg.lab-robot.powered').count(), 1);
  await assert.rejects(run(SAM, 'pickRobotChallenge', ['own']), /already assembled/);
  await shot('phase-5-done');
  f = await robot();
  assert.match(await f.textContent('#robot-view'), /Your robot is assembled!/);
  await f.click('#robot-stages .stage[data-view="2"]'); await p.waitForTimeout(300);
  await f.click('.challenge-card[data-id="night-guard"] [data-act="brief"]'); await p.waitForTimeout(300);
  assert.strictEqual(await f.locator('[data-act="challenge"]').count(), 0, 'the challenge can\'t change now');

  // ---- working alone: one button, then straight to the challenge
  f = await robot(BEN);
  await f.click('[data-act="team-solo"]'); await p.waitForTimeout(1200);
  assert.strictEqual(await tabs(), 'done,here,locked,locked');
  // working alone goes straight past step 1, so the naming box comes along to step 2 until the robot has a name
  assert.match(await f.textContent('.names-card .names-box'), /Name your robot/);
  await f.fill('#robot-name', 'Rover'); await f.click('[data-act="names-save"]'); await p.waitForTimeout(1200);
  assert.match(await f.textContent('.names-line'), /Robot: Rover[\s\S]*Saved/);
  assert.strictEqual(await f.locator('.names-box').count(), 0);
  assert.strictEqual(await f.getAttribute('#robot-view', 'data-view'), '2', 'saving a name keeps the team on its step');
  await f.click('#robot-stages .stage[data-view="1"]'); await p.waitForTimeout(300);
  assert.match(await f.textContent('.team-now'), /You are working on your own/);

  // ---- the teacher's views: the student view draws the same card, and /robot is a preview where nothing is saved
  await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/student-view/' + cls.id)}`); await p.waitForTimeout(1500);
  assert.strictEqual(await steps(), 'now,later,later,later');
  await fr().click('#robot-card .robot-open'); await p.waitForTimeout(1500);
  f = fr();
  assert.match(await f.textContent('.robot-preview'), /This is what students see/);
  assert.strictEqual(await tabs(), 'here,open,open,open');
  await f.click('#robot-stages .stage[data-view="3"]'); await p.waitForTimeout(300);
  assert.strictEqual(await f.locator('.plan-ability').count(), 10);
  await f.click('#plan-save'); await p.waitForTimeout(900);
  assert.match(await f.textContent('.robot-msg'), /This is a preview/);
  await f.click('#robot-stages .stage[data-view="4"]'); await p.waitForTimeout(300);
  assert.strictEqual(await f.locator('#robot-view a.robot-final-banner').count(), 1, 'step 4 is one lesson: Final Assembly');
  assert.match(await f.textContent('#robot-view'), /Step 4: Assemble your robot/);
  // a narrow screen stacks everything
  await p.setViewportSize({ width: 700, height: 2300 });
  f = await home();
  assert.ok(await f.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scrolling on a narrow screen');
  await shot('phase-narrow');
  f = await robot(BEN);
  await f.click('.challenge-card[data-id="plant-helper"] [data-act="brief"]'); await p.waitForTimeout(300);
  assert.ok(await f.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'a challenge fits a narrow screen');
  await shot('step-2-narrow', '#main');
  await f.check('.brief-option input[value="magnet"]');
  await f.click('[data-act="challenge"]'); await p.waitForTimeout(1200);
  assert.match(await f.textContent('.plan-ability[data-ability="custom"]'), /⭐ your challenge needs this/);
  assert.ok(await f.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'the lesson chooser fits a narrow screen');
  await shot('step-3-narrow', '#main');

  // ---- the class display's team leaderboard: one row for each team, with the names the team chose
  await run(SAM, 'nameRobot', ['Sparky', 'The Bolts']);
  await run(TEACH, 'screenSave', [cls.id, { view: 'teams' }]);
  await p.setViewportSize({ width: 1920, height: 1080 });
  await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/exit-student-view')}`); await p.waitForTimeout(1200);
  await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/teacher/classes/' + cls.id + '/screen')}`); await p.waitForTimeout(3500);
  f = fr();
  assert.strictEqual(await f.locator('#screen-teams').isVisible(), true);
  assert.ok(await f.locator('.team-row').count() >= 1, 'a row for each team');
  const board = await f.textContent('#screen-teams');
  assert.match(board, /Sparky/); assert.match(board, /Points: 100 for each part built/);
  assert.match(await f.textContent('.team-row'), /\d+\s*(pts|points)?/);
  await shot('display-teams');

  assert.deepStrictEqual(errs, []);
  console.log('robot phase: ok');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
