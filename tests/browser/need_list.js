// 🧺 "Get these first": the mission page says what to fetch before anything else. It is a list to tick off, right under
// the goal, with one group for each parts station ("Station 2 · Wires") and the things at the student's seat last. The
// ticks stay in the browser. The same list sits folded beside every step. 6th grade has no stations: one plain list.
// Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/need_list.js [screenshot folder]
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');
const shots = process.argv[2] || '';
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1366, height: 1000 } })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const run = async (as, fn, args) => { const r = await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json(); if (r.ok === false) throw new Error(fn + ': ' + r.error); return r.value; };
  const TEACH = 'teacher@school.org', SAM = 'sam@students.school.org', SIX = 'six@students.school.org';
  const D = require('../apps_script_app/fake_google').makeWorld(path.resolve(__dirname, '../../dist/apps-script')).g.DATA;
  const go = async (who, pth) => { await p.goto(`${T}?as=${who}&p=${encodeURIComponent(pth)}`); await p.waitForTimeout(1800); return fr(); };
  await run(TEACH, 'setup', []);
  const cls = await run(TEACH, 'createClass', ['Period 3', 'g7']), cls6 = await run(TEACH, 'createClass', ['Period 1', 'g6']);
  await run(SAM, 'joinClass', [cls.code, 'Sam K.']);
  await run(SIX, 'joinClass', [cls6.code, 'Six G.']);

  // ---- 7th grade: the first lesson of the course
  const lid = D.courses.g7.plan[0].id, M = D.lessons[lid].mission, n = M.you_need.length;
  let f = await go(SAM, '/lessons/' + lid);
  assert.match(await f.textContent('#need-box h3'), /Get these first\s*0 of \d+/);
  assert.match(await f.textContent('#need-count'), new RegExp('^0 of ' + n + '$'));
  assert.strictEqual(await f.locator('#need-box input[type=checkbox]').count(), n, 'one box to tick for each thing');
  // it comes straight after the goal, before "You'll learn"
  assert.ok(await f.evaluate(() => {
    const need = document.getElementById('need-box'), learn = document.querySelector('.box-new'), goal = document.querySelector('.goal');
    return (goal.compareDocumentPosition(need) & 4) && (!learn || (need.compareDocumentPosition(learn) & 4));
  }), 'the parts come before what you will learn');
  // one group for each station the lesson uses, with the station's number and name; the seat group is last
  const heads = (await f.locator('#need-box .need-stn').allTextContents()).map((t) => t.replace(/\s+/g, ' ').trim());
  const used = [...new Set(M.stations.filter((s) => s.length).map((s) => s.join('+')))];
  assert.strictEqual(heads.filter((h) => /Station/.test(h)).length, used.length);
  used.forEach((k) => { const s = k.split('+')[0]; assert.ok(heads.some((h) => h.includes('Station') && h.includes(s) && h.includes(M.station_names[s])), 'station ' + s + ' with its name'); });
  if (M.stations.some((s) => !s.length)) assert.match(heads[heads.length - 1], /At your seat/);
  if (shots) await f.locator('#need-box').screenshot({ path: path.join(shots, 'need-box.png') });

  // ---- ticking: the count goes up, a tick is still there after a reload, and all ticked says so
  await f.locator('#need-box input').first().check();
  assert.match(await f.textContent('#need-count'), new RegExp('^1 of ' + n + '$'));
  f = await go(SAM, '/lessons/' + lid);
  assert.strictEqual(await f.locator('#need-box input:checked').count(), 1, 'the tick is remembered');
  for (let i = 0; i < n; i++) await f.locator('#need-box input').nth(i).check();
  assert.match(await f.textContent('#need-count'), /You have everything/);
  // nothing is locked by the list: the mission still only asks for the talk answer
  await f.locator('#need-box input').first().uncheck();
  await f.fill('#talk', 'We talked about it.'); await p.waitForTimeout(900);
  assert.ok(await f.isEnabled('#mission-go'));

  // ---- the same list, folded, beside every step
  assert.match(await f.textContent('#need-side summary'), new RegExp('What you need \\(' + n + '\\)'));
  assert.strictEqual(await f.locator('#need-side[open]').count(), 0);
  await f.click('#mission-go'); await p.waitForTimeout(1200);
  f = fr();
  assert.strictEqual(await f.locator('#need-box').count(), 0, 'the build step has its own page');
  await f.click('#need-side summary');
  assert.strictEqual(await f.locator('#need-side .need-list li').count(), n);
  assert.ok(await f.locator('#need-side .stn').count() >= used.length);
  if (shots) await p.screenshot({ path: path.join(shots, 'need-side.png') });

  // ---- on a phone the list fits
  await p.setViewportSize({ width: 400, height: 800 });
  f = await go(SAM, '/lessons/' + lid);
  assert.ok(await f.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 1);
  await p.setViewportSize({ width: 1366, height: 1000 });

  // ---- 6th grade: no stations in that room, so one plain list to tick
  const lid6 = D.courses.g6.plan[0].id, n6 = D.lessons[lid6].mission.you_need.length;
  f = await go(SIX, '/lessons/' + lid6);
  assert.strictEqual(await f.locator('#need-box input[type=checkbox]').count(), n6);
  assert.strictEqual(await f.locator('#need-box .need-stn').count(), 0);
  assert.doesNotMatch(await f.textContent('#need-box'), /station/i);
  assert.deepStrictEqual(errs, []);
  console.log('need list checks passed');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
