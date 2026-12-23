// ---------------------------------------------------------------- lesson progress
// A lesson has four stages: Mission, Build (one step per screen), Quiz, Ship it.
// Progress for one lesson (rec.progress[lessonId]):
//   mission_done, talk                      the mission's partner question
//   steps: { "0": {tests: [0, 1], answer, fields: [...], done} }, step_at
//   quiz_answers, quiz_score, quiz_best, quiz_total, quiz_attempts
//   ext: { "0": true }, reflect: [...], share, shipped_at (sent to the teacher), review (62_review.js)
//   partner, partner2 (the others in a pair or a group of three: 40_api.js), started_at, updated_at, completed_at
//   steps[i].by_screens: that step was done in the no-scroll version (simpleFor_)
//   layout: which layout of the build the steps are numbered for (fixLayout_), when the lesson's steps have moved

var STAGES_ = [['mission', 'Mission', '🎯'], ['build', 'Build', '🛠️'], ['quiz', 'Quiz', '🧠'], ['ship', 'Ship it', '🚀']];
var SHARE_RE_ = /^https:\/\/(makecode\.microbit\.org|makecode\.com)\/[\w\-#?=&%.\/]+$/i;

/** A lesson whose build steps moved (L.layout, from `steps_moved:` in the lesson file): a student's saved answers
 *  follow their steps to the new numbers. A build that was finished stays finished: the added steps count as done.
 *  A step that was taken out (-1 in the map) doesn't count either way. */
function fixLayout_(L, p) {
  if (!L || !p || !L.layout || (p.layout || 1) >= L.layout.v) return p;
  for (var v = p.layout || 1; v < L.layout.v; v++) {
    var map = L.layout.moves[v - 1], old = p.steps || {}, steps = {}, finished = true;
    var count = v + 1 < L.layout.v ? L.layout.moves[v].length : L.build.length;      // steps in the next layout
    map.forEach(function (to, i) {
      if (to < 0) {                                  // the step was taken out: its answers are kept aside, never deleted
        if (old[i]) { p.steps_removed = p.steps_removed || {}; p.steps_removed[v + ':' + i] = old[i]; }
        return;
      }
      if (old[i]) steps[to] = old[i];
      if (!old[i] || !old[i].done) finished = false;
    });
    if (finished) for (var k = 0; k < count; k++) if (!steps[k]) steps[k] = { done: true, carried: true };
    p.steps = steps;
    if (typeof p.step_at === 'number') {             // where they were: that step, or the next one that is still there
      var at = Math.max(0, Math.min(p.step_at, map.length - 1));
      while (at < map.length - 1 && map[at] < 0) at++;
      p.step_at = Math.max(0, map[at]);
    }
  }
  p.layout = L.layout.v;
  return p;
}
function fixLayouts_(rec) {
  if (rec && rec.progress) Object.keys(rec.progress).forEach(function (lid) { fixLayout_(DATA.lessons[lid], rec.progress[lid]); });
  return rec;
}

function stepDone_(L, p, i) { return !!(p && p.steps && p.steps[i] && p.steps[i].done); }
function stepsDone_(L, p) { var n = 0; for (var i = 0; i < L.build.length; i++) if (stepDone_(L, p, i)) n++; return n; }
function quizPassed_(L, p) { return !!(p && p.quiz_total && p.quiz_best / p.quiz_total >= DATA.quiz_pass); }
function quizPerfect_(p) { return !!(p && p.quiz_total && p.quiz_best === p.quiz_total); }

/** Which stages are finished: {mission, build, quiz, ship}. Ship it is finished when the teacher approves the project. */
function stagesDone_(L, p) {
  return { mission: !!(p && p.mission_done), build: stepsDone_(L, p) === L.build.length, quiz: quizPassed_(L, p),
           ship: !!(p && p.shipped_at) && reviewStatus_(p) === 'approved' };
}

/** The first stage that isn't finished, or 'done'. */
function currentStage_(L, p) {
  var d = stagesDone_(L, p);
  for (var i = 0; i < STAGES_.length; i++) if (!d[STAGES_[i][0]]) return STAGES_[i][0];
  return 'done';
}

/** Percent done: the mission, every build step, the quiz and shipping each count as one part. */
function percent_(p, L) {
  if (!p) return 0;
  var d = stagesDone_(L, p), total = L.build.length + 3;
  return Math.round(100 * ((d.mission ? 1 : 0) + stepsDone_(L, p) + (d.quiz ? 1 : 0) + (d.ship ? 1 : 0)) / total);
}

/** 0-3 stars: perfect quiz · at least one extension · shipped. */
function lessonStars_(L, p) {
  if (!p) return 0;
  var ext = Object.keys(p.ext || {}).some(function (k) { return p.ext[k]; });
  return (quizPerfect_(p) ? 1 : 0) + (ext ? 1 : 0) + (p.shipped_at ? 1 : 0);
}

/** A step counts when every Test it box is ticked, its question is answered and its blanks are filled. */
function stepComplete_(S, row) {
  if (row.by_screens) return true;             // every screen of the no-scroll version was done
  var ticked = row.tests || [];
  for (var t = 0; t < (S.test || []).length; t++) if (ticked.indexOf(t) < 0) return false;
  if (S.ask && String(row.answer || '').trim().length < 2) return false;
  for (var f = 0; f < (S.fields || []).length; f++) if (!String((row.fields || [])[f] || '').trim()) return false;
  return true;
}

/** What's still missing before a project can be shipped (empty when it's ready). */
function shipMissing_(L, p, simple) {
  var out = [], ship = L.ship || {};
  if (!SHARE_RE_.test(String(p.share || ''))) out.push('Paste your MakeCode share link (it starts with https://makecode.microbit.org/).');
  else if (!makecodeId_(p.share)) out.push('That is the editor\'s address, not a share link. In MakeCode click Share, then Share Project, and copy the link it gives you (like https://makecode.microbit.org/_Ab12Cd34Ef56).');
  if ((ship.extensions || []).length && !Object.keys(p.ext || {}).some(function (k) { return p.ext[k]; })) out.push('Check at least one extension you added.');
  (ship.reflect || []).forEach(function (q, i) {
    if (simple && i) return;                     // the no-scroll version asks for one sentence
    if (String((p.reflect || [])[i] || '').trim().length < 3) out.push('Answer: ' + q);
  });
  return out;
}

/** Does this student see the no-scroll version of a lesson? The teacher turns it on for one class at a time. */
function simpleFor_(rec, cfg, lid) {
  return !!(DATA.simple || {})[lid] && !!rec && studentClassIds_(rec, cfg).some(function (c) { return (cfg.classes[c].simple || []).indexOf(lid) >= 0; });
}

function gradeQuiz_(L, answers) {
  var results = L.quiz.map(function (q, i) {
    return { correct: answers[i] === q.answer, answer: q.answer, why: q.why };
  });
  var score = results.filter(function (r) { return r.correct; }).length;
  return { score: score, total: L.quiz.length, results: results, passed: score / L.quiz.length >= DATA.quiz_pass };
}
