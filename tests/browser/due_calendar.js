// The due date calendar on the class page (lib/duecal.js): press a lesson then a day, drag, spread, and Assign.
// Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/due_calendar.js [screenshot folder]
const assert = require('assert');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1366, height: 1000 }, deviceScaleFactor: process.argv[2] ? 2 : 1 })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => d.accept());
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const run = async (as, fn, args) => (await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json()).value;
  const TEACH = 'teacher@school.org';
  const cid = (await run(TEACH, 'importClassroom', [[{ course_id: 'gc1', target: 'new', grade: 'g7' }]])).classes[0].id;
  const made = await run(TEACH, 'assignLessons', [cid, ['name-badge', 'night-light'], '', '']);
  await run(TEACH, 'postToClassroom', [cid, [made.ids[1]], 50]);                       // Night Light is in Classroom, with no date
  const cols = async () => (await run(TEACH, 'gradebook', [cid])).cols;
  const open = async () => { await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/teacher/classes/' + cid)}`); await p.waitForTimeout(1800); };
  const next = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
  const day = (n) => `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
  const firstMonday = (() => { const d = new Date(next); while (d.getDay() !== 1) d.setDate(d.getDate() + 1); return d.getDate(); })();
  await open();
  const f = fr();
  // both assigned lessons wait in "No date yet" as solid chips; the others are outlined
  assert.strictEqual(await f.locator('.cal-wait .cal-chip.made').count(), 2);
  assert.match(await f.textContent('.cal-wait [data-chip="night-light"]'), /🎓/);
  assert.ok(await f.locator('.cal-wait .cal-chip.planned').count() >= 10);
  await f.click('[data-cal="month"][data-d="1"]');
  // press an assigned lesson, then a day: saved straight away, and changed in Classroom
  await f.click('[data-chip="night-light"]');
  assert.match(await f.textContent('.cal-hint'), /Now press the day .*Night Light/);
  await f.click(`[data-day="${day(15)}"]`); await p.waitForTimeout(900);
  assert.match(await f.textContent('#cal-msg'), /Due .*in Google Classroom too/);
  assert.strictEqual(await f.locator(`[data-day="${day(15)}"] [data-chip="night-light"]`).count(), 1);
  assert.strictEqual((await cols()).find((x) => x.lesson_id === 'night-light').due, day(15));
  assert.match(await f.textContent(`.gradebook [data-due-of="${made.ids[1]}"]`), /due/);
  // drag the other assigned lesson to a day
  await f.dragAndDrop('[data-chip="name-badge"]', `[data-day="${day(8)}"]`); await p.waitForTimeout(900);
  assert.strictEqual((await cols()).find((x) => x.lesson_id === 'name-badge').due, day(8));
  // back to "no due date"
  await f.click('[data-chip="name-badge"]'); await f.click('.cal-none'); await p.waitForTimeout(900);
  assert.strictEqual((await cols()).find((x) => x.lesson_id === 'name-badge').due, '');
  // a lesson that isn't assigned yet: a plan. It is ticked, and nothing is saved until Assign
  await f.click('[data-chip="dodge-the-drop"]'); await f.click(`[data-day="${day(22)}"]`);
  assert.ok(await f.isChecked('.as-pick[value="dodge-the-drop"]'));
  assert.match(await f.textContent('#as-go'), /Assign 1 lesson/);
  assert.match(await f.textContent('.cal-todo'), /1 planned lesson not saved yet/);
  assert.strictEqual((await cols()).length, 2);
  // spread two more ticked lessons a week apart from the first Monday (dodge-the-drop is ticked too, so three)
  await f.check('.as-pick[value="making-music"]'); await f.check('.as-pick[value="radio-messenger"]');
  await f.fill('.cal-start', day(firstMonday)); await f.fill('.cal-gap', '5'); await f.click('[data-cal="spread"]');
  assert.match(await f.textContent('#cal-msg'), /3 lessons spread/);
  assert.strictEqual(await f.locator(`[data-day="${day(firstMonday + 7)}"] .cal-chip.planned`).count(), 1);
  // unticking a lesson takes its plan away
  await f.uncheck('.as-pick[value="radio-messenger"]');
  assert.strictEqual(await f.locator('.cal-grid [data-chip="radio-messenger"]').count(), 0);
  assert.match(await f.textContent('#as-go'), /Assign 2 lessons/);
  if (process.argv[2]) { await f.locator('.assign-cal').scrollIntoViewIfNeeded(); await p.screenshot({ path: process.argv[2] + '/due-calendar.png' }); }
  await f.uncheck('#as-gc');
  await f.click('#as-go'); await p.waitForTimeout(2000);
  if (await fr().isVisible('#go-box')) { await Promise.all([p.waitForNavigation(), fr().click('#go-box a')]); await p.waitForTimeout(1800); }
  const after = await cols(), dueOf = (id) => after.find((x) => x.lesson_id === id).due;
  assert.strictEqual(after.length, 4);
  // course order: Making Music (5) comes before Dodge the Drop (6), so it gets the first Monday
  assert.deepStrictEqual([dueOf('making-music'), dueOf('dodge-the-drop')], [day(firstMonday), day(firstMonday + 7)]);
  assert.strictEqual(await fr().locator('.cal-grid .cal-chip.made').count() + await fr().locator('.cal-wait .cal-chip.made').count(), 4);
  assert.deepStrictEqual(errs, [], errs.join(' | '));
  console.log('due date calendar checks passed');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
