// 💤 idle students on the class display, and partners: who picked whom, and either one can remove it.
const assert = require('assert');
const { makeWorld } = require('./fake_google');
const w = makeWorld(process.argv[2]);
const T = w.owner, A = 'ava@students.school.org', B = 'ben@students.school.org', LID = 'dodge-the-drop';
const api = (who, path, body) => w.call(who, 'api', [path, JSON.stringify(body || {})]);
w.call(T, 'setup');
const cls = w.call(T, 'createClass', ['Period 3', 'g7']);
[[A, 'Ava K.'], [B, 'Ben T.']].forEach(([e, n]) => w.call(e, 'joinClass', [cls.code, n]));
// idle
const rows = () => w.call(T, 'screenData', [cls.id]).students;
assert(!rows().some((r) => r.idle), 'nobody idle at first');
assert.strictEqual(api(A, '/api/idle', { on: true, secs: 180 }).body.ok, true);
let r = rows();
assert.strictEqual(r.find((x) => x.name.startsWith('Ava')).idle, 3, 'Ava idle 3 min');
assert(!r.find((x) => x.name.startsWith('Ben')).idle);
assert(!JSON.stringify(r).includes('@'), 'no emails on the display');
api(A, '/api/idle', { on: false });
assert(!rows().some((x) => x.idle), 'back again');
api(A, '/api/idle', { on: true, secs: 120 }); w.advance(6 * 60 * 1000);
assert(!rows().some((x) => x.idle), 'forgotten after 5 minutes');
assert.strictEqual(api(T, '/api/idle', { on: true }).body.ok, true);
// partner: who picked whom, and either can remove
const P = `/api/lessons/${LID}/partner`;
r = api(A, P, { action: 'pair', partner_id: B }).body;
assert.strictEqual(r.status, 'paired'); assert.strictEqual(r.by_me, true); assert.strictEqual(r.name, 'Ben T.');
r = api(B, P, {}).body;
assert.strictEqual(r.status, 'paired'); assert.strictEqual(r.by_me, false); assert.strictEqual(r.name, 'Ava K.');
api(A, `/api/lessons/${LID}/mission`, { talk: 'Games end when you lose' });
assert.strictEqual(api(B, P, {}).body.by_me, false, 'still marked after a mirrored save');
assert.strictEqual(api(A, P, {}).body.by_me, true);
r = api(B, P, { action: 'leave' }).body;                    // the one who was picked removes it
assert.strictEqual(r.status, 'none');
assert.strictEqual(api(A, P, {}).body.status, 'none', 'removed for both');
r = api(B, P, { action: 'pair', partner_id: A }).body;      // and can pick the other way round
assert.strictEqual(r.by_me, true); assert.strictEqual(api(A, P, {}).body.by_me, false);

// ---- groups of three
const C = 'cy@students.school.org', D = 'dee@students.school.org', E5 = 'eli@students.school.org';
[[C, 'Cy R.'], [D, 'Dee M.'], [E5, 'Eli S.']].forEach(([e, n]) => w.call(e, 'joinClass', [cls.code, n]));
w.advance(61000);
const prog = (e) => w.g.loadStudent_(e).progress[LID];
r = api(B, P, {}).body;                                      // Ben and Ava are a pair: Ben can add a third
assert.ok(r.can_add && r.classmates.some((m) => m.id === C) && !r.classmates.some((m) => m.id === A), JSON.stringify(r));
api(C, `/api/lessons/${LID}/mission`, { talk: 'Cy wrote this before joining' });
r = api(B, P, { action: 'pair', partner_id: C }).body;
assert.strictEqual(r.status, 'paired'); assert.ok(!r.can_add && !r.classmates, 'a group of three is full');
assert.deepStrictEqual(r.name.split(' and ').sort(), ['Ava K.', 'Cy R.']);
assert.deepStrictEqual([prog(A).partner, prog(A).partner2].sort(), [B, C].sort(), 'Ava lists the other two');
assert.deepStrictEqual([prog(C).partner, prog(C).partner2].sort(), [A, B].sort(), 'Cy lists the other two');
assert.deepStrictEqual(api(A, P, {}).body.name.split(' and ').sort(), ['Ben T.', 'Cy R.']);
// a save by any one of them reaches the other two
api(C, `/api/lessons/${LID}/mission`, { talk: 'All three of us agree' });
assert.strictEqual(prog(A).talk, 'All three of us agree'); assert.strictEqual(prog(B).talk, 'All three of us agree');
api(A, `/api/lessons/${LID}/mission`, { talk: 'Ava changed it' });
assert.strictEqual(prog(C).talk, 'Ava changed it'); assert.strictEqual(prog(B).talk, 'Ava changed it');
assert.deepStrictEqual([prog(B).partner, prog(B).partner2].sort(), [A, C].sort(), 'still three after mirrored saves');
// no fourth person, from inside or from outside
r = api(A, P, { action: 'pair', partner_id: D });
assert.ok(r.status === 400 && /full/.test(r.body.error), JSON.stringify(r));
r = api(D, P, { action: 'pair', partner_id: A });
assert.ok(r.status === 400 && /full/.test(r.body.error), JSON.stringify(r));
assert.ok(!prog(D) || !prog(D).partner, 'Dee is not linked to anyone');
// two pairs can't merge into four
assert.strictEqual(api(D, P, { action: 'pair', partner_id: E5 }).body.status, 'paired');
assert.strictEqual(api(C, P, { action: 'leave' }).body.status, 'none');          // Cy leaves: Ava and Ben stay together
assert.strictEqual(prog(A).partner, B); assert.ok(!prog(A).partner2); assert.strictEqual(prog(B).partner, A); assert.ok(!prog(B).partner2);
assert.ok(!prog(C).partner && !prog(C).partner2);
r = api(A, P, { action: 'pair', partner_id: D });
assert.ok(r.status === 400 && /only 3/.test(r.body.error), JSON.stringify(r));
// a solo student joins a pair by picking either of them
r = api(C, P, { action: 'pair', partner_id: D }).body;
assert.deepStrictEqual(r.name.split(' and ').sort(), ['Dee M.', 'Eli S.']);
assert.deepStrictEqual([prog(E5).partner, prog(E5).partner2].sort(), [C, D].sort());
// one shipped project from a group of three is one row for the teacher, and one review reaches all three
w.advance(61000);
const sumRow = w.g.summary_(true).students[C].lessons[LID];
assert.deepStrictEqual([sumRow.partner, sumRow.partner2].sort(), [D, E5].sort());
console.log('idle + partner + group checks passed');

// the class display: a student who clicked straight to Build (never pressed "Mission accepted") is shown on their
// Build step, not stuck on Mission (problem report, 23 Nov)
{
  const C = 'cara@students.school.org';
  w.call(C, 'joinClass', [cls.code, 'Cara L.']);
  const L = w.g.DATA.lessons['dodge-the-drop'];
  w.call(T, 'screenSave', [cls.id, { lesson_id: 'dodge-the-drop' }]);
  for (let i = 0; i < 4; i++) api(C, `/api/lessons/dodge-the-drop/step`, { i, tests: L.build[i].test.map((_, k) => k), answer: 'my answer', fields: L.build[i].fields.map(() => '7') });
  w.advance(120000);
  const row = w.call(T, 'screenData', [cls.id]).students.find((s) => s.name.startsWith('Cara'));
  assert.strictEqual(row.done, 1, 'on Build');
  assert.strictEqual(row.step, 4, 'on step 5 (4 steps done)');
  console.log('class display race position checks passed');
}
