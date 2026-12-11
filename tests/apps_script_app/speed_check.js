// Speed checks: what a page costs in Google calls (each one is slow on the real thing), and moving between pages
// without loading the whole site again. Called by tests/test_apps_script_app.py.
//  - the gradebook summary and the settings are shared through the cache however big they are
//  - catching the summary up reads only the students who saved; the folder is looked through only now and then
//  - one request fetches the summary once; My classes doesn't do backup work while the teacher waits
//  - api('/api/page') answers with exactly what a full load of that address puts in window.ML
const assert = require('assert');
const { makeWorld } = require('./fake_google');
const dist = process.argv[2];
const w = makeWorld(dist), T = w.owner, LID = 'dodge-the-drop', st = w.state.stats;
const api = (who, action, body) => w.call(who, 'api', [`/api/lessons/${LID}/${action}`, JSON.stringify(body || {})]);
const page = (who, p) => w.call(who, 'api', ['/api/page', JSON.stringify({ path: p })]);
const ml = (who, p) => {                                   // window.ML as a full page load sets it
  const h = w.page(who, p).getContent(), m = /<div id="ml-code" hidden>([^<.]*)/.exec(h);
  const setup = Buffer.from(m[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  return JSON.parse(setup.replace(/^window\.ML=/, '').replace(/;$/, ''));
};
const since = (fn) => { const a = Object.assign({}, st); const out = fn(); const d = {}; Object.keys(st).forEach((k) => { d[k] = st[k] - (a[k] || 0); }); return [d, out]; };
const MIN = 60 * 1000;

w.call(T, 'setup');
const classes = [1, 2, 3].map((n) => w.call(T, 'createClass', ['Period ' + n, 'g7']));
const kids = [];
for (let i = 0; i < 90; i++) {
  const e = 'kid' + i + '@students.school.org';
  kids.push(e);
  w.call(e, 'joinClass', [classes[i % 3].code, 'Kid Number ' + i + ' With A Long Name']);
  for (const l of [LID, 'name-badge', 'blink-an-led', 'traffic-light', 'reaction-game', 'making-music']) {      // a few lessons each, like a real class in December
    w.call(e, 'api', [`/api/lessons/${l}/mission`, JSON.stringify({ talk: 'A sentence about the mission that is long enough to count.' })]);
  }
}
classes.forEach((c) => w.call(T, 'assignLessons', [c.id, [LID], '', '']));

// 1. A cache entry holds about 100 KB. Bigger values are split, and come back whole.
const big = JSON.stringify({ text: 'é☃ ' + 'x'.repeat(250000) });
w.g.cachePut_('big', big, 600);
assert.strictEqual(w.g.cacheGet_('big'), big);
assert.ok(Object.keys(w.state.cache).filter((k) => k.indexOf('big#') === 0).length >= 8, 'split over several entries');
assert.ok(Object.keys(w.state.cache).every((k) => w.state.cache[k].v.length <= 100000));
delete w.state.cache['big#3'];                             // one piece gone: no half answer
assert.strictEqual(w.g.cacheGet_('big'), null);
w.g.cachePut_('big', big, 600); w.g.cachePut_('big', 'small again', 600);
assert.strictEqual(w.g.cacheGet_('big'), 'small again');
assert.strictEqual(w.g.cacheGet_('never'), null);

// 2. The first look reads every student once and saves the summary. It is bigger than one cache entry here.
w.advance(2 * MIN);
let [d, home] = since(() => w.call(T, 'teacherHome'));
assert.strictEqual(home.classes[0].students, 30);
const size = JSON.stringify(w.g.summary_()).length; assert.ok(size > 100000, 'this school\'s summary should be bigger than one cache entry: ' + size);
assert.ok(d.lists === 1, 'looked through the folder once: ' + JSON.stringify(d));
// ...after that a teacher page reads nothing from Drive, however many times it needs the summary
w.advance(5000);
[d] = since(() => w.page(T, '/'));
assert.deepStrictEqual([d.reads, d.writes, d.lists], [0, 0, 0], 'My classes, warm: ' + JSON.stringify(d));
[d] = since(() => w.page(T, '/teacher/classes/' + classes[1].id));
assert.deepStrictEqual([d.reads, d.writes, d.lists], [0, 0, 0], 'a class page, warm: ' + JSON.stringify(d));

// 3. A student saves: a minute later the gradebook has it, without looking through the folder or reading a file
api(kids[4], 'step', { i: 0, tests: [0] });
w.advance(MIN + 1000);
let gb;
[d, gb] = since(() => w.call(T, 'gradebook', [classes[1].id]));
const cell = (g, email) => g.grid[email + '|' + g.cols[0].id];
assert.strictEqual(cell(gb, kids[4]).steps_done, 1, 'the gradebook caught up');
assert.deepStrictEqual([d.reads, d.lists], [0, 0], 'caught up from the cache: ' + JSON.stringify(d));
// ...and when the student's cached copy has gone (10 minutes), only that one file is read
api(kids[7], 'step', { i: 0, tests: [0] });
w.advance(11 * MIN);
delete w.state.cache['s:' + kids[7]];
w.state.cache['chg:' + kids[7]].exp = w.state.clock + MIN;          // the note is kept for 6 hours
// (11 minutes on: under the 15 minutes between looks through the folder, counted from the first build)
[d, gb] = since(() => w.call(T, 'gradebook', [classes[1].id]));
assert.strictEqual(cell(gb, kids[7]).steps_done, 1);
assert.ok(d.reads <= 2 && d.lists === 0, 'that student\'s file (and the settings, cached for 10 minutes): ' + JSON.stringify(d));

// 4. The safety net: every 15 minutes it looks through the folder, and reads only files it has no note for
const id = w.state.props['student:' + kids[10]], rec = JSON.parse(w.state.files[id].content);
rec.xp = 777;
rec.updated_at = new Date(w.state.clock).toISOString();
w.state.files[id].content = JSON.stringify(rec); w.state.files[id].modified = w.state.clock;      // a save whose note was lost
w.advance(2 * MIN);
[d, gb] = since(() => w.call(T, 'gradebook', [classes[1].id]));
assert.strictEqual(d.lists, 0, 'not yet');
w.advance(5 * MIN);
[d, gb] = since(() => w.call(T, 'gradebook', [classes[1].id]));
assert.ok(d.lists === 1 && d.reads <= 2, 'one look through the folder, and only the changed file read (and the settings): ' + JSON.stringify(d));
assert.strictEqual(gb.students.find((x) => x.email === kids[10]).xp, 777, 'the lost save was found');

// 5. The cache is emptied (Google may do that at any time): the saved copy is used and the folder checked, nothing is lost
api(kids[13], 'step', { i: 0, tests: [0] });
w.advance(MIN + 1000);
w.call(T, 'gradebook', [classes[1].id]);
api(kids[16], 'step', { i: 0, tests: [0] });
w.state.cache = {};
w.advance(2 * MIN);
[d, gb] = since(() => w.call(T, 'gradebook', [classes[1].id]));
assert.ok(cell(gb, kids[13]).steps_done === 1 && cell(gb, kids[16]).steps_done === 1 && cell(gb, kids[4]).steps_done === 1, 'everything is still there');
assert.strictEqual(d.lists, 1);
// ...also when the saved copy was less than a minute old at that moment: the next catch-up checks the folder
api(kids[19], 'step', { i: 0, tests: [0] });
w.state.cache = {};
w.advance(5000);
[d, gb] = since(() => w.call(T, 'gradebook', [classes[1].id]));
assert.strictEqual(d.lists, 0);
w.advance(MIN);
[d, gb] = since(() => w.call(T, 'gradebook', [classes[1].id]));
assert.ok(d.lists === 1 && cell(gb, kids[19]).steps_done === 1, JSON.stringify(d));

// 6. Settings bigger than one cache entry are still shared through the cache (they were read from Drive every time)
for (let i = 0; i < 40; i++) w.call(T, 'saveFeedback', [kids[i], LID, 'Feedback for this student. '.repeat(120)]);
assert.ok(w.state.files[w.state.props['file:config']].content.length > 100000);
[d] = since(() => { w.page(kids[1], '/'); w.page(kids[2], '/lessons'); });
assert.ok(d.reads <= 2 && d.writes === 0, 'two student pages read at most their own two files: ' + JSON.stringify(d));

// 7. My classes does no backup work while the teacher waits; the page asks for it in the background
w.advance(26 * 60 * MIN);                                  // tomorrow
w.page(T, '/');
assert.ok(!/"done":true/.test(w.state.props['backup:state'] || '') || JSON.parse(w.state.props['backup:state']).day !== w.g.backupDay_(), 'no backup made by the page');
let tick = w.call(T, 'api', ['/api/run', JSON.stringify({ fn: 'backupTick', args: [] })]);
assert.ok(tick.body.ok && tick.body.value.done === true, JSON.stringify(tick));
assert.strictEqual(JSON.parse(w.state.props['backup:state']).day, w.g.backupDay_());
assert.ok(!w.call(kids[0], 'api', ['/api/run', JSON.stringify({ fn: 'backupTick', args: [] })]).body.ok, 'only the teacher');

// 8. Moving between pages in place: the same answer a full load gives
for (const [who, p] of [[T, '/'], [T, '/teacher/classes/' + classes[0].id], [T, '/lessons'], [T, '/teacher/review'], [kids[1], '/'], [kids[1], '/lessons'], [kids[1], '/map'], [kids[1], '/lessons/' + LID]]) {
  const full = ml(who, p), r = page(who, p);
  assert.strictEqual(r.status, 200);
  const strip = (x) => JSON.parse(JSON.stringify(x, (k, v) => (k === 'rewards' || k === 'review_news' ? undefined : v)));
  assert.deepStrictEqual(strip(r.body.ml), strip(full), 'same page data for ' + p);
  assert.ok(r.body.ml.build && typeof r.body.title === 'string' && r.body.mainClass);
}
assert.deepStrictEqual(page(T, '/teacher/classes/' + classes[0].id).body.ml.data.classes.map((c) => c.name), ['Period 1', 'Period 2', 'Period 3'], 'the "Switch class" menu');
assert.strictEqual(page(T, '/teacher/classes/999').body.ml.page, 'error');
assert.strictEqual(page(kids[1], '/teacher/classes/' + classes[0].id).body.ml.page, 'error', 'a student gets no teacher page');
// student view is switched only by a full page load
assert.deepStrictEqual(page(T, '/student-view/' + classes[0].id).body, { full: true });
assert.ok(!w.state.props['teacher:student-view']);
w.page(T, '/student-view/' + classes[0].id);
assert.ok(page(T, '/').body.ml.preview && page(T, '/').body.ml.page === 'dashboard');
assert.deepStrictEqual(page(T, '/exit-student-view').body, { full: true });
assert.ok(w.state.props['teacher:student-view'], 'still in student view');
w.page(T, '/exit-student-view');
// Drive is down: the browser is told "busy" (it tries again by itself), never shown a broken page
w.state.cache = {};
w.state.fail.open = true;
assert.strictEqual(page(kids[1], '/').status, 503);
assert.strictEqual(page(T, '/').status, 503);
w.state.fail.open = false;
assert.strictEqual(page(kids[1], '/').status, 200);

// a lesson opens with one request: who the student works with comes with the page (the same answer the old second request gave)
const lp = ml(kids[1], '/lessons/' + LID).data;
assert.ok(lp.partner && lp.partner.status === 'none' && lp.partner.classmates.length > 0, 'partner state is in the lesson page');
assert.deepStrictEqual(JSON.parse(JSON.stringify(lp.partner)), JSON.parse(JSON.stringify(w.call(kids[1], 'api', [`/api/lessons/${LID}/partner`, '{}']).body)));
assert.strictEqual(ml(T, '/lessons/' + LID).data.partner, undefined, 'a teacher previewing has no partner');
// the page's code travels packed: under half of its plain size, even as text
const html = w.page(kids[1], '/').getContent(), gz = /<div id="ml-gz" hidden>([^<]*)</.exec(html);
assert.ok(gz && gz[1].length > 20000, 'the packed code is in the page');
assert.ok(gz[1].length < w.call(kids[1], 'api', ['/api/code', '{}']).body.code.length / 2, 'packed is much smaller than plain');

console.log('speed checks passed');
