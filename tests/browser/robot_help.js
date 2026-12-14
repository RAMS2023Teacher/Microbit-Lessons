// 🧭 Build help: the robot card links to it. It opens on the team's own challenge and motors, with a walkthrough in eight
// steps and starter code to copy; the motor buttons and the challenge menu redraw it. Below are the shelf photos, the lab
// rules and the video library (a video plays on the page). Final Assembly has a button that opens it in a new tab.
// A 6th grader (no robot course) has no such page.
// Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/robot_help.js [screenshot folder]
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');
const shots = process.argv[2] || '';
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1366, height: 1000 } })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  // the videos come from outside: answer for them here, so the test needs no internet
  await p.route(/youtube-nocookie\.com/, (r) => r.fulfill({ contentType: 'text/html', body: '<p>video</p>' }));
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const run = async (as, fn, args) => { const r = await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json(); if (r.ok === false) throw new Error(fn + ': ' + r.error); return r.value; };
  const TEACH = 'teacher@school.org', SAM = 'sam@students.school.org', SIX = 'six@students.school.org';
  const D = require('../apps_script_app/fake_google').makeWorld(path.resolve(__dirname, '../../dist/apps-script')).g.DATA;
  const go = async (who, pth) => { await p.goto(`${T}?as=${who}&p=${encodeURIComponent(pth)}`); await p.waitForTimeout(1500); while (await fr().isVisible('#rp-close')) { await fr().click('#rp-close'); await p.waitForTimeout(300); } return fr(); };
  let n = 0;
  const finish = async (who, lid) => {
    const L = D.lessons[lid], api = async (action, body) => (await run(who, 'api', [`/api/lessons/${lid}/${action}`, JSON.stringify(body || {})])).body;
    await api('mission', { talk: 'We talked it over and agreed.' });
    for (let i = 0; i < L.build.length; i++) await api('step', { i, tests: L.build[i].test.map((_, k) => k), answer: L.build[i].ask ? 'my answer' : '', fields: L.build[i].fields.map(() => '7') });
    await api('quiz', { answers: L.quiz.map((q) => q.answer) });
    const r = await api('ship', { share: 'https://makecode.microbit.org/_Help' + String(1000 + n++), ext: L.ship.extensions.length ? [0] : [], reflect: L.ship.reflect.map(() => 'What I learned.'), submit: true });
    assert.ok(r.shipped, lid + ': ' + JSON.stringify(r.missing));
    const scores = {};
    (await run(TEACH, 'reviewWork', [who, lid])).rubric.forEach((row) => { scores[row.id] = 3; });
    await run(TEACH, 'gradeWork', [who, lid, { status: 'approved', scores, feedback: 'Nice' }]);
  };
  await run(TEACH, 'setup', []);
  const cls = await run(TEACH, 'createClass', ['Period 3', 'g7']), cls6 = await run(TEACH, 'createClass', ['Period 1', 'g6']);
  await run(SAM, 'joinClass', [cls.code, 'Sam K.']);
  await run(SIX, 'joinClass', [cls6.code, 'Six G.']);
  await run(TEACH, 'setRobotOpen', [cls.id, true]);
  await run(SAM, 'robotTeam', ['solo']);
  await run(SAM, 'pickRobotChallenge', ['rescue-bot', '']);
  const plan = ['servo-robot', 'distance-detector', 'radio-messenger'];
  await run(SAM, 'planRobot', [plan]);

  // ---- from the robot card on the home page, without a reload
  let f = await go(SAM, '/');
  await f.click('#robot-card .robot-links a[href*="robot-help"]'); await p.waitForTimeout(1200);
  f = fr();
  assert.match(await f.textContent('h1'), /Build help/);

  // ---- it opens on the team's own challenge and motors
  assert.strictEqual(await f.inputValue('#guide-pick'), 'rescue-bot');
  assert.match(await f.textContent('.guide-head'), /Rescue bot/);
  assert.strictEqual((await f.textContent('.base-pick .go')).trim(), 'Servo robot');
  assert.strictEqual(await f.getAttribute('.base-pick .go', 'aria-pressed'), 'true');
  assert.deepStrictEqual(await f.locator('.guide-step > h3').allTextContents(),
    ['Build it', 'Wire it', 'Get the starter code', 'Do it in stages', 'Tune these numbers', 'If it goes wrong', 'Is your robot different?', 'You pass when']);
  // the rescue bot has two programs: the robot's, and the base robot's
  assert.strictEqual(await f.locator('.starter').count(), 2);
  let code = await f.textContent('.starter >> nth=0 >> pre');
  assert.match(code, /servo_write_pin\(AnalogPin\.P2, left_stop \+ speed\)/);
  assert.match(code, /radio\.send_string\("HELP"\)/);
  assert.match(await f.textContent('.starter >> nth=1 >> pre'), /radio\.on_received_string/);
  assert.match(await f.textContent('.guide-steps'), /Trig to S of 15, Echo to S of 14/);
  assert.match(await f.textContent('.starter-foot'), new RegExp('^' + code.split('\n').length + ' lines'));
  // the pass list is the challenge's own
  const rescue = D.courses.g7.robot.challenges.find((c) => c.id === 'rescue-bot');
  assert.strictEqual(await f.locator('.guide-pass li').count(), rescue.pass_when.length);

  // ---- Copy the code: the whole program, and the button says so
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await f.click('.starter >> nth=0 >> [data-copy]'); await p.waitForTimeout(400);
  assert.match(await f.textContent('.starter >> nth=0 >> [data-copy]'), /Copied/);
  const clip = await f.evaluate(() => navigator.clipboard.readText()).catch(() => null);
  if (clip !== null) assert.strictEqual(clip.trim(), code.trim(), 'the clipboard has every line');

  // ---- the other motors: the same challenge with the DC motor moves and the pins that robot leaves free
  await f.click('[data-base="dc"]'); await p.waitForTimeout(300);
  assert.strictEqual((await f.textContent('.base-pick .go')).trim(), 'DC motor robot');
  code = await f.textContent('.starter >> nth=0 >> pre');
  assert.match(code, /def forward\(speed\)/); assert.match(code, /forward\(power\)/); assert.doesNotMatch(code, /servo_write_pin/);
  assert.match(await f.textContent('.guide-steps'), /Trig to S of 14, Echo to S of 2\b/);
  // ---- another challenge: one program, and the motors stay as chosen
  await f.selectOption('#guide-pick', 'robot-pet'); await p.waitForTimeout(300);
  assert.match(await f.textContent('.guide-head'), /Robot pet/);
  assert.strictEqual(await f.locator('.starter').count(), 1);
  assert.strictEqual((await f.textContent('.base-pick .go')).trim(), 'DC motor robot');
  if (shots) await p.screenshot({ path: path.join(shots, 'robot-help-guide.png') });

  // ---- the jump links stay on the page
  await f.click('.help-jump a[href$="#help-parts"]'); await p.waitForTimeout(600);
  assert.match(await fr().textContent('h1'), /Build help/);
  f = fr();

  // ---- where the parts are: five photos of the room, each one loads and has words for a screen reader
  assert.strictEqual(await f.locator('.shelf').count(), 5);
  for (let i = 0; i < 5; i++) {
    const img = f.locator('.shelf img').nth(i);
    await img.scrollIntoViewIfNeeded(); await p.waitForTimeout(250);
    assert.ok(await img.evaluate((el) => el.complete && el.naturalWidth > 300), 'photo ' + i + ' loads');
    assert.match(await img.getAttribute('alt'), /^Photo: .{10,}/);
  }
  const parts = await f.textContent('#help-parts');
  [/boxes with red lids/, /pin remover pulls a pin out/, /Put the pin remover back/, /Shafts, standoffs, spacers/, /goes back in the drawer with the same label/].forEach((re) => assert.match(parts, re));
  if (shots) await p.screenshot({ path: path.join(shots, 'robot-help-parts.png') });
  assert.ok(await f.locator('.rule-card').count() >= 5);

  // ---- the video library: grouped cards; a YouTube one plays on the page, and every card opens in a new tab
  const vids = JSON.parse(JSON.stringify(D.robot_help.videos));
  assert.strictEqual(await f.locator('.video-card').count(), vids.length);
  assert.strictEqual(await f.locator('.video-card iframe').count(), 0, 'nothing loads from outside until a student asks');
  const outs = await f.locator('.video-card a').evaluateAll((as) => as.map((a) => [a.getAttribute('href'), a.target, a.rel]));
  assert.deepStrictEqual(outs.map((o) => o[0]).sort(), vids.map((v) => v.url).sort());
  outs.forEach((o) => { assert.strictEqual(o[1], '_blank'); assert.match(o[2], /noopener/); });
  await f.locator('.video-card [data-play]').first().scrollIntoViewIfNeeded();
  await f.locator('.video-card [data-play]').first().click(); await p.waitForTimeout(500);
  assert.match(await f.getAttribute('.video-card iframe', 'src'), /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}$/);
  assert.ok(await f.getAttribute('.video-card iframe', 'title'));
  if (shots) await p.screenshot({ path: path.join(shots, 'robot-help-videos.png') });

  // ---- on a phone nothing runs off the side
  await p.setViewportSize({ width: 400, height: 800 }); await p.waitForTimeout(400);
  assert.ok(await f.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 1);
  await p.setViewportSize({ width: 1366, height: 1000 });

  // ---- the challenge's own page and the lessons page point to it
  f = await go(SAM, '/robot');
  assert.ok(await f.locator('a[href*="robot-help"]').count() >= 1);
  f = await go(SAM, '/lessons');
  assert.ok(await f.locator('a[href*="robot-help"]').count() >= 1);

  // ---- step 4: a banner under Final Assembly, and a button inside the lesson that opens Build help in a new tab
  for (const lid of plan) await finish(SAM, lid);
  f = await go(SAM, '/');
  assert.match(await f.textContent('#robot-card a.help-banner'), /Build help/);
  f = await go(SAM, '/lessons/' + D.courses.g7.robot.final.lesson);
  assert.strictEqual(await f.getAttribute('a.build-help-btn', 'target'), '_blank');
  assert.match(await f.getAttribute('a.build-help-btn', 'href'), /robot-help/);
  f = await go(SAM, '/lessons/' + plan[0]);
  assert.strictEqual(await f.locator('a.build-help-btn').count(), 0, 'only in Final Assembly');

  // ---- a course without a robot has no such page; the teacher can open it
  f = await go(SIX, '/robot-help');
  assert.match(await f.textContent('main'), /couldn't find that page/);
  f = await go(TEACH, '/robot-help');
  assert.match(await f.textContent('h1'), /Build help/);
  assert.strictEqual(await f.locator('.guide-step').count(), 8);
  assert.deepStrictEqual(errs, []);
  console.log('robot help checks passed');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
