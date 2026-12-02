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
           }) };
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
      var r = api.Courses.CourseWork.StudentSubmissions.list(courseId, a.classroom.work_id, { pageSize: 100, pageToken: token || undefined });
      (r.studentSubmissions || []).forEach(function (s) { subs.push(s); });
      token = r.nextPageToken;
    } while (token);
    subs.forEach(function (sub) {
      var email = byUser[sub.userId];
      if (!email) { out.unmatched++; return; }
      var rec = loadStudentFresh_(email), score = rec ? classroomScore_(L, rec.progress[L.id], how) : null;
      if (score === null) { out.none++; return; }
      var grade = Math.round(score * points) / 100;
      if (sub.draftGrade === grade) { out.same++; return; }
      try {
        api.Courses.CourseWork.StudentSubmissions.patch({ draftGrade: grade }, courseId, a.classroom.work_id, sub.id, { updateMask: 'draftGrade' });
        out.sent++;
      } catch (e) { out.errors.push((rec.name || email) + ': ' + classroomError_(e)); }
    });
  } catch (e) { out.errors.push(classroomError_(e)); }
  return out;
}

/** For checkInstall: can this script see coursework in a class it's linked to? (Needs the coursework scope.) */
function classroomPushCheck_() {
  var cfg = config_(), ids = Object.keys(cfg.classes).filter(function (c) { return cfg.classes[c].classroom; });
  if (!ids.length) return 'no linked class to try yet (link one on the Import classes page)';
  classroomWork_().Courses.CourseWork.list(cfg.classes[ids[0]].classroom.id, { pageSize: 1 });
  return 'allowed';
}
