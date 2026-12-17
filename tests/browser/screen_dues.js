// 📅 The class display shows the class's due dates: what was due in the last few days (one row at most), then what is
// coming up, with the day and how long is left. No dates = no box. The dates come from the lesson assignments (the due
// date calendar) and from the robot build posted to Google Classroom.
// Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/screen_dues.js [screenshot folder]
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');
const shots = process.argv[2] || '';
const BUILD = path.resolve(__dirname, '../../dist/apps-script');
const { makeWorld } = require(path.resolve(__dirname, '../apps_script_app/fake_google'));
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const run = async (as, fn, args) => { const r = await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json(); if (r.ok === false) throw new Error(fn + ': ' + r.error); return r.value; };
  const TEACH = 'teacher@school.org';
  await run(TEACH, 'setup', []);
  const cls = await run(TEACH, 'createClass', ['Period 3', 'g7']);
  await run('kid1@students.school.org', 'joinClass', [cls.code, 'Kid One']);
  const open = async () => { await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/teacher/classes/' + cls.id + '/screen')}`); await p.waitForTimeout(3000); return fr(); };
  const rows = (f) => f.evaluate(() => [...document.querySelectorAll('#screen-dues li')].map((li) => ({ cls: li.className, text: [...li.children].map((c) => c.textContent).join(' | ') || li.textContent })));

  // no due dates: no box
  let f = await open();
  assert.strictEqual(await f.locator('#screen-dues-card').isHidden(), true, 'no dates, no box');
  const winsBefore = await f.locator('#screen-wins').count();
  assert.strictEqual(winsBefore, 1);

  // the server's "today", then dates around it
  const data0 = await run(TEACH, 'screenData', [cls.id]);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(data0.dues)), []);
  const day = (n) => { const d = new Date(Date.now() + n * 86400000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  await run(TEACH, 'assignLessons', [cls.id, ['name-badge', 'blink-an-led', 'traffic-light', 'reaction-game', 'making-music', 'dodge-the-drop', 'night-light'], '', '',
    { 'name-badge': day(-20), 'blink-an-led': day(-3), 'traffic-light': day(-1), 'reaction-game': day(0), 'making-music': day(1), 'dodge-the-drop': day(5), 'night-light': day(9) }]);
  // 'distance-detector' is assigned with no date: it never shows
  await run(TEACH, 'assignLessons', [cls.id, ['distance-detector'], '', '', {}]);

  const data = await run(TEACH, 'screenData', [cls.id]);
  assert.deepStrictEqual(data.dues.map((d) => [d.title, d.left]), [['2. Blink an LED', -3], ['3. Traffic Light', -1], ['4. Reaction Game', 0], ['5. Making Music', 1], ['6. Dodge the Drop', 5], ['7. Night Light', 9]],
    'a date over a week old is left out; the rest are in date order');

  f = await open();
  assert.strictEqual(await f.locator('#screen-dues-card').isVisible(), true);
  assert.match(await f.locator('#screen-dues-card h2').innerText(), /Due dates/);
  const got = await rows(f);
  assert.deepStrictEqual(got.map((r) => r.cls), ['past', 'today', 'soon', '', 'more muted'], 'one past row, then what is coming up, four rows at most');
  assert.match(got[0].text, /Traffic Light \| Yesterday$/);
  assert.match(got[1].text, /4\. Reaction Game \| Today$/);
  assert.match(got[2].text, /5\. Making Music \| Tomorrow$/);
  assert.match(got[3].text, /6\. Dodge the Drop \| in 5 days$/);
  assert.match(got[4].text, /^\+ 1 more later$/);
  assert.match(got[1].text, /^\w{3},? \w{3} \d{1,2} \|/, 'the day is written out: ' + got[1].text);
  // it fits: the box and the rest of the side column stay on a 1080p screen
  const fit = await f.evaluate(() => { const s = document.querySelector('.screen-side').getBoundingClientRect(), c = document.getElementById('screen-dues-card').getBoundingClientRect(); return { bottom: Math.round(s.bottom), cardRight: Math.round(c.right), h: innerHeight, w: innerWidth, wide: [...document.querySelectorAll('#screen-dues li')].every((li) => li.scrollWidth <= li.clientWidth + 1) }; });
  assert.ok(fit.cardRight <= fit.w && fit.wide, 'no row runs off the side: ' + JSON.stringify(fit));
  assert.ok(fit.bottom <= fit.h + 2, 'the side column still fits the screen: ' + JSON.stringify(fit));
  if (shots) await p.screenshot({ path: path.join(shots, 'screen-dues.png') });

  // with wins on the screen too, the column still fits: fewer wins are shown, never fewer due dates
  const L = makeWorld(BUILD).g.DATA.lessons['name-badge'], st = L.build[0];
  for (let i = 1; i <= 6; i++) {                             // six students take a first step: six "First Step" wins
    const kid = 'kid' + i + '@students.school.org';
    if (i > 1) await run(kid, 'joinClass', [cls.code, 'Kid Number' + i]);
    await run(kid, 'api', ['/api/lessons/name-badge/mission', JSON.stringify({ talk: 'We talked it over and agreed.' })]);
    await run(kid, 'api', ['/api/lessons/name-badge/step', JSON.stringify({ i: 0, tests: st.test.map((_, q) => q), answer: st.ask ? 'my answer' : '', fields: st.fields.map(() => '7') })]);
  }
  await p.request.get(H + '/__advance?ms=61000');
  f = await open();
  const both = await f.evaluate(() => ({ wins: document.querySelectorAll('#screen-wins li:not(.muted)').length, dues: document.querySelectorAll('#screen-dues li:not(.more)').length,
    bottom: Math.round(document.querySelector('.screen-side').getBoundingClientRect().bottom), h: innerHeight }));
  assert.strictEqual(both.dues, 4, JSON.stringify(both));
  assert.ok(both.wins >= 1, 'wins are still shown: ' + JSON.stringify(both));
  assert.ok(both.bottom <= both.h + 2, 'the side column fits with wins on it: ' + JSON.stringify(both));
  console.log('with wins:', JSON.stringify(both));
  if (shots) await p.screenshot({ path: path.join(shots, 'screen-dues-wins.png') });
  assert.deepStrictEqual(errs, []);
  console.log('PASS screen_dues');
  await b.close();
})().catch((e) => { console.error('FAIL screen_dues', e); process.exit(1); });
