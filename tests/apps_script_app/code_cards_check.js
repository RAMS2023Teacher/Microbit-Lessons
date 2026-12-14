// 🃏 Code cards (course/code_cards.py, apps_script/server/32_robot.js codeCardsPage_): every lesson of the robot course
// gives a card of code when it is turned in. The cards stack up into a deck the team copies from for its robot.
// Called by tests/test_apps_script_app.py.
const assert = require('assert');
const { makeWorld } = require('./fake_google');
const w = makeWorld(process.argv[2]);
const D = w.g.DATA, T = w.owner;
const S = (n) => n + '@students.school.org', SAM = S('sam'), AVA = S('ava'), BEN = S('ben'), SIX = S('six');
const J = (x) => JSON.parse(JSON.stringify(x));
const page = (who, p) => {
  const html = w.page(who, p).getContent();
  const setup = Buffer.from(/<div id="ml-code" hidden>([^<]*)<\/div>/.exec(html)[1].split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  return JSON.parse(setup.slice('window.ML='.length, setup.lastIndexOf(';')));
};
const data = (who, p) => { const r = page(who, p); assert.notStrictEqual(r.page, 'error', p + ' ' + JSON.stringify(r).slice(0, 200)); return r.data; };
let n = 0;
function finish(who, lid, approve) {
  const L = D.lessons[lid], api = (action, body) => w.call(who, 'api', [`/api/lessons/${lid}/${action}`, JSON.stringify(body || {})]).body;
  api('mission', { talk: 'We talked it over and agreed.' });
  L.build.forEach((st, i) => api('step', { i, tests: st.test.map((_, k) => k), answer: st.ask ? 'my answer' : '', fields: st.fields.map(() => '7') }));
  assert.ok(api('quiz', { answers: L.quiz.map((q) => q.answer) }).quiz.passed, lid);
  const r = api('ship', { share: 'https://makecode.microbit.org/_Cards' + String(1000 + n++), ext: L.ship.extensions.length ? [0] : [], reflect: L.ship.reflect.map(() => 'What I learned.'), submit: true });
  assert.ok(r.shipped, lid + ': ' + JSON.stringify(r.missing));
  if (approve === false) return;
  const scores = {};
  w.g.rubric_(L).forEach((row) => { scores[row.id] = 3; });
  w.call(T, 'gradeWork', [who, lid, { status: 'approved', scores, feedback: 'Nice' }]);
}

// ---- the content: one card for every lesson of the robot course, small, and written from the lesson's own code
const C = D.code_cards, R = D.courses[C.course].robot;
const lessons = R.basics.concat(R.abilities.flatMap((a) => a.lessons));
assert.deepStrictEqual(J(C.cards.filter((c) => !c.free).map((c) => c.lesson)).sort(), J(lessons).sort(), 'a card for every basic and every ability lesson');
assert.strictEqual(C.cards.filter((c) => c.free).length, 1, 'one card every team starts with');
assert.strictEqual(C.cards[0].free, true, 'and it is the first in the deck');
assert.strictEqual(C.cards[0].lesson, R.final.lesson);
assert.strictEqual(new Set(C.cards.map((c) => c.id)).size, C.cards.length);
const allCode = (v) => !v || typeof v !== 'object' ? [] : Object.keys(v).flatMap((k) => k === 'code' && typeof v[k] === 'string' ? [v[k]] : allCode(v[k]));
const commands = (t) => t.match(/\b(?:basic|pins|input|music|radio|led|game|control|Math)\.\w+/g) || [];
const basicsKnow = new Set(R.basics.flatMap((b) => commands(allCode(D.lessons[b]).join('\n'))));
C.cards.forEach((c) => {
  assert.ok(C.jobs[c.job], c.name + ' has a job');
  assert.ok(c.name.length <= 26 && c.does.split(/\s+/).length <= 16, c.name + ' is short');
  assert.ok(c.use.length >= 2 && c.use.length <= 3, c.name + ' has two or three tips');
  c.use.forEach((u) => assert.ok(u.replace(/<[^>]+>/g, '').split(/\s+/).length <= 18, c.name + ': a short tip: ' + u));
  const codes = c.codes ? Object.keys(c.codes).map((k) => c.codes[k]) : [c.code];
  assert.ok(codes.length && codes.every((x) => x && x.trim()), c.name + ' has code');
  const known = new Set(commands(allCode(D.lessons[c.lesson]).join('\n')));
  codes.forEach((code) => {
    assert.ok(code.split('\n').length <= 50 && code.split('\n').every((l) => l.length <= 80), c.name + ' fits on a card');
    assert.doesNotMatch(code, /TRIG|ECHO|\t/, c.name);
    commands(code).forEach((cmd) => assert.ok(known.has(cmd) || basicsKnow.has(cmd), c.name + ' uses ' + cmd + ', which its lesson never shows'));
  });
});
const card = (id) => C.cards.filter((c) => c.id === id)[0];
// the two motor cards are the same moves as the Build help starter programs, so a card and a starter never disagree
['servo', 'dc'].forEach((b) => {
  const c = C.cards.filter((x) => x.base === b)[0];
  assert.strictEqual(c.lesson, D.robot_help.bases[b].lesson);
  assert.ok(D.robot_help.guides['delivery-bot'].code[b].indexOf(c.code.trim()) === 0, b + ': the card is the top of the starter program');
});
// the ultrasonic sensor has other pins on the robot, and they differ by motor kind (docs/ROBOT_HARDWARE.md)
assert.match(card('distance-detector').codes.servo, /DigitalPin\.P15, 0[\s\S]*pulse_in\(DigitalPin\.P14/);
assert.match(card('distance-detector').codes.dc, /DigitalPin\.P14, 0[\s\S]*pulse_in\(DigitalPin\.P2\b/);
// a DC robot's moves take a speed
assert.match(card('robot-eyes').codes.servo, /\n    backward\(\)\n[\s\S]*\n        forward\(\)\n/);
assert.match(card('robot-eyes').codes.dc, /\n    backward\(power\)\n[\s\S]*\n        forward\(power\)\n/);
assert.match(card('dc-robot').code, /\npower = \d+/, 'and the DC moves card sets that speed');

// ---- the page
w.call(T, 'setup');
const cls = w.call(T, 'createClass', ['Period 4', 'g7']), cls6 = w.call(T, 'createClass', ['Period 1', 'g6']);
[[SAM, 'Sam K.'], [AVA, 'Ava R.'], [BEN, 'Ben T.']].forEach((s) => w.call(s[0], 'joinClass', [cls.code, s[1]]));
w.call(SIX, 'joinClass', [cls6.code, 'Six G.']);
assert.strictEqual(page(SIX, '/code-cards').page, 'error', 'no code cards in a course without them');
const by = (d, id) => d.deck.cards.filter((c) => c.id === id)[0];
const mine = (d) => d.deck.cards.filter((c) => c.earned).map((c) => c.id);

// a new student: only the free card. A card that is not earned comes without its code
let d = data(SAM, '/code-cards');
assert.deepStrictEqual(mine(d), [R.final.lesson]);
assert.ok(by(d, R.final.lesson).code && by(d, R.final.lesson).use.length);
d.deck.cards.filter((c) => !c.earned).forEach((c) => assert.ok(!c.code && !c.codes && !c.use, c.name + ' is locked: no code'));
assert.deepStrictEqual(d.deck.cards.filter((c) => c.where === 'next').map((c) => c.id), J(R.basics), 'the basics are the cards to earn next');
assert.strictEqual(by(d, 'servo-robot').where, 'other');
assert.deepStrictEqual(by(d, 'name-badge').lesson, { id: 'name-badge', title: D.lessons['name-badge'].title, icon: D.lessons['name-badge'].icon });
assert.strictEqual(d.deck.motors, '');
// the lesson says which card it gives
assert.deepStrictEqual(data(SAM, '/lessons/name-badge').card, { id: 'name-badge', icon: card('name-badge').icon, name: card('name-badge').name, earned: false });
assert.strictEqual(data(SAM, '/lessons/' + R.final.lesson).card, null, 'Final Assembly gives no card: every team has its card from the start');
assert.strictEqual(data(SIX, '/lessons/' + D.courses.g6.plan[0].id).card, null);

// turned in is enough: the card comes before the teacher approves
finish(SAM, 'name-badge', false);
assert.deepStrictEqual(mine(data(SAM, '/code-cards')), [R.final.lesson, 'name-badge']);
assert.strictEqual(data(SAM, '/lessons/name-badge').card.earned, true);
assert.ok(by(data(SAM, '/code-cards'), 'name-badge').code.includes('input.on_button_pressed'));
R.basics.slice(1).forEach((b) => finish(SAM, b));
R.basics.forEach((b) => finish(AVA, b));
assert.strictEqual(mine(data(SAM, '/code-cards')).length, 1 + R.basics.length);
assert.deepStrictEqual(data(SAM, '/').robot.cards, { have: 1 + R.basics.length, of: C.cards.length }, 'the robot card counts them');
assert.deepStrictEqual(data(SAM, '/robot-help').cards, { have: 1 + R.basics.length, of: C.cards.length }, 'and so does Build help');

// the team's plan: its lessons are the cards to earn next, and the motors in the plan choose the code
w.call(SAM, 'robotTeam', ['add', AVA]);
w.call(SAM, 'pickRobotChallenge', ['delivery-bot', '']);
w.call(SAM, 'planRobot', [['dc-robot', 'distance-detector', 'making-music']]);
d = data(AVA, '/code-cards');
assert.deepStrictEqual(d.deck.cards.filter((c) => c.where === 'next').map((c) => c.id).sort(), ['dc-robot', 'distance-detector', 'making-music']);
assert.strictEqual(d.deck.motors, 'dc', 'from the plan, before the motor lesson is done');
assert.strictEqual(by(d, 'night-light').where, 'other');
// a team does its robot lessons together: one teammate ships, both get the card
finish(SAM, 'distance-detector', false);
d = data(AVA, '/code-cards/distance-detector');
assert.ok(by(d, 'distance-detector').earned, 'the teammate has the card too');
assert.strictEqual(d.deck.open, 'distance-detector', 'a link can open one card');
assert.deepStrictEqual(Object.keys(by(d, 'distance-detector').codes).sort(), ['dc', 'servo']);
assert.deepStrictEqual(J(d.deck.bases), { servo: D.robot_help.bases.servo.name, dc: D.robot_help.bases.dc.name });

// the teacher sees every card open
d = data(T, '/code-cards');
assert.strictEqual(d.deck.cards.length, C.cards.length);
assert.ok(d.deck.cards.every((c) => c.earned && (c.code || c.codes)));
console.log('code cards ok');
