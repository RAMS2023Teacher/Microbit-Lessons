// 🏷️ Robot and team names, the team leaderboard on the class display, a challenge that needs a part (the rescue bot's
// radio), and switching challenges (apps_script/server/32_robot.js, 45_teacher.js). Called by tests/test_apps_script_app.py.
const assert = require('assert');
const { makeWorld } = require('./fake_google');
const w = makeWorld(process.argv[2]);
const D = w.g.DATA, T = w.owner;
const S = (n) => n + '@students.school.org', SAM = S('sam'), AVA = S('ava'), BEN = S('ben'), CAT = S('cat'), DOT = S('dot');
const rec = (who) => w.g.loadStudent_(who);
let n = 0;
// do a whole lesson and turn it in; approve: the teacher approves it too
const finish = (who, lid, approve) => {
  const L = D.lessons[lid], api = (action, body) => w.call(who, 'api', [`/api/lessons/${lid}/${action}`, JSON.stringify(body || {})]).body;
  api('mission', { talk: 'We talked it over and agreed.' });
  L.build.forEach((st, i) => api('step', { i, tests: st.test.map((_, k) => k), answer: st.ask ? 'my answer' : '', fields: st.fields.map(() => '7') }));
  api('quiz', { answers: L.quiz.map((q) => q.answer) });
  const r = api('ship', { share: 'https://makecode.microbit.org/_Name' + (1000 + n++), ext: L.ship.extensions.length ? [0] : [], reflect: L.ship.reflect.map(() => 'What I learned.'), partner_none: true, submit: true });
  assert.ok(r.shipped, lid + ' ' + JSON.stringify(r).slice(0, 200));
  if (approve === false) return;
  const scores = {};
  w.call(T, 'reviewWork', [who, lid]).rubric.forEach((row) => { scores[row.id] = 3; });
  w.call(T, 'gradeWork', [who, lid, { status: 'approved', scores, feedback: 'Nice' }]);
};

w.call(T, 'setup');
const cls = w.call(T, 'createClass', ['Period 4', 'g7']);
[[SAM, 'Sam K.'], [AVA, 'Ava R.'], [BEN, 'Ben T.'], [CAT, 'Cat L.'], [DOT, 'Dot P.']].forEach((s) => w.call(s[0], 'joinClass', [cls.code, s[1]]));
w.call(T, 'setRobotOpen', [cls.id, true]);

// ---- names: only once there is a team; cleaned; shared with the team
assert.throws(() => w.call(SAM, 'nameRobot', ['Sparky', 'The Bolts']), /Choose your team first/);
w.call(SAM, 'robotTeam', ['add', AVA]);
let r = w.call(SAM, 'nameRobot', ['  Sparky <b>9000</b>  ', 'The   Bolts!']).robot;
assert.deepStrictEqual(JSON.parse(JSON.stringify(r.names)), { robot: 'Sparky b 9000 b', team: 'The Bolts!' }, 'tags and extra spaces are taken out');
assert.strictEqual(rec(AVA).robot_names.team, 'The Bolts!', 'the teammate has the same names');
assert.strictEqual(w.call(AVA, 'nameRobot', ['Sparky', 'The Bolts']).robot.names.robot, 'Sparky');
assert.strictEqual(rec(SAM).robot_names.robot, 'Sparky', 'either teammate can change them');
assert.strictEqual(w.call(SAM, 'nameRobot', ['x'.repeat(60), '']).robot.names.robot.length, 24, 'at most 24 characters');
// names go on the class display, so rude ones are refused; ordinary words that only contain one are fine
['Sh1t Bot', 'the A55 team', 'F.u.c.k', 'sexy bot'].forEach((bad) => assert.throws(() => w.call(SAM, 'nameRobot', [bad, '']), /different name/, bad));
['Class Act', 'Hello Bot', 'Bass Drop', 'Scrap Heap', 'Killer Bees', 'Essex'].forEach((ok) => assert.strictEqual(w.call(SAM, 'nameRobot', [ok, 'The Bolts']).robot.names.robot, ok, ok));
w.call(SAM, 'nameRobot', ['Sparky', 'The Bolts']);
// a teacher's preview saves nothing
assert.ok(w.call(T, 'nameRobot', ['A', 'B']).teacher);

// ---- the rescue bot has to signal another robot: its plan needs the radio lesson as well as a sensor
r = w.call(SAM, 'pickRobotChallenge', ['rescue-bot', '']).robot;
const rescue = r.challenges.find((c) => c.id === 'rescue-bot');
assert.match(rescue.needs, /Sense people \(medical robot\) or Make it see, and Remote control/);
assert.match(rescue.steps.join(' '), /radio signal back to the base robot/);
assert.match(rescue.pass_when.join(' '), /base robot gets the radio signal/);
assert.strictEqual(r.abilities.find((a) => a.id === 'remote').fit, 'must');
assert.throws(() => w.call(SAM, 'planRobot', [['servo-robot', 'heartbeat-monitor', 'making-music']]), /Rescue bot, also needs Remote control/);
r = w.call(SAM, 'planRobot', [['servo-robot', 'heartbeat-monitor', 'radio-messenger']]).robot;
assert.ok(r.plan.set && r.stage === 3);
// the two motor lessons come with a comparison, one entry for each
const move = r.abilities.find((a) => a.id === 'move');
assert.deepStrictEqual(move.choose.options.map((o) => o.lesson), ['servo-robot', 'dc-robot']);
assert.ok(move.choose.options.every((o) => o.points.length >= 3 && o.best));

// ---- switching the challenge: allowed until the robot is assembled; a plan the new one can't use goes back to choosing
r = w.call(SAM, 'pickRobotChallenge', ['robot-pet', '']).robot;
assert.ok(r.challenge === 'robot-pet' && r.plan.set, 'the radio fits the pet too, so the plan stands');
assert.strictEqual(rec(AVA).robot_challenge.id, 'robot-pet', 'the team switches together');
r = w.call(SAM, 'pickRobotChallenge', ['delivery-bot', '']).robot;
assert.ok(!r.plan.set && /needs Make it see/.test(r.plan.problem) && r.stage === 3);
r = w.call(SAM, 'pickRobotChallenge', ['rescue-bot', '']).robot;
assert.ok(r.plan.set);

// ---- the leaderboard: teams by points from the robot build
w.call(BEN, 'robotTeam', ['solo']);
w.call(BEN, 'nameRobot', ['Rusty', '']);
w.call(CAT, 'robotTeam', ['solo']);                 // no names yet
finish(SAM, 'servo-robot');                         // approved: 100 for the team (Ava has it too)
finish(SAM, 'radio-messenger', false);              // waiting: 50
finish(BEN, 'servo-robot', false);                  // waiting: 50
w.advance(61000);
const board = w.call(T, 'screenData', [cls.id]).teams;
const row = (name) => board.rows.find((x) => (x.team || x.people.join(' & ')) === name);
assert.deepStrictEqual(board.rows.map((x) => [x.place, x.team || x.people.join(' & '), x.points]), [[1, 'The Bolts', 150], [2, 'Ben', 50], [3, 'Cat', 0]]);
assert.deepStrictEqual(JSON.parse(JSON.stringify(row('The Bolts'))), { team: 'The Bolts', robot: 'Sparky', people: ['Ava', 'Sam'], avatars: row('The Bolts').avatars,
  challenge: { icon: '🚑', name: 'Rescue bot' }, parts: ['🦿'], pending: 1, done: false, final_waiting: false, points: 150, place: 1 });
assert.strictEqual(row('Ben').robot, 'Rusty');
assert.strictEqual(board.no_team, 1, 'Dot has no team yet');
assert.deepStrictEqual(JSON.parse(JSON.stringify(board.points)), { part: 100, part_waiting: 50, final: 300, final_waiting: 150 });
// the display keeps the view the teacher picks
assert.strictEqual(w.call(T, 'screenSave', [cls.id, { view: 'teams' }]).settings.view, 'teams');
assert.strictEqual(w.call(T, 'screenData', [cls.id]).settings.view, 'teams');
// a 6th grade class has no robot build, so no board
const six = w.call(T, 'createClass', ['Period 1', 'g6']);
assert.strictEqual(w.call(T, 'screenData', [six.id]).teams, null);

// ---- the teacher takes a name off: the whole team loses it, and the page shows the names until then
assert.deepStrictEqual(JSON.parse(JSON.stringify(w.call(T, 'studentDetail', [cls.id, AVA]).student.robot_names)), { robot: 'Sparky', team: 'The Bolts' });
assert.throws(() => w.call(SAM, 'clearRobotNames', [cls.id, AVA]));            // students can't
w.call(T, 'clearRobotNames', [cls.id, AVA]);
assert.ok(!rec(SAM).robot_names && !rec(AVA).robot_names);
assert.strictEqual(w.call(T, 'studentDetail', [cls.id, SAM]).student.robot_names, null);

console.log('robot names checks passed');
