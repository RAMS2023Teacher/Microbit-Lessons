// ---------------------------------------------------------------- Google Classroom: post assignments and draft grades
// For classes linked to a Classroom course (47_classroom.js). Uses the Classroom advanced service as the teacher,
// with the scope classroom.coursework.students (appsscript.json in INSTALL.md).
//
// Google only lets a script change grades on coursework that the same script created. So Maker Lab posts the
// assignment itself (postToClassroom) and keeps its Classroom id on the Maker Lab assignment:
//   a.classroom = { course_id, work_id, link, points, posted_at }
// Grades are saved as DRAFT grades: students see them when the teacher presses Return in Classroom.

function classroomWork_() {
  var api = classroomApi_();
  if (!api.Courses.CourseWork || !api.Courses.CourseWork.StudentSubmissions) {
    throw new Error('The Google Classroom service is missing its assignment tools. Replace appsscript.json with the one in INSTALL.md.');
  }
  return api;
}

/** Google's permission errors, in words a teacher can act on. */
function classroomError_(e) {
  var msg = String((e && e.message) || e);
  if (/insufficient|scope|permission|PERMISSION_DENIED|not have permission|ProjectPermissionDenied/i.test(msg)) {
    return 'Maker Lab isn\'t allowed to post to Google Classroom yet. Replace appsscript.json with the one in INSTALL.md, save, ' +
      'run checkInstall once and allow access, then make a new deployment version. (Google said: ' + msg.slice(0, 160) + ')';
  }
  return msg.slice(0, 300);
}

function linkedCourse_(cfg, cid) {
  var cls = cfg.classes[cid];
  if (!cls) throw new Error('No such class.');
  if (!cls.classroom || !cls.classroom.id) throw new Error('This class is not linked to Google Classroom. Link it on the Import classes page first.');
  return cls.classroom.id;
}

/** Due at the end of that day in the script's time zone, as Classroom wants it (UTC). Null for no date or a past date. */
function classroomDue_(due) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(due || ''));
  if (!m) return null;
  var end = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 0);
  if (end.getTime() <= new Date(now_()).getTime() + 5 * 60000) return null;        // Classroom refuses due dates in the past
  return { dueDate: { year: end.getUTCFullYear(), month: end.getUTCMonth() + 1, day: end.getUTCDate() },
           dueTime: { hours: end.getUTCHours(), minutes: end.getUTCMinutes() } };
}

/** Changes the due date of an assignment that is already in Classroom to a.due. Returns '' when done, or what went wrong.
 *  Maker Lab's own date is kept either way, so the two can differ only when this says so. */
function classroomSetDue_(a) {
  var g = a.classroom, due = classroomDue_(a.due);
  if (a.due && !due) return 'saved in Maker Lab, but Google Classroom doesn\'t take a due date in the past, so Classroom still shows its old date.';
  try {
    // with no dueDate in the body, the mask clears the date in Classroom
    classroomWork_().Courses.CourseWork.patch(due || {}, g.course_id, g.work_id, { updateMask: 'dueDate,dueTime' });
    return '';
  } catch (e) {
    var msg = String((e && e.message) || e);
    if (/not ?found|404|requested entity/i.test(msg)) return 'saved in Maker Lab, but this assignment isn\'t in Google Classroom any more (was it deleted there?).';
    return 'saved in Maker Lab, but not in Google Classroom. ' + classroomError_(e);
  }
}

/** What the Google Classroom page shows: this class's assignments and whether each is in Classroom yet. */
function classroomPush(cid) {
  var cfg = teacher_(), cls = cfg.classes[cid];
  if (!cls) throw new Error('No such class.');
  return { linked: cls.classroom ? { name: cls.classroom.name, section: cls.classroom.section || '', link: cls.classroom.link || '' } : null,
           points: cfg.classroom_points || 100,
           work: cfg.assignments.filter(function (a) { return a.class_id === cid && DATA.lessons[a.lesson_id]; }).map(function (a) {
             var L = DATA.lessons[a.lesson_id], g = a.classroom || null;
             return { id: a.id, lesson_id: L.id, title: L.number + '. ' + L.title, due: a.due || '',
                      posted: g ? { link: g.link || '', points: g.points, at: g.posted_at } : null };
           }),
           robot: robotWork_(cfg, cid) };
}

/** Posts Maker Lab assignments (by assignment id) to the linked Classroom course, worth `points` each. */
function postToClassroom(cid, aids, points) {
  var cfg = teacher_(), courseId = linkedCourse_(cfg, cid), api = classroomWork_();
  var max = Math.min(1000, Math.max(1, Math.round(Number(points) || cfg.classroom_points || 100)));     // 0: the points used last time
  var want = {}, posted = 0, errors = [], base = ScriptApp.getService().getUrl();
  (aids || []).forEach(function (id) { want[String(id)] = 1; });
  cfg.assignments.forEach(function (a) {
    var L = DATA.lessons[a.lesson_id];
    if (a.class_id !== cid || !want[a.id] || !L || a.classroom) return;
    var title = L.number + '. ' + L.title;
    var body = { title: title, workType: 'ASSIGNMENT', state: 'PUBLISHED', maxPoints: max,
                 description: (L.tagline ? L.tagline + '.\n\n' : '') + (a.note ? a.note + '\n\n' : '') +
                   'Do this lesson in micro:bit Maker Lab. Open the link, signed in to your school account. ' +
                   'Your teacher grades it in Maker Lab, and the grade shows up here.',
                 materials: [{ link: { url: base + '?p=' + encodeURIComponent('/lessons/' + L.id) } }] };
    var due = classroomDue_(a.due);
    if (due) { body.dueDate = due.dueDate; body.dueTime = due.dueTime; }
    try {
      var w = api.Courses.CourseWork.create(body, courseId);
      a.classroom = { course_id: courseId, work_id: w.id, link: w.alternateLink || '', points: max, posted_at: now_() };
      posted++;
    } catch (e) { errors.push(title + ': ' + classroomError_(e)); }
  });
  cfg.classroom_points = max;
  saveConfig_(cfg);
  var out = classroomPush(cid);
  out.posted = posted; out.errors = errors;
  return out;
}

/** A student's score for a lesson, 0-100, or null when there is nothing to grade yet. how: rubric | complete | quiz | both */
function classroomScore_(L, p, how) {
  if (!p) return null;
  var pct = percent_(p, L);
  var quiz = p.quiz_total ? Math.round(100 * (p.quiz_best || 0) / p.quiz_total) : null;
  if (how === 'rubric') {
    var r = p.review || {};
    return r.status === 'approved' && r.max ? Math.round(100 * r.total / r.max) : null;      // only projects you approved
  }
  if (!pct && quiz === null) return null;
  if (how === 'complete') return pct;
  if (how === 'quiz') return quiz;
  return quiz === null ? null : Math.round((pct + quiz) / 2);
}

/** Saves draft grades in Classroom for one posted assignment. Reads each student's file, so it is always up to date. */
function gradeToClassroom(cid, aid, how) {
  if (['rubric', 'complete', 'quiz', 'both'].indexOf(how) < 0) throw new Error('Pick how to score.');
  var cfg = teacher_(), courseId = linkedCourse_(cfg, cid), api = classroomWork_();
  var a = cfg.assignments.filter(function (x) { return x.id === String(aid) && x.class_id === cid; })[0];
  if (!a || !DATA.lessons[a.lesson_id]) throw new Error('No such assignment.');
  if (!a.classroom || a.classroom.course_id !== courseId) throw new Error('Post this assignment to Google Classroom first.');
  var L = DATA.lessons[a.lesson_id], points = a.classroom.points || 100, title = L.number + '. ' + L.title;
  var out = { id: a.id, title: title, sent: 0, same: 0, none: 0, unmatched: 0, errors: [] };
  classroomDraft_(api, courseId, a.classroom.work_id, points, function (email) {
    var rec = loadStudentFresh_(email);
    if (!rec) return { score: null, name: email };
    applyGrades_(rec);                                                  // a review that hasn't reached their file yet still counts
    return { score: classroomScore_(L, rec.progress[L.id], how), name: rec.name || email };
  }, out);
  return out;
}

/** Saves draft grades for one piece of Classroom coursework. scoreOf(email) gives { score: 0-100 or null, name }.
 *  Counts what happened in out: sent, same (already that grade), none (nothing to grade), unmatched, errors. */
function classroomDraft_(api, courseId, workId, points, scoreOf, out) {
  try {
    var byUser = {}, token = null;                                      // Classroom's id for each student -> their email
    do {
      var rs = api.Courses.Students.list(courseId, { pageSize: 100, pageToken: token || undefined });
      (rs.students || []).forEach(function (s) {
        var email = String(((s.profile || {}).emailAddress) || '').trim().toLowerCase();
        if (email && s.userId) byUser[s.userId] = email;
      });
      token = rs.nextPageToken;
    } while (token);
    var subs = [];
    token = null;
    do {
      var r = api.Courses.CourseWork.StudentSubmissions.list(courseId, workId, { pageSize: 100, pageToken: token || undefined });
      (r.studentSubmissions || []).forEach(function (s) { subs.push(s); });
      token = r.nextPageToken;
    } while (token);
    subs.forEach(function (sub) {
      var email = byUser[sub.userId];
      if (!email) { out.unmatched++; return; }
      var got = scoreOf(email);
      if (got.score === null) { out.none++; return; }
      var grade = Math.round(got.score * points) / 100;
      if (sub.draftGrade === grade) { out.same++; return; }
      try {
        api.Courses.CourseWork.StudentSubmissions.patch({ draftGrade: grade }, courseId, workId, sub.id, { updateMask: 'draftGrade' });
        out.sent++;
      } catch (e) { out.errors.push(got.name + ': ' + classroomError_(e)); }
    });
  } catch (e) { out.errors.push(classroomError_(e)); }
  return out;
}

// ---------------------------------------------------------------- 🤖 the robot build in Classroom
// In the robot build every student chooses different lessons, so one assignment per lesson would leave most of them
// empty for most students. Instead Maker Lab posts SLOTS: "Ability 1", "Ability 2", ... and the final lesson, all
// under one Classroom topic. Each slot is its own assignment with its own grade:
//   a student's grade for Ability k is the k-th ability project they shipped (robotTurnedIn_, 32_robot.js),
//   and the final slot is the course's final lesson.
// An ability lesson that already has its own Classroom assignment in this class doesn't fill a slot (no double grade).
// The teacher names the unit (the Classroom topic) and the prefix in front of every assignment's title, when posting
// or later (renameRobotBuild). Both start as "🤖 Robot Build".
// Kept on the class:  cls.robot_work = { course_id, topic_id, topic_name, prefix, slots: [{ key: '1'|'2'|...|'final', due, classroom }] }
var ROBOT_TOPIC_ = '🤖 Robot Build';

function robotSlotLabel_(R, key) {
  if (key === 'final') { var FL = DATA.lessons[R.final.lesson]; return FL ? FL.title : 'Final project'; }
  return 'Ability ' + key;
}
function robotTopicName_(rw) { return (rw && rw.topic_name) || ROBOT_TOPIC_; }
function robotPrefix_(rw) { return rw && typeof rw.prefix === 'string' ? rw.prefix : ROBOT_TOPIC_; }
/** "Unit 3: Ability 1". A prefix that already ends in punctuation ("Unit 3 -") is joined with a space; none = no prefix. */
function robotSlotTitle_(R, key, rw) {
  var pre = robotPrefix_(rw), label = robotSlotLabel_(R, key);
  return !pre ? label : pre + (/[:\-–—|>·•]$/.test(pre) ? ' ' : ': ') + label;
}
/** A name typed by the teacher: one line, trimmed, not too long. */
function robotName_(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max); }

/** Ability lessons that have their own assignment in Classroom for this class: { lessonId: 1 }. */
function robotOwnWork_(cfg, cid, R) {
  var mine = {}, own = {};
  R.abilities.forEach(function (a) { a.lessons.forEach(function (id) { mine[id] = 1; }); });
  cfg.assignments.forEach(function (a) { if (a.class_id === cid && a.classroom && mine[a.lesson_id]) own[a.lesson_id] = 1; });
  return own;
}

/** A student's score (0-100 or null) for one slot. */
function robotSlotScore_(R, prog, key, how, skip) {
  prog = prog || {};
  if (key === 'final') { var FL = DATA.lessons[R.final.lesson]; return FL ? classroomScore_(FL, prog[R.final.lesson], how) : null; }
  var t = robotTurnedIn_(R, prog, skip)[Number(key) - 1], best = null;
  if (!t) return null;
  t.lessons.forEach(function (id) {                                     // an ability with two lessons: the better one counts
    var sc = classroomScore_(DATA.lessons[id], prog[id], how);
    if (sc !== null && (best === null || sc > best)) best = sc;
  });
  return best;
}

/** The robot build on the Google Classroom page: null when this class's course has no robot build. */
function robotWork_(cfg, cid) {
  var R = robotPlan_(courseOfClass_(cfg, cid));
  if (!R) return null;
  var rw = cfg.classes[cid].robot_work || {}, own = robotOwnWork_(cfg, cid, R);
  return { max: R.abilities.length, suggest: R.final.needs.length + R.final.more, final_label: robotSlotLabel_(R, 'final'),
           topic_name: robotTopicName_(rw), prefix: robotPrefix_(rw), default_name: ROBOT_TOPIC_, topic: !!rw.topic_id, topic_note: rw.topic_note || '',
           own: Object.keys(own).map(function (id) { return DATA.lessons[id].title; }),
           slots: (rw.slots || []).map(function (sl) {
             return { key: sl.key, label: robotSlotLabel_(R, sl.key), title: robotSlotTitle_(R, sl.key, rw), due: sl.due || '',
                      posted: { link: sl.classroom.link || '', points: sl.classroom.points, at: sl.classroom.posted_at } };
           }) };
}

/** The Classroom topic that keeps the robot build together: makes it, or finds it when it is already there. */
function robotTopic_(api, courseId, name) {
  if (!api.Courses.Topics) throw new Error('The Google Classroom service has no topic tools here.');
  try { return api.Courses.Topics.create({ name: name }, courseId).topicId; }
  catch (e) {
    if (!/already ?exists|ALREADY_EXISTS|409/i.test(String((e && e.message) || e))) throw e;
    var token = null;
    do {
      var r = api.Courses.Topics.list(courseId, { pageSize: 100, pageToken: token || undefined });
      var hit = (r.topic || r.topics || []).filter(function (t) { return t.name === name; })[0];
      if (hit) return hit.topicId;
      token = r.nextPageToken;
    } while (token);
    throw e;
  }
}

/** Posts the robot build: o = { abilities: how many ability slots, final: true/false, points, dues: { key: 'YYYY-MM-DD' },
 *  topic: the unit's name (the Classroom topic), prefix: in front of every title ('' = none) }.
 *  Slots already in Classroom are left alone, so this also adds a slot later or tries the topic again. The names are
 *  taken only while nothing is in Classroom yet; after that, renameRobotBuild changes them. */
function postRobotBuild(cid, o) {
  var cfg = teacher_(), courseId = linkedCourse_(cfg, cid), api = classroomWork_(), cls = cfg.classes[cid];
  var R = robotPlan_(courseOfClass_(cfg, cid));
  if (!R) throw new Error('This class\'s course has no robot build.');
  o = o || {};
  var rw = cls.robot_work && cls.robot_work.course_id === courseId ? cls.robot_work : { course_id: courseId, slots: [] };   // linked to another course since: start again
  cls.robot_work = rw;
  var n = Math.min(R.abilities.length, Math.max(0, Math.round(Number(o.abilities) || 0)));
  var max = Math.min(1000, Math.max(1, Math.round(Number(o.points) || cfg.classroom_points || 100)));
  var keys = [], have = {}, posted = 0, errors = [], base = ScriptApp.getService().getUrl(), dues = o.dues || {};
  for (var i = 1; i <= n; i++) keys.push(String(i));
  if (o.final !== false) keys.push('final');
  rw.slots.forEach(function (sl) { have[sl.key] = 1; });
  if (!rw.slots.length && !rw.topic_id) {
    if (o.topic !== undefined) rw.topic_name = robotName_(o.topic, 100) || ROBOT_TOPIC_;
    if (o.prefix !== undefined) rw.prefix = robotName_(o.prefix, 60);
  }
  if (!rw.topic_id) {
    try { rw.topic_id = robotTopic_(api, courseId, robotTopicName_(rw)); rw.topic_note = ''; }
    catch (e) {
      var msg = String((e && e.message) || e);
      rw.topic_note = /insufficient|scope|permission|PERMISSION_DENIED|topic tools/i.test(msg)
        ? 'Maker Lab isn\'t allowed to make Classroom topics yet. In the Apps Script editor: replace appsscript.json with the one in INSTALL.md and save, ' +
          'run resetPermissions, run checkInstall and allow everything Google lists, make a new version of this deployment (Deploy → Manage deployments → ✏️ → New version), ' +
          'then press "Try the topic again". (Google said: ' + msg.slice(0, 160) + ')'
        : 'Google Classroom didn\'t make the topic (' + msg.slice(0, 140) + ').';
    }
  }
  var ORD = ['', '1st', '2nd', '3rd'];
  keys.forEach(function (key) {
    if (have[key]) return;
    var title = robotSlotTitle_(R, key, rw), FL = DATA.lessons[R.final.lesson], nth = ORD[Number(key)] || key + 'th';
    var body = { title: title, workType: 'ASSIGNMENT', state: 'PUBLISHED', maxPoints: max,
                 description: key === 'final'
                   ? 'Finish your robot in micro:bit Maker Lab: ' + (FL && FL.tagline ? FL.tagline.charAt(0).toLowerCase() + FL.tagline.slice(1) : 'put its abilities together') + '. ' +
                     'It opens on your Home page when your robot has enough abilities.\n\nOpen the link, signed in to your school account. Your teacher grades it in Maker Lab, and the grade shows up here.'
                   : 'Give your robot a new ability in micro:bit Maker Lab. On your Home page, choose any ability your robot doesn\'t have yet, build it and ship it.\n\n' +
                     'This assignment is your ' + nth + ' robot ability: the ' + nth + ' ability project you ship is graded here, whichever ability you choose. ' +
                     'Open the link, signed in to your school account. Your teacher grades it in Maker Lab, and the grade shows up here.',
                 materials: [{ link: { url: key === 'final' ? base + '?p=' + encodeURIComponent('/lessons/' + R.final.lesson) : base } }] };
    if (rw.topic_id) body.topicId = rw.topic_id;
    var date = /^\d{4}-\d{2}-\d{2}$/.test(String(dues[key] || '')) ? String(dues[key]) : '', due = classroomDue_(date);
    if (due) { body.dueDate = due.dueDate; body.dueTime = due.dueTime; }
    try {
      var w = api.Courses.CourseWork.create(body, courseId);
      rw.slots.push({ key: key, due: date, classroom: { course_id: courseId, work_id: w.id, link: w.alternateLink || '', points: max, posted_at: now_(), topic: !!rw.topic_id } });
      posted++;
    } catch (e) { errors.push(title + ': ' + classroomError_(e)); }
  });
  if (rw.topic_id) rw.slots.forEach(function (sl) {                     // posted before the topic could be made: move them under it
    if (sl.classroom.topic) return;
    try { api.Courses.CourseWork.patch({ topicId: rw.topic_id }, courseId, sl.classroom.work_id, { updateMask: 'topicId' }); sl.classroom.topic = true; }
    catch (e) { errors.push(robotSlotTitle_(R, sl.key, rw) + ' (topic): ' + classroomError_(e)); }
  });
  var rank = function (k) { return k === 'final' ? 999 : Number(k); };
  rw.slots.sort(function (a, b) { return rank(a.key) - rank(b.key); });
  cfg.classroom_points = max;
  saveConfig_(cfg);
  var out = classroomPush(cid);
  out.posted = posted; out.errors = errors;
  return out;
}

/** Renames the unit (the Classroom topic) and the prefix of every posted title, in Maker Lab and in Classroom.
 *  Grades and due dates are untouched: each slot keeps its Classroom assignment, only its name changes. */
function renameRobotBuild(cid, topic, prefix) {
  var cfg = teacher_(), courseId = linkedCourse_(cfg, cid), api = classroomWork_(), cls = cfg.classes[cid];
  var R = robotPlan_(courseOfClass_(cfg, cid));
  if (!R) throw new Error('This class\'s course has no robot build.');
  var rw = cls.robot_work;
  if (!rw || rw.course_id !== courseId || !(rw.slots || []).length) throw new Error('Post the robot build to Google Classroom first.');
  var name = robotName_(topic, 100) || ROBOT_TOPIC_, pre = robotName_(prefix, 60), errors = [], renamed = 0;
  if (name !== robotTopicName_(rw)) {
    if (!rw.topic_id) rw.topic_name = name;                             // no topic in Classroom yet: "Try the topic again" will use it
    else try {
      if (!api.Courses.Topics || !api.Courses.Topics.patch) throw new Error('The Google Classroom service has no topic tools here.');
      api.Courses.Topics.patch({ name: name }, courseId, rw.topic_id, { updateMask: 'name' });
      rw.topic_name = name;
    } catch (e) { errors.push('The unit name: ' + classroomError_(e)); }
  }
  if (pre !== robotPrefix_(rw)) {
    var old = rw.prefix, failed = 0;
    rw.prefix = pre;
    rw.slots.forEach(function (sl) {
      try { api.Courses.CourseWork.patch({ title: robotSlotTitle_(R, sl.key, rw) }, courseId, sl.classroom.work_id, { updateMask: 'title' }); renamed++; }
      catch (e) { failed++; errors.push(robotSlotLabel_(R, sl.key) + ': ' + classroomError_(e)); }
    });
    if (failed === rw.slots.length) { if (old === undefined) delete rw.prefix; else rw.prefix = old; }   // nothing changed in Classroom: keep the old names here too
  }
  saveConfig_(cfg);
  var out = classroomPush(cid);
  out.renamed = renamed; out.errors = errors;
  return out;
}

/** Changes one slot's due date, in Maker Lab and in Classroom. */
function setRobotDue(cid, key, due) {
  var cfg = teacher_(), cls = cfg.classes[cid];
  if (!cls) throw new Error('No such class.');
  var sl = ((cls.robot_work || {}).slots || []).filter(function (x) { return x.key === String(key); })[0];
  if (!sl) throw new Error('Post the robot build to Google Classroom first.');
  due = String(due || '');
  if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) throw new Error('That isn\'t a date.');
  sl.due = due;
  var problem = classroomSetDue_(sl);
  saveConfig_(cfg);
  var out = classroomPush(cid);
  out.problem = problem;
  return out;
}

/** Saves draft grades for one robot slot ('1', '2', ... or 'final'). */
function gradeRobotBuild(cid, key, how) {
  if (['rubric', 'complete', 'quiz', 'both'].indexOf(how) < 0) throw new Error('Pick how to score.');
  var cfg = teacher_(), courseId = linkedCourse_(cfg, cid), api = classroomWork_();
  var R = robotPlan_(courseOfClass_(cfg, cid));
  if (!R) throw new Error('This class\'s course has no robot build.');
  key = String(key);
  var sl = ((cfg.classes[cid].robot_work || {}).slots || []).filter(function (x) { return x.key === key; })[0];
  if (!sl || sl.classroom.course_id !== courseId) throw new Error('Post the robot build to Google Classroom first.');
  var skip = robotOwnWork_(cfg, cid, R);
  var out = { id: 'robot:' + key, title: robotSlotTitle_(R, key, cfg.classes[cid].robot_work), sent: 0, same: 0, none: 0, unmatched: 0, errors: [] };
  classroomDraft_(api, courseId, sl.classroom.work_id, sl.classroom.points || 100, function (email) {
    var rec = loadStudentFresh_(email);
    if (!rec) return { score: null, name: email };
    applyGrades_(rec);
    return { score: robotSlotScore_(R, rec.progress, key, how, skip), name: rec.name || email };
  }, out);
  return out;
}

/** For a student's robot card: the class's robot assignments and which of their abilities fills each one. */
function robotWorkFor_(rec, cfg, cid) {
  var R = robotPlan_(cid), out = null;
  if (!R || !rec) return null;
  studentClassIds_(rec, cfg).forEach(function (c) {
    var rw = cfg.classes[c].robot_work;
    if (out || !rw || !(rw.slots || []).length || courseOfClass_(cfg, c) !== cid) return;
    var mine = robotTurnedIn_(R, rec.progress, robotOwnWork_(cfg, c, R));
    out = rw.slots.map(function (sl) {
      var got = sl.key === 'final' ? null : mine[Number(sl.key) - 1], fp = rec.progress[R.final.lesson];
      return { label: robotSlotLabel_(R, sl.key), due: sl.due || '',
               got: sl.key === 'final' ? !!(fp && (fp.first_shipped_at || fp.shipped_at || fp.completed_at)) : !!got,
               what: got ? got.icon + ' ' + got.name : '' };
    });
  });
  return out;
}

/** For checkInstall: can this script see the topics of a class it's linked to? (Needs the topics scope.) */
function classroomTopicCheck_() {
  var cfg = config_(), ids = Object.keys(cfg.classes).filter(function (c) { return cfg.classes[c].classroom; });
  if (!ids.length) return 'no linked class to try yet (link one on the Import classes page)';
  var api = classroomApi_();
  if (!api.Courses.Topics) throw new Error('The Google Classroom service has no topic tools here.');
  api.Courses.Topics.list(cfg.classes[ids[0]].classroom.id, { pageSize: 1 });
  return 'allowed';
}

/** For checkInstall: can this script see coursework in a class it's linked to? (Needs the coursework scope.) */
function classroomPushCheck_() {
  var cfg = config_(), ids = Object.keys(cfg.classes).filter(function (c) { return cfg.classes[c].classroom; });
  if (!ids.length) return 'no linked class to try yet (link one on the Import classes page)';
  classroomWork_().Courses.CourseWork.list(cfg.classes[ids[0]].classroom.id, { pageSize: 1 });
  return 'allowed';
}
