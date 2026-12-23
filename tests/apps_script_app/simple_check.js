// 📱 No-scroll lessons (course/simple/*.yaml): the teacher turns one on for one class; work saved in either version counts
// in both; other classes and the other lessons are untouched. Called by tests/test_apps_script_app.py.
const assert = require('assert');
const { makeWorld } = require('./fake_google');
const w = makeWorld(process.argv[2]);
const LID = 'distance-detector', L = w.g.DATA.lessons[LID], D = w.g.SCREENS[LID];
const T = w.owner, S = 'sam@students.school.org', S2 = 'ava@students.school.org', S3 = 'eli@students.school.org';
const api = (who, action, body) => w.call(who, 'api', [`/api/lessons/${LID}/${action}`, JSON.stringify(body || {})]).body;
const run = (fn, args) => w.call(T, 'api', ['/api/run', JSON.stringify({ fn, args })]).body;
const page = (who, p) => {
  const m = /<div id="ml-code" hidden>([^<]*)<\/div>/.exec(w.page(who, p).getContent());
  const setup = Buffer.from(m[1].split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  return JSON.parse(setup.slice('window.ML='.length, setup.lastIndexOf(';'))).data;
};
const oldStep = (i) => { const st = L.build[i]; return { i, tests: st.test.map((_, k) => k), answer: st.ask ? 'typed answer' : '', fields: st.fields.map(() => '7') }; };
w.call(T, 'setup');
const a = w.call(T, 'createClass', ['Period 3', 'g7']), b = w.call(T, 'createClass', ['Period 4', 'g7']);
w.call(S, 'joinClass', [a.code, 'Sam K.']); w.call(S2, 'joinClass', [b.code, 'Ava R.']); w.call(S3, 'joinClass', [a.code, 'Eli P.']);

// off until the teacher turns it on: nobody sees it, and its short cuts are refused
assert.strictEqual(page(S, '/lessons/' + LID).simple, null);
assert.ok(!api(S, 'mission', { simple: true }).stages.mission);
assert.ok(!api(S, 'step', { i: 0, screens: true }).step_done);
// Sam has done half of the full version
api(S, 'mission', { talk: 'A car that beeps.' });
for (let i = 0; i < 4; i++) assert.ok(api(S, 'step', oldStep(i)).step_done);
const before = api(S, 'step', oldStep(3));

// the teacher can always try it, and turns it on for one class
assert.ok(page(T, `/lessons/${LID}/simple`).simple && !page(T, '/lessons/' + LID).simple && page(T, '/lessons/' + LID).has_simple);
assert.ok(page(T, '/lessons/hello-microbit/simple').simple === null, 'a lesson with no no-scroll version');
assert.ok(run('setSimple', [a.id, LID, true]).value.on);
assert.strictEqual(run('setSimple', [a.id, 'hello-microbit', true]).ok, false);
assert.strictEqual(w.call(S, 'api', ['/api/run', JSON.stringify({ fn: 'setSimple', args: [a.id, LID, false] })]).body.ok, false, 'only a teacher');
const course = w.g.DATA.courses[w.g.DATA.lessons[LID].course].order;
const switches = () => page(T, '/teacher/classes/' + a.id).simple_lessons.map((x) => [x.id, x.on]);
assert.deepStrictEqual(switches(), [...course].map((id) => [id, id === LID]), 'every lesson of the course has a no-scroll version');
assert.ok(page(S, '/lessons/' + LID).simple && !page(S2, '/lessons/' + LID).simple && !page(S, '/lessons/name-badge').simple);

// Sam's saved work is all there, and going on in the new version finishes the same build
const st = page(S, '/lessons/' + LID);
assert.strictEqual(st.state.talk, 'A car that beeps.');
assert.deepStrictEqual([0, 1, 2, 3, 4].map((i) => !!(st.state.steps[i] || {}).done), [true, true, true, true, false]);
let r;
for (let i = 4; i < L.build.length; i++) { r = api(S, 'step', { i, screens: true, answer: 'First tap: 10 cm ✓', fields: i === 5 ? ['5', '10', '21', '30'] : undefined }); assert.ok(r.step_done, 'step ' + i); }
assert.ok(r.stages.build && r.lesson_xp > before.lesson_xp);
assert.strictEqual(page(S, '/lessons/' + LID).state.steps[0].answer, 'typed answer', 'old answers are kept');

// a student who only ever used the new version: same XP, one sentence, and the project reaches the review page
assert.ok(api(S3, 'mission', { simple: true }).stages.mission);
D.steps.forEach((x, i) => { r = api(S3, 'step', { i, screens: true }); assert.ok(r.step_done); });
assert.strictEqual(r.lesson_xp, api(S, 'step', { i: 8, screens: true }).lesson_xp, 'the same XP for the same steps');
[S, S3].forEach((who) => assert.ok(api(who, 'quiz', { answers: L.quiz.map((q) => q.answer) }).quiz.passed));
const ship = { simple: true, share: 'https://makecode.microbit.org/_Abc123XyZ', ext: [0], reflect: ['When something gets close, my detector beeps.'] };
assert.ok(api(S3, 'ship', Object.assign({}, ship, { reflect: [''], submit: true })).missing.length === 1, 'the sentence is needed');
assert.ok(api(S3, 'ship', Object.assign({}, ship, { simple: false, submit: true })).missing.length > 0, 'the full version still asks every question');
assert.ok(api(S3, 'ship', Object.assign({}, ship, { submit: true })).shipped);
assert.strictEqual(w.call(T, 'reviewWork', [S3, LID]).reflect[0].a, ship.reflect[0]);

// every lesson at once
run('setSimple', [a.id, '*', true]); assert.ok(switches().every((x) => x[1]));
assert.ok(page(S, '/lessons/name-badge').simple && !page(S2, '/lessons/name-badge').simple);
run('setSimple', [a.id, '*', false]); assert.ok(!switches().some((x) => x[1]));
run('setSimple', [a.id, LID, true]);

// turned off again: finished steps stay finished, even when the student opens and saves one
run('setSimple', [a.id, LID, false]);
assert.strictEqual(page(S, '/lessons/' + LID).simple, null);
assert.ok(api(S, 'step', { i: 6, tests: [] }).step_done && api(S, 'step', { i: 6, tests: [] }).stages.build);
console.log('simple_check ok');
