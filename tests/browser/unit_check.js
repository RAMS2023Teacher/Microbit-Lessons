// 📊 The unit check: "before the unit" is open from the start and REQUIRED (it takes over every student page until
// it is handed in), later "after the unit", and the report compares the two by student, question and standard.
// Run: UNIT_CHECK=1 IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/unit_check.js [screenshot folder]
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');
const shots = process.argv[2] || '';
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1366, height: 4200 } })).newPage();   // tall: a whole page in one picture
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => d.accept());
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const run = async (as, fn, args) => {
    const r = await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json();
    if (r.ok === false) throw new Error(r.error);
    return r.value;
  };
  const go = async (who, pg) => { await p.goto(`${T}?as=${who}` + (pg ? `&p=${encodeURIComponent(pg)}` : '')); await p.waitForTimeout(1500); return fr(); };
  const shot = async (name) => {
    if (!shots) return;
    const tall = await fr().evaluate(() => { const m = document.querySelector('main'); return (m.lastElementChild || m).getBoundingClientRect().bottom + 40; });
    await p.screenshot({ path: `${shots}/${name}.png`, clip: { x: 0, y: 0, width: 1366, height: Math.min(4200, Math.ceil(tall) + 10) } });
  };
  const TEACH = 'teacher@school.org', SAM = 'sam@students.school.org', SIX = 'six@students.school.org';
  const kids = ['Ava R.', 'Ben K.', 'Cal D.', 'Dee M.', 'Eli T.'].map((name, k) => ({ name, email: `kid${k}@students.school.org`, k }));
  const D = require('../apps_script_app/fake_google').makeWorld(path.resolve(__dirname, '../../dist/apps-script')).g.DATA;
  const Q = D.diagnostics.g7.questions, N = Q.length;
  assert.ok(N >= 15 && !D.diagnostics.g6, 'a check for the robot course');
  // made-up answers: before the unit mostly wrong or "I don't know yet", after it mostly right. One question stays hard.
  const pre = (k) => Object.fromEntries(Q.map((q, i) => [q.id, (i + k) % 4 === 0 ? q.answer : (i + k) % 4 === 1 ? (q.answer + 1) % 4 : -1]));
  const post = (k) => Object.fromEntries(Q.map((q, i) => [q.id, q.id === 'boundary' ? (k === 0 ? q.answer : (q.answer + 3) % 4) : (i * 3 + k) % 7 === 0 ? (q.answer + 1) % 4 : q.answer]));
  const score = (a) => Q.filter((q) => a[q.id] === q.answer).length;

  await run(TEACH, 'setup', []);
  const cls = await run(TEACH, 'createClass', ['Period 3', 'g7']), cls6 = await run(TEACH, 'createClass', ['Period 1', 'g6']);
  await run(SAM, 'joinClass', [cls.code, 'Sam K.']);
  await run(SIX, 'joinClass', [cls6.code, 'Six G.']);
  for (const s of kids) await run(s.email, 'joinClass', [cls.code, s.name]);

  // ---- open from the start, and required: every page a student asks for is the check, with no menu and no way round
  const LID = D.courses.g7.order[0];
  let f = await go(SAM);
  assert.match(await f.textContent('.check-card h1'), /before the unit/);
  assert.match(await f.textContent('.check-first'), /Everyone does this first/);
  assert.strictEqual(await f.locator('#topbar nav a').count(), 0, 'no menu while the check is due');
  assert.strictEqual(await f.locator('main a[href]').count(), 0, 'no link out of the check');
  for (const pg of ['/lessons', '/lessons/' + LID, '/arcade', '/me']) assert.strictEqual(await (await go(SAM, pg)).locator('.check-q').count(), N, pg);
  if (shots) await shot('check-0-required');
  f = await go(SIX);
  assert.ok(await f.locator('.player-card').count() === 1 && await f.locator('.check-card').count() === 0, 'a course without a check is not held');
  assert.strictEqual((await go(SIX, '/check/pre')) && await fr().locator('.check-card').count(), 0);

  // ---- the teacher's side: the link on the class page, and the switches
  f = await go(TEACH, '/teacher/classes/' + cls.id);
  assert.match(await f.textContent('.class-bar a:has-text("Unit check")'), /Unit check/);      // in the class bar, one click from every class page
  f = await go(TEACH, '/teacher/classes/' + cls6.id);
  assert.strictEqual(await f.locator('.class-bar a:has-text("Unit check")').count(), 0, 'no unit check tab for a course without one');
  f = await go(TEACH, '/teacher/classes/' + cls.id + '/check');
  assert.match(await f.textContent('.check-report-head'), new RegExp(N + ' questions[\\s\\S]*An open check is required[\\s\\S]*Before the unit\\s*🟢 Open: students must do it[\\s\\S]*0 of 6 students[\\s\\S]*After the unit\\s*⚪ Closed'));
  assert.match(await f.textContent('main'), /No answers yet/);
  // the teacher's student view is not held: the check is a banner there
  f = await go(TEACH, '/student-view/' + cls.id);
  assert.match(await f.textContent('.check-banner'), /Before the unit · not graded[\s\S]*Show what you know/);
  await go(TEACH, '/exit-student-view');
  // closed: students carry on, and nothing can be handed in
  f = await go(TEACH, '/teacher/classes/' + cls.id + '/check');
  await f.click('[data-open="pre"]'); await p.waitForTimeout(1500);
  assert.match(await fr().textContent('.check-report-head'), /Before the unit\s*⚪ Closed/);
  f = await go(SAM);
  assert.ok(await f.locator('.player-card').count() === 1 && await f.locator('.check-banner').count() === 0 && await f.locator('#topbar nav a').count() > 3);
  f = await go(SAM, '/check/pre');
  assert.match(await f.textContent('.check-card'), /closed right now/);
  await assert.rejects(run(SAM, 'submitDiagnostic', ['pre', pre(0)]), /closed/);

  // ---- a student is in the middle of a lesson when the teacher opens the check: the next save is refused and a box
  //      that can't be closed takes them to it. Handing it in brings them back to the lesson.
  f = await go(kids[0].email, '/lessons/' + LID);
  assert.strictEqual(await f.locator('#check-hold').count(), 0);
  await run(TEACH, 'setDiagnostic', [cls.id, 'pre', true]);
  const saved = await f.evaluate((id) => window.ML.api('/api/lessons/' + id + '/mission', { talk: 'We will make a badge' }), LID);
  assert.ok(saved.check_due && !saved.ok, JSON.stringify(saved));
  await f.waitForSelector('#check-hold');
  assert.match(await f.textContent('#check-hold'), /Time for the unit check[\s\S]*not graded[\s\S]*Start the check/);
  await p.keyboard.press('Escape'); await p.keyboard.press('Tab');
  assert.strictEqual(await f.locator('#check-hold').count(), 1, 'the box stays');
  if (shots) await p.screenshot({ path: `${shots}/check-0-interrupt.png`, clip: { x: 0, y: 1700, width: 1366, height: 800 } });   // the box sits in the middle of this test's tall window
  await f.click('#check-hold a'); await p.waitForTimeout(1500); f = fr();
  assert.strictEqual(await f.locator('.check-q').count(), N);
  const k0 = pre(0);
  for (const q of Q) await f.check(`input[name="q-${q.id}"][value="${k0[q.id]}"]`);
  await f.click('#check-send'); await p.waitForTimeout(1200);
  assert.match(await f.textContent('#check-onward'), /Continue/);
  await f.click('#check-onward'); await p.waitForTimeout(1500); f = fr();
  assert.ok(await f.locator('.lesson-main, #lesson').count() >= 1 && await f.locator('.check-card').count() === 0, 'back in the lesson they were doing');
  // a student who is only reading (no save) finds out when the page asks the server, about once a minute
  await run(TEACH, 'setDiagnostic', [cls.id, 'pre', false]);
  await p.clock.install();
  f = await go(kids[1].email, '/lessons/' + LID);
  await run(TEACH, 'setDiagnostic', [cls.id, 'pre', true]);
  await p.clock.fastForward(30000); await p.waitForTimeout(300);
  assert.strictEqual(await f.locator('#check-hold').count(), 0, 'not asked yet');
  await p.clock.fastForward(40000);
  await f.waitForSelector('#check-hold', { timeout: 8000 });
  await p.clock.resume();

  // ---- a student does it: every question, "I don't know yet" on each, and the answers are not in the page
  f = await go(SAM, '/lessons');
  assert.strictEqual(await f.locator('.check-q').count(), N);
  assert.strictEqual(await f.locator('.check-q .choice').count(), N * 5);
  assert.strictEqual(await f.locator('.check-q .choice.dont-know').count(), N);
  const sent = await f.evaluate(() => JSON.stringify(window.ML.data.check));
  assert.ok(!/"answer"/.test(sent), 'the right answers stay on the server');
  const order = (frame) => frame.evaluate(() => window.ML.data.check.questions.map((q) => q.choices.map((c) => c.i).join('')).join());
  const samOrder = await order(f);
  await f.click('#check-send');
  assert.match(await f.textContent('#check-msg'), new RegExp(N + ' questions are not answered yet'));
  const mine = pre(9);
  for (const q of Q) await f.check(`input[name="q-${q.id}"][value="${mine[q.id]}"]`);
  assert.match(await f.textContent('#check-count'), new RegExp(N + ' of ' + N + ' answered'));
  if (shots) await shot('check-1-student');
  await f.click('#check-send'); await p.waitForTimeout(1200);
  assert.match(await f.textContent('.check-done'), /Saved\. Thank you![\s\S]*same questions after the unit/);
  assert.ok(!/ of \d+ before/.test(await f.textContent('.check-card')), 'no score after the first check');
  await assert.rejects(run(SAM, 'submitDiagnostic', ['pre', pre(0)]), /already did/);
  await f.click('#check-onward'); await p.waitForTimeout(1500); f = fr();
  assert.match(await f.textContent('main h1'), /Lessons/, 'Continue goes to the page they asked for');
  assert.ok(await f.locator('#topbar nav a').count() > 3, 'the menu is back');
  f = await go(SAM);
  assert.ok(await f.locator('.player-card').count() === 1 && await f.locator('.check-banner').count() === 0);
  // another student gets the choices in another order
  f = await go(kids[2].email);
  assert.notStrictEqual(await order(f), samOrder);
  await assert.rejects(run(kids[2].email, 'submitDiagnostic', ['pre', { order: 1 }]), /Answer every question first/);
  await assert.rejects(run(kids[2].email, 'submitDiagnostic', ['pre', Object.assign(pre(0), { order: 7 })]), /Answer every question first/);
  for (const s of kids.slice(1)) await run(s.email, 'submitDiagnostic', ['pre', pre(s.k)]);
  // the teacher's student view shows the check and saves nothing
  assert.deepStrictEqual(await run(TEACH, 'submitDiagnostic', ['pre', pre(0)]), { ok: true, teacher: true });

  // ---- the report with only "before": what students already know, and no growth yet
  f = await go(TEACH, '/teacher/classes/' + cls.id + '/check');
  let rep = await run(TEACH, 'diagnosticReport', [cls.id]);
  assert.ok(rep.totals.pre_n === 6 && rep.totals.post_n === 0 && rep.totals.both_n === 0 && rep.totals.gain_avg === null);
  assert.match(await f.textContent('main'), /No student has done both checks yet/);
  assert.strictEqual(await f.locator('.check-table.students tbody tr').count(), 6);
  await shot('check-2-report-before');

  // ---- after the unit
  await f.click('[data-open="pre"]'); await p.waitForTimeout(1200);
  await fr().click('[data-open="post"]'); await p.waitForTimeout(1200);
  await assert.rejects(run(kids[4].email, 'submitDiagnostic', ['pre', pre(0)]), /closed|already/);
  for (const s of kids.slice(0, 4)) await run(s.email, 'submitDiagnostic', ['post', post(s.k)]);      // Eli is absent
  f = await go(SAM);                                                    // "after" holds the class again
  assert.match(await f.textContent('.check-card h1'), /after the unit/);
  assert.strictEqual(await f.locator('#topbar nav a').count(), 0);
  const after = post(9);
  for (const q of Q) await f.check(`input[name="q-${q.id}"][value="${after[q.id]}"]`);
  await f.click('#check-send'); await p.waitForTimeout(1200);
  const card = await f.textContent('.check-done');
  assert.match(card, new RegExp(`Before ${score(mine)} of ${N}[\\s\\S]*After ${score(after)} of ${N}[\\s\\S]*\\+${score(after) - score(mine)} more right`));
  assert.match(card, /Reading code[\s\S]*Loops and decisions[\s\S]*Functions/);
  await shot('check-3-student-growth');
  f = await go(SAM);
  assert.match(await f.textContent('.check-growth-card'), /How much you grew/);

  // ---- the full report
  rep = await run(TEACH, 'diagnosticReport', [cls.id]);
  const both = [[mine, after]].concat(kids.slice(0, 4).map((s) => [pre(s.k), post(s.k)]));
  const mean = (list) => Math.round(10 * list.reduce((t, x) => t + x, 0) / list.length) / 10;
  assert.ok(rep.totals.pre_n === 6 && rep.totals.post_n === 5 && rep.totals.both_n === 5);
  assert.strictEqual(rep.totals.pre_avg, mean(both.map((x) => score(x[0]))), 'before uses the students who did both');
  assert.strictEqual(rep.totals.post_avg, mean(both.map((x) => score(x[1]))));
  const bq = rep.questions.find((q) => q.id === 'boundary');
  assert.ok(bq.post === 20 && bq.wrong.pct === 80 && /HOT shows, because 30 is the cutoff/.test(bq.wrong.text), JSON.stringify(bq));
  const bs = rep.standards.find((s) => s.code === '6-8.CT.b.5');
  assert.ok(bs.post === 20 && bs.questions === 1 && bs.lessons.length === 1);
  assert.ok(rep.findings.some((x) => x.kind === 'fix' && /Still low/.test(x.title) && /6-8\.CT\.b\.5/.test(x.text)));
  assert.ok(rep.findings.some((x) => /wrong idea that is still there \(question \d+\)/.test(x.title) && /80% chose/.test(x.text)));
  assert.ok(rep.findings.some((x) => x.kind === 'good' && /Biggest growth/.test(x.title)));
  const taught = rep.standards.filter((s) => s.lessons.length).length;
  assert.strictEqual(taught + rep.not_taught.reduce((t, x) => t + x.standards.length, 0), rep.framework_total);
  assert.ok(rep.standards.find((s) => s.code === '6-8.CS.c.3').choice_only && !rep.standards.find((s) => s.code === '6-8.CT.b.1').choice_only);
  assert.ok(rep.standards.some((s) => !s.questions && s.lessons.length), 'a taught standard with no question is listed');
  f = await go(TEACH, '/teacher/classes/' + cls.id + '/check');
  const text = await f.textContent('main');
  assert.match(text, /Growth for your SLG[\s\S]*5 of 5 students \(100%\) met the goal: 19 or more of 23 \(80%\) after the unit, or 7 or more questions \(30 points\)[\s\S]*Of the 5 students who did both checks/);
  assert.match(text, /What this suggests for your teaching[\s\S]*By standard[\s\S]*By question[\s\S]*By student[\s\S]*Standards coverage/);
  assert.match(text, new RegExp(`This unit teaches ${taught} of the ${rep.framework_total} grade 6-8 standards`));
  const tsv = await f.inputValue('#check-tsv');
  assert.match(tsv, new RegExp(`^Student\\tBefore \\(of ${N}\\)\\tAfter \\(of ${N}\\)\\tChange\\tMet the goal\\nAva R\\.\\t${score(pre(0))}\\t${score(post(0))}\\t${score(post(0)) - score(pre(0))}\\tyes\\n`));
  assert.match(tsv, /Eli T\.\t\d+\t\t\t(\n|$)/);
  await shot('check-4-report');
  // the questions on paper, with the answer key
  f = await go(TEACH, '/teacher/classes/' + cls.id + '/check/paper');
  assert.strictEqual(await f.locator('.paper-q').count(), N);
  assert.strictEqual(await f.locator('.paper-key tbody tr').count(), N);
  assert.match(await f.textContent('.paper-key tbody tr:first-child'), /1\s*A\s*A, then B, then C[\s\S]*6-8\.CT\.d\.5[\s\S]*Name Badge/);
  await shot('check-5-paper');
  f = await go(TEACH, '/teacher/classes/' + cls.id + '/check');
  // a student can be let back in
  await f.click('[data-reset="post"][data-email="' + kids[1].email + '"]'); await p.waitForTimeout(1500);
  assert.strictEqual((await run(TEACH, 'diagnosticReport', [cls.id])).totals.post_n, 4);
  await run(kids[1].email, 'submitDiagnostic', ['post', post(1)]);

  assert.deepStrictEqual(errs, []);
  console.log('unit check: ok');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
