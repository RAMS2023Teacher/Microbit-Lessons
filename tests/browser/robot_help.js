// 🧭 Build help: the robot card links to it. It is made of small chunks: a menu of big buttons, then one thing at a
// time. My challenge opens on the team's own challenge and motors and shows one of six steps (Build, Wire, Code, Test,
// Fix, Finish) with Back and Next; the starter code has a Copy button. Find a part is a menu of shelf photos, then one
// shelf. Videos shows one group at a time (a video plays on the page). Final Assembly has a button that opens Build
// help in a new tab. A 6th grader (no robot course) has no such page.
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
  await p.route(/youtube-nocookie\.com|vimeo\.com|drive\.google\.com/, (r) => r.fulfill({ contentType: 'text/html', body: '<p>video</p>' }));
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

  // ---- a menu first: a few big buttons and nothing else
  assert.deepStrictEqual(await f.locator('.help-tile b').allTextContents(), ['My challenge', 'Find a part', 'Lab rules', 'Videos', 'My code cards', 'Mounts']);
  assert.strictEqual(await f.locator('.starter, .shelf, .rule-card, .video-card').count(), 0);
  if (shots) await p.screenshot({ path: path.join(shots, 'robot-help-menu.png') });
  const words = async (sel) => (await f.textContent(sel)).trim().split(/\s+/).length;

  // ---- My challenge: the team's own challenge and motors, and ONE step on the screen
  await f.click('.help-tile[data-view="guide"]'); await p.waitForTimeout(300);
  assert.match(await f.textContent('h1'), /My challenge/);
  assert.strictEqual(await f.inputValue('#guide-pick'), 'rescue-bot');
  assert.match(await f.textContent('.guide-head'), /Rescue bot/);
  assert.strictEqual((await f.textContent('.base-pick .go')).trim(), 'Servo robot');
  assert.strictEqual(await f.getAttribute('.base-pick .go', 'aria-pressed'), 'true');
  assert.deepStrictEqual((await f.locator('.help-step').allTextContents()).map((t) => t.replace(/^\d/, '')), ['Build', 'Wire', 'Code', 'Test', 'Fix', 'Finish']);
  assert.strictEqual(await f.locator('.help-panel').count(), 1);
  assert.match(await f.textContent('#step-title'), /^Step 1 of 6: Build it$/);
  assert.strictEqual(await f.getAttribute('.help-step.on', 'aria-current'), 'step');
  assert.strictEqual(await f.locator('.starter').count(), 0, 'no code on the first step');
  assert.ok(await words('.help-panel') <= 60, 'a step is short');
  assert.strictEqual(await f.locator('.help-nav button').count(), 1, 'nothing to go back to yet');
  // step 2: wiring, with the pins this robot leaves free
  await f.click('.help-nav .btn.go'); await p.waitForTimeout(250);
  assert.match(await f.textContent('#step-title'), /^Step 2 of 6: Wire it$/);
  assert.match(await f.textContent('.help-panel'), /Batteries out\. USB out\./);
  assert.match(await f.textContent('.help-warn'), /Red and black must never touch\..*Batteries go back in last\./);
  assert.match(await f.textContent('.help-panel'), /Trig to S of 15, Echo to S of 14/);
  assert.ok(await words('.help-panel') <= 60);
  assert.ok(await f.evaluate(() => document.activeElement && document.activeElement.id === 'step-title'), 'a screen reader lands on the new step');
  // 🎬 the teacher's how-to videos sit above the wiring list (driver board and battery; a DC robot also gets the DC motor one)
  const wireVids = await f.locator('.help-panel .wire-video button').allInnerTexts();
  assert.deepStrictEqual(wireVids, ['🎬 Watch: Board and battery'], 'a servo robot gets the driver board video only');
  assert.strictEqual(await f.locator('.wire-video iframe').count(), 0);
  await f.locator('.wire-video [data-play]').first().click(); await p.waitForTimeout(300);
  assert.strictEqual(await f.locator('.wire-video iframe').first().getAttribute('src'), 'https://drive.google.com/file/d/1HuO3UGS6HNZ9Bp2jVL5uKZvW3JKtCTRa/preview');
  assert.strictEqual(await f.locator('.wire-video .video-open a').first().getAttribute('href'), 'https://drive.google.com/file/d/1HuO3UGS6HNZ9Bp2jVL5uKZvW3JKtCTRa/view');
  if (shots) await p.screenshot({ path: path.join(shots, 'robot-help-wire-video.png') });
  await f.locator('.wire-video [data-play]').first().click(); await p.waitForTimeout(200);
  assert.strictEqual(await f.locator('.wire-video iframe').count(), 0);
  assert.deepStrictEqual(await f.locator('.help-panel .wire-video button').allInnerTexts(), wireVids, 'the button gets its words back');
  // step 3: the code. The rescue bot has two programs: the robot's, and the base robot's
  await f.click('.help-nav .btn.go'); await p.waitForTimeout(250);
  assert.match(await f.textContent('#step-title'), /Get the code/);
  assert.strictEqual(await f.locator('.help-mini li').count(), 4);
  assert.strictEqual(await f.locator('.starter').count(), 2);
  let code = await f.textContent('.starter >> nth=0 >> pre');
  assert.match(code, /servo_write_pin\(AnalogPin\.P2, left_stop \+ speed\)/);
  assert.match(code, /radio\.send_string\("HELP"\)/);
  assert.match(await f.textContent('.starter >> nth=1 >> pre'), /radio\.on_received_string/);
  assert.match(await f.textContent('.starter-foot'), new RegExp('^' + code.split('\n').length + ' lines'));
  // "is your robot different?" stays folded until a team asks
  assert.strictEqual(await f.locator('.help-more[open]').count(), 0);
  await f.click('.help-more summary'); assert.match(await f.textContent('.help-more'), /Heartbeat Monitor/);

  // ---- Copy the code: the whole program, and the button says so
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await f.click('.starter >> nth=0 >> [data-copy]'); await p.waitForTimeout(400);
  assert.match(await f.textContent('.starter >> nth=0 >> [data-copy]'), /Copied/);
  const clip = await f.evaluate(() => navigator.clipboard.readText()).catch(() => null);
  if (clip !== null) assert.strictEqual(clip.trim(), code.trim(), 'the clipboard has every line');

  // ---- the other motors: the same step, with the DC motor moves and the pins that robot leaves free
  await f.click('[data-base="dc"]'); await p.waitForTimeout(300);
  assert.strictEqual((await f.textContent('.base-pick .go')).trim(), 'DC motor robot');
  assert.match(await f.textContent('#step-title'), /Get the code/, 'still on the same step');
  code = await f.textContent('.starter >> nth=0 >> pre');
  assert.match(code, /def forward\(speed\)/); assert.match(code, /forward\(power\)/); assert.doesNotMatch(code, /servo_write_pin/);
  await f.click('.help-step[data-step="1"]'); await p.waitForTimeout(250);
  assert.match(await f.textContent('.help-panel'), /Trig to S of 14, Echo to S of 2\b/);

  // ---- step 4: tests to tick off, one short line each; a tick is still there after leaving the page
  const rescue = D.courses.g7.robot.challenges.find((c) => c.id === 'rescue-bot');
  await f.click('.help-step[data-step="3"]'); await p.waitForTimeout(250);
  assert.match(await f.textContent('.help-panel'), /wheels in the air/);
  assert.strictEqual(await f.locator('.help-checks input').count(), D.robot_help.guides['rescue-bot'].stages.length);
  await f.check('.help-checks input >> nth=1');
  // step 5: numbers to change, and each problem folded until it is tapped
  await f.click('.help-nav .btn.go'); await p.waitForTimeout(250);
  assert.match(await f.textContent('#step-title'), /Fix it/);
  assert.strictEqual(await f.locator('.tune-list dt').count(), 3);
  assert.strictEqual(await f.locator('.help-fix').count(), 3);
  assert.strictEqual(await f.locator('.help-fix[open]').count(), 0);
  await f.click('.help-fix summary >> nth=0'); assert.match(await f.textContent('.help-fix[open]'), /radio\.set_group/);
  // step 6: the pass list is the challenge's own; there is no Next after the last step
  await f.click('.help-nav .btn.go'); await p.waitForTimeout(250);
  assert.match(await f.textContent('#step-title'), /^Step 6 of 6: Finish$/);
  assert.strictEqual(await f.locator('.help-checks input').count(), rescue.pass_when.length);
  assert.match(await f.textContent('.help-panel'), /Show your teacher/);
  assert.strictEqual(await f.locator('.help-nav .btn.go').count(), 0);
  assert.strictEqual(await f.locator('.help-step.done').count(), 5);

  // ---- another challenge: it starts at step 1, has one program, and the motors stay as chosen
  await f.selectOption('#guide-pick', 'robot-pet'); await p.waitForTimeout(300);
  assert.match(await f.textContent('.guide-head'), /Robot pet/);
  assert.match(await f.textContent('#step-title'), /^Step 1 of 6/);
  await f.click('.help-step[data-step="2"]'); await p.waitForTimeout(250);
  assert.strictEqual(await f.locator('.starter').count(), 1);
  assert.strictEqual((await f.textContent('.base-pick .go')).trim(), 'DC motor robot');
  // back on the team's own challenge, the step and the tick are remembered
  await f.selectOption('#guide-pick', 'rescue-bot'); await p.waitForTimeout(300);
  assert.match(await f.textContent('#step-title'), /^Step 6 of 6/);
  await f.click('.help-step[data-step="3"]'); await p.waitForTimeout(250);
  assert.deepStrictEqual(await f.locator('.help-checks input').evaluateAll((xs) => xs.map((x) => x.checked)), [false, true, false, false]);
  if (shots) await p.screenshot({ path: path.join(shots, 'robot-help-guide.png') });

  // ---- step 1 has a button straight to the parts
  await f.click('.help-step[data-step="0"]'); await p.waitForTimeout(250);
  await f.click('.help-links [data-view="parts"]'); await p.waitForTimeout(300);
  assert.match(await f.textContent('h1'), /Find a part/);

  // ---- Find a part: a menu of five photos, then one shelf at a time with a few short lines
  assert.deepStrictEqual(await f.locator('.shelf-tile b').allTextContents(), ['Station 6', 'Pins', 'Pin removers', 'Beams and plates', 'Tiny parts']);
  assert.strictEqual(await f.locator('.shelf').count(), 0);
  const seen = [];
  for (let i = 0; i < 5; i++) {
    await f.click(i ? `.help-chip[data-shelf="${i}"]` : '.shelf-tile[data-shelf="0"]'); await p.waitForTimeout(300);
    assert.strictEqual(await f.locator('.shelf').count(), 1, 'one shelf on the screen');
    const img = f.locator('.shelf img');
    assert.ok(await img.evaluate((el) => el.complete && el.naturalWidth > 300), 'photo ' + i + ' loads');
    assert.match(await img.getAttribute('alt'), /^Photo: .{10,}/);
    assert.ok(await f.locator('.shelf .help-list li').count() <= 5);
    assert.ok(await words('.shelf-text') <= 75, 'shelf ' + i + ' is short');
    seen.push(await f.textContent('.shelf-text'));
  }
  const all = seen.join(' ');
  [/Boxes with red lids/, /Squeeze and pull/, /Put the tool back in its bin/, /Shafts, standoffs, spacers/, /back in the same drawer/].forEach((re) => assert.match(all, re));
  if (shots) await p.screenshot({ path: path.join(shots, 'robot-help-parts.png') });
  await f.click('.help-chip[data-shelf="-1"]'); await p.waitForTimeout(250);
  assert.strictEqual(await f.locator('.shelf-tile').count(), 5);

  // ---- Lab rules: seven short cards, the battery rule first
  await f.click('.help-top [data-view="home"]'); await p.waitForTimeout(250);
  assert.match(await f.textContent('h1'), /Build help/);
  await f.click('.help-tile[data-view="rules"]'); await p.waitForTimeout(250);
  assert.strictEqual(await f.locator('.rule-card').count(), 7);
  assert.match(await f.locator('.rule-card').first().innerText(), /Batteries go in last[\s\S]*No batteries until every wire is connected\. Take them out at the end\./);
  assert.ok(await words('.help-card') <= 110);

  // ---- Videos: one group at a time; a YouTube one plays on the page, and every card opens in a new tab
  await f.click('.help-top [data-view="home"]'); await p.waitForTimeout(250);
  await f.click('.help-tile[data-view="videos"]'); await p.waitForTimeout(250);
  const vids = JSON.parse(JSON.stringify(D.robot_help.videos)), kinds = [...new Set(vids.map((v) => v.group))];
  assert.deepStrictEqual(await f.locator('[data-vgroup]').allTextContents(), kinds);
  assert.strictEqual(await f.locator('.video-card iframe').count(), 0, 'nothing loads from outside until a student asks');
  const outs = [];
  for (const k of kinds) {
    await f.click(`[data-vgroup="${k}"]`); await p.waitForTimeout(250);
    assert.strictEqual(await f.getAttribute('[data-vgroup].on', 'aria-pressed'), 'true');
    assert.strictEqual(await f.locator('.video-card').count(), vids.filter((v) => v.group === k).length, k);
    assert.ok(await f.locator('.video-card').count() <= 4, 'a group is a few videos');
    outs.push(...await f.locator('.video-card a').evaluateAll((as) => as.map((a) => [a.getAttribute('href'), a.target, a.rel])));
  }
  assert.deepStrictEqual(outs.map((o) => o[0]).sort(), vids.map((v) => v.url).sort());
  outs.forEach((o) => { assert.strictEqual(o[1], '_blank'); assert.match(o[2], /noopener/); });
  await f.click(`[data-vgroup="${kinds[0]}"]`); await p.waitForTimeout(250);
  await f.locator('.video-card [data-play]').first().click(); await p.waitForTimeout(500);
  assert.match(await f.getAttribute('.video-card iframe', 'src'), /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}$/);
  assert.ok(await f.getAttribute('.video-card iframe', 'title'));
  if (shots) await p.screenshot({ path: path.join(shots, 'robot-help-videos.png') });

  // ---- on a phone nothing runs off the side, on any screen
  await p.setViewportSize({ width: 400, height: 800 }); await p.waitForTimeout(400);
  const fits = async (what) => assert.ok(await f.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 1, what + ' fits a phone');
  await fits('videos');
  await f.click('.help-top [data-view="home"]'); await p.waitForTimeout(250); await fits('the menu');
  await f.click('.help-tile[data-view="guide"]'); await p.waitForTimeout(250);
  for (let i = 0; i < 6; i++) { await f.click(`.help-step[data-step="${i}"]`); await p.waitForTimeout(200); await fits('step ' + (i + 1)); }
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
  await f.click('.help-tile[data-view="guide"]'); await p.waitForTimeout(300);
  assert.strictEqual(await f.locator('.help-step').count(), 6);
  assert.deepStrictEqual(errs, []);
  console.log('robot help checks passed');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
