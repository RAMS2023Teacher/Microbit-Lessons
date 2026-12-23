// 🧭 Build help (course/robot_help.py, apps_script/server/32_robot.js robotHelpPage_): where the parts are, lab rules,
// a walkthrough with starter code for every challenge and each kind of motor, and the video library.
// Called by tests/test_apps_script_app.py.
const assert = require('assert');
const { makeWorld } = require('./fake_google');
const w = makeWorld(process.argv[2]);
const D = w.g.DATA, T = w.owner;
const S = (n) => n + '@students.school.org', SAM = S('sam'), AVA = S('ava'), BEN = S('ben'), SIX = S('six');
const J = (x) => JSON.parse(JSON.stringify(x));
// what the page gets: { page: its name, data }
const page = (who, p) => {
  const html = w.page(who, p).getContent();
  const setup = Buffer.from(/<div id="ml-code" hidden>([^<]*)<\/div>/.exec(html)[1].split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  return JSON.parse(setup.slice('window.ML='.length, setup.lastIndexOf(';')));
};
const data = (who, p) => { const r = page(who, p); assert.notStrictEqual(r.page, 'error', p + ' ' + JSON.stringify(r).slice(0, 200)); return r.data; };

w.call(T, 'setup');
const cls = w.call(T, 'createClass', ['Period 4', 'g7']), cls6 = w.call(T, 'createClass', ['Period 1', 'g6']);
[[SAM, 'Sam K.'], [AVA, 'Ava R.'], [BEN, 'Ben T.']].forEach((s) => w.call(s[0], 'joinClass', [cls.code, s[1]]));
w.call(SIX, 'joinClass', [cls6.code, 'Six G.']);
w.call(T, 'setRobotOpen', [cls.id, true]);

// ---- the content: every challenge has a guide, and every guide has a whole program for both kinds of motor
const H = D.robot_help, plan = D.courses[H.course].robot;
assert.deepStrictEqual(Object.keys(H.guides).sort(), J(plan.challenges.map((c) => c.id)).sort());
Object.keys(H.guides).forEach((id) => {
  const g = H.guides[id];
  ['goal', 'robot', 'stages', 'tune', 'watch', 'swap'].forEach((k) => assert.ok(g[k] && g[k].length, id + ' ' + k));
  assert.ok(g.stages.length >= 3, id + ' is done in stages');
  // written for 7th graders, in small chunks: short lists, and each thing is a few words and then a sentence or two
  assert.ok(g.robot.length <= 4 && g.stages.length <= 4 && g.tune.length <= 4 && g.watch.length <= 4 && g.swap.length <= 3, id + ' has short lists');
  ['stages', 'watch', 'swap'].forEach((k) => g[k].forEach((t) => {
    assert.ok(Array.isArray(t) && t.length === 2 && t[0].length <= 60, id + ' ' + k + ': a short name first: ' + t[0]);
    const words = t[1].replace(/<[^>]+>/g, '').split(/\s+/).length;
    assert.ok(words <= 45, id + ' ' + k + ' "' + t[0] + '" is ' + words + ' words');
  }));
  assert.ok(g.goal.split(/\s+/).length <= 22, id + ' goal is short');
  ['servo', 'dc'].forEach((b) => {
    const code = g.code[b];
    assert.match(code, /def forward\(/, id + ' ' + b + ' has the moves from the motor lesson');
    assert.doesNotMatch(code, /DigitalPin\.(TRIG|ECHO)/, id + ' ' + b + ': the sensor pins are filled in');
    assert.doesNotMatch(code, /\t/, 'spaces only: MakeCode Python');
    // the numbers a team is told to tune are really in the program they copy
    g.tune.forEach((t) => t[0].replace(/<[^>]+>/g, '').split(',').forEach((name) => {
      name = name.trim();
      if (/^[a-z_0-9]+$/.test(name)) assert.ok(new RegExp('\\b' + name + '\\b').test(code), id + ' ' + b + ': ' + name + ' is in the code');
    }));
  });
  assert.match(g.code.servo, /left = servos\.P2\n/); assert.match(g.code.servo, /right = servos\.PinServo\(MicrobitPin\(DigitalPin\.P8\)\)/);
  assert.doesNotMatch(g.code.servo, /servo_write_pin|left_stop/);      // the servo extension, not servo write pin
  assert.match(g.code.dc, /analog_write_pin\(AnalogPin\.P1[36]|digital_write_pin\(DigitalPin\.P1[2356]/);
});
// the rescue bot comes with the base robot's program, which listens on the same radio group
const rescue = H.guides['rescue-bot'];
assert.match(rescue.extra[0].code, /radio\.on_received_string/);
assert.strictEqual(rescue.code.servo.match(/radio\.set_group\((\d+)\)/)[1], rescue.extra[0].code.match(/radio\.set_group\((\d+)\)/)[1]);
// the ultrasonic sensor's pins are the ones each motor lesson leaves free (docs/ROBOT_HARDWARE.md)
assert.match(rescue.code.servo, /DigitalPin\.P15[\s\S]*pulse_in\(DigitalPin\.P14/);
assert.match(rescue.code.dc, /DigitalPin\.P14[\s\S]*pulse_in\(DigitalPin\.P2\b/);
// the room: five photos packed into the page, the rules, and a video library of links
assert.strictEqual(H.shelves.length, 5);
H.shelves.forEach((s) => { assert.match(s.photo, /^pic:robot_help\.shelves\./); assert.ok(s.where && s.short && s.items.length >= 3 && s.items.length <= 5, s.title); });
// the photos themselves are in Assets.gs, so that no file is too big to paste into the editor: with them in Data.gs
// it passed 1 MB and arrived cut short (a syntax error). Every file stays well under that, on lines of a sane length.
const fs = require('fs'), path = require('path');
['Code.gs', 'Data.gs', 'Assets.gs', 'Screens.gs'].forEach((f) => {
  const text = fs.readFileSync(path.join(process.argv[2], f), 'utf8');
  assert.ok(Buffer.byteLength(text) < 800 * 1024, f + ' is ' + Math.round(Buffer.byteLength(text) / 1024) + ' KB');
  assert.ok(text.split('\n').every((line) => line.length < 300000), f + ' has no enormous line');
});
assert.doesNotMatch(fs.readFileSync(path.join(process.argv[2], 'Data.gs'), 'utf8'), /data:image\//);
assert.match(H.shelves.map((s) => s.title).join('|'), /pins.*pin removers.*small parts/i);
assert.ok(H.rules.length >= 5 && H.rules.every((r) => r.text.split(/\s+/).length <= 14), 'short rules');
assert.ok(H.videos.length >= 8);
// the teacher's how-to videos for each kind of robot: driver board and battery, and the DC motor one for a DC robot
assert.deepStrictEqual(JSON.parse(JSON.stringify(H.bases.servo.videos.map((v) => v.src))), ['https://drive.google.com/file/d/1HuO3UGS6HNZ9Bp2jVL5uKZvW3JKtCTRa/preview']);
assert.deepStrictEqual(JSON.parse(JSON.stringify(H.bases.dc.videos.map((v) => v.src))), ['https://drive.google.com/file/d/1HuO3UGS6HNZ9Bp2jVL5uKZvW3JKtCTRa/preview', 'https://drive.google.com/file/d/1JDyMZrNffXmWifKKLwLBEkK0w1y5jSbc/preview']);
H.videos.forEach((v) => { assert.match(v.url, /^https:\/\/(www\.youtube\.com\/watch\?v=[\w-]{11}$|kb\.vex\.com\/|education\.vex\.com\/)/, v.url); assert.ok(v.title && v.group && v.about && v.from); });

// ---- the page: for a student in the robot course and the teacher, not in a course without a robot
let d = data(SAM, '/robot-help');
d.help.shelves.forEach((s) => assert.match(s.photo, /^data:image\/webp;base64,/, 'the page gets the photo itself'));
assert.match(D.robot_help.shelves[0].photo, /^pic:/, 'and the course data is left as it was');
assert.deepStrictEqual(d.mine, { challenge: '', motors: '' }, 'nothing chosen yet: the student picks on the page');
assert.deepStrictEqual(d.challenges.map((c) => c.id), J(plan.challenges.map((c) => c.id)));
assert.ok(d.challenges.every((c) => c.pass_when.length && c.task));
assert.strictEqual(page(SIX, '/robot-help').page, 'error', 'no Build help in a course without a robot');
assert.strictEqual(page(T, '/robot-help').page, 'robot-help', 'the teacher can open it too');
assert.strictEqual(data(SAM, '/').robot.help, true, 'the robot card links to it');
assert.strictEqual(data(SIX, '/').robot, null);

// it opens on the team's own challenge and the motors in their plan
w.call(SAM, 'robotTeam', ['add', AVA]);
w.call(SAM, 'pickRobotChallenge', ['night-guard', '']);
assert.deepStrictEqual(data(AVA, '/robot-help').mine, { challenge: 'night-guard', motors: '' });
w.call(SAM, 'planRobot', [['dc-robot', 'distance-detector', 'night-light']]);
assert.deepStrictEqual(data(AVA, '/robot-help').mine, { challenge: 'night-guard', motors: 'dc' }, 'the teammate sees the same');
w.call(BEN, 'robotTeam', ['solo']);
w.call(BEN, 'pickRobotChallenge', ['robot-pet', '']);
w.call(BEN, 'planRobot', [['servo-robot', 'dodge-the-drop', 'making-music']]);
assert.deepStrictEqual(data(BEN, '/robot-help').mine, { challenge: 'robot-pet', motors: 'servo' });

// the lessons page and Final Assembly point to it; an ordinary lesson does not
assert.strictEqual(data(SAM, '/lessons').build_help, true);
assert.strictEqual(data(SAM, '/lessons/' + plan.final.lesson).build_help, true);
assert.ok(!data(SAM, '/lessons/name-badge').build_help);
assert.ok(!data(SIX, '/lessons').build_help);
console.log('robot help ok');
