// ---------------------------------------------------------------- teacher
// Only the script owner can call these. They change config.json, never a student's file,
// so a teacher and a student saving at the same moment can't overwrite each other.

function teacher_() {
  var me = whoIs_();
  if (!me.teacher) { var e = new Error('Only the teacher can do that.'); e.status = 403; throw e; }
  return config_();
}

function joinCode_(cfg) {
  var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', used = {};
  Object.keys(cfg.classes).forEach(function (k) { used[cfg.classes[k].code] = 1; });
  for (;;) {
    var code = '';
    for (var i = 0; i < 6; i++) code += abc.charAt(Math.floor(Math.random() * abc.length));
    if (!used[code]) return code;
  }
}

function dateOrEmpty_(s) {
  s = String(s || '');
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
}

function createClass(name, grade) {
  var cfg = teacher_();
  name = String(name || '').trim().slice(0, 80);
  if (!name) throw new Error('Give the class a name.');
  if (!DATA.courses[grade]) throw new Error('Pick 6th or 7th grade for the class.');
  var id = String(nextId_(cfg));
  cfg.classes[id] = { id: id, name: name, code: joinCode_(cfg), created_at: now_(), grade: DATA.courses[grade] ? grade : DATA.default_course };
  saveConfig_(cfg);
  return cfg.classes[id];
}

/** Which course (grade) a class follows: its students see only that course's lessons. Work is kept when it changes. */
function setClassGrade(cid, grade) {
  var cfg = teacher_(), c = cfg.classes[cid];
  if (!c) throw new Error('No such class.');
  if (!DATA.courses[grade]) throw new Error('Unknown grade.');
  c.grade = grade;
  saveConfig_(cfg);
  return { ok: true, grade: grade };
}

/** 🤖 Opens (or closes) the robot build for a class: with it open, students choose abilities without the basics. */
function setRobotOpen(cid, on) {
  var cfg = teacher_(), c = cfg.classes[cid];
  if (!c) throw new Error('No such class.');
  if (!robotPlan_(courseOfClass_(cfg, cid))) throw new Error('This class\'s course has no robot build.');
  if (on) c.robot_open = true; else delete c.robot_open;
  saveConfig_(cfg);
  return { ok: true, robot_open: !!c.robot_open };
}

/** The lessons of a course that have a no-scroll version, in lesson order. */
function simpleOf_(course) {
  return DATA.courses[course].order.filter(function (id) { return !!SCREENS[id]; });
}

/** Turns the no-scroll version of a lesson ('*': of every lesson) on or off for a class. Saved work counts in both versions. */
function setSimple(cid, lid, on) {
  var cfg = teacher_(), c = cfg.classes[cid];
  if (!c) throw new Error('No such class.');
  if (lid !== '*' && !SCREENS[lid]) throw new Error('That lesson has no no-scroll version.');
  var list = lid === '*' ? [] : (c.simple || []).filter(function (x) { return x !== lid; });
  if (on) list = list.concat(lid === '*' ? simpleOf_(courseOfClass_(cfg, cid)) : [lid]);
  if (list.length) c.simple = list; else delete c.simple;
  saveConfig_(cfg);
  return { ok: true, on: !!on };
}

function deleteClass(cid, typedName) {
  var cfg = teacher_(), c = cfg.classes[cid];
  if (!c) throw new Error('No such class.');
  if (typedName !== c.name) throw new Error('Type the class name exactly to delete it.');
  delete cfg.classes[cid];
  if (cfg.rosters) delete cfg.rosters[cid];
  cfg.assignments = cfg.assignments.filter(function (a) { return a.class_id !== cid; });
  saveConfig_(cfg);
  return { ok: true };
}

/** dues (optional): { lessonId: 'YYYY-MM-DD' }, a date of its own for a lesson (from the due date calendar). Else `due` for all. */
function assignLessons(cid, lessonIds, due, note, dues) {
  var cfg = teacher_();
  if (!cfg.classes[cid]) throw new Error('No such class.');
  var have = {};
  cfg.assignments.forEach(function (a) { if (a.class_id === cid) have[a.lesson_id] = 1; });
  var added = 0, ids = [];
  dues = dues && typeof dues === 'object' ? dues : {};
  (lessonIds || []).forEach(function (lid) {
    if (!DATA.lessons[lid] || have[lid]) return;
    have[lid] = 1;
    var id = String(nextId_(cfg));
    cfg.assignments.push({ id: id, class_id: cid, lesson_id: lid, due: dateOrEmpty_(dues[lid]) || dateOrEmpty_(due),
                           note: String(note || '').slice(0, 500), created_at: now_() });
    ids.push(id);
    added++;
  });
  saveConfig_(cfg);
  return { added: added, ids: ids };            // ids: so the page can post the new ones to Google Classroom
}

/** The due date calendar: new due dates for assignments of one class. dues: { assignmentId: 'YYYY-MM-DD' or '' for no date }.
 *  An assignment that is in Google Classroom has its due date changed there too (48_classroom_push.js). */
function setDueDates(cid, dues) {
  var cfg = teacher_();
  if (!cfg.classes[cid]) throw new Error('No such class.');
  dues = dues && typeof dues === 'object' ? dues : {};
  var out = { changed: 0, classroom: 0, errors: [], due: {} };
  cfg.assignments.forEach(function (a) {
    if (a.class_id !== cid || !Object.prototype.hasOwnProperty.call(dues, a.id)) return;
    var L = DATA.lessons[a.lesson_id], date = String(dues[a.id] || '');
    if (date && !dateOrEmpty_(date)) { out.errors.push((L ? L.title : 'A lesson') + ': that date doesn\'t look right.'); return; }
    if (date !== (a.due || '')) { a.due = date; out.changed++; }
    out.due[a.id] = a.due;
    if (a.classroom) {
      var err = classroomSetDue_(a);
      if (err) out.errors.push((L ? L.title : 'A lesson') + ': ' + err); else out.classroom++;
    }
  });
  saveConfig_(cfg);
  return out;
}

function updateAssignment(aid, due, note, remove) {
  var cfg = teacher_();
  var a = cfg.assignments.filter(function (x) { return x.id === aid; })[0];
  if (!a) throw new Error('No such assignment.');
  if (remove) cfg.assignments = cfg.assignments.filter(function (x) { return x.id !== aid; });
  else { a.due = dateOrEmpty_(due); a.note = String(note || '').slice(0, 500); }
  saveConfig_(cfg);
  return { ok: true };
}

function removeStudent(cid, email) {
  var cfg = teacher_();
  cfg.removed[cid] = cfg.removed[cid] || [];
  if (cfg.removed[cid].indexOf(email) < 0) cfg.removed[cid].push(email);
  saveConfig_(cfg);
  return { ok: true };
}

function saveFeedback(email, lid, text) {
  var cfg = teacher_();
  cfg.feedback[email] = cfg.feedback[email] || {};
  cfg.feedback[email][lid] = String(text || '').trim().slice(0, 5000);
  saveConfig_(cfg);
  return { ok: true };
}

function giveBonus(email, amount, reason, badge) {
  var cfg = teacher_();
  amount = Math.max(0, Math.min(Math.floor(Number(amount) || 0), 200));
  reason = String(reason || '').trim().slice(0, 120) || 'Great work';
  if (amount) {
    cfg.bonuses[email] = cfg.bonuses[email] || [];
    cfg.bonuses[email].push({ key: 'bonus:' + now_(), amount: amount, reason: 'Bonus from your teacher: ' + reason, at: now_() });
  }
  if (badge) cfg.picks[email] = true;
  saveConfig_(cfg);
  return { ok: true, xp: amount };
}

/** 🎬 The Videos page. map: {lesson id: the teacher's own link, or several with a space between}.
 *  on: {lesson id: [urls of the starter videos (course/videos.py) to show students]}; left out = no change. */
function saveVideos(map, on) {
  var cfg = teacher_(), out = {};
  Object.keys(map || {}).forEach(function (lid) {
    var urls = String(map[lid] || '').split(/[\s,]+/).filter(function (u) { return /^https:\/\//.test(u); }).slice(0, 4);
    if (DATA.lessons[lid] && urls.length) out[lid] = urls.join(' ').slice(0, 1200);
  });
  cfg.videos = out;
  if (on && typeof on === 'object') {
    var shown = {};
    Object.keys(on).forEach(function (lid) {
      var ideas = ((DATA.video_ideas || {})[lid] || []).map(function (v) { return v.url; });
      var keep = (Array.isArray(on[lid]) ? on[lid] : []).map(String).filter(function (u) { return ideas.indexOf(u) >= 0; });
      if (keep.length) shown[lid] = keep;
    });
    cfg.video_on = shown;
  }
  saveConfig_(cfg);
  return { ok: true, count: Object.keys(out).length, on: Object.keys(cfg.video_on || {}).reduce(function (t, k) { return t + cfg.video_on[k].length; }, 0) };
}

// ---------------------------------------------------------------- gradebook
/** Everyone in a class: students who joined with the code, plus the Google Classroom roster (even before they sign in). */
function classStudents_(cfg, sum, cid) {
  var removed = cfg.removed[cid] || [], roster = rosterOf_(cfg, cid), emails = {};
  Object.keys(sum.students).forEach(function (email) { if (sum.students[email].classes.indexOf(cid) >= 0) emails[email] = 1; });
  Object.keys(roster).forEach(function (email) { emails[email] = 1; });
  return Object.keys(emails).filter(function (email) { return removed.indexOf(email) < 0; }).map(function (email) {
    var s = sum.students[email];
    if (!s) return { email: email, name: roster[email] || email, xp: 0, level: 1, avatar: null, badges: [], lessons: {}, not_yet: true };
    return { email: email, name: roster[email] || s.name || email, xp: s.xp, level: levelInfo_(s.xp).level, avatar: s.avatar || null,
             badges: s.badges, lessons: s.lessons, rostered: email in roster };
  }).sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()); });
}

/** One gradebook square: how far the student is with an assigned lesson. */
function gradebookCell_(a, s) {
  var x = s.lessons[a.lesson_id];
  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var status = !x ? 'not-started' : x.pct === 100 ? 'complete' : 'in-progress';
  return { status: status, pct: x ? x.pct : 0, stage: x ? x.stage : 'mission', steps_done: x ? x.steps_done : 0,
           steps_total: x ? x.steps_total : 0, quiz_best: x ? x.quiz_best : null, quiz_total: x ? x.quiz_total : 0,
           share: x ? x.share : '', shipped: !!(x && x.shipped), stars: x ? x.stars : 0, partner: (x && x.partner) || null, partner2: (x && x.partner2) || null,
           review: (x && x.review) || null,
           late: !!(a.due && a.due < today && status !== 'complete' && !(x && x.review === 'submitted')) };   // shipped on time, waiting on the teacher: not late
}

function teacherHome() {
  var cfg = teacher_(), sum = summary_();
  return { grades: DATA.course_ids.map(function (g) { return { id: g, name: DATA.courses[g].name }; }), classes: Object.keys(cfg.classes).map(function (cid) {
    var c = cfg.classes[cid];
    return { id: c.id, name: c.name, code: c.code, students: classStudents_(cfg, sum, cid).length, classroom: c.classroom || null,
             waiting: reviewQueue_(cfg, cid, false).queue.length,
             grade: courseOfClass_(cfg, cid), grade_name: DATA.courses[courseOfClass_(cfg, cid)].short,
             assignments: cfg.assignments.filter(function (a) { return a.class_id === cid; }).length };
  }) };
}

function gradebook(cid) {
  var cfg = teacher_(), c = cfg.classes[cid];
  if (!c) throw new Error('No such class.');
  var sum = summary_(), students = classStudents_(cfg, sum, cid);
  var cols = cfg.assignments.filter(function (a) { return a.class_id === cid && DATA.lessons[a.lesson_id]; }).map(function (a) {
    var L = DATA.lessons[a.lesson_id];
    return { id: a.id, lesson_id: L.id, number: L.number, title: L.title, icon: L.icon, due: a.due, note: a.note,
             classroom: a.classroom ? (a.classroom.link || true) : null };
  });
  var grid = {};
  students.forEach(function (s) { cols.forEach(function (a) { grid[s.email + '|' + a.id] = gradebookCell_(a, s); }); });
  return { cls: c, cols: cols, students: students.map(function (s) {
             return { email: s.email, name: s.name, xp: s.xp, level: s.level, avatar: s.avatar, not_yet: !!s.not_yet,
                      robot: robotIcons_(courseOfClass_(cfg, cid), s.lessons || {}) };
           }), grid: grid,
           assigned: cols.map(function (a) { return a.lesson_id; }), url: appUrl_(),
           robot_course: !!robotPlan_(courseOfClass_(cfg, cid)), robot_body: !!robotBody_(courseOfClass_(cfg, cid)),
           unit_check: !!diagPlan_(courseOfClass_(cfg, cid)) };
}

function studentDetail(cid, email) {
  var cfg = teacher_();
  if (!cfg.classes[cid]) throw new Error('No such class.');
  var rec = loadStudentFresh_(email);
  if (!rec && rosterOf_(cfg, cid)[email]) { rec = newStudent_(email); rec.name = rosterOf_(cfg, cid)[email]; }
  if (!rec) throw new Error('No work saved for that student yet.');
  var assigned = {};
  cfg.assignments.forEach(function (a) { if (a.class_id === cid) assigned[a.lesson_id] = 1; });
  var items = lessonList_().filter(function (L) { return rec.progress[L.id] || assigned[L.id]; }).map(function (L) {
    var p = rec.progress[L.id] || null;
    return { id: L.id, number: L.number, title: L.title, icon: L.icon, assigned: !!assigned[L.id], pct: p ? percent_(p, L) : 0,
             stage: currentStage_(L, p), p: p, feedback: ((cfg.feedback[email] || {})[L.id]) || '',
             partner: p && mates_(p).length ? andList_(mateNames_(cfg, p)) : null,
             review: reviewStatus_(p), graded: p && p.review && p.review.graded_at ? reviewForStudent_(L, p.review) : null,
             steps: L.build.map(function (S) { return { title: S.title, ask: S.ask || '', fields: S.fields || [] }; }),
             talk_q: L.mission.talk, quiz_total: L.quiz.length,
             extensions: ((L.ship || {}).extensions || []).map(function (e) { return e.title; }), reflect_q: (L.ship || {}).reflect || [] };
  });
  var plan = robotPlan_(courseOfClass_(cfg, cid)), pick = (rec.robot_challenge || {}).id;
  var challenge = ((plan && plan.challenges) || []).filter(function (c) { return c.id === pick; })[0] || null;
  // ◀ ▶ on the student page: the students before and after this one, in gradebook order
  var mates = classStudents_(cfg, summary_(), cid), at = -1, near = function (x) { return x ? { email: x.email, name: x.name } : null; };
  mates.forEach(function (x, i) { if (x.email === email) at = i; });
  return { cls: cfg.classes[cid], around: at < 0 ? null : { n: at + 1, of: mates.length, prev: near(mates[at - 1]), next: near(mates[at + 1]) },
           student: { email: email, name: rec.name, xp: rec.xp || 0, level: levelInfo_(rec.xp || 0),
           challenge: challenge ? { icon: challenge.icon, name: challenge.name, task: challenge.task,
                                    option: ((challenge.options || []).filter(function (o) { return o.id === rec.robot_challenge.option; })[0] || {}).name || '' } : null,
           team: rec.robot_team && (rec.robot_team.mates || []).length ? andList_(rec.robot_team.mates.map(function (e) { return (rec.robot_team.names || {})[e] || partnerName_(cfg, e); })) : null,
           robot_names: rec.robot_names ? { robot: rec.robot_names.robot || '', team: rec.robot_names.team || '' } : null,
           robot_plan: plan && rec.robot_plan ? (rec.robot_plan.lessons || []).filter(function (l) { return DATA.lessons[l]; }).map(function (l) { return DATA.lessons[l].icon + ' ' + DATA.lessons[l].title; }) : null,
           avatar: avatarOf_(rec), badges: badgeList_(rec).filter(function (b) { return b.earned; }) }, items: items };
}

/** The teacher always reads a student's file from Drive, not a cached copy. */
function loadStudentFresh_(email) {
  var id = studentFileId_(email);
  if (!id) return null;
  try { return fixLayouts_(readJsonFile_(id)); } catch (e) { return null; }
}

// ---------------------------------------------------------------- Google Classroom grades package
// Paste the result into the "Maker Lab to Google Classroom" sender (maker-lab-classroom.gs).
function classroomPackage(cid, how, lessonIds) {
  if (['complete', 'quiz', 'both'].indexOf(how) < 0) throw new Error('Pick how to score.');
  var gb = gradebook(cid), wanted = {};
  (lessonIds || []).forEach(function (l) { wanted[l] = 1; });
  var cols = gb.cols.filter(function (a) { return wanted[a.lesson_id]; });
  var students = gb.students.map(function (s, i) {
    var grades = {};
    cols.forEach(function (a) {
      var cell = gb.grid[s.email + '|' + a.id], score = null;
      if (cell && cell.status !== 'not-started') {
        var quiz = cell.quiz_total ? Math.round(100 * (cell.quiz_best || 0) / cell.quiz_total) : null;
        score = how === 'complete' ? cell.pct : how === 'quiz' ? quiz : (quiz === null ? null : Math.round((cell.pct + quiz) / 2));
      }
      if (score !== null) grades[a.lesson_id] = score;
    });
    return { ref: s.email, name: s.name, grades: grades };
  });
  return { source: 'microbit-maker-lab', version: 1, 'class': gb.cls.name, students: students,
           assignments: cols.map(function (a) { return { key: a.lesson_id, title: a.number + '. ' + a.title, due: a.due || '' }; }) };
}

// ---------------------------------------------------------------- class display (projector)
// Same data as the Flask site's /teacher/classes/<id>/screen/data, read by app/static/js/screen.js.
var WIN_ICONS_ = { badge: '🏅', complete: '🏁', ship: '📦', quiz_perfect: '🧠', bonus: '🍎' };

function winText_(name, w) {
  var r = w.reason || '', detail = r.indexOf(' · ') >= 0 ? r.slice(r.indexOf(' · ') + 3) : r;
  if (w.kind === 'badge') return name + ' earned the ' + r.replace('Badge: ', '') + ' badge';
  if (w.kind === 'complete') return name + ' finished ' + detail;
  if (w.kind === 'quiz_perfect') return name + ' got a perfect quiz in ' + detail;
  if (w.kind === 'ship') return name + ' shipped ' + detail;
  return name + ' got a bonus from the teacher';
}

/** First names for the projector, with a last initial when two students share one (or robot names). */
function shownNames_(students, mode) {
  var first = function (s) { return (String(s.name || '').trim().split(/\s+/)[0]) || 'Student'; }, count = {}, out = {};
  students.forEach(function (s) { count[first(s)] = (count[first(s)] || 0) + 1; });
  students.forEach(function (s) {
    var parts = String(s.name || '').trim().split(/\s+/), n = first(s);
    if (count[n] > 1 && parts.length > 1) n += ' ' + parts[1].charAt(0) + '.';
    if (mode === 'robot' && s.avatar && s.avatar.name) n = s.avatar.name;
    out[s.email] = n;
  });
  return out;
}

function whereIs_(s) {
  var ids = Object.keys(s.lessons || {}).filter(function (l) { return DATA.lessons[l]; })
    .sort(function (a, b) { return String(s.lessons[b].updated_at || '').localeCompare(String(s.lessons[a].updated_at || '')); });
  for (var i = 0; i < ids.length; i++) {
    var x = s.lessons[ids[i]], L = DATA.lessons[ids[i]];
    if (x.pct < 100) return { where: L.number + '. ' + L.title, pct: x.pct, status: 'working', lesson_id: L.id };
  }
  if (ids.length) { var D = DATA.lessons[ids[0]]; return { where: '✓ ' + D.number + '. ' + D.title, pct: 100, status: 'done', lesson_id: D.id }; }
  return { where: 'Not started', pct: 0, status: 'waiting', lesson_id: null };
}

// 🤖 Robot lab (class display): the class builds one robot. A part is built once a student has earned its ability;
// each student stands at the part whose lesson they are working on now.
function labDone_(s, id) { return ((s.lessons || {})[id] || {}).pct === 100; }
/** 'done' (their robot is assembled) | 'final' | an ability id | 'basics' | 'bench' (not working on anything right now) */
function labZone_(R, s, w) {
  if (labDone_(s, R.final.lesson)) return 'done';
  if (w.status !== 'working' || !w.lesson_id) return 'bench';
  if (w.lesson_id === R.final.lesson) return 'final';
  if (R.basics.indexOf(w.lesson_id) >= 0) return 'basics';
  var a = R.abilities.filter(function (x) { return x.lessons.indexOf(w.lesson_id) >= 0; })[0];
  return a ? a.id : 'bench';
}
function labPayload_(R, students) {
  var FL = DATA.lessons[R.final.lesson];
  return { total: students.length,
           abilities: R.abilities.map(function (a) {
             return { id: a.id, icon: a.icon, name: a.name,
                      built: students.filter(function (s) { return a.lessons.some(function (l) { return labDone_(s, l); }); }).length };
           }),
           final: { title: FL ? FL.title : 'Final Assembly', icon: FL ? FL.icon : '🚀',
                    done: students.filter(function (s) { return labDone_(s, R.final.lesson); }).length } };
}

/** 🏁 The team leaderboard on the class display: a race to finish the robot's three parts. Every robot team is a
 *  row (a student working alone is a team of one), with the names it chose, the XP it has earned on its three parts
 *  and the XP all three are worth. The bar is how far along the track the team is, and the team that is furthest
 *  along is first. A team's lessons are shared, so a team of three scores the same as a student alone.
 *  The XP is the XP every finished lesson gives (DATA.xp): the mission, each build step, the quiz, turning the
 *  project in, and the lesson being finished (approved). Bonus XP (a perfect quiz, extensions, badges) is left out,
 *  so finishing the three parts is exactly 100%.
 *  The three parts: the team's drive lesson and its two other lessons with the most XP, from the lessons it chose in
 *  step 3 or has started. A part not chosen yet counts as an average lesson, so the finish line doesn't jump.
 *  Final Assembly is not part of the race; a team with an assembled robot gets a rocket and wins a tie.
 *  shown: the display's name for each student (first names, or robot avatar names). */
function raceGoal_(L) { var X = DATA.xp; return X.mission + X.step * L.build.length + X.quiz + X.ship + X.complete; }
function raceXp_(g, lid) {
  var X = DATA.xp, best = 0;
  g.forEach(function (s) {
    var l = (s.lessons || {})[lid];
    if (!l) return;
    var st = l.stages || {};
    best = Math.max(best, (st.mission ? X.mission : 0) + X.step * (l.steps_done || 0) + (st.quiz ? X.quiz : 0) + (l.shipped ? X.ship : 0) + (l.pct === 100 ? X.complete : 0));
  });
  return best;
}
function teamBoard_(R, sum, students, shown) {
  var by = {}, root = {}, teamed = {};
  students.forEach(function (s) { by[s.email] = s; root[s.email] = s.email; });
  var find = function (e) { while (root[e] !== e) e = root[e]; return e; };
  students.forEach(function (s) {
    var rb = (sum.students[s.email] || {}).robot;
    if (!rb) return;
    teamed[s.email] = 1;
    (rb.mates || []).forEach(function (m) { if (by[m]) { teamed[m] = 1; root[find(m)] = find(s.email); } });
  });
  var groups = {};
  students.forEach(function (s) { if (teamed[s.email]) (groups[find(s.email)] = groups[find(s.email)] || []).push(s); });
  var waiting = function (s, id) { return ((s.lessons || {})[id] || {}).review === 'submitted'; };
  var first = function (text) { return String(text || '').split(' ')[0]; };
  var need = 1 + (R.final.more || 0), moveIds = [], partIds = [];
  R.abilities.forEach(function (a) { a.lessons.forEach(function (l) { if (DATA.lessons[l]) (R.final.needs.indexOf(a.id) >= 0 ? moveIds : partIds).push(l); }); });
  var all = moveIds.concat(partIds);
  var typical = all.length ? Math.round(all.reduce(function (t, l) { return t + raceGoal_(DATA.lessons[l]); }, 0) / all.length / 10) * 10 : 0;
  var rows = Object.keys(groups).map(function (k) {
    var g = groups[k], info = {}, plan = {};
    g.forEach(function (s) {
      var rb = (sum.students[s.email] || {}).robot || {};
      ['name', 'team', 'challenge'].forEach(function (f) { if (!info[f] && rb[f]) info[f] = rb[f]; });
      (rb.plan || []).forEach(function (l) { plan[l] = 1; });
      all.forEach(function (l) { if ((s.lessons || {})[l]) plan[l] = 1; });           // started counts as chosen
    });
    var parts = [], pending = 0;
    R.abilities.forEach(function (a) {
      if (g.some(function (s) { return a.lessons.some(function (l) { return labDone_(s, l); }); })) parts.push(a.icon);
      else if (g.some(function (s) { return a.lessons.some(function (l) { return waiting(s, l); }); })) pending++;
    });
    // the three parts in the race: the drive lesson, then the other lessons with the most XP
    var score = function (l) { return { xp: raceXp_(g, l), goal: raceGoal_(DATA.lessons[l]) }; };
    var best = function (ids, n) {
      return ids.filter(function (l) { return plan[l]; }).map(score).sort(function (a, b) { return b.xp - a.xp; }).slice(0, n);
    };
    var race = best(moveIds, 1).concat(best(partIds, need - 1)), xp = 0, goal = 0;
    race.forEach(function (x) { xp += x.xp; goal += x.goal; });
    goal += typical * (need - race.length);
    var done = g.some(function (s) { return labDone_(s, R.final.lesson); }), sent = !done && g.some(function (s) { return waiting(s, R.final.lesson); });
    var c = (R.challenges || []).filter(function (x) { return x.id === info.challenge; })[0];
    var people = g.map(function (s) { return shown[s.email] || first(s.name); });
    return { team: info.team || '', robot: info.name || '', people: people, avatars: g.map(function (s) { return s.avatar || null; }),
             challenge: c ? { icon: c.icon, name: c.name } : null, parts: parts, pending: pending, done: done, final_waiting: sent,
             xp: xp, goal: goal, pct: goal ? Math.min(100, Math.floor(100 * xp / goal)) : 0, finished: goal > 0 && race.length === need && xp >= goal };
  }).sort(function (a, b) {
    return b.pct - a.pct || (b.done ? 1 : 0) - (a.done ? 1 : 0) || b.xp - a.xp ||
      (a.team || a.people.join()).toLowerCase().localeCompare((b.team || b.people.join()).toLowerCase());
  });
  rows.forEach(function (r, i) { var u = rows[i - 1]; r.place = i && u.pct === r.pct && u.done === r.done && u.xp === r.xp ? u.place : i + 1; });
  var X = DATA.xp;
  return { rows: rows, no_team: students.length - Object.keys(teamed).length, parts: need,
           xp: { mission: X.mission, step: X.step, quiz: X.quiz, ship: X.ship, complete: X.complete } };
}

/** Race-track stops: the four stages of a lesson. */
function trackStops_() { return STAGES_.map(function (st) { return { key: st[0], name: st[1], icon: st[2] }; }); }

function standardsInPlay_(counts, focusId) {
  var c = Object.keys(counts).length ? counts : (function () { var o = {}; o[focusId] = 0; return o; })(), out = {}, order = [];
  Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }).forEach(function (lid) {
    var L = DATA.lessons[lid];
    (L.standards_full || []).forEach(function (st) {
      if (!out[st.code]) { out[st.code] = { code: st.code, text: st.text, students: 0, lessons: [] }; order.push(st.code); }
      out[st.code].students += c[lid];
      out[st.code].lessons.push(L.number + '. ' + L.title);
    });
  });
  return order.map(function (k) { return out[k]; }).sort(function (a, b) { return b.students - a.students; }).slice(0, 4);
}

/** Where a student is in a lesson, by how far they really got: 0 Mission, 1 Build, 2 Quiz, 3 Ship it, 4 finished.
 *  The stage tabs can be clicked in any order, so a student who skipped "Mission accepted" but is on Build step 5
 *  is on Build, not on Mission. */
function raceStage_(here) {
  var sd = here.stages || {};
  if (sd.ship && sd.quiz && sd.build) return 4;
  if (sd.ship || sd.quiz) return 3;
  if (sd.build || here.quiz_best != null) return 2;
  if (sd.mission || (here.steps_done || 0) > 0) return 1;
  return 0;
}

/** 📅 The class's due dates for the class display: lesson assignments and the robot build's Google Classroom slots that
 *  have a date, from a week ago on, soonest first. `left` is whole days until the date (0 = today, negative = past). */
function screenDues_(cfg, cid) {
  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'), out = [];
  var left = function (d) { return Math.round((Date.parse(d + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000); };
  var add = function (due, icon, title) { if (/^\d{4}-\d{2}-\d{2}$/.test(due || '')) out.push({ due: due, icon: icon, title: title, left: left(due) }); };
  cfg.assignments.forEach(function (a) {
    var L = DATA.lessons[a.lesson_id];
    if (a.class_id === cid && L) add(a.due, L.icon, L.number + '. ' + L.title);
  });
  var R = robotPlan_(courseOfClass_(cfg, cid)), rw = cfg.classes[cid].robot_work || {};
  if (R) (rw.slots || []).forEach(function (sl) { add(sl.due, '🤖', robotSlotTitle_(R, sl.key, rw)); });
  return out.filter(function (d) { return d.left >= -7; })
    .sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : a.title.localeCompare(b.title); });
}

function screenPayload_(cfg, cid) {
  var c = cfg.classes[cid], saved = c.screen || {};
  var settings = { lesson_id: saved.lesson_id || '', question: saved.question || '', names: saved.names || 'first',
                   xp: saved.xp || 'each', bell: saved.bell || '',
                   // the robot lab is the default once the robot build is open for the class and nothing else was picked
                   view: ['cards', 'lab', 'track', 'teams', 'cycle'].indexOf(saved.view) >= 0 ? saved.view : (c.robot_open && robotPlan_(courseOfClass_(cfg, cid)) ? 'lab' : 'track'),
                   goal: saved.goal == null ? '' : saved.goal };
  var sum = summary_(), students = classStudents_(cfg, sum, cid), names = shownNames_(students, settings.names), wins = [];
  var wheres = {}, working = {};
  students.forEach(function (s) {
    var w = wheres[s.email] = whereIs_(s);
    if (w.status === 'working') working[w.lesson_id] = (working[w.lesson_id] || 0) + 1;
  });
  var L = DATA.lessons[settings.lesson_id];
  if (!L && Object.keys(working).length) {        // default: the lesson most students are on right now
    L = DATA.lessons[Object.keys(working).sort().reduce(function (best, lid) { return working[lid] > working[best] ? lid : best; })];
  }
  if (!L) {                                         // ...or the next assignment due
    var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    var mine = cfg.assignments.filter(function (a) { return a.class_id === cid && DATA.lessons[a.lesson_id]; })
      .sort(function (a, b) { return (a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : 0; });
    var next = mine.filter(function (a) { return !a.due || a.due >= today; })[0] || mine[0];
    L = next ? DATA.lessons[next.lesson_id] : lessonList_(courseOfClass_(cfg, cid))[0];
  }
  var idle = idleMinutes_(students.map(function (s) { return s.email; }));
  var plan = robotPlan_(courseOfClass_(cfg, cid));
  var rows = students.map(function (s) {
    var w = wheres[s.email], here = (s.lessons || {})[L.id], sd = here && here.stages;
    var row = { who: helpWho_(s.email), name: names[s.email], avatar: s.avatar || null, level: s.level, where: w.where, pct: w.pct, status: w.status,
                // race track: which stage they're on in today's lesson (0 mission .. 4 finished; null = other lesson or not started)
                done: here ? raceStage_(here) : null };
    if (row.done === 1) row.step = Math.min(L.build.length - 1, here.steps_done || 0);   // which Build step they're on (0 = step 1)
    if (!here && w.status === 'working') row.elsewhere = w.where;
    if (idle[s.email]) row.idle = idle[s.email];           // 💤 minutes without touching the Chromebook
    if (plan) row.zone = labZone_(plan, s, w);             // 🤖 robot lab: which part of the robot they're at
    if (settings.xp === 'each') row.xp = s.xp || 0;      // hidden XP never reaches the browser
    ((sum.students[s.email] || {}).wins || []).forEach(function (x) {
      wins.push({ icon: WIN_ICONS_[x.kind] || '⭐', text: winText_(names[s.email], x), at: x.at });
    });
    return row;
  }).sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()); });
  // class XP goal for today: XP everyone earned since midnight, against the teacher's goal (blank = 60 per student, 0 = off)
  var tz = Session.getScriptTimeZone(), day = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'), todayXp = 0;
  students.forEach(function (s) {
    ((sum.students[s.email] || {}).xp_recent || []).forEach(function (e) {
      if (Utilities.formatDate(new Date(e[0]), tz, 'yyyy-MM-dd') === day) todayXp += e[1];
    });
  });
  var goal = settings.goal === '' ? Math.max(100, students.length * 60) : Number(settings.goal) || 0;
  var since = new Date(Date.now() - 12 * 3600 * 1000).toISOString();
  wins = wins.filter(function (w) { return w.at >= since; }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); }).slice(0, 8);
  return { settings: settings, students: rows, wins: wins,
           total_xp: settings.xp === 'hide' ? 0 : students.reduce(function (t, s) { return t + (s.xp || 0); }, 0),
           goal: settings.xp === 'hide' || !goal ? null : { target: goal, today: todayXp, auto: settings.goal === '' },
           lesson: { id: L.id, number: L.number, title: L.title, steps: L.build.length }, auto_lesson: !DATA.lessons[settings.lesson_id],
           track: trackStops_(), question: settings.question || L.mission.big_question || '', big_idea: L.idea_label + ': ' + L.python,
           standards: standardsInPlay_(working, L.id), arcade: arcadeTeacher_(cfg, cid), help: helpList_(cfg, cid),
           lab: plan ? labPayload_(plan, students) : null,
           teams: plan ? teamBoard_(plan, sum, students, names) : null,
           dues: screenDues_(cfg, cid) };
}

function screenData(cid) {
  var cfg = teacher_();
  if (!cfg.classes[cid]) throw new Error('No such class.');
  var out = screenPayload_(cfg, cid);
  backupStep_(2000);                 // the class display refreshes often: build today's backup a little at a time
  return out;
}

function screenSave(cid, d) {
  var cfg = teacher_(), c = cfg.classes[cid];
  if (!c) throw new Error('No such class.');
  d = d || {};
  c.screen = { lesson_id: DATA.lessons[d.lesson_id] ? d.lesson_id : '', question: String(d.question || '').trim().slice(0, 300),
               names: d.names === 'robot' ? 'robot' : 'first', view: ['cards', 'lab', 'teams', 'cycle'].indexOf(d.view) >= 0 ? d.view : 'track',
               xp: ['each', 'total', 'hide'].indexOf(d.xp) >= 0 ? d.xp : 'each',
               bell: /^\d{1,2}:\d{2}$/.test(String(d.bell || '')) ? d.bell : '',
               goal: String(d.goal == null ? '' : d.goal).trim() === '' ? '' : Math.max(0, Math.min(100000, Math.round(Number(d.goal)) || 0)) };
  saveConfig_(cfg);
  return screenPayload_(cfg, cid);
}

function screenUnits_(grade) {
  return [{ title: DATA.courses[grade || DATA.default_course].name, lessons: lessonList_(grade || DATA.default_course).map(function (L) { return { id: L.id, number: L.number, title: L.title }; }) }];
}

// ---------------------------------------------------------------- the icon in the browser tab
// Apps Script needs a picture at a web address. These are Google's own emoji pictures (fonts.gstatic.com,
// the same place the fonts load from), so school filters that block other sites still show them.
var TAB_ICONS_ = [['logo', null, 'Maker Lab logo (five dots)'], ['robot', '1f916', '🤖 Robot'], ['rocket', '1f680', '🚀 Rocket'], ['bulb', '1f4a1', '💡 Light bulb'],
                  ['bolt', '26a1', '⚡ Lightning'], ['wrench', '1f527', '🔧 Wrench'], ['puzzle', '1f9e9', '🧩 Puzzle']];

function faviconUrl_() {
  var pick = '';
  try { pick = config_().tab_icon || ''; } catch (e) { pick = ''; }
  if (/^https:\/\/\S+$/.test(pick)) return pick;
  var icon = TAB_ICONS_.filter(function (t) { return t[0] === pick; })[0] || TAB_ICONS_[0];
  if (icon[0] === 'logo') return logoUrl_() || emojiUrl_('1f916');     // '' once Apps Script has refused the logo
  return emojiUrl_(icon[1]);
}

function emojiUrl_(code) { return 'https://fonts.gstatic.com/s/e/notoemoji/latest/' + code + '/512.png'; }

/** The logo as a picture in the Drive data folder, shared so browsers can load it. '' if Drive won't allow that. */
function logoUrl_() {
  var props = PropertiesService.getScriptProperties(), url = props.getProperty('logo:url');
  if (props.getProperty('logo:refused')) return '';
  if (url && !/\.png$/.test(url)) url += '#.png';     // Apps Script wants icon addresses to end in .png or .ico
  if (url) return url;
  try {
    var file = dataFolder_().createFile(Utilities.newBlob(Utilities.base64Decode(LOGO_PNG_), 'image/png', 'maker-lab-tab-icon.png'));
    try {           // anyone with the link: works on every account and loads fastest
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      url = 'https://lh3.googleusercontent.com/d/' + file.getId() + '#.png';
    } catch (e) {   // schools often only allow sharing inside the district
      file.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW);
      url = 'https://drive.google.com/uc?export=view&id=' + file.getId() + '#.png';
    }
    props.setProperty('logo:url', url);
    return url;
  } catch (e) {
    return '';
  }
}

/** Sets the tab icon on a page. If Apps Script refuses it, the page still loads (with the robot). A refused
 *  logo is remembered and not tried again, so a bad icon can never stop Maker Lab from opening. */
function withIcon_(out) {
  var url = '';
  try {
    url = faviconUrl_();
    out.setFaviconUrl(url);
    return out;
  } catch (e) {
    if (url && url === logoUrl_()) PropertiesService.getScriptProperties().setProperty('logo:refused', String((e && e.message) || 'refused'));
  }
  try { out.setFaviconUrl(emojiUrl_('1f916')); } catch (e2) { /* no icon at all is fine */ }
  return out;
}

/** choice: one of the TAB_ICONS_ ids, or the https address of a .png or .ico picture. */
function setTabIcon(choice) {
  var cfg = teacher_();
  choice = String(choice || '').trim();
  var known = TAB_ICONS_.some(function (t) { return t[0] === choice; });
  if (!known && !/^https:\/\/\S+\.(png|ico)(\?\S*)?$/i.test(choice)) {
    throw new Error('Pick one of the icons, or paste a web address that starts with https:// and ends in .png or .ico.');
  }
  cfg.tab_icon = choice;
  saveConfig_(cfg);
  return { ok: true, url: faviconUrl_() };
}
