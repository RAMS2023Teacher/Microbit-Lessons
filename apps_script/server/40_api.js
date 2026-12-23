// ---------------------------------------------------------------- student API
// The lesson page calls api(path, body) through google.script.run (client/shim.js):
//   /api/lessons/<id>/mission  {talk}                         finish the Mission stage
//   /api/lessons/<id>/step     {i, tests, answer, fields}     tick off a Build step
//   /api/lessons/<id>/quiz     {answers}                      graded here, so answers never reach the browser
//   /api/lessons/<id>/ship     {share, ext, reflect, submit}  save Ship it (submit: true turns it in)
//   /api/lessons/<id>/partner  {action: pair|leave, partner_id}
//   /api/lessons/<id>/feedback {kind: step|quiz|rating, ...}   (60_feedback.js)
//   /api/avatar                {body, color, ...}
//   /api/shop/buy              {item: 'part:eyes:star' | 'power:turbo'}      (35_arcade.js)
//   /api/arcade/start, /api/arcade/finish {run_id, score}                    Robot Rush

function text_(v, max) {
  if (v == null) return '';
  if (typeof v !== 'string') throw badRequest_('Bad request');
  return v.slice(0, max || MAX_TEXT);
}

function newProgress_(L) {
  var p = { steps: {}, started_at: now_(), updated_at: now_() };
  if (L && L.layout) p.layout = L.layout.v;          // numbered for today's steps: nothing to move later
  return p;
}

/** Every student request: who they are, their record, the teacher's settings. */
function student_() {
  var me = whoIs_();
  if (!me.email) throw new Error('Sign in with your school Google account.');
  var rec = loadStudent_(me.email);
  if (!rec) throw new Error('Join your class first: open Maker Lab and enter your class code.');
  applyGrades_(rec);                              // the teacher's review decisions (62_review.js); saved with this request
  return { me: me, rec: rec, cfg: config_() };
}

function finish_(ctx, L, p, extra) {
  var pct = percent_(p, L);
  if (pct === 100 && !p.completed_at) p.completed_at = now_();
  p.updated_at = now_();
  var mate = mirrorToPartner_(ctx, L, p);       // working together: the partner gets the same work
  var rewards = syncRewards_(ctx.rec, ctx.cfg);
  saveStudent_(ctx.rec);
  var out = { ok: true, percent: pct, stages: stagesDone_(L, p), stage: currentStage_(L, p), rewards: rewards,
              lesson_xp: lessonXp_(ctx.rec, L.id), stars: lessonStars_(L, p), level: levelInfo_(ctx.rec.xp || 0) };
  if (mate) out.partner = mate;
  out.arcade = arcadeState_(ctx.rec, ctx.cfg);
  Object.keys(extra || {}).forEach(function (k) { out[k] = extra[k]; });
  return out;
}

/** One entry point for the lesson page. Returns {status, body} like an HTTP response. */
function api(path, bodyJson) {
  try {
    var body = bodyJson ? JSON.parse(bodyJson) : {};
    if (path === '/api/run') return runCall_(body);
    if (path === '/api/page') return { status: 200, body: pageApi_(body) };
    if (path === '/api/help') return { status: 200, body: helpApi_(body) };
    if (path === '/api/idle') return { status: 200, body: idleApi_(body) };
    if (path === '/api/review') return { status: 200, body: reviewApi_(body) };
    if (path === '/api/check') return { status: 200, body: checkApi_() };
    if (path === '/api/code') return { status: 200, body: codeApi_() };
    if (path === '/api/avatar') return apiAvatar_(body);
    if (/^\/api\/(shop\/buy|arcade\/start|arcade\/finish)$/.test(path)) {
      if (!whoIs_().teacher) { var held = student_(); diagHold_(held.rec, held.cfg); }
      return { status: 200, body: shopApi_(path, body) };
    }
    var m = /^\/api\/lessons\/([\w-]+)\/(mission|step|quiz|ship|partner|feedback)$/.exec(path);
    if (!m) return { status: 404, body: { error: 'Not found' } };
    var L = DATA.lessons[m[1]];
    if (!L) return { status: 404, body: { error: 'No such lesson' } };
    if (whoIs_().teacher && m[2] === 'feedback') return { status: 200, body: { ok: true, teacher: true } };
    if (whoIs_().teacher && m[2] !== 'quiz') return { status: 200, body: { ok: true, teacher: true } };   // previews don't save
    if (whoIs_().teacher) return { status: 200, body: { ok: true, quiz: gradeQuiz_(L, (body.answers || []).slice(0, L.quiz.length)) } };
    var ctx = student_();
    diagHold_(ctx.rec, ctx.cfg);                 // an open unit check comes first: no lesson work until it is handed in
    var p = ctx.rec.progress[L.id] || (ctx.rec.progress[L.id] = newProgress_(L));
    if (/^(mission|step|quiz|ship)$/.test(m[2])) teamUp_(ctx, L, p);     // 👥 a robot team's first save on a robot lesson links them
    return { status: 200, body: API_[m[2]](ctx, L, p, body) };
  } catch (e) {
    if (e && e.check_due) return { status: e.status, body: { ok: false, error: e.message, check_due: true } };
    if (e && e.status) return { status: e.status, body: { ok: false, error: e.message } };
    return { status: 400, body: { ok: false, error: (e && e.message) || 'Something went wrong.' } };
  }
}

// ---------------------------------------------------------------- every page action goes through api('/api/run')
// The browser calls only api(); this picks the function. (A browser holding an older copy of the page can't
// call a function google.script.run doesn't know about, so the pages never call the others directly.)
// Each function checks for itself who may use it (teacher_() or the signed-in student).
var RUN_ = {
  joinClass: function (a) { return joinClass(a[0], a[1]); },
  createClass: function (a) { return createClass(a[0], a[1]); },
  setClassGrade: function (a) { return setClassGrade(a[0], a[1]); },
  deleteClass: function (a) { return deleteClass(a[0], a[1]); },
  assignLessons: function (a) { return assignLessons(a[0], a[1], a[2], a[3], a[4]); },
  setDueDates: function (a) { return setDueDates(a[0], a[1]); },
  reviewQueue: function (a) { return reviewQueue(a[0]); },
  reviewWork: function (a) { return reviewWork(a[0], a[1], a[2]); },
  gradeWork: function (a) { return gradeWork(a[0], a[1], a[2]); },
  linkPartners: function (a) { return linkPartners(a[0], a[1], a[2]); },
  postRobotBuild: function (a) { return postRobotBuild(a[0], a[1]); },
  gradeRobotBuild: function (a) { return gradeRobotBuild(a[0], a[1], a[2]); },
  setRobotDue: function (a) { return setRobotDue(a[0], a[1], a[2]); },
  renameRobotBuild: function (a) { return renameRobotBuild(a[0], a[1], a[2]); },
  updateAssignment: function (a) { return updateAssignment(a[0], a[1], a[2], a[3]); },
  removeStudent: function (a) { return removeStudent(a[0], a[1]); },
  saveFeedback: function (a) { return saveFeedback(a[0], a[1], a[2]); },
  giveBonus: function (a) { return giveBonus(a[0], a[1], a[2], a[3]); },
  saveVideos: function (a) { return saveVideos(a[0], a[1]); },
  teacherHome: function () { return teacherHome(); },
  gradebook: function (a) { return gradebook(a[0]); },
  studentDetail: function (a) { return studentDetail(a[0], a[1]); },
  classroomPackage: function (a) { return classroomPackage(a[0], a[1], a[2]); },
  classroomPush: function (a) { return classroomPush(a[0]); },
  setRobotOpen: function (a) { return setRobotOpen(a[0], a[1]); },
  setSimple: function (a) { return setSimple(a[0], a[1], a[2]); },
  pickRobotChallenge: function (a) { return pickRobotChallenge(a[0], a[1]); },
  robotTeam: function (a) { return robotTeam(a[0], a[1]); },
  nameRobot: function (a) { return nameRobot(a[0], a[1]); },
  clearRobotNames: function (a) { return clearRobotNames(a[0], a[1]); },
  planRobot: function (a) { return planRobot(a[0]); },
  submitDiagnostic: function (a) { return submitDiagnostic(a[0], a[1]); },
  setDiagnostic: function (a) { return setDiagnostic(a[0], a[1], a[2]); },
  resetDiagnostic: function (a) { return resetDiagnostic(a[0], a[1], a[2]); },
  diagnosticReport: function (a) { return diagnosticReport(a[0]); },
  postToClassroom: function (a) { return postToClassroom(a[0], a[1], a[2]); },
  gradeToClassroom: function (a) { return gradeToClassroom(a[0], a[1], a[2]); },
  screenData: function (a) { return screenData(a[0]); },
  screenSave: function (a) { return screenSave(a[0], a[1]); },
  setTabIcon: function (a) { return setTabIcon(a[0], a[1]); },
  classroomCourses: function () { return classroomCourses(); },
  importClassroom: function (a) { return importClassroom(a[0]); },
  syncClassroom: function (a) { return syncClassroom(a[0]); },
  syncAllClassroom: function () { return syncAllClassroom(); },
  unlinkClassroom: function (a) { return unlinkClassroom(a[0]); },
  arcadeClass: function (a) { return arcadeClass(a[0], a[1], a[2]); },
  helpList: function (a) { return helpList(a[0]); },
  feedbackReport: function (a) { return feedbackReport(a[0]); },
  dataInfo: function () { return dataInfo(); },
  translate: function (a) { return translate(a[0], a[1]); },
  reportBug: function (a) { return reportBug(a[0]); },
  bugList: function () { return bugList(); },
  bugUpdate: function (a) { return bugUpdate(a[0], a[1]); },
  backupNow: function () { return backupNow(); },
  backupTick: function () { return backupTick(); },
  helpResolve: function (a) { return helpResolve(a[0], a[1]); },
};
// Teacher actions that read, change and save the settings file take turns (two tabs, like the class display and the
// class page, could otherwise save over each other). Slow ones (Google Classroom, giving everyone play time) don't.
var RUN_LOCKED_ = { createClass: 1, setClassGrade: 1, deleteClass: 1, assignLessons: 1, setDueDates: 1, linkPartners: 1, postRobotBuild: 1, setRobotDue: 1, renameRobotBuild: 1, updateAssignment: 1, removeStudent: 1,
                    saveFeedback: 1, giveBonus: 1, saveVideos: 1, screenSave: 1, setTabIcon: 1, postToClassroom: 1, setRobotOpen: 1, setSimple: 1, setDiagnostic: 1, robotTeam: 1 };
function runCall_(d) {
  var name = d && d.fn, fn = RUN_[name];
  if (!fn) return { status: 404, body: { ok: false, error: 'Maker Lab doesn\'t know "' + name + '". Reload the page; if it keeps happening, the files may be from different versions.' } };
  var args = (d.args || []).slice(0, 6);
  var locked = RUN_LOCKED_[name] || (name === 'arcadeClass' && args[1] !== 'gift');
  return { status: 200, body: { ok: true, value: locked ? withLock_(function () { return fn(args); }) : fn(args) } };
}

function badRequest_(msg) { var e = new Error(msg); e.status = 400; return e; }

var API_ = {
  mission: function (ctx, L, p, d) {
    if (d.talk !== undefined || !d.simple) p.talk = text_(d.talk, 2000);
    p.mission_done = String(p.talk || '').trim().length >= 3 || (!!d.simple && simpleFor_(ctx.rec, ctx.cfg, L.id));   // the no-scroll version has no partner question
    return finish_(ctx, L, p);
  },

  step: function (ctx, L, p, d) {
    var i = d.i, S = L.build[i];
    if (typeof i !== 'number' || !S) throw badRequest_('No such step');
    p.steps = p.steps || {};
    var row = p.steps[i] || {};
    if (d.tests !== undefined) row.tests = (d.tests || []).filter(function (t, k, all) {
      return typeof t === 'number' && t >= 0 && t < (S.test || []).length && all.indexOf(t) === k;
    });
    if (d.answer !== undefined) row.answer = text_(d.answer, 2000);
    if (d.fields !== undefined) row.fields = (d.fields || []).slice(0, (S.fields || []).length).map(function (f) { return text_(String(f == null ? '' : f), 200); });
    if (d.screens && simpleFor_(ctx.rec, ctx.cfg, L.id)) row.by_screens = true;      // the no-scroll version sends a step when its last screen is done
    row.done = stepComplete_(S, row);
    p.steps[i] = row;
    p.step_at = Math.max(p.step_at || 0, row.done ? Math.min(i + 1, L.build.length - 1) : i);
    return finish_(ctx, L, p, { step: i, step_done: row.done });
  },

  quiz: function (ctx, L, p, d) {
    var answers = d.answers;
    if (!Array.isArray(answers) || answers.length !== L.quiz.length) throw badRequest_('Answer every question first.');
    var g = gradeQuiz_(L, answers);
    p.quiz_answers = answers;
    if (!p.quiz_first) p.quiz_first = answers.slice();       // first try: the feedback report shows which questions trip students up
    p.quiz_score = g.score;
    p.quiz_total = g.total;
    p.quiz_best = Math.max(p.quiz_best || 0, g.score);
    p.quiz_attempts = (p.quiz_attempts || 0) + 1;
    return finish_(ctx, L, p, { quiz: g });
  },

  feedback: function (ctx, L, p, d) { return lessonFeedback_(ctx, L, d); },

  ship: function (ctx, L, p, d) {
    var status = reviewStatus_(p);
    if (status === 'approved') return finish_(ctx, L, p, { missing: [], shipped: true, locked: true, review: p.review || null });   // approved work is finished
    if (d.share !== undefined) p.share = text_(d.share, 300).trim();
    if (d.ext !== undefined) {
      p.ext = {};
      (d.ext || []).forEach(function (k) { if (typeof k === 'number' && ((L.ship || {}).extensions || [])[k]) p.ext[k] = true; });
    }
    if (d.reflect !== undefined) p.reflect = (d.reflect || []).slice(0, ((L.ship || {}).reflect || []).length).map(function (r) { return text_(String(r || ''), 2000); });
    var missing = shipMissing_(L, p, !!d.simple && simpleFor_(ctx.rec, ctx.cfg, L.id));
    if (d.submit) {
      if (missing.length) return finish_(ctx, L, p, { ok: false, missing: missing });
      var old = p.review || {}, again = status === 'returned' || status === 'draft';
      if (!p.first_shipped_at) p.first_shipped_at = p.shipped_at || old.submitted_at || now_();     // never changes: the order of a robot's abilities
      p.shipped_at = now_();
      p.shipped_by = ctx.rec.email;  // with a partner, one link counts for both: the other one sees who shipped it
      // shipping sends it to the teacher; shipping again after "sent back" is a new round
      p.review = { status: 'submitted', round: (old.round || 0) + (again || !old.round ? 1 : 0), submitted_at: p.shipped_at, history: old.history || [] };
    } else if (missing.length && p.shipped_at && status === 'submitted') {
      delete p.shipped_at;           // they changed something it needs: turn it in again
      p.review.status = 'draft';
    }
    return finish_(ctx, L, p, { missing: missing, shipped: !!p.shipped_at, review: p.review || null });
  },

  partner: function (ctx, L, p, d) {
    var me = ctx.rec.email;
    if (d.action === 'pair') {
      var email = String(d.partner_id || '').toLowerCase(), mine = mates_(p);
      if (mine.indexOf(email) >= 0) return partnerState_(ctx, L, p);
      if (mine.length >= GROUP_MAX_ - 1) throw badRequest_('Your group is full. A group can have ' + GROUP_MAX_ + ' people.');
      if (!classmates_(ctx).some(function (m) { return m.id === email; })) throw badRequest_('You can only partner with someone in your class.');
      var mate = partnerRecord_(ctx.cfg, email), theirs = mate.progress[L.id];
      var group = groupOf_(me, mine, email, theirs);     // everyone who would be working together
      if (group.length > GROUP_MAX_) {
        throw badRequest_(mine.length ? 'That classmate already has a partner, and a group can have only ' + GROUP_MAX_ + ' people.'
          : 'That classmate\'s group is full. A group can have ' + GROUP_MAX_ + ' people.');
      }
      mergeProgress_(p, theirs);
      setMates_(p, group.filter(function (e) { return e !== me; }));
      p.partner_by = me;                           // who picked whom: the others are told, and any of them can undo it
      ctx.new_group = true;                        // everyone in the new group gets the work, whoever they listed before
      finish_(ctx, L, p);                          // saves every file and gives XP to everyone
    } else if (d.action === 'leave' && mates_(p).length) {
      mates_(p).forEach(function (e) {             // the others stay together
        var other = loadStudent_(e), q = other && other.progress[L.id];
        if (q && mates_(q).indexOf(me) >= 0) {
          setMates_(q, mates_(q).filter(function (x) { return x !== me; }));
          saveStudent_(other);
        }
      });
      setMates_(p, []);
      delete p.team;
      if (teamWaiting_(ctx, L, {})) p.team_off = true;      // on a robot team: this lesson stays theirs alone
      saveStudent_(ctx.rec);
    } else if (d.action === 'leave' && teamWaiting_(ctx, L, p)) {       // "I'm doing this one alone", before the team was linked
      p.team_off = true;
      saveStudent_(ctx.rec);
    }
    return partnerState_(ctx, L, p);
  },
};

// ---------------------------------------------------------------- partners and groups of three (one Chromebook)
// The signed-in student picks a classmate. There's no accept step: the partner is sitting right there.
// Their progress for the lesson is combined, then every save is copied to the others' files.
// A lesson's progress lists the OTHER people in the group: p.partner, and p.partner2 for a group of three.
var GROUP_MAX_ = 3;

/** The classmates this student works with on a lesson: none, one, or two. */
function mates_(p) {
  return [p && p.partner, p && p.partner2].filter(function (e, i, all) { return !!e && all.indexOf(e) === i; });
}
function setMates_(p, list) {
  if (list[0]) p.partner = list[0]; else { delete p.partner; delete p.partner_by; }
  if (list[1]) p.partner2 = list[1]; else delete p.partner2;
}
/** Me, my partners, the classmate I'm adding and that classmate's partners: each email once. */
function groupOf_(me, mine, email, theirs) {
  var out = [];
  [me].concat(mine, [email], mates_(theirs)).forEach(function (e) { if (out.indexOf(e) < 0) out.push(e); });
  return out;
}
/** "Ava K." or "Ava K. and Ben T." */
function andList_(names) { return names.join(' and '); }
function mateNames_(cfg, p) { return mates_(p).map(function (e) { return partnerName_(cfg, e); }); }
function classmates_(ctx, lid) {
  var sum = summary_(), seen = {}, out = [];
  studentClassIds_(ctx.rec, ctx.cfg).forEach(function (cid) {
    classStudents_(ctx.cfg, sum, cid).forEach(function (s) {
      if (s.email === ctx.rec.email || seen[s.email]) return;
      seen[s.email] = 1;
      out.push({ id: s.email, name: s.name, shipped: !!(lid && ((s.lessons || {})[lid] || {}).shipped) });   // they turned this lesson in
    });
  });
  return out.sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()); });
}

function partnerName_(cfg, email) {
  var rec = loadStudent_(email);
  return (rec && rec.name) || rosterName_(cfg, email) || email;
}

function partnerRecord_(cfg, email) {
  var rec = loadStudent_(email);
  if (!rec) { rec = newStudent_(email); rec.name = rosterName_(cfg, email) || email.split('@')[0]; }
  return rec;
}

/** Combine two students' work on one lesson into a: whatever either of them finished counts. */
function mergeProgress_(a, b) {
  if (!b) return a;
  // They turned the project in and I didn't (two partners, one Chromebook): their submission is ours, link and review too
  if (b.shipped_at && b.share && !(a.shipped_at && a.share)) {
    ['share', 'reflect', 'shipped_at', 'first_shipped_at', 'shipped_by', 'completed_at'].forEach(function (k) { if (b[k] !== undefined) a[k] = JSON.parse(JSON.stringify(b[k])); });
    a.ext = JSON.parse(JSON.stringify(b.ext || {}));
    if (b.review) a.review = JSON.parse(JSON.stringify(b.review)); else delete a.review;
  }
  a.mission_done = !!(a.mission_done || b.mission_done);
  if (!a.talk && b.talk) a.talk = b.talk;
  a.steps = a.steps || {};
  Object.keys(b.steps || {}).forEach(function (k) {
    var mine = a.steps[k], theirs = b.steps[k];
    if (!mine || (!mine.done && theirs.done)) a.steps[k] = JSON.parse(JSON.stringify(theirs));
  });
  a.step_at = Math.max(a.step_at || 0, b.step_at || 0);
  if ((b.quiz_best || 0) > (a.quiz_best || 0)) {
    a.quiz_best = b.quiz_best; a.quiz_total = b.quiz_total; a.quiz_answers = b.quiz_answers; a.quiz_score = b.quiz_score;
  }
  a.quiz_attempts = Math.max(a.quiz_attempts || 0, b.quiz_attempts || 0);
  if (!a.quiz_first && b.quiz_first) a.quiz_first = b.quiz_first;
  a.ext = a.ext || {};
  Object.keys(b.ext || {}).forEach(function (k) { if (b.ext[k]) a.ext[k] = true; });
  if (!a.share && b.share) a.share = b.share;
  if (!a.review && b.review) a.review = JSON.parse(JSON.stringify(b.review));
  if (!(a.reflect || []).join('') && (b.reflect || []).join('')) a.reflect = b.reflect;
  ['shipped_at', 'first_shipped_at', 'completed_at', 'started_at'].forEach(function (f) {
    if (b[f] && (!a[f] || b[f] < a[f])) a[f] = b[f];
  });
  return a;
}

/** After any save: copy this lesson's work to the files of everyone in the group. Returns their names, or null. */
function mirrorToPartner_(ctx, L, p) {
  var list = mates_(p), me = ctx.rec.email;
  if (!list.length) return null;
  var recs = [];
  list.forEach(function (e) {
    var mate = partnerRecord_(ctx.cfg, e), theirs = mate.progress[L.id], tm = mates_(theirs);
    if (!ctx.new_group && tm.length && tm.indexOf(me) < 0) return;           // they left to work with someone else
    recs.push(mate);
  });
  var keep = recs.map(function (r) { return r.email; });
  if (keep.length !== list.length) setMates_(p, keep);
  recs.forEach(function (mate) {
    var theirs = mate.progress[L.id], copy = JSON.parse(JSON.stringify(p));
    setMates_(copy, [me].concat(keep).filter(function (e) { return e !== mate.email; }));
    if (theirs && theirs.quiz_first) copy.quiz_first = theirs.quiz_first;    // each keeps their own first try (feedback report)
    mate.progress[L.id] = copy;
    syncRewards_(mate, ctx.cfg);
    saveStudent_(mate);
  });
  return recs.length ? andList_(recs.map(function (r) { return r.name; })) : null;
}

/** On a robot lesson, the names of the robot team that will share it once the student starts (or '' for none). */
function teamWaiting_(ctx, L, p) {
  var T = ctx.rec.robot_team;
  if (!T || !(T.mates || []).length || (p && (p.team_off || mates_(p).length)) || !robotTeamLesson_(L)) return '';
  return andList_(T.mates.map(function (e) { return (T.names || {})[e] || partnerName_(ctx.cfg, e); }));
}

function partnerState_(ctx, L, p) {
  var list = mates_(p);
  if (!list.length) {
    var none = { status: 'none', classmates: classmates_(ctx, L.id) }, wait = teamWaiting_(ctx, L, p);
    if (wait) none.team_wait = wait;                                          // their robot team joins on the first save
    return none;
  }
  var names = mateNames_(ctx.cfg, p);
  var out = { status: 'paired', name: andList_(names), by_me: !p.partner_by || p.partner_by === ctx.rec.email };
  if (p.team) out.team = true;                                               // linked by their robot team, not picked in this lesson
  if (list.length < GROUP_MAX_ - 1) {                                        // room for one more: who could join
    out.can_add = true;
    out.classmates = classmates_(ctx, L.id).filter(function (m) { return list.indexOf(m.id) < 0; });
  }
  return out;
}

function apiAvatar_(d) {
  var me = whoIs_();
  if (me.teacher) return { status: 200, body: { ok: true, avatar: cleanAvatar_({ xp: 0 }, d, true).avatar, rewards: {} } };
  var ctx = student_();
  var r = cleanAvatar_(ctx.rec, d, false);
  if (r.error) return { status: 400, body: { ok: false, error: r.error } };
  ctx.rec.avatar = r.avatar;
  var rewards = syncRewards_(ctx.rec, ctx.cfg);
  saveStudent_(ctx.rec);
  return { status: 200, body: { ok: true, avatar: avatarOf_(ctx.rec), rewards: rewards } };
}

// ---------------------------------------------------------------- joining a class
function joinClass(code, name) {
  var me = whoIs_();
  if (!me.email) throw new Error('Sign in with your school Google account.');
  if (me.teacher) throw new Error('You are the teacher. Students join with the class code.');
  code = String(code || '').trim().toUpperCase();
  name = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  var cfg = config_();
  var cls = Object.keys(cfg.classes).map(function (k) { return cfg.classes[k]; }).filter(function (c) { return c.code === code; })[0];
  if (!cls) throw new Error('That class code was not found. Check it with your teacher.');
  var rec = loadStudent_(me.email) || newStudent_(me.email);
  if (name) rec.name = name;
  if (!rec.name) throw new Error('Type your first name and last initial.');
  if (rec.classes.indexOf(cls.id) < 0) rec.classes.push(cls.id);
  saveStudent_(rec);
  return { ok: true, class_name: cls.name };
}

// ---------------------------------------------------------------- setup
/** Run once from the editor (Run > setup). Makes the data folder, the settings file and the tab icon. */
function setup() {
  dataFolder_();
  studentFolder_();
  if (!readNamed_('config', null)) saveConfig_(emptyConfig_());
  logoUrl_();
  return 'Set up: the "' + DATA_FOLDER + '" folder in your Drive is ready.';
}
