// 🤖 The robot course (apps_script/server/32_robot.js, course/rules.py ROBOT): four basics in order, then the robot
// build in four stages: team, challenge, lessons (the student chooses them, each adds an ability), design and build.
// The final assembly opens with Move plus two more abilities. Called by tests/test_apps_script_app.py.
const assert = require('assert');
const { makeWorld } = require('./fake_google');
const dist = process.argv[2];
const w = makeWorld(dist);
const D = w.g.DATA, T = w.owner, SAM = 'sam@students.school.org', AVA = 'ava@students.school.org', SIX = 'six@students.school.org';
const pageData = (who, p) => {
  const html = w.page(who, p).getContent();
  const setup = Buffer.from(/<div id="ml-code" hidden>([^<]*)<\/div>/.exec(html)[1].split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  return JSON.parse(setup.slice('window.ML='.length, setup.lastIndexOf(';'))).data;
};
let n = 0;
/** Do a whole lesson and ship it; with approve, the teacher approves it too. */
function finish(who, lid, approve) {
  const L = D.lessons[lid], api = (action, body) => w.call(who, 'api', [`/api/lessons/${lid}/${action}`, JSON.stringify(body || {})]).body;
  api('mission', { talk: 'We talked it over and agreed.' });
  L.build.forEach((st, i) => api('step', { i, tests: st.test.map((_, k) => k), answer: st.ask ? 'my answer' : '', fields: st.fields.map(() => '7') }));
  assert.ok(api('quiz', { answers: L.quiz.map((q) => q.answer) }).quiz.passed, lid);
  const r = api('ship', { share: 'https://makecode.microbit.org/_Robot' + String(1000 + n++), ext: L.ship.extensions.length ? [0] : [], reflect: L.ship.reflect.map(() => 'What I learned.'), submit: true });
  assert.ok(r.shipped, lid + ': ' + JSON.stringify(r.missing));
  if (approve === false) return;
  const scores = {};
  w.g.rubric_(L).forEach((row) => { scores[row.id] = 3; });
  w.call(T, 'gradeWork', [who, lid, { status: 'approved', scores, feedback: 'Nice' }]);
}
const R = D.courses.g7.robot;
assert.ok(R && R.basics.length === 4 && R.final.lesson === 'invent-it' && R.final.more === 2 && R.final.needs.join() === 'move');
assert.strictEqual(D.courses.g6.robot, null);
const used = R.abilities.flatMap((a) => a.lessons);
assert.strictEqual(new Set(used.concat(R.basics, [R.final.lesson])).size, D.courses.g7.plan.length, 'every lesson is a basic, an ability or the final');

w.call(T, 'setup');
const cls = w.call(T, 'createClass', ['Period 3', 'g7']), cls6 = w.call(T, 'createClass', ['Period 1', 'g6']);
w.call(SAM, 'joinClass', [cls.code, 'Sam K.']);
w.call(AVA, 'joinClass', [cls.code, 'Ava R.']);
w.call(SIX, 'joinClass', [cls6.code, 'Six G.']);

// before the basics are done: the basics go in order, and every ability is locked with the reason
let home = pageData(SAM, '/');

// 🛠️ the robot's body: a page for the robot course only, with the starter picture, every mount and the CAD Studio link
{
  const B = D.robot_body, page = (who, p) => { const html = w.page(who, p).getContent(); const s = Buffer.from(/<div id="ml-code" hidden>([^<]*)<\/div>/.exec(html)[1].split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'); return JSON.parse(s.slice('window.ML='.length, s.lastIndexOf(';'))); };
  assert.ok(B && B.course === 'g7' && B.mounts.length >= 6);
  assert.match(B.cad, /^https:\/\/script\.google\.com\/.+\/exec\?example=microbit-robot$/);
  // the pictures are kept in Assets.gs (PICTURES), so Data.gs stays small enough to paste; the page gets them put back
  assert.match(B.picture, /^pic:robot_body\./);
  assert.match(w.g.PICTURES[B.picture.slice(4)], /^data:image\/webp;base64,/);
  const shown = page(SAM, '/robot-body').data.body;
  assert.match(shown.picture, /^data:image\/webp;base64,/);
  assert.match(page(T, '/robot-body').data.body.picture, /^data:image\/webp;base64,/);
  shown.mounts.forEach((m) => { assert.match(m.picture, /^data:image\/webp;base64,/); assert.ok(m.name && m.holds && m.how && /^\d+ × \d+$/.test(m.size), m.id); });
  assert.strictEqual(home.robot.body, true, 'the robot card links to the body page');
  let pg = page(SAM, '/robot-body');
  assert.strictEqual(pg.page, 'robot-body');
  assert.strictEqual(pg.data.body.mounts.length, B.mounts.length);
  assert.strictEqual(page(SIX, '/robot-body').page, 'error', 'no body page in a course without a robot');
  assert.strictEqual(pageData(SIX, '/').robot, null);
  assert.strictEqual(page(T, '/robot-body').page, 'robot-body', 'the teacher can open it too');
  ['servo-robot', 'dc-robot', 'invent-it'].forEach((id) => assert.ok(D.lessons[id].mission.you_need.some((x) => x.indexOf('href="/robot-body"') >= 0), id + ' points to the body page'));
}
assert.ok(home.robot && !home.robot.basics_done && home.robot.basics_left === 4 && home.next_up.lesson.id === 'name-badge');
assert.strictEqual(home.robot.stage, 0, 'the robot build is closed until the basics are done');
assert.throws(() => w.call(SAM, 'robotTeam', ['solo']), /Finish the basics first/);
assert.throws(() => w.call(SAM, 'pickRobotChallenge', ['own']), /Finish the basics first/);
assert.throws(() => w.call(SAM, 'planRobot', [['servo-robot']]), /Finish the basics first/);
let map = pageData(SAM, '/map').map;
const node = (id) => map.nodes.find((x) => x.id === id);
assert.ok(node('name-badge').state === 'open' && node('blink-an-led').state === 'locked' && !node('blink-an-led').lock_note);
assert.ok(node('servo-robot').state === 'locked' && /Finish the basics first: Name Badge/.test(node('servo-robot').lock_note), node('servo-robot').lock_note);
assert.ok(node('servo-robot').ability.id === 'move' && node('invent-it').final && !node('name-badge').ability);
assert.strictEqual(pageData(SAM, '/lessons/night-light').ability.name, 'See in the dark');
assert.strictEqual(pageData(SAM, '/lessons/name-badge').ability, null);
R.basics.slice(0, 3).forEach((id) => finish(SAM, id));
assert.strictEqual(pageData(SAM, '/').next_up.lesson.id, 'reaction-game');

// the basics are done: nothing is "next" any more, the student chooses
finish(SAM, 'reaction-game');
home = pageData(SAM, '/');
assert.ok(home.robot.basics_done && home.next_up === null, JSON.stringify(home.next_up));
const ab = (id) => home.robot.abilities.find((a) => a.id === id);
assert.ok(ab('move').open && ab('move').required && ab('see').open && ab('night').open && !ab('move').earned);
assert.ok(!ab('avoid').open && /needs this first: Make it move and Make it see/.test(ab('avoid').note), ab('avoid').note);
assert.ok(!home.robot.final.open && /Still needed: Make it move and 2 more abilities/.test(home.robot.final.note), home.robot.final.note);
map = pageData(SAM, '/map').map;
assert.ok(node('servo-robot').state === 'open' && node('making-music').state === 'open' && node('robot-eyes').state === 'locked' && node('invent-it').state === 'locked');
assert.strictEqual(map.current, null, 'no lesson is marked as the next one');
assert.match(node('invent-it').lock_note, /2 more abilities/);

// 🤖 the robot build, stage by stage. Stage 1: the team (here: on their own)
assert.ok(home.robot.stage === 1 && !home.robot.team.set && home.robot.challenge === '' && !home.robot.plan.set);
{
  const robot = () => pageData(SAM, '/robot').robot;
  assert.deepStrictEqual(robot().team.classmates.map((m) => m.name), ['Ava R.'], 'the page lists the classmates to team up with');
  assert.strictEqual(pageData(SAM, '/').robot.team.classmates, undefined, 'the home page does not need them');
  assert.throws(() => w.call(SAM, 'robotTeam', ['add', 'nobody@students.school.org']), /someone in your class/);
  assert.throws(() => w.call(SAM, 'robotTeam', ['dance']), /Reload the page/);
  let r = w.call(SAM, 'robotTeam', ['solo']).robot;
  assert.ok(r.stage === 2 && r.team.set && r.team.solo && !r.team.mates.length);
  // stage 2: any challenge can be picked now. It comes before the lessons and guides them
  const ch = (id) => r.challenges.find((c) => c.id === id);
  assert.strictEqual(r.challenges.length, R.challenges.length);
  assert.ok(ch('night-guard').needs === 'Make it see or See in the dark' && ch('own').needs === '' && !ch('night-guard').uses.find((u) => u.id === 'see').has);
  assert.throws(() => w.call(SAM, 'planRobot', [['servo-robot', 'night-light', 'making-music']]), /Pick your challenge first/);
  assert.throws(() => w.call(SAM, 'pickRobotChallenge', ['no-such']), /isn't on the list/);
  // every challenge has a brief: a story, a course map, the steps and three checks for a pass
  r.challenges.forEach((c) => assert.ok(c.story && c.course.caption && c.course.items.length >= 3 && c.steps.length >= 3 && c.pass_when.length === 3 && c.setup.length, c.id));
  // the environment robot is picked with the sensor it will use
  assert.deepStrictEqual(ch('plant-helper').options.map((o) => o.id), ['soil', 'water', 'steam', 'heat', 'thermistor', 'magnet']);
  assert.ok(ch('plant-helper').options[0].lesson === 'Plant Doctor' && ch('plant-helper').options[5].lesson === 'Pick a Sensor' && ch('plant-helper').options[5].part === 'Your own sensor');
  assert.throws(() => w.call(SAM, 'pickRobotChallenge', ['plant-helper']), /Choose your sensor first/);
  assert.throws(() => w.call(SAM, 'pickRobotChallenge', ['plant-helper', 'laser']), /Choose your sensor first/);
  r = w.call(SAM, 'pickRobotChallenge', ['plant-helper', 'magnet']);
  assert.ok(r.robot.option === 'magnet' && r.robot.challenges.find((c) => c.id === 'plant-helper').needs === 'Your own sensor');
  assert.throws(() => w.call(SAM, 'planRobot', [['servo-robot', 'environment-sensor', 'making-music']]), /Your challenge, Environment robot, needs Your own sensor\. Choose it too\./);
  r = w.call(SAM, 'pickRobotChallenge', ['plant-helper', 'soil']);
  assert.ok(r.challenge === 'plant-helper' && r.robot.option === 'soil' && r.robot.stage === 3 && !r.robot.plan.set);
  assert.ok(w.g.loadStudent_(SAM).robot_challenge.id === 'plant-helper' && w.g.loadStudent_(SAM).robot_challenge.option === 'soil');
  assert.strictEqual(w.call(T, 'studentDetail', [cls.id, SAM]).student.challenge.name, 'Environment robot');
  assert.strictEqual(w.call(T, 'studentDetail', [cls.id, SAM]).student.challenge.option, 'Soil humidity sensor');
  assert.strictEqual(w.call(SAM, 'pickRobotChallenge', ['']).robot.stage, 2, 'taking the pick back');
  assert.strictEqual(w.call(T, 'studentDetail', [cls.id, SAM]).student.challenge, null);
  w.call(SAM, 'pickRobotChallenge', ['plant-helper', 'soil']);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(w.call(T, 'pickRobotChallenge', ['own']))), { ok: true, teacher: true }, 'the teacher\'s student view saves nothing');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(w.call(T, 'planRobot', [[]]))), { ok: true, teacher: true });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(w.call(T, 'robotTeam', ['solo']))), { ok: true, teacher: true });
  // stage 3: the plan. It needs Move, two more parts, a part the challenge can't do without, and what each part needs first
  r = robot();
  assert.ok(r.abilities.find((a) => a.id === 'environment').fit === 'core' && r.abilities.find((a) => a.id === 'custom').fit === '' && r.abilities.find((a) => a.id === 'voice').fit === 'also' && r.abilities.find((a) => a.id === 'night').fit === '');
  assert.throws(() => w.call(SAM, 'planRobot', [[]]), /Every robot needs Make it move\. Choose Servo Motors or DC Motors\./);
  assert.throws(() => w.call(SAM, 'planRobot', [['servo-robot', 'night-light']]), /Choose 1 more part\./);
  assert.throws(() => w.call(SAM, 'planRobot', [['servo-robot', 'night-light', 'making-music']]), /Your challenge, Environment robot, needs Sense the environment\. Choose it too\./);
  assert.throws(() => w.call(SAM, 'planRobot', [['servo-robot', 'environment-sensor', 'robot-eyes']]), /Dodge obstacles needs Make it see first\. Choose that too\./);
  assert.throws(() => w.call(SAM, 'planRobot', [['servo-robot', 'no-such-lesson', 'name-badge']]), /Choose 2 more parts\./, 'only robot lessons count');
  w.call(SAM, 'pickRobotChallenge', ['night-guard']);
  r = w.call(SAM, 'planRobot', [['servo-robot', 'distance-detector', 'night-light']]).robot;
  assert.ok(r.stage === 3 && r.plan.set && r.plan.left === 3 && r.plan.lessons.join() === 'servo-robot,distance-detector,night-light', JSON.stringify(r.plan));
  assert.ok(r.abilities.find((a) => a.id === 'move').planned && r.abilities.find((a) => a.id === 'move').lessons[0].planned && !r.abilities.find((a) => a.id === 'move').lessons[1].planned);
  const det = w.call(T, 'studentDetail', [cls.id, SAM]).student;
  assert.ok(det.team === null && det.robot_plan.length === 3 && /Servo Motors/.test(det.robot_plan[0]), JSON.stringify(det.robot_plan));
  // a new challenge that the plan can't do: the plan has to be fixed before it counts again
  r = w.call(SAM, 'pickRobotChallenge', ['plant-helper', 'soil']).robot;
  assert.ok(!r.plan.set && /needs Sense the environment/.test(r.plan.problem) && r.stage === 3);
  r = w.call(SAM, 'pickRobotChallenge', ['night-guard']).robot;
  assert.ok(r.plan.set && r.plan.problem === '');
}

// one lesson earns its ability; the other Move lesson would have too
finish(SAM, 'servo-robot');
home = pageData(SAM, '/');
assert.ok(ab('move').earned && ab('move').lessons[0].done && home.robot.count === 1);
assert.ok(home.robot.stage === 3 && home.robot.plan.left === 2);
assert.ok(w.g.loadStudent_(SAM).badges['robot-builder']);
assert.match(home.robot.final.note, /Still needed: 2 more abilities/);
// a project that is shipped and waiting for review counts for what opens next (nobody waits on the teacher)
finish(SAM, 'distance-detector', false);
home = pageData(SAM, '/');
assert.ok(!ab('see').earned && ab('see').waiting && ab('avoid').open, JSON.stringify(ab('see')));
assert.match(home.robot.final.note, /Still needed: 1 more ability/);
assert.ok(home.robot.stage === 3 && home.robot.plan.left === 1);
// a lesson that is turned in stays in the plan, ticked or not; an extra lesson keeps step 4 closed until it is done too
assert.strictEqual(w.call(SAM, 'planRobot', [['night-light', 'making-music']]).robot.plan.lessons.join(), 'servo-robot,distance-detector,night-light,making-music');
finish(SAM, 'night-light');
home = pageData(SAM, '/');
assert.ok(home.robot.final.open && !home.robot.final.done && home.robot.final.note === '');
assert.ok(home.robot.stage === 3 && home.robot.plan.left === 1, 'Give it a voice is still in the plan');
assert.strictEqual(w.call(SAM, 'planRobot', [['night-light']]).robot.stage, 4, 'every lesson in the plan is turned in: design and build');
home = pageData(SAM, '/');
assert.ok(home.robot.parts.have === 3 && home.robot.parts.need === 3 && home.robot.challenge === 'night-guard');
map = pageData(SAM, '/map').map;
assert.strictEqual(node('invent-it').state, 'open');
w.call(SAM, 'pickRobotChallenge', ['own']);
// every challenge can be done by some robot: each lists at least as many abilities as the final lesson asks for
R.challenges.forEach((c) => assert.ok(!(c.core.length + c.also.length) || c.core.length + c.also.length >= R.final.more, c.id));

// the final assembly finishes the course: Graduate, without doing every lesson
assert.ok(!w.g.loadStudent_(SAM).badges.graduate);
finish(SAM, 'invent-it');
assert.ok(w.g.loadStudent_(SAM).badges.graduate, 'graduate comes from the final assembly');
assert.ok(pageData(SAM, '/').robot.final.done);
assert.throws(() => w.call(SAM, 'pickRobotChallenge', ['night-guard']), /already assembled/);
assert.strictEqual(pageData(SAM, '/').robot.challenge, 'own');

// a lesson the teacher assigned is open even when the plan says locked; so is one already started
w.call(T, 'assignLessons', [cls.id, ['heartbeat-monitor'], '', '']);
map = pageData(AVA, '/map').map;
assert.strictEqual(node('heartbeat-monitor').state, 'open');
assert.strictEqual(node('night-light').state, 'locked');
// the DC motor lesson is the other way to earn Move
if (D.lessons['dc-robot']) {
  R.basics.forEach((id) => finish(AVA, id));
  finish(AVA, 'dc-robot');
  home = pageData(AVA, '/');
  assert.ok(ab('move').earned && ab('move').lessons.length === 2 && w.g.loadStudent_(AVA).badges['robot-builder']);
}

// the teacher opens the robot build for a class that already covered the basics another way: no basics needed
const OPEN = 'kai@students.school.org', cls2 = w.call(T, 'createClass', ['Period 5', 'g7']);
w.call(OPEN, 'joinClass', [cls2.code, 'Kai M.']);
assert.ok(!pageData(OPEN, '/').robot.basics_done && pageData(OPEN, '/').next_up.lesson.id === 'name-badge');
assert.throws(() => w.call(OPEN, 'setRobotOpen', [cls2.id, true]));                               // students can't
assert.throws(() => w.call(T, 'setRobotOpen', [cls6.id, true]), /no robot build/);
assert.ok(w.call(T, 'setRobotOpen', [cls2.id, true]).robot_open && w.call(T, 'gradebook', [cls2.id]).cls.robot_open && w.call(T, 'gradebook', [cls2.id]).robot_course);
home = pageData(OPEN, '/');
assert.ok(home.robot.basics_done && home.robot.basics_skipped && home.next_up === null && ab('move').open && ab('night').open);
map = pageData(OPEN, '/map').map;
assert.ok(node('servo-robot').state === 'open' && node('making-music').state === 'open' && node('invent-it').state === 'locked');
finish(OPEN, 'dodge-the-drop'); finish(OPEN, 'night-light'); finish(OPEN, 'servo-robot');
assert.ok(pageData(OPEN, '/').robot.final.open, 'Move + 2 abilities opens the final assembly, with no basics done');
assert.ok(!pageData(AVA, '/').robot.basics_skipped, 'other classes keep their basics');
assert.ok(!w.call(T, 'setRobotOpen', [cls2.id, false]).robot_open);
assert.ok(!pageData(OPEN, '/').robot.basics_done);

// 📺 the class display's robot lab: which parts the class has built, and which part each student is at
w.advance(120000);
let scr = w.call(T, 'screenData', [cls.id]);
assert.ok(scr.lab && scr.lab.abilities.length === R.abilities.length && scr.lab.total === 2, JSON.stringify(scr.lab));
const part = (id) => scr.lab.abilities.find((a) => a.id === id);
assert.ok(part('move').built >= 1 && part('night').built === 1 && part('remote').built === 0 && scr.lab.final.done === 1);
assert.strictEqual(scr.students.find((x) => x.name.startsWith('Sam')).zone, 'done');
assert.strictEqual(scr.settings.view, 'track', 'the race stays the default until the robot build is opened or the lab is picked');
assert.strictEqual(w.call(T, 'screenSave', [cls.id, { view: 'lab' }]).settings.view, 'lab');
w.call(T, 'setRobotOpen', [cls2.id, true]);
w.call(OPEN, 'api', ['/api/lessons/heartbeat-monitor/mission', JSON.stringify({ talk: 'We talked about heartbeats.' })]);
w.advance(120000);
scr = w.call(T, 'screenData', [cls2.id]);
assert.ok(scr.settings.view === 'lab' && scr.students[0].zone === 'medic', JSON.stringify([scr.settings.view, scr.students[0].zone]));
assert.strictEqual(w.call(T, 'screenData', [cls6.id]).lab, null);

// the teacher sees each student's abilities; the 6th grade course works as before
w.advance(120000);
const gb = w.call(T, 'gradebook', [cls.id]);
const row = gb.students.find((s) => s.email === SAM);
assert.ok(row.robot.map((a) => a.icon).join('').includes('🦿') && row.robot.length >= 2, JSON.stringify(row.robot));
assert.strictEqual(w.call(T, 'gradebook', [cls6.id]).students[0].robot, null);
const six = pageData(SIX, '/');
assert.ok(six.robot === null && six.next_up.lesson.id === 'hello-microbit');
assert.strictEqual(pageData(SIX, '/map').map.robot, null);
const cat = pageData(SAM, '/lessons');
assert.strictEqual(cat.course.find((c) => c.id === 'making-music').ability.name, 'Give it a voice');

// The motor lessons build a simple starter robot: the teacher's plate with a motor mount on each end (two photos), plus
// the board mount and the battery mount. Teams design their own body in Final Assembly.
const sv = pageData(T, '/lessons/servo-robot');
assert.strictEqual(sv.lesson.build[1].breadboard.board, 'driver');
assert.ok(sv.lesson.build[1].breadboard.steps[0].add.some((x) => x.to === 'kb.S2') && !JSON.stringify(sv.lesson.build).includes('mb.P1'));
assert.deepStrictEqual(Object.keys(sv.mounts), ['board-mount', 'battery-mount'], 'the starter robot carries its board and batteries');
for (const id of ['servo-robot', 'dc-robot']) assert.deepStrictEqual(pageData(T, '/lessons/' + id).lesson.build.find((s) => s.title === 'Build your starter robot').video.map((v) => v.src), ['https://drive.google.com/file/d/1aYaYkEtRrdjblf7bukowIUL7Q3_O0Cqe/preview'], id + ': the starter robot video');
// adding the servo extension is shown with three MakeCode screenshots, wherever students start a new servo project
const EXT = ['makecode-extensions', 'makecode-servo-search', 'makecode-servo-added'];
for (const [id, title] of [['servo-robot', 'Spin one wheel'], ['invent-it', 'Stage 1: make it move']]) {
  const d = pageData(T, '/lessons/' + id), s = d.lesson.build.find((x) => x.title === title);
  assert.ok(s && s.picture, id + ': ' + title); assert.deepStrictEqual(s.picture.show, EXT, id);
  for (const k of EXT) assert.ok(d.photos[k].picture.startsWith('data:image/webp') && d.photos[k].alt, id + ' ' + k);
}
const chassis = sv.lesson.build[2];
assert.deepStrictEqual(chassis.picture.show, ['chassis-pins', 'chassis-servos']);
assert.strictEqual(chassis.picture.type, 'photo');
for (const id of chassis.picture.show) assert.ok(sv.photos[id].picture.startsWith('data:image/webp') && sv.photos[id].title && sv.photos[id].alt, id);
assert.ok(!/\b(book|tape)\b/i.test(JSON.stringify(chassis)) && /pin remover/.test(JSON.stringify(chassis)), 'a chassis, not a book and tape');
assert.ok(sv.lesson.mission.you_need.some((x) => /4x12 plate, 2x1 pins and a pin remover/.test(JSON.stringify(x))));
assert.strictEqual(sv.lesson.build[2].title, 'Build your starter robot');
const dcp = pageData(T, '/lessons/dc-robot');
assert.strictEqual(dcp.lesson.build[2].breadboard.board, 'driver');
assert.deepStrictEqual(Object.keys(dcp.mounts), ['gear-mount', 'board-mount', 'battery-mount'], 'DC Motors shows the mounts its starter robot uses');
assert.strictEqual(dcp.lesson.build[3].title, 'Build your starter robot');
assert.deepStrictEqual(dcp.lesson.build[3].picture.mounts, ['gear-mount', 'board-mount', 'battery-mount']);
assert.ok(dcp.photos['chassis-pins'] && !/\b(book|tape)\b/i.test(JSON.stringify(dcp.lesson.build[3])));
assert.deepStrictEqual(Object.keys(pageData(T, '/lessons/robot-eyes').photos), [], 'only the chassis steps bring photos');
assert.ok(!/mount/i.test(JSON.stringify(pageData(T, '/lessons/robot-eyes').lesson.build.map((b) => b.title))), 'the eyes are mounted in Final Assembly');
const fa = pageData(T, '/lessons/invent-it');
assert.deepStrictEqual(Object.keys(fa.mounts).sort(), ['battery-mount', 'board-mount', 'breadboard-mount', 'eyes-mount', 'gear-mount', 'servo-mount']);
assert.ok(fa.mounts['servo-mount'].picture.startsWith('data:image/webp') && fa.mounts['servo-mount'].how);
assert.deepStrictEqual(fa.lesson.build.filter((b) => /Build the body/.test(b.part)).map((b) => b.title),
  ['Make your design choices', 'Pin on the motor mounts', 'Mount the board and the battery', 'Give every part a place', 'Test the body', 'First drive: tune it on the floor']);
assert.deepStrictEqual(fa.lesson.build[6].picture.show, ['servo-mount', 'gear-mount']);
assert.deepStrictEqual(Object.keys(pageData(T, '/lessons/name-badge').mounts), []);

// Those lessons changed twice: steps were added, then the body steps moved to Final Assembly. Answers saved before
// follow their steps, a finished build stays finished, and the answers of a step that was taken out are kept aside.
const SV = D.lessons['servo-robot'];
assert.strictEqual(JSON.stringify(SV.layout), JSON.stringify({ v: 3, moves: [[4, 5, 6, 7, 8, 9, 10, 11, 12, 13], [-1, -1, -1, -1, 0, 1, 3, 4, 5, 6, -1, -1, 7, 8]] }));
const mid = { steps: { 0: { done: true, answer: 'a0' }, 1: { done: true, fields: ['P1', 'P2'] }, 2: { done: false, answer: 'half' } }, step_at: 2 };
w.g.fixLayout_(SV, mid);
assert.ok(mid.layout === 3 && mid.steps[0].answer === 'a0' && mid.steps[1].fields[0] === 'P1' && mid.steps[3].answer === 'half' && !mid.steps[2] && mid.step_at === 3, JSON.stringify(mid));
assert.strictEqual(w.g.stepsDone_(SV, mid), 2);
const old = { steps: {}, step_at: 9 };
for (let i = 0; i < 10; i++) old.steps[i] = { done: true, answer: 'x' + i };
w.g.fixLayout_(SV, old);
assert.ok(w.g.stepsDone_(SV, old) === SV.build.length && old.steps[2].carried && old.steps[8].answer === 'x9' && old.step_at === 8, JSON.stringify(old));
assert.strictEqual(old.steps_removed['2:10'].answer, 'x6', 'the turn-timing answer is kept, not deleted');
const once = JSON.stringify(old);
w.g.fixLayout_(SV, old);
assert.strictEqual(JSON.stringify(old), once);                                   // nothing moves twice
// a student who had built the body and was timing a turn: the body answers are kept aside, and they land on the square
const built = { layout: 2, steps: { 0: { done: true, fields: ['front'] }, 1: { done: true }, 2: { done: true }, 3: { done: true }, 4: { done: true, answer: 'three wires' } }, step_at: 10 };
w.g.fixLayout_(SV, built);
assert.ok(built.layout === 3 && built.steps[0].answer === 'three wires' && built.steps_removed['2:0'].fields[0] === 'front' && built.step_at === 7 && w.g.stepsDone_(SV, built) === 1, JSON.stringify(built));
assert.ok(w.g.newProgress_(SV).layout === 3 && w.g.newProgress_(D.lessons['name-badge']).layout === undefined);
const FA = D.lessons['invent-it'], plan = { layout: 2, steps: {}, step_at: 6 };           // was on "Stage 1: make it move"
for (let i = 0; i < 6; i++) plan.steps[i] = { done: true, answer: 'p' + i };
w.g.fixLayout_(FA, plan);
assert.ok(plan.layout === 3 && plan.steps[8].answer === 'p5' && !plan.steps[5] && plan.step_at === 11 && FA.build[11].title === 'Stage 1: make it move' && w.g.stepsDone_(FA, plan) === 6, JSON.stringify(plan));
const before = w.g.loadStudent_(SIX);                                            // through storage: a record saved before the change
before.progress['dc-robot'] = { steps: { 0: { done: true, answer: 'spins' } }, step_at: 0, started_at: 'then', updated_at: 'then' };
w.g.saveStudent_(before);
const after = w.g.loadStudent_(SIX).progress['dc-robot'];
assert.ok(after.layout === 3 && after.steps[0].answer === 'spins' && !after.steps[3] && after.step_at === 0, JSON.stringify(after));
const fresh = w.g.loadStudentFresh_(SIX).progress['dc-robot'];
assert.ok(fresh.layout === 3 && fresh.steps[0].answer === 'spins');

console.log('robot course checks passed');
