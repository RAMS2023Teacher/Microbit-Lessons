// 🔁 "Robot lab, then leaderboard (takes turns)": one class display that swaps by itself between the 🤖 robot lab
// and the 🏆 team leaderboard, 20 seconds each. A class with no robot build keeps the race track.
// Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/screen_turns.js [screenshot folder]
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');
const shots = process.argv[2] || '';
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const run = async (as, fn, args) => { const r = await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json(); if (r.ok === false) throw new Error(fn + ': ' + r.error); return r.value; }
  const TEACH = 'teacher@school.org', S = (i) => 'kid' + i + '@students.school.org';
  await run(TEACH, 'setup', []);
  const cls = await run(TEACH, 'createClass', ['Period 3', 'g7']);
  await run(TEACH, 'setRobotOpen', [cls.id, true]);
  for (let i = 0; i < 4; i++) {
    await run(S(i), 'joinClass', [cls.code, 'Kid' + i + ' K.']);
    await run(S(i), 'robotTeam', ['solo']);
    await run(S(i), 'pickRobotChallenge', ['night-guard', '']);
    await run(S(i), 'nameRobot', ['Robot ' + i, 'Team ' + i]);
  }
  await p.request.get(H + '/__advance?ms=61000');
  const open = async (id) => { await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/teacher/classes/' + id + '/screen')}`); await p.waitForTimeout(3200); return fr(); };
  const see = (f) => f.evaluate(() => { const h = (id) => document.getElementById(id).hidden; return { lab: !h('screen-lab'), teams: !h('screen-teams'), track: !h('screen-track'), title: document.getElementById('roster-title').textContent, turn: h('screen-turn') ? '' : document.getElementById('screen-turn').textContent, rows: document.querySelectorAll('.team-row').length }; });
  const until = async (f, test, what) => { for (let k = 0; k < 60; k++) { const v = await see(f); if (test(v)) return v; await p.waitForTimeout(500); } assert.fail('waited 30 seconds: ' + what); };

  // the choice is in Set up, and the server keeps it
  let f = await open(cls.id);
  await f.click('#set-open'); await p.waitForTimeout(300);
  assert.deepStrictEqual(await f.locator('#set-view option').evaluateAll((os) => os.map((o) => o.value)).then((v) => v.slice(0, 4)), ['track', 'lab', 'teams', 'cycle']);
  assert.match(await f.locator('#set-view option[value="cycle"]').innerText(), /Robot lab, then leaderboard \(takes turns\)/);
  await f.selectOption('#set-view', 'cycle'); await f.click('#set-save'); await p.waitForTimeout(1500);

  // it opens on the robot lab and says what is next
  f = await open(cls.id);
  let v = await see(f);
  assert.ok(v.lab && !v.teams && !v.track, 'starts on the robot lab ' + JSON.stringify(v));
  assert.match(v.title, /^🤖 Robot lab/); assert.match(v.turn, /Next: 🏆 leaderboard/);
  await f.click('#set-open'); await p.waitForTimeout(300);
  assert.strictEqual(await f.locator('#set-view').inputValue(), 'cycle', 'Set up remembers the choice');
  await f.click('#set-close');
  if (shots) await p.screenshot({ path: path.join(shots, 'turn-lab.png') });

  // ... swaps to the leaderboard by itself, with every team on it ...
  const t0 = Date.now();
  v = await until(f, (x) => x.teams, 'the leaderboard never came up');
  assert.ok(!v.lab && !v.track); assert.strictEqual(v.title, '🏆 Team leaderboard'); assert.strictEqual(v.rows, 4); assert.match(v.turn, /Next: 🤖 robot lab/);
  if (shots) await p.screenshot({ path: path.join(shots, 'turn-teams.png') });
  // ... and back again
  v = await until(f, (x) => x.lab, 'the robot lab never came back');
  assert.ok(!v.teams && !v.track); assert.match(v.title, /^🤖 Robot lab/);
  assert.ok(Date.now() - t0 > 15000, 'each view stays up long enough to read');

  // a single view does not swap and shows no "next" note
  await run(TEACH, 'screenSave', [cls.id, { view: 'teams' }]);
  f = await open(cls.id); v = await see(f);
  assert.ok(v.teams && !v.lab); assert.strictEqual(v.turn, '');

  // a class with no robot build has nothing to take turns with: it keeps the race track
  const six = await run(TEACH, 'createClass', ['Period 5', 'g6']);
  await run(S(9), 'joinClass', [six.code, 'Sam S.']);
  await run(TEACH, 'screenSave', [six.id, { view: 'cycle' }]);
  await p.request.get(H + '/__advance?ms=61000');
  f = await open(six.id); v = await see(f);
  assert.ok(v.track && !v.lab && !v.teams, 'no robot build: the race track ' + JSON.stringify(v)); assert.strictEqual(v.turn, '');

  assert.deepStrictEqual(errs, []);
  await b.close();
  console.log('PASS: the class display takes turns between the robot lab and the team leaderboard');
})().catch((e) => { console.error('FAIL:', e.message); process.exit(1); });
