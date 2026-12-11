// 📨 Teacher review (apps_script/server/62_review.js): shipping sends the project to the teacher; the lesson is only
// complete once they approve it; "sent back" shows the student the feedback and a new round starts when they ship again.
// Called by tests/test_apps_script_app.py.
const assert = require('assert');
const { makeWorld } = require('./fake_google');
const dist = process.argv[2];
const w = makeWorld(dist);
const LID = 'dodge-the-drop', L = w.g.DATA.lessons[LID];
const T = w.owner, S = 'sam@students.school.org', S2 = 'ava@students.school.org', S3 = 'eli@students.school.org';
const api = (who, action, body) => w.call(who, 'api', [`/api/lessons/${LID}/${action}`, JSON.stringify(body || {})]).body;
const pageData = (who, p) => {
  const html = w.page(who, p).getContent();
  const m = /<div id="ml-code" hidden>([^<]*)<\/div>/.exec(html);
  const setup = Buffer.from(m[1].split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  return JSON.parse(setup.slice('window.ML='.length, setup.lastIndexOf(';')));
};
const SHARE = 'https://makecode.microbit.org/_Abc123XyZ';
const shipBody = (share) => ({ share: share || SHARE, ext: [0], reflect: L.ship.reflect.map(() => 'A for loop counts; a while loop waits.'), submit: true });
function upToShip(who) {
  api(who, 'mission', { talk: 'Tetris ends when the blocks reach the top.' });
  L.build.forEach((st, i) => api(who, 'step', { i, tests: st.test.map((_, k) => k), answer: st.ask ? 'my answer' : '', fields: st.fields.map(() => '7') }));
  assert.ok(api(who, 'quiz', { answers: L.quiz.map((q) => q.answer) }).quiz.passed);
}
const ALL4 = { works: 4, concept: 3, own: 4 };

w.call(T, 'setup');
const cls = w.call(T, 'createClass', ['Period 3', 'g7']);
w.call(T, 'assignLessons', [cls.id, [LID], '2020-01-01', '']);                    // already past due
[[S, 'Sam K.'], [S2, 'Ava R.'], [S3, 'Eli P.']].forEach(([e, n]) => w.call(e, 'joinClass', [cls.code, n]));

// the default rubric: three rows of 1-4, the second about the lesson's big idea
const rb = w.g.rubric_(L);
assert.strictEqual(rb.map((r) => r.id).join(), 'works,concept,own');
assert.ok(rb.every((r) => r.levels.length === 4) && rb[1].label.includes(L.python), rb[1].label);
assert.ok(w.g.rubric_({ rubric: [{ id: 'x', label: 'X', levels: ['a', 'b', 'c', 'd'] }] }).length === 1);   // a lesson's own rubric

// share links: only a MakeCode *share* link counts
assert.strictEqual(w.g.makecodeId_('https://makecode.microbit.org/_7tRcYzDTxbhm'), '_7tRcYzDTxbhm');
assert.strictEqual(w.g.makecodeId_('https://makecode.microbit.org/#pub:_7tRcYzDTxbhm'), '_7tRcYzDTxbhm');
assert.strictEqual(w.g.makecodeId_('https://makecode.microbit.org/S12345-12345-12345-12345'), 'S12345-12345-12345-12345');
assert.strictEqual(w.g.makecodeId_('https://makecode.microbit.org/#editor'), '');
upToShip(S);
let r = api(S, 'ship', shipBody('https://makecode.microbit.org/#editor'));
assert.ok(r.ok === false && r.missing.some((m) => /share link/.test(m)), JSON.stringify(r.missing));

// ship: it goes to the teacher, and the lesson isn't complete yet
r = api(S, 'ship', shipBody());
assert.ok(r.shipped && r.review.status === 'submitted' && r.review.round === 1 && r.percent < 100 && !r.stages.ship, JSON.stringify(r));
let sam = w.g.loadStudent_(S);
assert.ok(!sam.progress[LID].completed_at && !sam.xp_keys['complete:' + LID] && !(sam.arcade || {}).bank);
let home = pageData(S, '/').data;
assert.ok(home.reviews.some((x) => x.lesson_id === LID && x.status === 'submitted'));
assert.ok(!home.rows[0].overdue, 'shipped before review: not overdue');
assert.ok(!home.next_up || home.next_up.lesson.id !== LID, 'next up skips work waiting for review');
// shipping again before the teacher looks keeps it round 1
assert.strictEqual(api(S, 'ship', shipBody()).review.round, 1);

// the queue: oldest first; a pair's project shows once
upToShip(S2);
assert.strictEqual(api(S3, 'partner', { action: 'pair', partner_id: S2 }).status, 'paired');
w.advance(1000);
assert.ok(api(S2, 'ship', shipBody('https://makecode.microbit.org/_Pair1234')).shipped);
w.advance(61000);
let q = w.call(T, 'reviewQueue', ['']).queue;
assert.strictEqual(q.length, 2, JSON.stringify(q));
assert.strictEqual(q[0].email, S);
assert.ok(q[1].partner && [S2, S3].includes(q[1].email));
assert.strictEqual(w.call(T, 'reviewQueue', ['nope']).queue.length, 0);
let tp = pageData(T, '/');
assert.ok(tp.nav.some((n) => n[1] === '📨 Review (2)'), JSON.stringify(tp.nav));
assert.strictEqual(tp.data.classes[0].waiting, 2);
const gb = w.call(T, 'gradebook', [cls.id]);
const cell = gb.grid[S + '|' + gb.cols[0].id];
assert.ok(cell.review === 'submitted' && !cell.late && cell.status !== 'complete', JSON.stringify(cell));

// the review page: the MakeCode project id, the checks, the rubric and the standards, and what's next
let work = w.call(T, 'reviewWork', [S, LID]);
assert.ok(work.project === '_Abc123XyZ' && work.status === 'submitted' && work.round === 1);
assert.ok(work.checks.steps_done === L.build.length && work.checks.quiz_best === L.quiz.length);
assert.ok(work.rubric.length === 3 && work.standards.length && work.standards[0].code && work.standards[0].text);
assert.ok(work.extensions[0].done && work.reflect.every((x) => x.a));
assert.ok(work.next && work.next.left === 1 && work.next.email !== S);
assert.ok(work.rest.length === 1 && work.rest[0].lesson_id === LID && work.rest[0].email !== S, JSON.stringify(work.rest));   // the page walks this list itself
const light = w.call(T, 'reviewWork', [work.rest[0].email, LID, true]);                   // loading the next project doesn't rebuild the queue
assert.ok(light.student.email === work.rest[0].email && light.rest.length === 0 && light.rubric.length === 3);
const rp = pageData(T, '/teacher/review/' + LID + '/' + encodeURIComponent(S));
assert.ok(rp.page === 'review' && rp.data.project === '_Abc123XyZ', rp.page);
assert.strictEqual(pageData(T, '/teacher/review').page, 'review-queue');

// grading needs a decision; approving needs every row; sending back needs feedback
assert.throws(() => w.call(T, 'gradeWork', [S, LID, { status: 'maybe' }]), /Approve it or send it back/);
assert.throws(() => w.call(T, 'gradeWork', [S, LID, { status: 'approved', scores: { works: 4 } }]), /Score each row/);
assert.throws(() => w.call(T, 'gradeWork', [S, LID, { status: 'returned', scores: {}, feedback: ' ' }]), /feedback/);
assert.throws(() => w.call(S, 'gradeWork', [S, LID, { status: 'approved', scores: ALL4 }]));                  // students can't

// sent back: the student sees it once in a pop-up, the lesson stays open for fixing
r = w.call(T, 'gradeWork', [S, LID, { status: 'returned', scores: { works: 2 }, feedback: 'The drop never speeds up. Add the speed-up from step 7.' }]);
assert.ok(r.ok && r.status === 'returned' && r.total === 2 && r.max === 12);
let sp = pageData(S, '/');
let news = sp.data.review_news;
assert.ok(news.length === 1 && news[0].status === 'returned' && /speeds up/.test(news[0].feedback) && news[0].rows[0].level, JSON.stringify(news));
assert.ok(sp.data.reviews.some((x) => x.status === 'returned'));
assert.ok(pageData(S, '/lessons/' + LID).data.review.status === 'returned');
assert.ok(w.call(S, 'api', ['/api/review', JSON.stringify({ action: 'seen', lesson: LID })]).body.ok);
assert.strictEqual(pageData(S, '/').data.review_news.length, 0);                                        // shown once
assert.ok(!w.g.loadStudent_(S).progress[LID].completed_at);
// shipping again after a send-back is round 2, and it's back in the queue
r = api(S, 'ship', shipBody('https://makecode.microbit.org/_Fixed12345'));
assert.ok(r.review.status === 'submitted' && r.review.round === 2 && r.review.history.length === 1, JSON.stringify(r.review));
w.advance(61000);
q = w.call(T, 'reviewQueue', ['']).queue;
assert.ok(q.some((x) => x.email === S && x.round === 2));

// approved: complete, with completion XP, badges and play time; the pop-up says so; the work is locked
const stale = JSON.parse(JSON.stringify(w.g.loadStudent_(S)));                // the student's own copy, before the grade
r = w.call(T, 'gradeWork', [S, LID, { status: 'approved', scores: ALL4, feedback: 'Great fix!' }]);
assert.ok(r.ok && r.total === 11);
sam = w.g.loadStudent_(S);
assert.ok(sam.progress[LID].completed_at && sam.xp_keys['complete:' + LID] && sam.badges.finisher && sam.arcade.bank === 300, JSON.stringify(sam.arcade));
assert.strictEqual(w.g.percent_(sam.progress[LID], L), 100);
// a student save in the same moment writes their older copy over it: the mailbox puts the grade back
w.g.saveStudent_(stale);
assert.strictEqual(w.g.loadStudent_(S).progress[LID].review.status, 'submitted');
sp = pageData(S, '/');
news = sp.data.review_news;
assert.ok(news.length === 1 && news[0].status === 'approved' && news[0].total === 11 && news[0].xp > 0 && news[0].badges.length, JSON.stringify(news));
sam = w.g.loadStudent_(S);
assert.ok(sam.progress[LID].review.status === 'approved' && sam.progress[LID].completed_at && sam.xp_keys['complete:' + LID]);
assert.ok(w.g.pendingGrades_(S)[LID], 'kept until a later read finds it saved');
pageData(S, '/');
assert.strictEqual(Object.keys(w.g.pendingGrades_(S)).length, 0, 'mailbox emptied once the file has it');
r = api(S, 'ship', { reflect: ['changed after approval'], submit: true });
assert.ok(r.locked && r.percent === 100 && r.stage === 'done');
assert.notStrictEqual(w.g.loadStudent_(S).progress[LID].reflect[0], 'changed after approval');
w.call(S, 'api', ['/api/review', JSON.stringify({ action: 'seen', lesson: LID })]);
assert.strictEqual(pageData(S, '/').data.review_news.length, 0);
assert.ok(pageData(S, '/map'));

// a pair: one review goes to both partners
const pair = w.call(T, 'reviewQueue', ['']).queue.find((x) => x.partner);
r = w.call(T, 'gradeWork', [pair.email, LID, { status: 'approved', scores: { works: 3, concept: 3, own: 3 }, feedback: 'Nice teamwork' }]);
assert.strictEqual(r.students.length, 2);
[S2, S3].forEach((e) => {
  const rec = w.g.loadStudent_(e);
  assert.ok(rec.progress[LID].review.status === 'approved' && rec.progress[LID].completed_at && rec.xp_keys['complete:' + LID], e);
});
w.advance(61000);
assert.strictEqual(w.call(T, 'reviewQueue', ['']).queue.length, 0);
assert.ok(pageData(T, '/').nav.some((n) => n[1] === '📨 Review'));

// work shipped before reviews existed stays complete (nothing is taken back)
const old = w.g.loadStudent_(S3);
delete old.progress[LID].review;
w.g.saveStudent_(old);
assert.strictEqual(w.g.reviewStatus_(old.progress[LID]), 'approved');
assert.strictEqual(w.g.percent_(old.progress[LID], L), 100);
assert.strictEqual(pageData(S3, '/lessons/' + LID).data.review.status, 'approved');

// two partners, one Chromebook: Max ships from his account; Zoe, on her own Chromebook later, links up with him at
// Ship it and gets the same project, share link and review, even though she had started a draft of her own
const MAX = 'max@students.school.org', ZOE = 'zoe@students.school.org';
w.call(MAX, 'joinClass', [cls.code, 'Max T.']);
w.call(ZOE, 'joinClass', [cls.code, 'Zoe W.']);
upToShip(MAX);
assert.ok(api(MAX, 'ship', shipBody('https://makecode.microbit.org/_MaxZoe1234')).shipped);
assert.strictEqual(w.g.loadStudent_(MAX).progress[LID].shipped_by, MAX);
api(ZOE, 'mission', { talk: 'Streetlights know when it gets dark.' });
api(ZOE, 'ship', { share: 'https://makecode.microbit.org/#editor', reflect: ['half an answer'] });      // her own unfinished draft
w.advance(61000);
const mates = api(ZOE, 'partner').classmates;
assert.ok(mates.find((m) => m.id === MAX).shipped, 'the picker shows who already shipped');
assert.strictEqual(api(ZOE, 'partner', { action: 'pair', partner_id: MAX }).status, 'paired');
const zoe = w.g.loadStudent_(ZOE).progress[LID];
assert.ok(zoe.share === 'https://makecode.microbit.org/_MaxZoe1234' && zoe.review.status === 'submitted' && zoe.shipped_by === MAX, JSON.stringify(zoe));
assert.strictEqual(pageData(ZOE, '/lessons/' + LID).data.shipped_by, 'Max T.');
assert.strictEqual(pageData(MAX, '/lessons/' + LID).data.shipped_by, null);                         // he shipped it himself
w.advance(61000);
q = w.call(T, 'reviewQueue', ['']).queue.filter((x) => [MAX, ZOE].includes(x.email));
assert.strictEqual(q.length, 1, 'one project for the pair');
r = w.call(T, 'gradeWork', [q[0].email, LID, { status: 'approved', scores: ALL4, feedback: 'Great teamwork' }]);
assert.strictEqual(r.students.length, 2);
assert.ok([MAX, ZOE].every((e) => w.g.loadStudent_(e).progress[LID].completed_at), 'both finish the lesson');

// the pair forgot to link up: Ben shipped, Cat (same Chromebook) never opened Ship it. The teacher links them on the
// review page, and the project, the share link and the review are Cat's too. Nobody has to ship anything again.
const BEN = 'ben@students.school.org', CAT = 'cat@students.school.org', DEE = 'dee@students.school.org';
w.call(BEN, 'joinClass', [cls.code, 'Ben K.']);
w.call(CAT, 'joinClass', [cls.code, 'Cat L.']);
w.call(DEE, 'joinClass', [cls.code, 'Dee M.']);
upToShip(BEN);
assert.ok(api(BEN, 'ship', shipBody('https://makecode.microbit.org/_BenCat12345')).shipped);
w.advance(61000);
let pw = w.call(T, 'reviewWork', [BEN, LID]);
assert.strictEqual(pw.partner, null);
assert.ok(pw.classmates.some((m) => m.id === CAT && m.name === 'Cat L.') && !pw.classmates.some((m) => m.id === BEN), 'the teacher can pick a classmate');
assert.throws(() => w.call(T, 'linkPartners', [BEN, LID, 'stranger@students.school.org']), /same class/);
assert.throws(() => w.call(BEN, 'linkPartners', [BEN, LID, CAT]), /teacher/i);
assert.strictEqual(w.call(T, 'linkPartners', [BEN, LID, CAT]).partner, 'Cat L.');
const cat = w.g.loadStudent_(CAT).progress[LID];
assert.ok(cat.share === 'https://makecode.microbit.org/_BenCat12345' && cat.partner === BEN && cat.shipped_by === BEN && cat.review.status === 'submitted', JSON.stringify(cat));
assert.strictEqual(w.g.loadStudent_(BEN).progress[LID].partner, CAT);
assert.strictEqual(pageData(CAT, '/lessons/' + LID).data.shipped_by, 'Ben K.');
pw = w.call(T, 'reviewWork', [BEN, LID]);
assert.ok(pw.partner === 'Cat L.' && pw.classmates.length && !pw.classmates.some((m) => m.id === CAT), 'a third person can still be added');
assert.throws(() => w.call(T, 'linkPartners', [BEN, LID, CAT]), /already linked/);
w.advance(61000);
assert.strictEqual(w.call(T, 'reviewQueue', ['']).queue.filter((x) => [BEN, CAT].includes(x.email)).length, 1, 'still one project to review');
r = w.call(T, 'gradeWork', [BEN, LID, { status: 'approved', scores: ALL4, feedback: 'Nice' }]);
assert.strictEqual(r.students.length, 2);
assert.ok(w.g.loadStudent_(CAT).progress[LID].completed_at, 'Cat finishes the lesson too');
// linked after the review: the result reaches the new partner, and it's news to her
upToShip(DEE);
assert.ok(api(DEE, 'ship', shipBody('https://makecode.microbit.org/_DeeEve12345')).shipped);
w.call(T, 'gradeWork', [DEE, LID, { status: 'approved', scores: ALL4, feedback: 'Lovely' }]);
api(DEE, 'mission', {});                                             // Dee's file picks the result up
const EVE = 'eve@students.school.org';
w.call(EVE, 'joinClass', [cls.code, 'Eve N.']);
w.advance(61000);
w.call(T, 'linkPartners', [DEE, LID, EVE]);
const eve = w.g.loadStudent_(EVE).progress[LID];
assert.ok(eve.review.status === 'approved' && eve.completed_at && !eve.review.seen && eve.share === 'https://makecode.microbit.org/_DeeEve12345', JSON.stringify(eve));
assert.ok(w.g.reviewNews_(w.g.loadStudent_(EVE)).length === 1, 'Eve gets the pop-up');

// a group of three: the teacher adds a third person, one row in the queue, one review for all three
const FAY = 'fay@students.school.org', GUS = 'gus@students.school.org', HAL = 'hal@students.school.org', IVY = 'ivy@students.school.org';
[[FAY, 'Fay O.'], [GUS, 'Gus P.'], [HAL, 'Hal Q.'], [IVY, 'Ivy R.']].forEach(([e, n]) => w.call(e, 'joinClass', [cls.code, n]));
upToShip(FAY);
assert.ok(api(FAY, 'ship', shipBody('https://makecode.microbit.org/_FayGusHal123')).shipped);
w.advance(61000);
w.call(T, 'linkPartners', [FAY, LID, GUS]);
pw = w.call(T, 'reviewWork', [FAY, LID]);
assert.ok(pw.partner === 'Gus P.' && pw.classmates.some((m) => m.id === HAL));
w.call(T, 'linkPartners', [FAY, LID, HAL]);
pw = w.call(T, 'reviewWork', [FAY, LID]);
assert.deepStrictEqual(pw.partner.split(' and ').sort(), ['Gus P.', 'Hal Q.']);
assert.strictEqual(pw.classmates.length, 0, 'a group of three is full');
assert.throws(() => w.call(T, 'linkPartners', [FAY, LID, IVY]), /full group/);
assert.throws(() => w.call(T, 'linkPartners', [DEE, LID, GUS]), /more than 3/);
const hal = w.g.loadStudent_(HAL).progress[LID], gus = w.g.loadStudent_(GUS).progress[LID];
assert.deepStrictEqual([hal.partner, hal.partner2].sort(), [FAY, GUS].sort());
assert.deepStrictEqual([gus.partner, gus.partner2].sort(), [FAY, HAL].sort());
assert.ok(hal.share === 'https://makecode.microbit.org/_FayGusHal123' && hal.review.status === 'submitted');
w.advance(61000);
const trio = w.call(T, 'reviewQueue', ['']).queue.filter((x) => [FAY, GUS, HAL].includes(x.email));
assert.strictEqual(trio.length, 1, 'three students, one project to review');
assert.deepStrictEqual((trio[0].partner || '').split(' and ').length, 2);
r = w.call(T, 'gradeWork', [GUS, LID, { status: 'approved', scores: ALL4, feedback: 'Great group work' }]);
assert.strictEqual(r.students.length, 3);
[FAY, GUS, HAL].forEach((e) => { api(e, 'mission', {}); assert.ok(w.g.loadStudent_(e).progress[LID].completed_at, e + ' finishes the lesson'); });

// a teacher previewing a lesson can't ship or review anything by accident
assert.ok(w.call(T, 'api', ['/api/review', JSON.stringify({ action: 'seen', lesson: LID })]).body.teacher);

// 📨 reviewing one class at a time: "Review" on a class shows that class, and "next" stays inside it
{
  const w2 = makeWorld(dist), T2 = w2.owner, api2 = (who, action, body) => w2.call(who, 'api', [`/api/lessons/${LID}/${action}`, JSON.stringify(body || {})]).body;
  w2.call(T2, 'setup');
  const A = w2.call(T2, 'createClass', ['Period 3', 'g7']), B = w2.call(T2, 'createClass', ['Period 5', 'g7']);
  const kids = { a1: A, a2: A, b1: B, b2: B };
  Object.keys(kids).forEach((k, i) => {
    const e = k + '@students.school.org';
    w2.call(e, 'joinClass', [kids[k].code, k.toUpperCase() + ' Kid']);
    api2(e, 'mission', { talk: 'We talked.' });
    L.build.forEach((st, j) => api2(e, 'step', { i: j, tests: st.test.map((_, n) => n), answer: st.ask ? 'my answer' : '', fields: st.fields.map(() => '7') }));
    api2(e, 'quiz', { answers: L.quiz.map((q) => q.answer) });
    w2.advance(1000);                                    // period 3 ships first, so it is the oldest work
    assert.ok(api2(e, 'ship', { share: 'https://makecode.microbit.org/_Scope' + (1000 + i), ext: [0], reflect: L.ship.reflect.map(() => 'I learned.'), partner_none: true, submit: true }).shipped);
  });
  w2.advance(61000);
  const all = w2.call(T2, 'reviewQueue', ['']), onlyB = w2.call(T2, 'reviewQueue', [B.id]);
  assert.strictEqual(all.queue.length, 4);
  assert.deepStrictEqual(onlyB.queue.map((x) => x.class_id), [B.id, B.id], 'a class\'s queue holds only that class');
  assert.deepStrictEqual([onlyB.counts[A.id], onlyB.counts[B.id], onlyB.total], [2, 2, 4]);
  // opened from period 5: the next project is the other period 5 one, never the older period 3 work
  let rv = w2.call(T2, 'reviewWork', ['b1@students.school.org', LID, false, B.id]);
  assert.deepStrictEqual([rv.scope.name, rv.next.email, rv.next.left, rv.waiting_all], ['Period 5', 'b2@students.school.org', 1, 4]);
  rv = w2.call(T2, 'reviewWork', ['b2@students.school.org', LID, false, B.id]);
  assert.strictEqual(rv.rest.length, 1);
  assert.strictEqual(rv.rest[0].email, 'b1@students.school.org');
  // with no class it is every class, oldest first, as before; a class that isn't there is treated as "all"
  rv = w2.call(T2, 'reviewWork', ['b1@students.school.org', LID, false, '']);
  assert.ok(rv.scope === null && rv.next.email === 'a1@students.school.org' && rv.next.left === 3);
  assert.strictEqual(w2.call(T2, 'reviewWork', ['b1@students.school.org', LID, false, 'nope']).scope, null);
  // the page address carries the class, and the menu data has every class's count for the class bar
  const html = w2.page(T2, '/teacher/review/' + LID + '/' + encodeURIComponent('b1@students.school.org') + '/in/' + B.id).getContent();
  const setup = Buffer.from(/<div id="ml-code" hidden>([^<]*)<\/div>/.exec(html)[1].split('.')[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  const ml = JSON.parse(setup.slice('window.ML='.length, setup.lastIndexOf(';')));
  assert.strictEqual(ml.data.scope.id, B.id);
  assert.deepStrictEqual(ml.classes.map((c) => [c.name, c.waiting]), [['Period 3', 2], ['Period 5', 2]]);
  assert.deepStrictEqual(ml.nav.filter((n) => !n[2]).map((n) => n[0]), ['/', '/teacher/review', '/lessons'], 'three everyday pages; the rest are under More');
  // ◀ ▶ on a student's page: the students before and after, in gradebook order
  const sd = w2.call(T2, 'studentDetail', [A.id, 'a2@students.school.org']);
  assert.deepStrictEqual([sd.around.n, sd.around.of, sd.around.prev.email, sd.around.next], [2, 2, 'a1@students.school.org', null]);
}

console.log('review checks passed');
