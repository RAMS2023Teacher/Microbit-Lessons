// 🏆 The team leaderboard on the class display shows EVERY team at once, each in a row of the same size. The box has a
// fixed height, so a long list used to be cut off and the teams at the bottom were never seen. Now the rows get
// smaller, then the list goes to two columns and to three, reading down each column.
// Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/team_board.js [screenshot folder]
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');
const shots = process.argv[2] || '';
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const run = async (as, fn, args) => { const r = await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json(); if (r.ok === false) throw new Error(fn + ': ' + r.error); return r.value; };
  const TEACH = 'teacher@school.org', S = (i) => 'kid' + i + '@students.school.org';
  await run(TEACH, 'setup', []);
  const cls = await run(TEACH, 'createClass', ['Period 3', 'g7']);
  await run(TEACH, 'setRobotOpen', [cls.id, true]);
  await run(TEACH, 'screenSave', [cls.id, { view: 'teams' }]);
  let made = 0;
  const grow = async (n) => {                      // more students, each a team of one with a robot name and a team name
    for (; made < n; made++) {
      await run(S(made), 'joinClass', [cls.code, 'Kid' + made + ' K.']);
      await run(S(made), 'robotTeam', ['solo']);
      await run(S(made), 'pickRobotChallenge', ['night-guard', '']);
      await run(S(made), 'nameRobot', ['Robot ' + made, 'The Team Number ' + made]);
    }
    await p.request.get(H + '/__advance?ms=61000');     // the display reads a summary that is rebuilt once a minute
  };
  // what is on the screen: where every row is, and the box they must stay inside
  const look = async () => {
    await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/teacher/classes/' + cls.id + '/screen')}`); await p.waitForTimeout(3200);
    return fr().evaluate(() => {
      const box = document.getElementById('screen-teams').getBoundingClientRect(), list = document.querySelector('.teams-list');
      const card = document.querySelector('.screen-roster').getBoundingClientRect(), key = document.querySelector('.teams-key').getBoundingClientRect();
      const rows = [...document.querySelectorAll('.team-row')].map((li) => { const r = li.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), bottom: r.bottom, right: r.right, name: li.querySelector('.team-name').textContent, nameW: li.querySelector('.team-name').getBoundingClientRect().width }; });
      return { rows, cols: Number(list.getAttribute('data-cols')), cls: list.className, boxBottom: box.bottom, boxRight: box.right, cardBottom: card.bottom, keyBottom: key.bottom, keyTop: key.top };
    });
  };
  const check = async (n, cols) => {
    await grow(n);
    const v = await look();
    assert.strictEqual(v.rows.length, n, n + ' teams: a row for every team');
    v.rows.forEach((r) => {
      assert.ok(r.bottom <= v.boxBottom + 1 && r.right <= v.boxRight + 1, n + ' teams: "' + r.name + '" is inside the box, not cut off');
      assert.ok(r.h >= 26 && r.nameW >= 60, n + ' teams: "' + r.name + '" is big enough to read (' + r.h + ' px tall)');
    });
    // every team gets the same space
    assert.strictEqual(new Set(v.rows.map((r) => r.h)).size, 1, n + ' teams: every row is the same height');
    assert.strictEqual(new Set(v.rows.map((r) => r.w)).size, 1, n + ' teams: every row is the same width');
    assert.strictEqual(new Set(v.rows.map((r) => r.x)).size, v.cols, n + ' teams: ' + v.cols + ' column(s)');
    if (cols) assert.strictEqual(v.cols, cols, n + ' teams in ' + cols + ' column(s), not ' + v.cols + ' (' + v.cls + ')');
    // the columns are filled evenly, reading down: no column is more than one row longer than another
    const per = {}; v.rows.forEach((r) => { per[r.x] = (per[r.x] || 0) + 1; });
    const counts = Object.keys(per).map((k) => per[k]);
    assert.ok(Math.max(...counts) - Math.min(...counts) <= (n % v.cols ? v.cols - 1 : 0) && Math.max(...counts) === Math.ceil(n / v.cols), n + ' teams: even columns ' + counts);
    // the line that explains the points is still on the screen, under the list
    assert.ok(v.keyBottom <= v.cardBottom + 1 && v.keyTop >= Math.max(...v.rows.map((r) => r.bottom)) - 1, n + ' teams: the points line is under the list and on the screen');
    if (shots) await p.screenshot({ path: path.join(shots, 'board-' + n + '.png') });
    return v;
  };
  await check(5, 1);            // a few teams: one column of big rows
  const nine = await check(9);  // more than one column of big rows holds
  await check(14, 2);           // a usual class: two columns
  await check(22);              // a big class of students working alone
  await check(32);              // every student alone in a very big class: still all on the screen
  assert.ok(nine.cols <= 2);

  assert.deepStrictEqual(errs, []);
  console.log('PASS: the team board shows every team at once, in rows of the same size (5, 9, 14, 22 and 32 teams)');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
