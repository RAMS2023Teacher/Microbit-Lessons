// ---------------------------------------------------------------- 📊 the unit check: the same questions before and after a unit
// A course can have a unit check (course/diagnostic.yaml -> DATA.diagnostics). The teacher opens "before" (pre) and
// later "after" (post) for a class. A student answers each one once. Nothing is graded and no answers are shown, so
// the second try measures what was learned and not what was remembered. The teacher's report (diagnosticReport)
// compares the two by student, by question and by standard, and lists what the unit doesn't teach or check.
//   class:   cfg.classes[cid].diag = { pre: true, post: true }            which ones are open
//   student: rec.diag = { pre: { at, a: { questionId: choice } }, post: … }   choice: 0-3, or -1 for "I don't know yet"

function diagPlan_(cid) { return (DATA.diagnostics || {})[cid || DATA.default_course] || null; }
var DIAG_NAMES_ = { pre: 'Before the unit', post: 'After the unit' };

/** Which checks are open for one class. Until the teacher changes it, "before" is open: every student is taken to
 *  it at their first sign-in, with nothing for the teacher to switch on (the way it first went wrong in Scratch Quest). */
var DIAG_AUTO_OPEN_ = true;      // the tests about other things turn this off (tests/apps_script_app/fake_google.js)
function diagClassOpen_(c) {
  var d = c.diag || (DIAG_AUTO_OPEN_ ? { pre: true } : {});
  return { pre: !!d.pre, post: !!d.post };
}

/** Which checks are open for this student: open in any class they are in (whose course has a unit check). */
function diagOpen_(rec, cfg) {
  var open = { pre: false, post: false };
  studentClassIds_(rec, cfg).forEach(function (c) {
    if (!diagPlan_(courseOfClass_(cfg, c))) return;
    var d = diagClassOpen_(cfg.classes[c]);
    if (d.pre) open.pre = true;
    if (d.post) open.post = true;
  });
  return open;
}

/** The check this student has to take now: 'pre', 'post' or ''. While there is one, it is REQUIRED: every page is the
 *  check (studentPage_), the menu is gone, and lesson work is refused (diagHold_) until it is handed in. */
function diagDue_(rec, cfg) {
  if (!diagPlan_(courseOf_(rec, cfg))) return '';
  var open = diagOpen_(rec, cfg), mine = rec.diag || {};
  return open.post && !mine.post ? 'post' : open.pre && !mine.pre && !mine.post ? 'pre' : '';
}
var DIAG_HOLD_MSG_ = 'Do the unit check first. Your lessons open again when you hand it in.';
function diagHold_(rec, cfg) {
  if (!diagDue_(rec, cfg)) return;
  var e = new Error(DIAG_HOLD_MSG_);
  e.status = 423; e.check_due = true;
  throw e;
}
/** Asked by every student page now and then (client/shim.js), so a student who is already on a page when the teacher
 *  opens a check is taken to it within a minute. Reads only the two cached records. */
function checkApi_() {
  var me = whoIs_();
  if (me.teacher || !me.email) return { ok: true, due: '' };
  var rec = loadStudent_(me.email);
  return { ok: true, due: rec && rec.name ? diagDue_(rec, config_()) : '' };
}

function diagScore_(D, a) {
  var n = 0;
  D.questions.forEach(function (q) { if (a && a[q.id] === q.answer) n++; });
  return n;
}

/** A student's two scores, and how each area changed. Shown only once the "after" check is done. */
function diagResult_(D, diag) {
  if (!diag || !diag.post) return null;
  var areas = [], by = {};
  D.questions.forEach(function (q) {
    var x = by[q.area];
    if (!x) { x = by[q.area] = { area: q.area, total: 0, pre: 0, post: 0 }; areas.push(x); }
    x.total++;
    if (diag.pre && diag.pre.a[q.id] === q.answer) x.pre++;
    if (diag.post.a[q.id] === q.answer) x.post++;
  });
  return { total: D.questions.length, pre: diag.pre ? diagScore_(D, diag.pre.a) : null, post: diagScore_(D, diag.post.a), areas: areas };
}

/** For the student's home page: is there a check to take now, and their growth once both are done. */
function diagHome_(rec, cfg, cid) {
  var D = diagPlan_(cid);
  if (!D) return null;
  var mine = rec.diag || {}, todo = diagDue_(rec, cfg);
  if (!todo && !mine.post) return null;
  return { title: D.title, minutes: D.minutes, count: D.questions.length, todo: todo, todo_name: DIAG_NAMES_[todo] || '', result: diagResult_(D, mine) };
}

/** The choices of one question in an order that is this student's own, and always the same for them. */
function diagShuffle_(seed, n) {
  var h = 2166136261, i, order = [];
  for (i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul ? Math.imul(h, 16777619) : (h * 16777619) | 0; }
  for (i = 0; i < n; i++) order.push(i);
  for (i = n - 1; i > 0; i--) {
    h = (h ^ (h >>> 15)) >>> 0; h = ((h * 1103515245 + 12345) & 0x7fffffff) >>> 0;
    var j = h % (i + 1), t = order[i]; order[i] = order[j]; order[j] = t;
  }
  return order;
}

/** The page a student answers on. The right answers never leave the server. */
function diagPage_(rec, cfg, which, preview) {
  var cid = courseOf_(rec, cfg), D = diagPlan_(cid);
  if (!D || !DIAG_NAMES_[which]) return null;
  var open = preview ? { pre: true, post: true } : diagOpen_(rec, cfg), mine = rec.diag || {};
  return { which: which, name: DIAG_NAMES_[which], title: D.title, minutes: D.minutes, open: !!open[which], taken: !!mine[which],
           result: diagResult_(D, mine),
           questions: !open[which] || mine[which] ? [] : D.questions.map(function (q) {
             return { id: q.id, q: q.q, code: q.code, choices: diagShuffle_((rec.email || 'preview') + '|' + q.id, q.choices.length).map(function (i) { return { i: i, text: q.choices[i] }; }) };
           }) };
}

/** A student hands in a check. Every question needs an answer; -1 is "I don't know yet". One try each. */
function submitDiagnostic(which, answers) {
  if (!DIAG_NAMES_[which]) throw new Error('No such check.');
  if (whoIs_().teacher) return { ok: true, teacher: true };
  var ctx = student_(), D = diagPlan_(courseOf_(ctx.rec, ctx.cfg));
  if (!D) throw new Error('This course has no unit check.');
  if (!diagOpen_(ctx.rec, ctx.cfg)[which]) throw new Error('This check is closed. Ask your teacher to open it.');
  var mine = ctx.rec.diag || (ctx.rec.diag = {});
  if (mine[which]) throw new Error('You already did this check.');
  var a = {}, missing = 0;
  D.questions.forEach(function (q) {
    var v = answers ? answers[q.id] : undefined;
    if (typeof v !== 'number' || v !== Math.floor(v) || v < -1 || v >= q.choices.length) missing++; else a[q.id] = v;
  });
  if (missing) throw new Error('Answer every question first. ' + missing + (missing === 1 ? ' is' : ' are') + ' left. You can choose "I don\'t know yet".');
  mine[which] = { at: now_(), a: a };
  saveStudent_(ctx.rec);
  return { ok: true, which: which, result: diagResult_(D, mine) };
}

// ---------------------------------------------------------------- the teacher's side
function setDiagnostic(cid, which, on) {
  var cfg = teacher_(), c = cfg.classes[cid];
  if (!c) throw new Error('No such class.');
  if (!DIAG_NAMES_[which]) throw new Error('No such check.');
  if (!diagPlan_(courseOfClass_(cfg, cid))) throw new Error('This class\'s course has no unit check yet.');
  var d = c.diag = diagClassOpen_(c);                  // from now on the teacher's own choice, not the starting one
  if (on) d[which] = true; else delete d[which];
  saveConfig_(cfg);
  return { ok: true, open: { pre: !!d.pre, post: !!d.post } };
}

/** Lets one student take a check again (they were absent-minded, or a friend typed for them). Their old answers go. */
function resetDiagnostic(cid, email, which) {
  var cfg = teacher_();
  if (!cfg.classes[cid]) throw new Error('No such class.');
  if (!DIAG_NAMES_[which]) throw new Error('No such check.');
  var rec = loadStudentFresh_(email);
  if (!rec || !rec.diag || !rec.diag[which]) throw new Error('That student has not done this check.');
  delete rec.diag[which];
  saveStudent_(rec);
  return { ok: true };
}

/** The questions on paper, with the answer key and the standard each one checks: for a principal, or a make-up on paper. */
function diagnosticPaper(cid) {
  var cfg = teacher_(), c = cfg.classes[cid];
  if (!c) throw new Error('No such class.');
  var D = diagPlan_(courseOfClass_(cfg, cid));
  if (!D) throw new Error('This class\'s course has no unit check yet.');
  var std = {};
  DATA.standards_all.forEach(function (s) { std[s.code] = s; });
  return { cls: { id: c.id, name: c.name }, title: D.title, minutes: D.minutes, course_name: DATA.courses[courseOfClass_(cfg, cid)].name,
           questions: D.questions.map(function (q, i) {
             return { n: i + 1, q: q.q, code: q.code, choices: q.choices, answer: q.answer, area: q.area, standard: q.standard, standard_text: (std[q.standard] || {}).text || '',
                      lessons: q.lessons.map(function (l) { return DATA.lessons[l].title; }) };
           }) };
}

function diagPct_(n, of) { return of ? Math.round(100 * n / of) : null; }

/** The report for one class: growth by student, by standard and by question, what it suggests, and what isn't covered. */
function diagnosticReport(cid) {
  var cfg = teacher_(), c = cfg.classes[cid];
  if (!c) throw new Error('No such class.');
  var course = courseOfClass_(cfg, cid), D = diagPlan_(course);
  if (!D) return { cls: { id: c.id, name: c.name }, none: true, course_name: DATA.courses[course].name };
  var sum = summary_(true), total = D.questions.length;        // fresh: students have often just handed it in
  var students = classStudents_(cfg, sum, cid).map(function (s) {
    var d = ((sum.students[s.email] || {}).diag) || {};
    var pre = d.pre ? diagScore_(D, d.pre.a) : null, post = d.post ? diagScore_(D, d.post.a) : null;
    return { email: s.email, name: s.name, pre: pre, post: post, pre_at: d.pre ? d.pre.at : '', post_at: d.post ? d.post.at : '',
             gain: pre != null && post != null ? post - pre : null, a: d, lessons: s.lessons || {} };
  });
  var preS = students.filter(function (s) { return s.pre != null; }), postS = students.filter(function (s) { return s.post != null; });
  var both = students.filter(function (s) { return s.gain != null; });
  // compare the same students: when some did both, the before and after numbers use only them
  var A = both.length ? both : preS, B = both.length ? both : postS;
  var avg = function (list, key) { return list.length ? Math.round(10 * list.reduce(function (t, s) { return t + s[key]; }, 0) / list.length) / 10 : null; };
  var right = function (list, which, q) { return list.filter(function (s) { return s.a[which].a[q.id] === q.answer; }).length; };
  var std = {};
  DATA.standards_all.forEach(function (s) { std[s.code] = s; });
  var finished = function (s, lid) { var x = s.lessons[lid]; return !!x && (x.pct === 100 || x.shipped); };

  var questions = D.questions.map(function (q, i) {
    var picks = function (list, which) {                          // the wrong choice picked most, and how many said "I don't know yet"
      var count = {}, dk = 0;
      list.forEach(function (s) { var v = s.a[which].a[q.id]; if (v === -1) dk++; else if (v !== q.answer) count[v] = (count[v] || 0) + 1; });
      var top = Object.keys(count).sort(function (x, y) { return count[y] - count[x]; })[0];
      return { dk: diagPct_(dk, list.length), wrong: top == null ? null : { text: q.choices[top], pct: diagPct_(count[top], list.length) } };
    };
    var pa = picks(A, 'pre'), pb = picks(B, 'post');
    return { n: i + 1, id: q.id, area: q.area, standard: q.standard, q: q.q, code: q.code, right: q.choices[q.answer],
             pre: A.length ? diagPct_(right(A, 'pre', q), A.length) : null, post: B.length ? diagPct_(right(B, 'post', q), B.length) : null,
             dk_pre: A.length ? pa.dk : null, dk_post: B.length ? pb.dk : null, wrong: B.length ? pb.wrong : A.length ? pa.wrong : null,
             lessons: q.lessons.map(function (l) { return { id: l, title: DATA.lessons[l].title }; }),
             reached: B.length ? B.filter(function (s) { return q.lessons.some(function (l) { return finished(s, l); }); }).length : null };
  });

  // by standard: every standard a lesson of this course claims, with its questions
  var R = robotPlan_(course), basics = R ? R.basics : null, taught = {}, codes = [];
  DATA.courses[course].order.forEach(function (lid) {
    (DATA.lessons[lid].standards_full || []).forEach(function (s) {
      if (!taught[s.code]) { taught[s.code] = []; codes.push(s.code); }
      taught[s.code].push(lid);
    });
  });
  D.questions.forEach(function (q) { if (!taught[q.standard]) { taught[q.standard] = []; codes.push(q.standard); } });
  codes.sort();
  var standards = codes.map(function (code) {
    var qs = D.questions.filter(function (q) { return q.standard === code; });
    var tally = function (list, which) { return list.length && qs.length ? diagPct_(qs.reduce(function (t, q) { return t + right(list, which, q); }, 0), list.length * qs.length) : null; };
    var pre = tally(A, 'pre'), post = tally(B, 'post');
    return { code: code, text: (std[code] || {}).text || '', topic: (std[code] || {}).topic || '', questions: qs.length,
             lessons: taught[code].map(function (l) { return { id: l, title: DATA.lessons[l].title }; }),
             choice_only: !!basics && taught[code].length > 0 && taught[code].every(function (l) { return basics.indexOf(l) < 0 && l !== R.final.lesson; }),
             pre: pre, post: post, gain: pre != null && post != null && both.length ? post - pre : null };
  });

  var bands = { up_big: 0, up: 0, same: 0, down: 0 };            // how much each student who did both changed, in questions
  both.forEach(function (s) { bands[s.gain >= Math.ceil(total * 0.2) ? 'up_big' : s.gain > 0 ? 'up' : s.gain === 0 ? 'same' : 'down']++; });
  // The SLG goal, the same in all of the teacher's apps: 80% or more after the unit, or 30 percentage points of growth.
  // Counted in whole questions (8 of 10 is exactly 80%).
  var bar = Math.ceil(total * 8 / 10), grow = Math.ceil(total * 3 / 10);
  var meets = function (s) { return s.pre != null && s.post != null ? (s.post >= bar || s.post - s.pre >= grow) : null; };
  var totals = { students: students.length, pre_n: preS.length, post_n: postS.length, both_n: both.length, total: total,
                 pre_avg: avg(A, 'pre'), post_avg: avg(B, 'post'), gain_avg: both.length ? Math.round(10 * (avg(both, 'post') - avg(both, 'pre'))) / 10 : null,
                 bands: bands, big: Math.ceil(total * 0.2), bar: bar,
                 bar_pre: A.filter(function (s) { return s.pre >= bar; }).length, bar_post: B.filter(function (s) { return s.post >= bar; }).length,
                 grow: grow, met_n: both.filter(function (s) { return meets(s); }).length };

  var taughtSet = {};
  codes.forEach(function (x) { if (taught[x].length) taughtSet[x] = 1; });
  var topics = [], byTopic = {};
  DATA.standards_all.forEach(function (s) {
    if (taughtSet[s.code]) return;
    if (!byTopic[s.topic]) { byTopic[s.topic] = { topic: s.topic, standards: [] }; topics.push(byTopic[s.topic]); }
    byTopic[s.topic].standards.push({ code: s.code, text: s.text });
  });
  return { cls: { id: c.id, name: c.name }, title: D.title, minutes: D.minutes, open: diagClassOpen_(c),
           course_name: DATA.courses[course].name, totals: totals, questions: questions, standards: standards,
           students: students.map(function (s) { return { email: s.email, name: s.name, pre: s.pre, post: s.post, gain: s.gain, met: meets(s), pre_at: s.pre_at, post_at: s.post_at }; }),
           findings: diagFindings_(totals, standards, questions, both.length, B.length, A.length),
           not_taught: topics, framework_total: DATA.standards_all.length };
}

/** Plain sentences a teacher can act on, worked out from the numbers. Each says what it is based on. */
function diagFindings_(T, standards, questions, bothN, postN, preN) {
  var out = [], withQ = standards.filter(function (s) { return s.questions > 0; });
  var names = function (list) { return list.map(function (s) { return s.code + ' (' + s.topic + ')'; }).join(', '); };
  var add = function (kind, title, text) { out.push({ kind: kind, title: title, text: text }); };
  if (!preN && !postN) return out;
  var few = Math.max(preN, postN) < 5;
  if (few) add('note', 'Only a few students so far', 'With fewer than 5 students, one student changes every percentage a lot. Read these as a first look.');
  if (!postN) {
    var known = withQ.filter(function (s) { return s.pre >= 70; }), unknown = withQ.filter(function (s) { return s.pre != null && s.pre < 30; });
    if (known.length) add('good', 'Students already know this', names(known) + ': 70% or more right before the unit. You can move faster here.');
    if (unknown.length) add('watch', 'New to almost everyone', names(unknown) + ': under 30% right before the unit. Plan the most time here.');
    var guess = questions.filter(function (q) { return q.wrong && q.wrong.pct >= 30; });
    guess.slice(0, 3).forEach(function (q) { add('watch', 'A wrong idea to plan for (question ' + q.n + ')', q.wrong.pct + '% chose “' + stripTags_(q.wrong.text) + '”. The right answer is “' + stripTags_(q.right) + '”.'); });
    return out;
  }
  var low = withQ.filter(function (s) { return s.post != null && s.post < 60; });
  var flat = withQ.filter(function (s) { return s.gain != null && s.gain < 10 && s.post < 80; });
  var best = withQ.filter(function (s) { return s.gain != null && s.gain >= 30; });
  if (best.length) add('good', 'Biggest growth', names(best) + ': up 30 points or more. What you did here worked.');
  if (low.length) add('fix', 'Still low after the unit', names(low) + ': under 60% right after the unit. Reteach, or teach it a different way next time.');
  if (flat.length) add('fix', 'Little or no growth', names(flat) + ': up less than 10 points. The lessons that claim this standard may practise it without teaching it directly.');
  questions.filter(function (q) { return q.post != null && q.post < 60 && q.wrong && q.wrong.pct >= 25; }).slice(0, 4).forEach(function (q) {
    add('fix', 'A wrong idea that is still there (question ' + q.n + ')', q.wrong.pct + '% chose “' + stripTags_(q.wrong.text) + '” after the unit. The right answer is “' + stripTags_(q.right) + '”.');
  });
  questions.filter(function (q) { return bothN && q.pre != null && q.post != null && q.post < q.pre - 5; }).slice(0, 3).forEach(function (q) {
    add('fix', 'Went down (question ' + q.n + ')', q.pre + '% right before, ' + q.post + '% after. Check how the question reads, and how the lesson explains it.');
  });
  var unreached = questions.filter(function (q) { return q.reached != null && postN && q.reached < postN / 2; });
  if (unreached.length) add('watch', 'Few students finished the lesson for ' + (unreached.length === 1 ? 'question ' : 'questions ') + unreached.map(function (q) { return q.n; }).join(', '),
    'Fewer than half the students finished a lesson that teaches ' + (unreached.length === 1 ? 'it' : 'these') + '. A low score there is about which lessons students got to, not how they were taught.');
  return out;
}
function stripTags_(s) { return String(s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'); }
