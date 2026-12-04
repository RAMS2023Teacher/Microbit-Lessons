// 🤖 The robot build on the Google Classroom page: post "Ability 1-3" and the Final Assembly under one topic,
// send each its own grade, change a due date; the student's robot card lists the assignments.
// Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/robot_classroom.js [screenshot folder]
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');
const shots = process.argv[2] || '';
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1366, height: 1000 } })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => d.accept());
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const run = async (as, fn, args) => (await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json()).value;
  const TEACH = 'teacher@school.org', SAM = 'sam@students.school.org';
  const D = require('../apps_script_app/fake_google').makeWorld(path.resolve(__dirname, '../../dist/apps-script')).g.DATA;
  const cid = (await run(TEACH, 'importClassroom', [[{ course_id: 'gc1', target: 'new', grade: 'g7' }]])).classes[0].id;
  await run(TEACH, 'setRobotOpen', [cid, true]);
  const google = `${T}?as=${TEACH}&p=${encodeURIComponent('/teacher/classes/' + cid + '/google-classroom')}`;
  await p.goto(google); await p.waitForTimeout(1800);
  assert.match(await fr().textContent('#gc-robot'), /one assignment per ability instead/);
  assert.strictEqual(await fr().inputValue('#gc-robot-n'), '3');
  assert.strictEqual(await fr().locator('.gc-robot-new-due').count(), 4);          // three abilities and the Final Assembly
  await fr().selectOption('#gc-robot-n', '2');
  assert.strictEqual(await fr().locator('.gc-robot-new-due').count(), 3);
  await fr().selectOption('#gc-robot-n', '3');
  // the teacher names the unit (the Classroom topic) and what goes in front of every title; a preview shows the result
  assert.strictEqual(await fr().inputValue('#gc-robot-topic-name'), '🤖 Robot Build');
  assert.strictEqual(await fr().inputValue('#gc-robot-prefix'), '🤖 Robot Build');
  assert.match(await fr().textContent('#gc-robot-preview'), /topic “🤖 Robot Build”, with assignments “🤖 Robot Build: Ability 1”/);
  await fr().fill('#gc-robot-topic-name', 'Unit 4: Robotics');
  await fr().fill('#gc-robot-prefix', 'Robots');
  assert.match(await fr().textContent('#gc-robot-preview'), /topic “Unit 4: Robotics”, with assignments “Robots: Ability 1”, “Robots: Ability 2” … “Robots: Final Assembly”/);
  await fr().fill('#gc-robot-points', '20');
  await fr().fill('.gc-robot-new-due[data-key="1"]', '2099-03-01');
  await fr().fill('.gc-robot-new-due[data-key="final"]', '2099-04-01');
  if (shots) await p.screenshot({ path: `${shots}/robot-classroom-1-before.png` });
  await fr().click('#gc-robot-go'); await p.waitForTimeout(1800);
  assert.match(await fr().textContent('#gc-robot-msg'), /Posted 4 assignments to Classroom/);
  const card = await fr().textContent('#gc-robot');
  assert.match(card, /✅ Robots: Ability 1[\s\S]*Robots: Ability 2[\s\S]*Robots: Ability 3[\s\S]*Robots: Final Assembly/);
  assert.match(card, /together under the topic Unit 4: Robotics/);
  assert.match(card, /Any ability lesson counts/);
  if (shots) await fr().locator('#gc-robot').screenshot({ path: `${shots}/robot-classroom-named.png` });
  // ...and can rename both later: the topic and the titles change in Classroom, nothing is posted twice
  await fr().click('.gc-robot-rename summary');
  await fr().fill('#gc-robot-topic-name', '🤖 Robot Build');
  await fr().fill('#gc-robot-prefix', '🤖 Robot Build');
  await fr().click('#gc-robot-rename-go'); await p.waitForTimeout(1800);
  assert.match(await fr().textContent('#gc-robot-msg'), /Renamed in Maker Lab and in Classroom/);
  assert.match(await fr().textContent('#gc-robot'), /✅ 🤖 Robot Build: Ability 1[\s\S]*together under the topic 🤖 Robot Build/);
  assert.strictEqual(await fr().inputValue('.gc-robot-due[data-key="1"]'), '2099-03-01');
  // a due date changed here goes to Classroom too
  await fr().fill('.gc-robot-due[data-key="2"]', '2099-03-08');
  await fr().locator('.gc-robot-due[data-key="2"]').dispatchEvent('change'); await p.waitForTimeout(1500);
  assert.match(await fr().textContent('#gc-robot-msg'), /Due date saved, here and in Classroom/);
  assert.strictEqual((await run(TEACH, 'classroomPush', [cid])).robot.slots[1].due, '2099-03-08');

  // Sam ships one ability (remote control) and it is approved: that is his Ability 1
  await p.goto(`${T}?as=${SAM}`); await p.waitForTimeout(1200);
  const LID = 'radio-messenger', L = D.lessons[LID], api = (action, body) => run(SAM, 'api', [`/api/lessons/${LID}/${action}`, JSON.stringify(body)]);
  await api('mission', { talk: 'We talked it over.' });
  for (let i = 0; i < L.build.length; i++) { const st = L.build[i]; await api('step', { i, tests: st.test.map((_, k) => k), answer: st.ask ? 'my answer' : '', fields: st.fields.map(() => '7') }); }
  await api('quiz', { answers: L.quiz.map((q) => q.answer) });
  await api('ship', { share: 'https://makecode.microbit.org/_SamRadio123', ext: L.ship.extensions.length ? [0] : [], reflect: L.ship.reflect.map(() => 'What I learned.'), submit: true });
  const scores = {}; (await run(TEACH, 'reviewWork', [SAM, LID])).rubric.forEach((row) => { scores[row.id] = 4; });
  await run(TEACH, 'gradeWork', [SAM, LID, { status: 'approved', scores, feedback: 'Great' }]);
  await p.goto(google); await p.waitForTimeout(1800);
  assert.strictEqual(await fr().locator('.gc-grade').count(), 4);
  await fr().click('#gc-grade-go'); await p.waitForTimeout(4000);
  const res = await fr().textContent('#gc-results');
  assert.match(res, /✅ 🤖 Robot Build: Ability 1: 1 sent, 1 with nothing to grade yet/);
  assert.match(res, /Robot Build: Ability 2: 0 sent, 2 with nothing to grade yet/);
  assert.match(res, /Robot Build: Final Assembly: 0 sent/);
  if (shots) await p.screenshot({ path: `${shots}/robot-classroom-2-posted.png`, fullPage: true });
  // a fourth ability can be added later
  await fr().click('#gc-robot-more'); await p.waitForTimeout(1500);
  assert.match(await fr().textContent('#gc-robot'), /Robot Build: Ability 4/);

  // Sam's robot card lists the assignments, and what filled the first one
  await p.goto(`${T}?as=${SAM}`); await p.waitForTimeout(1800);
  const mine = await fr().textContent('.robot-work');
  assert.match(mine, /✅ Ability 1\s*📡 Remote control[\s\S]*⬜ Ability 2[\s\S]*⬜ Final Assembly/);
  await fr().locator('.robot-work').scrollIntoViewIfNeeded();
  if (shots) await p.screenshot({ path: `${shots}/robot-classroom-3-student.png` });
  assert.deepStrictEqual(errs, [], errs.join(' | '));
  console.log('robot classroom page checks passed');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
