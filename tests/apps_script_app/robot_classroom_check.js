// 🤖 The robot build in Google Classroom (apps_script/server/48_classroom_push.js): every student chooses different
// abilities, so Maker Lab posts slots ("Ability 1", "Ability 2", ... and the Final Assembly) under one Classroom topic.
// Each slot has its own grade: a student's k-th shipped ability. Called by tests/test_apps_script_app.py.
const assert = require('assert');
const { makeWorld } = require('./fake_google');
const dist = process.argv[2];
const pageData = (w, who, p) => {
  const html = w.page(who, p).getContent();
  const setup = Buffer.from(/<div id="ml-code" hidden>([^<]*)<\/div>/.exec(html)[1].split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  return JSON.parse(setup.slice('window.ML='.length, setup.lastIndexOf(';'))).data;
};
const ANA = 'ana@students.school.org', BEN = 'ben@students.school.org', CY = 'cy@students.school.org';
function world(opts) {
  const w = makeWorld(dist, opts);
  w.call(w.owner, 'setup');
  w.state.classroom.courses = [{ id: 'gc7', name: '7th Grade CS', section: 'Period 3', alternateLink: 'https://classroom.google.com/c/gc7' }];
  w.state.classroom.students = { gc7: [ANA, BEN, CY].map((e, i) => ({ userId: 'u' + (i + 1), profile: { emailAddress: e, name: { fullName: e.split('@')[0] } } })) };
  const cid = w.call(w.owner, 'importClassroom', [[{ course_id: 'gc7', target: 'new', grade: 'g7' }]]).classes[0].id;
  return { w, cid, T: w.owner };
}
const { w, cid, T } = world();
const D = w.g.DATA;
let n = 0;
/** Do a whole lesson and ship it; scores: the teacher approves it with these rubric scores (each row the same). */
function finish(who, lid, score) {
  const L = D.lessons[lid], api = (action, body) => w.call(who, 'api', [`/api/lessons/${lid}/${action}`, JSON.stringify(body || {})]).body;
  api('mission', { talk: 'We talked it over and agreed.' });
  L.build.forEach((st, i) => api('step', { i, tests: st.test.map((_, k) => k), answer: st.ask ? 'my answer' : '', fields: st.fields.map(() => '7') }));
  api('quiz', { answers: L.quiz.map((q) => q.answer) });
  const r = api('ship', { share: 'https://makecode.microbit.org/_Robot' + String(1000 + n++), ext: L.ship.extensions.length ? [0] : [], reflect: L.ship.reflect.map(() => 'What I learned.'), submit: true });
  assert.ok(r.shipped, lid + ': ' + JSON.stringify(r.missing));
  w.advance(60000);                                                    // a minute between projects, so the order is clear
  if (!score) return;
  const scores = {};
  w.g.rubric_(L).forEach((row) => { scores[row.id] = score; });
  w.call(T, 'gradeWork', [who, lid, { status: 'approved', scores, feedback: 'Nice' }]);
}
[ANA, BEN, CY].forEach((e) => w.page(e, '/'));
w.call(T, 'setRobotOpen', [cid, true]);

// before posting: the page offers it, sized for "Make it move plus two more"
let page = w.call(T, 'classroomPush', [cid]);
assert.ok(page.robot && page.robot.suggest === 3 && page.robot.max === 10 && !page.robot.slots.length && page.robot.final_label === 'Final Assembly', JSON.stringify(page.robot));
assert.throws(() => w.call(ANA, 'postRobotBuild', [cid, { abilities: 3 }]));                    // students can't
assert.throws(() => w.call(T, 'gradeRobotBuild', [cid, '1', 'rubric']), /Post the robot build/);
const g6 = w.call(T, 'createClass', ['Sixth', 'g6']);
assert.strictEqual(w.call(T, 'classroomPush', [g6.id]).robot, null);                           // no robot build in that course

// post it: three ability slots and the Final Assembly, under one topic, each with its own points and due date
let r = w.call(T, 'postRobotBuild', [cid, { abilities: 3, final: true, points: 20, dues: { 1: '2099-03-01', 2: '2099-03-08', final: '2099-04-01', 3: 'soon' } }]);
assert.ok(r.posted === 4 && !r.errors.length && r.robot.topic && r.robot.slots.map((s) => s.key).join() === '1,2,3,final', JSON.stringify(r));
const work = () => w.state.classroom.work.gc7, topic = w.state.classroom.topics.gc7[0];
assert.strictEqual(topic.name, '🤖 Robot Build');
assert.deepStrictEqual(work().map((x) => x.title), ['🤖 Robot Build: Ability 1', '🤖 Robot Build: Ability 2', '🤖 Robot Build: Ability 3', '🤖 Robot Build: Final Assembly']);
assert.ok(work().every((x) => x.topicId === topic.topicId && x.maxPoints === 20 && x.state === 'PUBLISHED'));
assert.ok(work()[0].dueDate.month === 3 && work()[1].dueDate.day >= 8 && !work()[2].dueDate && work()[3].dueDate.month === 4);
assert.ok(/2nd robot ability/.test(work()[1].description) && work()[3].materials[0].link.url.includes(encodeURIComponent('/lessons/invent-it')));
assert.deepStrictEqual(r.robot.slots.map((s) => s.due), ['2099-03-01', '2099-03-08', '', '2099-04-01']);
// posting again makes no copies; a fourth ability slot can be added later, under the same topic
r = w.call(T, 'postRobotBuild', [cid, { abilities: 3, final: true, points: 20 }]);
assert.ok(r.posted === 0 && work().length === 4 && w.state.classroom.topics.gc7.length === 1);

// students choose different abilities, in different orders
finish(ANA, 'making-music', 4);          // Ana: voice (100%), then move by DC motors (75%), then night light (shipped, not approved yet)
finish(ANA, 'dc-robot', 3);
finish(ANA, 'night-light');
finish(BEN, 'servo-robot', 2);           // Ben: move (50%)
r = w.call(T, 'gradeRobotBuild', [cid, '1', 'rubric']);
assert.ok(r.title === '🤖 Robot Build: Ability 1' && r.sent === 2 && r.none === 1 && !r.errors.length, JSON.stringify(r));
const grade = (i, uid) => work()[i].subs.find((x) => x.userId === uid).draftGrade;
assert.strictEqual(grade(0, 'u1'), 20);                                 // Ana's first ability: voice, 100% of 20 points
assert.strictEqual(grade(0, 'u2'), 10);                                 // Ben's first ability: move, 50%
assert.strictEqual(grade(0, 'u3'), undefined);                          // Cy hasn't shipped one: no grade, not a zero
r = w.call(T, 'gradeRobotBuild', [cid, '2', 'rubric']);
assert.ok(r.sent === 1 && r.none === 2, JSON.stringify(r));
assert.strictEqual(grade(1, 'u1'), 15);                                 // Ana's second: move, 75%
r = w.call(T, 'gradeRobotBuild', [cid, '3', 'rubric']);
assert.ok(r.sent === 0 && r.none === 3, JSON.stringify(r));             // her third is with the teacher: nothing to send yet
r = w.call(T, 'gradeRobotBuild', [cid, '3', 'complete']);
assert.ok(r.sent === 1 && grade(2, 'u1') > 0, JSON.stringify(r));       // another way to score counts it already
// the order is fixed by the FIRST time a project was shipped: shipping the first one again doesn't move it
const again = (who, lid) => w.call(who, 'api', [`/api/lessons/${lid}/ship`, JSON.stringify({ submit: true })]).body;
w.call(T, 'gradeWork', [BEN, 'servo-robot', { status: 'returned', scores: {}, feedback: 'Fix the left turn please' }]);
finish(BEN, 'distance-detector', 4);                                    // Ben's second ability, shipped while the first is sent back
assert.ok(again(BEN, 'servo-robot').shipped);
const ben = w.g.loadStudent_(BEN).progress;
assert.ok(ben['servo-robot'].first_shipped_at < ben['distance-detector'].first_shipped_at && ben['servo-robot'].shipped_at > ben['distance-detector'].shipped_at);
assert.strictEqual(w.g.robotTurnedIn_(D.courses.g7.robot, ben, {}).map((x) => x.id).join(), 'move,see');
r = w.call(T, 'gradeRobotBuild', [cid, '2', 'rubric']);
assert.strictEqual(grade(1, 'u2'), 20);                                 // Ben's second: see, 100%
// an ability with two lessons counts once, with the better score
finish(ANA, 'servo-robot', 4);
w.call(T, 'gradeRobotBuild', [cid, '2', 'rubric']);
assert.strictEqual(grade(1, 'u1'), 20);
assert.strictEqual(w.g.robotTurnedIn_(D.courses.g7.robot, w.g.loadStudent_(ANA).progress, {}).length, 3);
// the Final Assembly is its own assignment
finish(ANA, 'invent-it', 3);
r = w.call(T, 'gradeRobotBuild', [cid, 'final', 'rubric']);
assert.ok(r.title === '🤖 Robot Build: Final Assembly' && r.sent === 1 && grade(3, 'u1') === 15, JSON.stringify(r));

// a lesson with its own Classroom assignment doesn't fill a slot too (no double grade)
const own = w.call(T, 'assignLessons', [cid, ['making-music'], '', '']);
w.call(T, 'postToClassroom', [cid, own.ids, 20]);
page = w.call(T, 'classroomPush', [cid]);
assert.deepStrictEqual(page.robot.own, ['Making Music']);
w.call(T, 'gradeRobotBuild', [cid, '1', 'rubric']);
assert.strictEqual(grade(0, 'u1'), 20);                                 // now her first slot is move (servo robot, 100%)
w.call(T, 'gradeRobotBuild', [cid, '2', 'rubric']);
assert.strictEqual(grade(1, 'u1'), 20);                                 // unchanged: night light isn't approved, so the old draft stays

// the student's robot card lists the assignments and what fills each
const home = pageData(w, ANA, '/').robot.work;
assert.deepStrictEqual(home.map((x) => x.label), ['Ability 1', 'Ability 2', 'Ability 3', 'Final Assembly']);
assert.ok(home[0].got && /Make it move/.test(home[0].what) && home[0].due === '2099-03-01' && home[1].got && !home[2].got && home[3].got, JSON.stringify(home));
assert.ok(pageData(w, CY, '/').robot.work.every((x) => !x.got));

// due dates change in both places; a fourth slot can be added later
r = w.call(T, 'setRobotDue', [cid, '3', '2099-03-15']);
assert.ok(!r.problem && r.robot.slots[2].due === '2099-03-15' && work()[2].dueDate.month === 3, JSON.stringify(r.robot.slots));
r = w.call(T, 'setRobotDue', [cid, '1', '']);
assert.ok(!r.problem && !work()[0].dueDate && r.robot.slots[0].due === '');
assert.throws(() => w.call(T, 'setRobotDue', [cid, '9', '2099-03-15']), /Post the robot build/);
assert.throws(() => w.call(ANA, 'setRobotDue', [cid, '1', '2099-03-15']));
r = w.call(T, 'postRobotBuild', [cid, { abilities: 4, final: true, points: 0 }]);
assert.ok(r.posted === 1 && r.robot.slots.map((s) => s.key).join() === '1,2,3,4,final' && work()[5].title === '🤖 Robot Build: Ability 4' && work()[5].topicId === topic.topicId);

// the teacher renames the unit and the prefix later: the topic and every title change in Classroom, nothing is posted again
assert.throws(() => w.call(ANA, 'renameRobotBuild', [cid, 'Mine', 'Mine']));
r = w.call(T, 'renameRobotBuild', [cid, '  Unit 4:   Robotics ', 'Robots']);
assert.ok(r.renamed === 5 && !r.errors.length && r.robot.topic_name === 'Unit 4: Robotics' && r.robot.prefix === 'Robots', JSON.stringify(r.robot));
assert.strictEqual(topic.name, 'Unit 4: Robotics');
assert.deepStrictEqual(work().filter((x) => x.topicId).map((x) => x.title), ['Robots: Ability 1', 'Robots: Ability 2', 'Robots: Ability 3', 'Robots: Final Assembly', 'Robots: Ability 4']);
assert.ok(work().length === 6 && w.state.classroom.topics.gc7.length === 1 && r.robot.slots[0].title === 'Robots: Ability 1');
assert.strictEqual(w.call(T, 'gradeRobotBuild', [cid, '1', 'rubric']).title, 'Robots: Ability 1');          // grading still finds the same assignment
r = w.call(T, 'renameRobotBuild', [cid, 'Unit 4: Robotics', 'Unit 4 -']);                                   // a prefix that ends in punctuation gets no colon
assert.ok(r.renamed === 5 && work()[0].title === 'Unit 4 - Ability 1' && topic.name === 'Unit 4: Robotics');
r = w.call(T, 'renameRobotBuild', [cid, '', '']);                                                           // no prefix; an empty unit name goes back to the usual one
assert.ok(work()[0].title === 'Ability 1' && work()[3].title === 'Final Assembly' && topic.name === '🤖 Robot Build' && r.robot.prefix === '');
r = w.call(T, 'postRobotBuild', [cid, { abilities: 5, final: true, points: 0, topic: 'Ignored', prefix: 'Ignored' }]);   // names can't change by posting more
assert.ok(r.posted === 1 && work()[6].title === 'Ability 5' && topic.name === '🤖 Robot Build');
// ...or names them when posting: the unit (topic) and the prefix
const named = world();
r = named.w.call(named.T, 'postRobotBuild', [named.cid, { abilities: 3, final: true, points: 10, topic: 'Unit 3: Build a Robot', prefix: 'Robot' }]);
assert.ok(r.posted === 4 && r.robot.topic && r.robot.topic_name === 'Unit 3: Build a Robot', JSON.stringify(r.robot));
assert.strictEqual(named.w.state.classroom.topics.gc7[0].name, 'Unit 3: Build a Robot');
assert.deepStrictEqual(named.w.state.classroom.work.gc7.map((x) => x.title), ['Robot: Ability 1', 'Robot: Ability 2', 'Robot: Ability 3', 'Robot: Final Assembly']);
assert.throws(() => world().w.call(T, 'renameRobotBuild', [cid, 'A', 'B']), /Post the robot build/);

// a script that isn't allowed topics yet: the assignments are still posted, and the teacher is told how to fix the topic
const b = world({ noTopicsScope: true });
r = b.w.call(b.T, 'postRobotBuild', [b.cid, { abilities: 2, final: true, points: 10 }]);
assert.ok(r.posted === 3 && !r.robot.topic && /appsscript\.json/.test(r.robot.topic_note) && !b.w.state.classroom.work.gc7[0].topicId, JSON.stringify(r.robot));
assert.match(r.robot.topic_note, /resetPermissions[\s\S]*Google said: Request had insufficient authentication scopes/, 'the note says how to reset, and what Google answered');
// checkInstall says which permission is the problem, in Google's words, and resetPermissions makes Google ask again
let report = b.w.call(b.T, 'checkInstall');
assert.match(report, /❌ Google Classroom topics: Google said "Request had insufficient authentication scopes\."[^\n]*resetPermissions/);
assert.match(report, /✅ Permissions: everything in appsscript\.json is allowed/);
assert.match(b.w.call(b.T, 'resetPermissions'), /checkInstall/);
assert.strictEqual(b.w.state.stats.authResets, 1);
assert.match(world().w.call(T, 'checkInstall'), /✅ Google Classroom topics \(the robot build's unit\): allowed/);
// a permission whose box was never ticked: checkInstall names it
const part = world({ grantedScopes: ['https://www.googleapis.com/auth/drive', 'https://www.googleapis.com/auth/classroom.coursework.students'] });
report = part.w.call(part.T, 'checkInstall');
assert.match(report, /❌ Permissions: Google has not been told to allow [^\n]*classroom\.topics[^\n]*resetPermissions/);
assert.ok(!/Permissions:/.test(world({ oldAuthInfo: true }).w.call(T, 'checkInstall')), 'no line when Google cannot say what is allowed');
// ...allowed later: "try the topic again" moves the posted assignments under the topic without posting anything new
b.w.state.classroom.topics = { gc7: [{ courseId: 'gc7', topicId: 'old1', name: '🤖 Robot Build' }] };    // and a topic of that name is found, not doubled
const c = b.w.g.Classroom.Courses.Topics, create = c.create, list = c.list;
c.create = (body, courseId) => { if (b.w.state.classroom.topics[courseId].some((t) => t.name === body.name)) throw new Error('Requested entity already exists'); return create(body, courseId); };
c.list = (courseId) => ({ topic: b.w.state.classroom.topics[courseId] });
r = b.w.call(b.T, 'postRobotBuild', [b.cid, { abilities: 2, final: true, points: 10 }]);
assert.ok(r.posted === 0 && r.robot.topic && !r.robot.topic_note && !r.errors.length, JSON.stringify(r));
assert.ok(b.w.state.classroom.work.gc7.every((x) => x.topicId === 'old1') && b.w.state.classroom.topics.gc7.length === 1);

console.log('robot classroom checks passed');
