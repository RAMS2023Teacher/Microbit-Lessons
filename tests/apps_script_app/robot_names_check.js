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

// ---- the leaderboard: a race to finish three robot parts, on the XP those parts are worth
w.call(BEN, 'robotTeam', ['solo']);
w.call(BEN, 'nameRobot', ['Rusty', '']);
w.call(CAT, 'robotTeam', ['solo']);                 // no names yet
finish(SAM, 'servo-robot');                         // approved: every XP of the lesson, for the team (Ava has it too)
finish(SAM, 'radio-messenger', false);              // turned in and waiting: all but the last 50
finish(BEN, 'servo-robot', false);                  // waiting too
w.advance(61000);
const board = w.call(T, 'screenData', [cls.id]).teams;
const row = (name) => board.rows.find((x) => (x.team || x.people.join(' & ')) === name);
const X = D.xp, worth = (lid) => X.mission + X.step * D.lessons[lid].build.length + X.quiz + X.ship + X.complete;
const plan = rec(SAM).robot_plan.lessons, third = plan.filter((l) => l !== 'servo-robot' && l !== 'radio-messenger');
assert.ok(plan.indexOf('servo-robot') >= 0 && plan.indexOf('radio-messenger') >= 0 && third.length >= 1, 'the plan: ' + plan);
const boltsXp = worth('servo-robot') + worth('radio-messenger') - X.complete, boltsGoal = worth('servo-robot') + worth('radio-messenger') + worth(third[0]);
assert.deepStrictEqual(board.rows.map((x) => [x.place, x.team || x.people.join(' & '), x.xp]), [[1, 'The Bolts', boltsXp], [2, 'Ben', worth('servo-robot') - X.complete], [3, 'Cat', 0]]);
assert.deepStrictEqual(JSON.parse(JSON.stringify(row('The Bolts'))), { team: 'The Bolts', robot: 'Sparky', people: ['Ava', 'Sam'], avatars: row('The Bolts').avatars,
  challenge: { icon: '🚑', name: 'Rescue bot' }, parts: ['🦿'], pending: 1, done: false, final_waiting: false,
  xp: boltsXp, goal: boltsGoal, pct: Math.floor(100 * boltsXp / boltsGoal), finished: false, place: 1 });
assert.ok(row('The Bolts').pct > row('Ben').pct && row('Ben').pct > 0 && row('Ben').pct < 40, 'one part waiting is under 40% of three: ' + row('Ben').pct);
assert.ok(row('Ben').goal > worth('servo-robot') * 2, 'parts not chosen yet still count in the finish line: ' + row('Ben').goal);
assert.deepStrictEqual([row('Cat').xp, row('Cat').pct, row('Cat').finished], [0, 0, false]);
assert.ok(row('Cat').goal > 0);
assert.strictEqual(row('Ben').robot, 'Rusty');
assert.strictEqual(board.no_team, 1, 'Dot has no team yet');
assert.strictEqual(board.parts, 3);
assert.deepStrictEqual(JSON.parse(JSON.stringify(board.xp)), { mission: X.mission, step: X.step, quiz: X.quiz, ship: X.ship, complete: X.complete });
// bonus XP is not in the race, and a half-built part moves the team along
const stepOnly = (who, lid, n) => { for (let i = 0; i < n; i++) { const st = D.lessons[lid].build[i]; w.call(who, 'api', [`/api/lessons/${lid}/step`, JSON.stringify({ i, tests: st.test.map((_, k) => k), answer: st.ask ? 'my answer' : '', fields: st.fields.map(() => '7') })]); } };
w.call(CAT, 'pickRobotChallenge', ['robot-pet', '']);
stepOnly(CAT, 'servo-robot', 2);
w.advance(61000);
const cat = w.call(T, 'screenData', [cls.id]).teams.rows.find((x) => x.people.join() === 'Cat');
assert.strictEqual(cat.xp, 2 * X.step, 'two steps: ' + JSON.stringify(cat));
assert.ok(cat.pct >= 1 && cat.place === 3);
// all three parts approved: the finish line
finish(SAM, 'radio-messenger');
finish(SAM, third[0]);
w.advance(61000);
const bolts = w.call(T, 'screenData', [cls.id]).teams.rows[0];
assert.deepStrictEqual([bolts.team, bolts.xp, bolts.goal, bolts.pct, bolts.finished, bolts.place], ['The Bolts', boltsGoal, boltsGoal, 100, true, 1]);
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
