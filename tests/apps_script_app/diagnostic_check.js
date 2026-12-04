// 📊 The unit check (apps_script/server/33_diagnostic.js, course/diagnostic.yaml): open, answer once, compare
// before and after. Called by tests/test_apps_script_app.py. The pages are checked in tests/browser/unit_check.js.
const assert = require('assert');
const { makeWorld } = require('./fake_google');
const w = makeWorld(process.argv[2], { unitCheck: true });
const D = w.g.DATA, T = w.owner, SAM = 'sam@students.school.org', AVA = 'ava@students.school.org', SIX = 'six@students.school.org';
const pageML = (who, p) => {
  const html = w.page(who, p).getContent();
  const setup = Buffer.from(/<div id="ml-code" hidden>([^<]*)<\/div>/.exec(html)[1].split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  return JSON.parse(setup.slice('window.ML='.length, setup.lastIndexOf(';')));
};
const pageData = (who, p) => pageML(who, p).data;
const api = (who, p, body) => w.call(who, 'api', [p, JSON.stringify(body || {})]);
const plain = (x) => JSON.parse(JSON.stringify(x));
w.call(T, 'setup', []);
const cls = w.call(T, 'createClass', ['Period 3', 'g7']), cls6 = w.call(T, 'createClass', ['Period 1', 'g6']);
w.call(SAM, 'joinClass', [cls.code, 'Sam K.']); w.call(AVA, 'joinClass', [cls.code, 'Ava R.']); w.call(SIX, 'joinClass', [cls6.code, 'Six G.']);
const Q = D.diagnostics.g7.questions;

// the question bank: every question names a standard and written lessons, and some lesson of the course claims that standard
const std = new Set(D.standards_all.map((s) => s.code));
const claimed = new Set(D.courses.g7.order.flatMap((l) => D.lessons[l].standards_full.map((s) => s.code)));
Q.forEach((q) => {
  assert.ok(std.has(q.standard) && q.choices.length === 4 && q.answer >= 0 && q.answer < 4 && q.area && q.lessons.length, q.id);
  assert.ok(claimed.has(q.standard), q.id + ': no lesson claims ' + q.standard);
});
assert.strictEqual(new Set(Q.map((q) => q.id)).size, Q.length);

const all = (pick) => Object.fromEntries(Q.map((q, i) => [q.id, pick(q, i)]));
// "Before the unit" is open from the start, and an open check is REQUIRED: whatever page a student asks for, they
// get the check, with no menu, and the server refuses lesson work. A course without a check is not held.
const LID = D.courses.g7.order[0];
['/', '/lessons', '/lessons/' + LID, '/arcade', '/me', '/check/post'].forEach((p) => {
  const ml = pageML(SAM, p);
  assert.ok(ml.page === 'check' && ml.hold && ml.nav.length === 0 && ml.data.check.hold && ml.data.check.which === 'pre' && ml.data.check.questions.length === Q.length, p);
});
let refused = api(SAM, '/api/lessons/' + LID + '/mission', { talk: 'We will make a badge' });
assert.ok(refused.status === 423 && refused.body.check_due && /unit check first/.test(refused.body.error));
assert.ok(!w.g.loadStudent_(SAM).progress[LID], 'nothing was saved');
assert.strictEqual(api(SAM, '/api/shop/buy', { item: 'power:turbo' }).body.check_due, true);
assert.strictEqual(api(SAM, '/api/run', { fn: 'pickRobotChallenge', args: ['own'] }).body.check_due, true);
assert.strictEqual(api(SAM, '/api/check').body.due, 'pre');                                      // what a page already open asks now and then
assert.strictEqual(api(T, '/api/check').body.due, '');
assert.ok(pageML(SIX, '/').page === 'dashboard' && api(SIX, '/api/check').body.due === '', 'no unit check in 6th grade: nobody is held');
assert.strictEqual(pageData(SIX, '/check/pre').message, "We couldn't find that page.");
assert.throws(() => w.call(T, 'setDiagnostic', [cls6.id, 'pre', true]), /no unit check/);
assert.throws(() => w.call(SAM, 'setDiagnostic', [cls.id, 'pre', false]));                      // students can't close it
assert.deepStrictEqual(plain(w.call(T, 'diagnosticReport', [cls.id]).open), { pre: true, post: false });
// the teacher's student view is never held: the check is a banner on its Home
w.page(T, '/student-view/' + cls.id);
assert.ok(pageML(T, '/').page === 'dashboard' && pageData(T, '/').check.todo === 'pre');
w.page(T, '/exit-student-view');
// the teacher closes it: students carry on, and the check can't be handed in
assert.deepStrictEqual(plain(w.call(T, 'setDiagnostic', [cls.id, 'pre', false]).open), { pre: false, post: false });
assert.ok(pageML(SAM, '/').page === 'dashboard' && pageML(SAM, '/').nav.length > 0 && pageData(SAM, '/').check === null);
assert.strictEqual(api(SAM, '/api/check').body.due, '');
assert.strictEqual(api(SAM, '/api/lessons/' + LID + '/mission', { talk: 'We will make a badge' }).status, 200);
assert.throws(() => w.call(SAM, 'submitDiagnostic', ['pre', all((q) => q.answer)]), /closed/);
assert.deepStrictEqual(plain(w.call(T, 'setDiagnostic', [cls.id, 'pre', true]).open), { pre: true, post: false });

// the student's page: every question, no answers in it, one try
let home;
const pg = pageData(SAM, '/lessons').check;
assert.ok(pg.open && !pg.taken && pg.questions.length === Q.length && !/"answer"/.test(JSON.stringify(pg)));
pg.questions.forEach((q) => assert.strictEqual(q.choices.map((c) => c.i).sort().join(''), '0123'));
w.call(SAM, 'submitDiagnostic', ['pre', all((q, i) => (i % 3 === 0 ? q.answer : -1))]);
assert.throws(() => w.call(SAM, 'submitDiagnostic', ['pre', all((q) => q.answer)]), /already did/);
assert.ok(pageML(SAM, '/').page === 'dashboard' && pageData(SAM, '/').check === null, 'done: free again, and no score shown yet');
assert.strictEqual(api(SAM, '/api/lessons/' + LID + '/mission', { talk: 'We will make a badge' }).status, 200);
assert.ok(pageData(SAM, '/check/pre').check.taken);

// after the unit: the growth card, and the report compares only students who did both
w.call(T, 'setDiagnostic', [cls.id, 'pre', false]); w.call(T, 'setDiagnostic', [cls.id, 'post', true]);
assert.ok(pageML(AVA, '/').hold && pageData(AVA, '/').check.which === 'post', 'a student who missed "before" does "after"');
assert.ok(pageML(SAM, '/map').hold && pageData(SAM, '/map').check.which === 'post', '"after" holds students again');
const r = w.call(SAM, 'submitDiagnostic', ['post', all((q) => q.answer)]).result;
const preRight = Q.filter((q, i) => i % 3 === 0).length;
assert.ok(r.pre === preRight && r.post === Q.length && r.total === Q.length && r.areas.reduce((t, x) => t + x.total, 0) === Q.length);
w.call(AVA, 'submitDiagnostic', ['post', all((q) => (q.answer + 1) % 4)]);
home = pageData(SAM, '/');
assert.ok(home.check.todo === '' && home.check.result.post === Q.length);
const rep = w.call(T, 'diagnosticReport', [cls.id]);
assert.ok(rep.totals.pre_n === 1 && rep.totals.post_n === 2 && rep.totals.both_n === 1 && rep.totals.pre_avg === preRight && rep.totals.post_avg === Q.length);
// the goal: 80% or more after, or 30 points of growth (same as the teacher's other apps)
assert.ok(rep.totals.met_n === 1 && rep.totals.bar === Math.ceil(Q.length * 8 / 10) && rep.totals.grow === Math.ceil(Q.length * 3 / 10));
assert.ok(rep.students.find((s) => s.name === 'Ava R.').met === null && rep.students.find((s) => s.name === 'Sam K.').met === true);
assert.ok(rep.students.find((s) => s.name === 'Ava R.').pre === null && rep.students.find((s) => s.name === 'Ava R.').post === 0);
assert.ok(rep.standards.every((s) => s.questions === 0 || s.post === 100) && rep.questions.every((q) => q.post === 100 && q.reached === 0));
assert.throws(() => w.call(SAM, 'diagnosticReport', [cls.id]));                                 // the report is the teacher's
w.call(T, 'resetDiagnostic', [cls.id, AVA, 'post']);
assert.strictEqual(w.call(T, 'diagnosticReport', [cls.id]).totals.post_n, 1);
assert.throws(() => w.call(T, 'resetDiagnostic', [cls.id, AVA, 'post']), /has not done/);
console.log('unit check checks passed');
