// Google Classroom push (apps_script/server/48_classroom_push.js): post Maker Lab assignments to the linked Classroom
// course, then send draft grades for them. Called by tests/test_apps_script_app.py.
const assert = require('assert');
const { makeWorld } = require('./fake_google');
const dist = process.argv[2];
const w = makeWorld(dist);
const LID = 'dodge-the-drop', L = w.g.DATA.lessons[LID];
const T = w.owner, ANA = 'ana@students.school.org', BEN = 'ben@students.school.org', CY = 'cy@students.school.org';
const api = (who, action, body) => w.call(who, 'api', [`/api/lessons/${LID}/${action}`, JSON.stringify(body || {})]).body;
w.call(T, 'setup');
w.state.classroom.courses = [{ id: 'gc7', name: '7th Grade CS', section: 'Period 3', alternateLink: 'https://classroom.google.com/c/gc7' }];
w.state.classroom.students = { gc7: [
  { userId: 'u1', profile: { emailAddress: ANA, name: { fullName: 'Ana B' } } },
  { userId: 'u2', profile: { emailAddress: BEN, name: { fullName: 'Ben C' } } },
  { userId: 'u3', profile: { emailAddress: CY, name: { fullName: 'Cy D' } } },
  { userId: 'u4', profile: { name: { fullName: 'No Email' } } },                       // Classroom didn't share this one's email
] };
const cid = w.call(T, 'importClassroom', [[{ course_id: 'gc7', target: 'new', grade: 'g7' }]]).classes[0].id;
const plain = w.call(T, 'createClass', ['Not linked', 'g7']);

// an unlinked class can't post; a linked one starts with nothing posted
assert.throws(() => w.call(T, 'postToClassroom', [plain.id, ['1'], 50]), /not linked/);
const made = w.call(T, 'assignLessons', [cid, [LID, 'night-light'], '2099-05-01', 'Bring your micro:bit']);
assert.strictEqual(made.ids.length, 2);
let page = w.call(T, 'classroomPush', [cid]);
assert.ok(page.linked.name === '7th Grade CS' && page.work.length === 2 && page.work.every((x) => !x.posted), JSON.stringify(page));
assert.throws(() => w.call(ANA, 'postToClassroom', [cid, made.ids, 50]));               // students can't

// post one: an assignment in Classroom with a link to the lesson, points and the due date
let r = w.call(T, 'postToClassroom', [cid, [made.ids[0]], 50]);
assert.ok(r.posted === 1 && !r.errors.length && r.work[0].posted.points === 50 && !r.work[1].posted, JSON.stringify(r));
const cw = w.state.classroom.work.gc7[0];
assert.ok(/Dodge the Drop/.test(cw.title) && cw.maxPoints === 50 && cw.state === 'PUBLISHED' && cw.dueDate.year === 2099, JSON.stringify(cw));
assert.ok(cw.materials[0].link.url.includes(encodeURIComponent('/lessons/' + LID)), cw.materials[0].link.url);
assert.ok(/Bring your micro:bit/.test(cw.description));
// posting again doesn't make a second copy; 0 points means "the same as last time"
r = w.call(T, 'postToClassroom', [cid, made.ids, 0]);
assert.ok(r.posted === 1 && w.state.classroom.work.gc7.length === 2 && w.state.classroom.work.gc7[1].maxPoints === 50);
assert.strictEqual(w.call(T, 'gradebook', [cid]).cols[0].classroom, cw.alternateLink);
// a due date in the past is left off (Classroom refuses it)
const late = w.call(T, 'assignLessons', [cid, ['making-music'], '2020-01-01', '']);
r = w.call(T, 'postToClassroom', [cid, late.ids, 25]);
assert.ok(r.posted === 1 && !w.state.classroom.work.gc7[2].dueDate && w.state.classroom.work.gc7[2].maxPoints === 25);

// students work: Ana ships and is approved (rubric 11 of 12), Ben is half way, Cy hasn't started
const full = (who) => {
  api(who, 'mission', { talk: 'Tetris ends when the blocks reach the top.' });
  L.build.forEach((st, i) => api(who, 'step', { i, tests: st.test.map((_, k) => k), answer: st.ask ? 'my answer' : '', fields: st.fields.map(() => '7') }));
  api(who, 'quiz', { answers: L.quiz.map((q) => q.answer) });
};
[ANA, BEN, CY].forEach((e) => w.page(e, '/'));          // on the Classroom roster: opening Maker Lab is all it takes to be in the class
full(ANA);
assert.ok(api(ANA, 'ship', { share: 'https://makecode.microbit.org/_AnaProj123', ext: [0], reflect: L.ship.reflect.map(() => 'A while loop waits.'), submit: true }).shipped);
api(BEN, 'mission', { talk: 'Tetris ends when the blocks reach the top.' });
api(BEN, 'quiz', { answers: L.quiz.map((q, i) => (i < 4 ? q.answer : (q.answer + 1) % 4)) });
w.advance(61000);

// rubric scores: nothing to send until a project is approved
assert.throws(() => w.call(T, 'gradeToClassroom', [cid, made.ids[0], 'maybe']), /how to score/);
r = w.call(T, 'gradeToClassroom', [cid, made.ids[0], 'rubric']);
assert.ok(r.sent === 0 && r.none === 3 && r.unmatched === 1 && !r.errors.length, JSON.stringify(r));
w.call(T, 'gradeWork', [ANA, LID, { status: 'approved', scores: { works: 4, concept: 3, own: 4 }, feedback: 'Great' }]);
r = w.call(T, 'gradeToClassroom', [cid, made.ids[0], 'rubric']);
assert.ok(r.sent === 1 && r.none === 2 && r.unmatched === 1, JSON.stringify(r));
const sub = (uid) => w.state.classroom.work.gc7[0].subs.find((x) => x.userId === uid);
assert.strictEqual(sub('u1').draftGrade, 46);                                           // 11/12 = 92% of 50 points
assert.strictEqual(sub('u2').draftGrade, undefined);
// sending again changes nothing; another way to score updates the drafts
r = w.call(T, 'gradeToClassroom', [cid, made.ids[0], 'rubric']);
assert.ok(r.sent === 0 && r.same === 1, JSON.stringify(r));
r = w.call(T, 'gradeToClassroom', [cid, made.ids[0], 'both']);
assert.ok(r.sent === 2 && r.none === 1, JSON.stringify(r));
assert.strictEqual(sub('u1').draftGrade, 50);                                           // 100% complete, perfect quiz
assert.ok(sub('u2').draftGrade > 0 && sub('u2').draftGrade < 50, String(sub('u2').draftGrade));
assert.strictEqual(sub('u3').draftGrade, undefined);                                    // Cy hasn't started: no grade, not a zero
// an assignment that isn't in Classroom can't be graded there
const extra = w.call(T, 'assignLessons', [cid, ['servo-robot'], '', '']);
assert.throws(() => w.call(T, 'gradeToClassroom', [cid, extra.ids[0], 'both']), /Post this assignment/);

// the page, and a script that hasn't been allowed the new permission yet
const html = w.page(T, `/teacher/classes/${cid}/google-classroom`).getContent();
assert.ok(/"page":"google"/.test(Buffer.from(/<div id="ml-code" hidden>([^<.]*)/.exec(html)[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')));
// ---- the due date calendar: setDueDates changes Maker Lab's date, and Classroom's when the assignment is there
const work = () => w.state.classroom.work.gc7, dueIn = (i) => (work()[i].dueDate ? work()[i].dueDate.year + '-' + work()[i].dueDate.month : '');
assert.throws(() => w.call(ANA, 'setDueDates', [cid, { [made.ids[0]]: '2099-06-10' }]));                    // students can't
r = w.call(T, 'setDueDates', [cid, { [made.ids[0]]: '2099-06-10', [late.ids[0]]: '2099-07-01' }]);
assert.ok(r.changed === 2 && r.classroom === 2 && !r.errors.length && r.due[made.ids[0]] === '2099-06-10', JSON.stringify(r));
assert.ok(/^2099-6$/.test(dueIn(0)) && /^2099-7$/.test(dueIn(2)) && work()[0].dueTime, JSON.stringify(work()[0].dueDate));
assert.strictEqual(w.call(T, 'gradebook', [cid]).cols[0].due, '2099-06-10');
// no date: cleared in both places
r = w.call(T, 'setDueDates', [cid, { [made.ids[0]]: '' }]);
assert.ok(r.changed === 1 && r.classroom === 1 && !work()[0].dueDate && w.call(T, 'gradebook', [cid]).cols[0].due === '', JSON.stringify(r));
// a date in the past is kept in Maker Lab, and the teacher is told Classroom didn't take it
r = w.call(T, 'setDueDates', [cid, { [made.ids[1]]: '2020-02-02' }]);
assert.ok(r.changed === 1 && r.classroom === 0 && /date in the past/.test(r.errors[0]) && /^2099-5$/.test(dueIn(1)), JSON.stringify(r));
// a bad date changes nothing; another class's assignment is left alone; one deleted in Classroom says so
r = w.call(T, 'setDueDates', [cid, { [made.ids[0]]: 'tomorrow' }]);
assert.ok(r.changed === 0 && /doesn't look right/.test(r.errors[0]));
const other = w.call(T, 'assignLessons', [plain.id, [LID, 'night-light', 'making-music'], '2099-01-01', '', { 'night-light': '2099-03-03', 'making-music': 'soon' }]);
assert.deepStrictEqual(w.call(T, 'gradebook', [plain.id]).cols.map((x) => x.due), ['2099-01-01', '2099-03-03', '2099-01-01']);   // a lesson's own date wins
r = w.call(T, 'setDueDates', [cid, { [other.ids[0]]: '2099-09-09' }]);
assert.ok(r.changed === 0 && w.call(T, 'gradebook', [plain.id]).cols[0].due === '2099-01-01');
r = w.call(T, 'setDueDates', [plain.id, { [other.ids[0]]: '2099-09-09' }]);                             // not in Classroom: just saved
assert.ok(r.changed === 1 && r.classroom === 0 && !r.errors.length);
work()[0].deleted = true;
r = w.call(T, 'setDueDates', [cid, { [made.ids[0]]: '2099-08-08' }]);
assert.ok(r.changed === 1 && /isn't in Google Classroom any more/.test(r.errors[0]), JSON.stringify(r));
delete work()[0].deleted;

assert.match(w.call(T, 'checkInstall'), /✅ Google Classroom assignments and grades: allowed/);
const w2 = makeWorld(dist, { noCourseworkScope: true });
w2.call(w2.owner, 'setup');
w2.state.classroom.courses = [{ id: 'gc7', name: '7th Grade CS' }];
w2.state.classroom.students = { gc7: [] };
const c2 = w2.call(w2.owner, 'importClassroom', [[{ course_id: 'gc7', target: 'new', grade: 'g7' }]]).classes[0].id;
const a2 = w2.call(w2.owner, 'assignLessons', [c2, [LID], '', '']);
r = w2.call(w2.owner, 'postToClassroom', [c2, a2.ids, 100]);
assert.ok(r.posted === 0 && /isn't allowed to post to Google Classroom yet[\s\S]*appsscript\.json/.test(r.errors[0]), JSON.stringify(r.errors));
assert.match(w2.call(w2.owner, 'checkInstall'), /❌ Google Classroom assignments and grades/);

console.log('classroom push checks passed');
