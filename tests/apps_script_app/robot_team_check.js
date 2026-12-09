// 👥 The robot team (apps_script/server/32_robot.js): partners or a group of three build one robot. They share one
// challenge and one plan, and every robot lesson saves for the whole team. Called by tests/test_apps_script_app.py.
const assert = require('assert');
const { makeWorld } = require('./fake_google');
const w = makeWorld(process.argv[2]);
const D = w.g.DATA, T = w.owner;
const BEN = 'ben@students.school.org', CY = 'cy@students.school.org', DEE = 'dee@students.school.org', EVE = 'eve@students.school.org';
const pageData = (who, p) => {
  const html = w.page(who, p).getContent();
  const setup = Buffer.from(/<div id="ml-code" hidden>([^<]*)<\/div>/.exec(html)[1].split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  return JSON.parse(setup.slice('window.ML='.length, setup.lastIndexOf(';'))).data;
};
const api = (who, lid, action, body) => w.call(who, 'api', [`/api/lessons/${lid}/${action}`, JSON.stringify(body || {})]).body;
const rec = (who) => w.g.loadStudent_(who);
const prog = (who, lid) => rec(who).progress[lid];
const mates = (who, lid) => w.g.mates_(prog(who, lid)).slice().sort().join();

w.call(T, 'setup');
const cls = w.call(T, 'createClass', ['Period 4', 'g7']);
[[BEN, 'Ben K.'], [CY, 'Cy T.'], [DEE, 'Dee M.'], [EVE, 'Eve S.']].forEach((s) => w.call(s[0], 'joinClass', [cls.code, s[1]]));
w.call(T, 'setRobotOpen', [cls.id, true]);          // straight to the robot build

// before they team up, Ben and Cy each start See in the dark on their own
api(BEN, 'night-light', 'mission', { talk: 'Ben talked it over.' });
api(CY, 'night-light', 'mission', { talk: 'Cy talked it over.' });
api(CY, 'night-light', 'step', { i: 0, tests: D.lessons['night-light'].build[0].test.map((_, k) => k), answer: D.lessons['night-light'].build[0].ask ? 'cy answer' : '', fields: D.lessons['night-light'].build[0].fields.map(() => '7') });
// Dee works alone at first and picks her own challenge
assert.strictEqual(w.call(DEE, 'robotTeam', ['solo']).robot.stage, 2);
w.call(DEE, 'pickRobotChallenge', ['robot-pet']);

// ---- stage 1: Ben picks Cy. No accept step: both are a team at once, and each sees the other's name
let r = w.call(BEN, 'robotTeam', ['add', CY]).robot;
assert.ok(r.stage === 2 && r.team.set && !r.team.solo && r.team.mates.map((m) => m.name).join() === 'Cy T.', JSON.stringify(r.team));
assert.deepStrictEqual(r.team.classmates.map((m) => m.name), ['Dee M.', 'Eve S.'], 'a third person can still join');
let cy = pageData(CY, '/').robot;
assert.ok(cy.stage === 2 && cy.team.mates[0].name === 'Ben K.');
assert.strictEqual(w.call(T, 'studentDetail', [cls.id, CY]).student.team, 'Ben K.');
assert.strictEqual(w.call(BEN, 'robotTeam', ['add', CY]).robot.team.mates.length, 1, 'adding the same person twice changes nothing');

// ---- stage 2 and 3: one robot, so one challenge and one plan. Whoever chooses, the teammate gets it too
assert.strictEqual(w.call(CY, 'pickRobotChallenge', ['night-guard']).robot.stage, 3);
assert.strictEqual(pageData(BEN, '/').robot.challenge, 'night-guard');
r = w.call(BEN, 'planRobot', [['servo-robot', 'night-light', 'making-music']]).robot;
assert.ok(r.plan.set && r.plan.left === 3);
cy = pageData(CY, '/robot').robot;
assert.ok(cy.plan.set && cy.plan.lessons.join() === 'servo-robot,night-light,making-music' && cy.stage === 3);

// ---- the team does its robot lessons together. A lesson both had started: opening it joins their work
assert.strictEqual(mates(BEN, 'night-light'), '');
let pg = pageData(BEN, '/lessons/night-light');
assert.ok(pg.state.partner === CY && pg.state.team && pg.state.steps[0] && pg.state.steps[0].done, 'Ben\'s page already has the step Cy did');
assert.ok(mates(BEN, 'night-light') === CY && mates(CY, 'night-light') === BEN && prog(CY, 'night-light').team);
let ps = api(BEN, 'night-light', 'partner');
assert.ok(ps.status === 'paired' && ps.team && ps.name === 'Cy T.', JSON.stringify(ps));
// a lesson nobody has started: opening it changes nothing; the first save links the team
pg = pageData(CY, '/lessons/servo-robot');
assert.ok(!prog(CY, 'servo-robot') && !prog(BEN, 'servo-robot') && !pg.state.partner);
ps = api(CY, 'servo-robot', 'partner');
assert.ok(ps.status === 'none' && ps.team_wait === 'Ben K.', JSON.stringify(ps));
assert.ok(!prog(CY, 'servo-robot'), 'looking at the partner box saves nothing');
let sv = api(CY, 'servo-robot', 'mission', { talk: 'We talked about wheels.' });
assert.strictEqual(sv.partner, 'Ben K.');
assert.ok(prog(BEN, 'servo-robot').mission_done && mates(BEN, 'servo-robot') === CY && prog(BEN, 'servo-robot').team);
// the basics are not robot lessons: they stay each student's own
api(BEN, 'name-badge', 'mission', { talk: 'My own badge.' });
assert.ok(!prog(CY, 'name-badge') && mates(BEN, 'name-badge') === '');
assert.strictEqual(api(BEN, 'name-badge', 'partner').team_wait, undefined);

// ---- a group of three: Dee joins with her team's challenge and plan, not her own
r = w.call(BEN, 'robotTeam', ['add', DEE]).robot;
assert.ok(r.team.mates.map((m) => m.name).join() === 'Cy T.,Dee M.' && r.team.classmates.length === 0, JSON.stringify(r.team));
let dee = pageData(DEE, '/').robot;
assert.ok(dee.challenge === 'night-guard' && dee.plan.set && dee.team.mates.map((m) => m.name).sort().join() === 'Ben K.,Cy T.');
assert.strictEqual(pageData(CY, '/').robot.team.mates.map((m) => m.name).sort().join(), 'Ben K.,Dee M.');
assert.throws(() => w.call(BEN, 'robotTeam', ['add', EVE]), /Your team is full\. A team can have 3 people\./);
assert.throws(() => w.call(EVE, 'robotTeam', ['add', DEE]), /That classmate's team is full/);
// Dee opens a lesson the other two have started: she is in, with their work
pg = pageData(DEE, '/lessons/servo-robot');
assert.ok(pg.state.mission_done && mates(DEE, 'servo-robot') === [BEN, CY].sort().join());
assert.strictEqual(mates(BEN, 'servo-robot'), [CY, DEE].sort().join());
assert.strictEqual(mates(CY, 'servo-robot'), [BEN, DEE].sort().join());
ps = api(DEE, 'making-music', 'partner');
assert.strictEqual(ps.team_wait, 'Ben K. and Cy T.');

// ---- "I'll do this lesson on my own": that lesson stays hers alone, the other two carry on together
ps = api(DEE, 'servo-robot', 'partner', { action: 'leave' });
assert.ok(ps.status === 'none' && !ps.team_wait && prog(DEE, 'servo-robot').team_off);
assert.strictEqual(mates(BEN, 'servo-robot'), CY);
api(DEE, 'servo-robot', 'mission', { talk: 'Dee again.' });
assert.strictEqual(mates(DEE, 'servo-robot'), '', 'her next save does not link her again');
pageData(DEE, '/lessons/servo-robot');
assert.strictEqual(mates(DEE, 'servo-robot'), '');
// before the team is linked she can say so too
ps = api(DEE, 'making-music', 'partner', { action: 'leave' });
assert.ok(ps.status === 'none' && !ps.team_wait);
api(BEN, 'making-music', 'mission', { talk: 'Beeps.' });
assert.ok(mates(BEN, 'making-music') === CY && !prog(DEE, 'making-music').mission_done);

// ---- a teammate picks a partner outside the team for one lesson: the team leaves that lesson alone
api(CY, 'heartbeat-monitor', 'partner', { action: 'pair', partner_id: EVE });
api(BEN, 'heartbeat-monitor', 'mission', { talk: 'Pulse.' });
assert.strictEqual(mates(BEN, 'heartbeat-monitor'), DEE, 'Cy does this one with Eve, so Ben and Dee do it together');
assert.strictEqual(mates(DEE, 'heartbeat-monitor'), BEN);
assert.strictEqual(mates(CY, 'heartbeat-monitor'), EVE);

// ---- leaving the team: the others stay a team, and the one who left chooses again
r = w.call(CY, 'robotTeam', ['leave']).robot;
assert.ok(r.stage === 1 && !r.team.set);
assert.strictEqual(pageData(BEN, '/').robot.team.mates.map((m) => m.name).join(), 'Dee M.');
assert.strictEqual(pageData(DEE, '/').robot.team.mates.map((m) => m.name).join(), 'Ben K.');
w.call(BEN, 'pickRobotChallenge', ['delivery-bot']);
assert.strictEqual(pageData(DEE, '/').robot.challenge, 'delivery-bot');
assert.strictEqual(pageData(CY, '/').robot.challenge, 'night-guard', 'Cy is not on the team any more');
// working alone after all
r = w.call(DEE, 'robotTeam', ['solo']).robot;
assert.ok(r.team.set && r.team.solo);
assert.ok(pageData(BEN, '/').robot.team.set && pageData(BEN, '/').robot.team.solo, 'Ben is on his own now too, and keeps his place');
// the teacher's view of the page: a preview with nothing chosen
const prev = pageData(T, '/robot').robot;
assert.ok(prev.preview && prev.stage === 1 && prev.challenges.length && prev.abilities.length);

console.log('robot team checks passed');
