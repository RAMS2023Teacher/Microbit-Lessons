// ---------------------------------------------------------------- pages
// Every page is one doGet: ?p=/lessons/dodge-the-drop. The server sends data; client/pages.js and
// client/lesson.js draw the page in the browser.

function doGet(e) {
  var problems = installProblems_();
  if (problems.length) return plainPage_('Maker Lab needs a fix', '<h1>Maker Lab isn\'t installed correctly yet</h1><ul><li>' +
    problems.map(escapeHtml_).join('</li><li>') + '</li></ul><p>Fix the files above in the Apps Script editor, save, then deploy a ' +
    '<b>new version</b> (Deploy → Manage deployments → ✏️ → Version: New version). The steps are in INSTALL.md.</p>');
  var me = whoIs_();
  return render_(me, pageFor_(me, String((e && e.parameter && e.parameter.p) || '/'), true));
}

/** The page for a path. `switching`: this request may turn the teacher's student view on or off (only a full page load). */
function pageFor_(me, path, switching) {
  var page;
  try {
    var sv;
    if (switching && me.teacher && (sv = /^\/student-view\/(\w+)$/.exec(path))) { setStudentView_(sv[1]); path = '/'; }
    else if (switching && me.teacher && path === '/exit-student-view') { setStudentView_(''); path = '/'; }
    var view = me.teacher ? studentView_() : '';
    if (!me.email) page = { name: 'error', title: 'Sign in', data: { message: 'Open Maker Lab while signed in to your school Google account.' } };
    else if (view) page = previewPage_(me, path, view);
    else page = me.teacher ? teacherPage_(path) : studentPage_(me, path);
  } catch (err) {
    var busy = /^BUSY/.test((err && err.message) || '');
    if (busy && !switching) throw err;           // an in-page move: the browser tries again by itself
    page = { name: 'error', title: busy ? 'Busy' : 'Problem', data: { message: busy ? 'Maker Lab is very busy right now. Your work is safe. This page will try again in a few seconds.' : (err && err.message) || 'Something went wrong.', retry: busy } };
  }
  page.path = path;
  return page;
}

// ---------------------------------------------------------------- moving between pages without loading the whole site again
// A full page load sends the whole site (styles and code) and starts a new Apps Script frame: several seconds at
// school. For most moves the browser now asks only for the next page's data (api('/api/page')) and draws it in
// place (client/shim.js, ML.go). The answer is exactly what a full load of that address would have put in window.ML.
function pageApi_(body) {
  var me = whoIs_(), path = String((body && body.path) || '/');
  if (/^\/(student-view\/\w+|exit-student-view)$/.test(path)) return { full: true };
  var page = pageFor_(me, path, false);
  if (page.html || page.globals) return { full: true };
  return { ml: shell_(me, page), title: page.title || '', mainClass: page.mainClass || 'container', bodyClass: page.bodyClass || '' };
}

// ---------------------------------------------------------------- 👀 student view (the teacher sees a class as a student)
// A pretend student in that class, made fresh for every page and never saved. The teacher's lesson and shop actions
// are already previews on the server (nothing saved), so the pages just work.
function studentView_() {
  var cid = PropertiesService.getScriptProperties().getProperty('teacher:student-view') || '';
  return cid && config_().classes[cid] ? cid : '';
}
function setStudentView_(cid) {
  var props = PropertiesService.getScriptProperties();
  if (cid && config_().classes[cid]) props.setProperty('teacher:student-view', cid); else props.deleteProperty('teacher:student-view');
}
function previewPage_(me, path, cid) {
  var cfg = config_(), rec = newStudent_(me.email);
  rec.name = 'Student view';
  rec.classes = [cid];
  var page = studentPage_(me, path, rec);
  page.preview = { cls: cfg.classes[cid].name, grade: DATA.courses[courseOfClass_(cfg, cid)].short };
  return page;
}

function studentPage_(me, path, preview) {
  var rec = preview || loadStudent_(me.email), cfg = config_();
  var listed = preview ? '' : rosterName_(cfg, me.email);
  if (listed && (!rec || !rec.name)) {          // on a Google Classroom roster: no join page, use the Classroom name
    rec = rec || newStudent_(me.email);
    rec.name = listed;
    saveStudent_(rec);
  }
  if (!rec || !rec.name || !studentClassIds_(rec, cfg).length) return { name: 'join', title: 'Join your class', data: { name: rec ? rec.name : '' } };
  var graded = !preview && applyGrades_(rec);
  var rewards = syncRewards_(rec, cfg);
  if ((rewards.xp_gained || graded) && !preview) saveStudent_(rec);
  var level = levelInfo_(rec.xp || 0), base = { level: level, avatar: avatarOf_(rec), rewards: rewards, name: rec.name,
                                                arcade_state: arcadeState_(rec, cfg), spendable: spendable_(rec),
                                                course: courseOf_(rec, cfg), editor: DATA.courses[courseOf_(rec, cfg)].editor,
                                                review_news: preview ? [] : reviewNews_(rec),
                                                // ask now and then whether a unit check opened; after the "after" check there is nothing left to open (diagDue_)
                                                check_watch: !preview && !!diagPlan_(courseOf_(rec, cfg)) && !(rec.diag || {}).post };
  var m, due = preview ? '' : diagDue_(rec, cfg);
  // 📊 an open unit check comes before everything else: whatever page was asked for, the student gets the check
  if (due) return { name: 'check', title: 'Unit check', hold: true, data: merge_(base, { check: merge_(diagPage_(rec, cfg, due, false), { hold: true }) }) };
  if (path === '/' || path === '/dashboard') return { name: 'dashboard', title: 'Home', data: merge_(base, dashboardData_(rec, cfg)) };
  if (path === '/lessons') return { name: 'catalog', title: 'Lessons', data: merge_(base, catalogData_(rec, courseOf_(rec, cfg), cfg)) };
  if (path === '/map') return { name: 'map', title: 'Skill tree', data: merge_(base, { map: mapData_(rec, assignedIds_(rec, cfg), courseOf_(rec, cfg), robotOpenFor_(rec, cfg)) }) };
  if (path === '/me') return { name: 'profile', title: 'My robot', data: merge_(base, profileData_(rec, courseOf_(rec, cfg))) };
  if (path === '/arcade') return { name: 'arcade', title: 'Arcade', data: merge_(base, arcadeData_(rec, cfg, false)) };
  if (path === '/help') return { name: 'help', title: 'MakeCode help', data: merge_(base, { makecode: DATA.makecode_url, wires: DATA.wires }) };
  if (path === '/robot' && robotPlan_(courseOf_(rec, cfg))) return { name: 'robot', title: 'Build your robot', data: merge_(base, { robot: robotFor_(rec, cfg, courseOf_(rec, cfg), true) }) };
  if (path === '/robot-body' && robotBody_(courseOf_(rec, cfg))) return { name: 'robot-body', title: 'Design the body', data: merge_(base, { body: pictured_('robot_body') }) };
  if ((m = /^\/code-cards(?:\/([\w-]+))?$/.exec(path)) && codeCards_(courseOf_(rec, cfg))) return { name: 'code-cards', title: 'Code cards', data: merge_(base, { deck: codeCardsPage_(rec, cfg, courseOf_(rec, cfg), m[1]) }) };
  if (path === '/robot-help' && robotHelp_(courseOf_(rec, cfg))) return { name: 'robot-help', title: 'Build help', data: merge_(base, robotHelpPage_(rec, courseOf_(rec, cfg))) };
  if ((m = /^\/check\/(pre|post)$/.exec(path)) && diagPlan_(courseOf_(rec, cfg))) return { name: 'check', title: 'Unit check', data: merge_(base, { check: diagPage_(rec, cfg, m[1], !!preview) }) };
  if ((m = /^\/lessons\/([\w-]+)$/.exec(path))) {
    if (!preview && DATA.lessons[m[1]]) teamOpen_(rec, cfg, DATA.lessons[m[1]]);      // 👥 a robot team shares its robot lessons
    var pg = lessonPage_(m[1], rec, cfg, base, false);
    // 👥 who they work with comes with the page, so the lesson doesn't ask the server a second time as it opens
    if (!preview && pg.name === 'lesson') {
      try { pg.data.partner = partnerState_({ me: me, rec: rec, cfg: cfg }, DATA.lessons[m[1]], rec.progress[m[1]] || newProgress_(DATA.lessons[m[1]])); }
      catch (e) { /* the page asks for it itself */ }
    }
    return pg;
  }
  return { name: 'error', title: 'Not found', data: { message: "We couldn't find that page." } };
}

function teacherPage_(path) {
  var cfg = config_(), m, base = { teacher: true };
  if (path === '/' || path === '/teacher') return { name: 'teacher-home', title: 'My classes', data: merge_(base, merge_(teacherHome(), {
    tab_icons: TAB_ICONS_.map(function (t) { return { id: t[0], label: t[2] }; }), tab_icon: cfg.tab_icon || 'logo', tab_icon_url: faviconUrl_(),
    logo_refused: !!PropertiesService.getScriptProperties().getProperty('logo:refused') })) };
  if ((m = /^\/teacher\/classes\/(\w+)$/.exec(path))) return { name: 'classroom', title: 'Class', data: merge_(base, merge_(gradebook(m[1]), { course: courseCards_(null, courseOfClass_(cfg, m[1])),
    simple_lessons: Object.keys(DATA.simple || {}).filter(function (id) { return DATA.lessons[id].course === courseOfClass_(cfg, m[1]); }).map(function (id) { return { id: id, title: DATA.lessons[id].title, on: (cfg.classes[m[1]].simple || []).indexOf(id) >= 0 }; }),
    grade: courseOfClass_(cfg, m[1]), grades: DATA.course_ids.map(function (g) { return { id: g, name: DATA.courses[g].name }; }), arcade: arcadeTeacher_(cfg, m[1]),
    classes: classPicker_(cfg) })) };
  if ((m = /^\/teacher\/classes\/(\w+)\/students\/(.+)$/.exec(path))) return { name: 'student', title: 'Student', data: merge_(base, studentDetail(m[1], decodeURIComponent(m[2]))) };
  if ((m = /^\/teacher\/classes\/(\w+)\/check\/paper$/.exec(path))) return { name: 'check-paper', title: 'Unit check on paper', data: merge_(base, diagnosticPaper(m[1])) };
  if ((m = /^\/teacher\/classes\/(\w+)\/check$/.exec(path))) return { name: 'check-report', title: 'Unit check', mainClass: 'container wide', data: merge_(base, diagnosticReport(m[1])) };
  if (path === '/teacher/google-import') return { name: 'gc-import', title: 'Import from Google Classroom', data: merge_(base, classroomImportData_()) };
  if ((m = /^\/teacher\/classes\/(\w+)\/screen$/.exec(path))) {
    if (!cfg.classes[m[1]]) throw new Error('No such class.');
    return { name: 'screen', title: 'Class display', bodyClass: 'screen-page', mainClass: 'screen-main',
             data: merge_(base, { cls: { id: m[1], name: cfg.classes[m[1]].name }, units: screenUnits_(courseOfClass_(cfg, m[1])) }) };
  }
  if ((m = /^\/teacher\/classes\/(\w+)\/google-classroom$/.exec(path))) return { name: 'google', title: 'Google Classroom', data: merge_(base, merge_(gradebook(m[1]), { gc: classroomPush(m[1]) })) };
  if (path === '/arcade') return { name: 'arcade', title: 'Arcade', data: merge_(base, merge_(arcadeData_(null, cfg, true), { avatar: DATA.default_avatar })) };
  if ((m = /^\/teacher\/review(?:\/(\w+))?$/.exec(path))) return { name: 'review-queue', title: 'Review', data: merge_(base, merge_(reviewQueue(m[1] || ''), { classes: Object.keys(cfg.classes).map(function (c) { return { id: c, name: cfg.classes[c].name }; }), cid: m[1] || '' })) };
  if ((m = /^\/teacher\/review\/([\w-]+)\/([^\/]+)(?:\/in\/(\w+))?$/.exec(path))) return { name: 'review', title: 'Review', mainClass: 'container wide', data: merge_(base, reviewWork(decodeURIComponent(m[2]), m[1], false, m[3] || '')) };
  if (path === '/teacher/reports') return { name: 'reports', title: 'Problem reports', data: merge_(base, bugList()) };
  if ((m = /^\/teacher\/feedback(?:\/(\w+))?$/.exec(path))) return { name: 'feedback', title: 'Lesson feedback', data: merge_(base, feedbackReport(m[1])) };
  if (path === '/teacher/standards') return { name: 'standards', title: 'Standards', data: merge_(base, standardsData_()) };
  if (path === '/teacher/videos') return { name: 'videos', title: 'Videos', data: merge_(base, { courses: allCourses_(), urls: cfg.videos, ideas: DATA.video_ideas || {}, on: cfg.video_on || {} }) };
  if (path === '/lessons') return { name: 'catalog', title: 'Lessons', data: merge_(base, { courses: allCourses_() }) };
  if (path === '/help') return { name: 'help', title: 'MakeCode help', data: merge_(base, { makecode: DATA.makecode_url, wires: DATA.wires }) };
  if (path === '/robot' && robotPreview_()) return { name: 'robot', title: 'Build your robot', data: merge_(base, { robot: robotPreview_() }) };
  if ((m = /^\/code-cards(?:\/([\w-]+))?$/.exec(path)) && DATA.code_cards) return { name: 'code-cards', title: 'Code cards', data: merge_(base, { deck: codeCardsPage_(null, cfg, DATA.code_cards.course, m[1]) }) };
  if (path === '/robot-help' && DATA.robot_help) return { name: 'robot-help', title: 'Build help', data: merge_(base, robotHelpPage_(null, DATA.robot_help.course)) };
  if (path === '/robot-body' && DATA.robot_body) return { name: 'robot-body', title: 'Design the body', data: merge_(base, { body: pictured_('robot_body') }) };
  if ((m = /^\/map(?:\/(\w+))?$/.exec(path))) {
    var map = mapData_(null, {}, DATA.courses[m[1]] ? m[1] : DATA.default_course);
    map.courses = DATA.course_ids.map(function (g) { return { id: g, name: DATA.courses[g].short }; });
    map.nodes.forEach(function (n) { if (!n.soon) n.state = 'open'; });
    return { name: 'map', title: 'Skill tree', data: merge_(base, { map: map }) };
  }
  if ((m = /^\/lessons\/([\w-]+?)(\/simple)?$/.exec(path))) return lessonPage_(m[1], null, cfg, base, true, !!m[2]);
  return { name: 'error', title: 'Not found', data: { message: "We couldn't find that page." } };
}

/** Every class by name, for the "Switch class" menu on a class page. */
function classPicker_(cfg) {
  return Object.keys(cfg.classes).map(function (c) { return { id: c, name: cfg.classes[c].name }; })
    .sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase(), undefined, { numeric: true }); });
}

/** The class bar on a teacher's class pages: every class, how much is waiting for review, and whether it has a unit check. */
function classBar_() {
  try {
    var cfg = config_();
    return classPicker_(cfg).map(function (c) {
      return { id: c.id, name: c.name, waiting: reviewQueue_(cfg, c.id, false).queue.length, check: !!diagPlan_(courseOfClass_(cfg, c.id)) };
    });
  } catch (e) { return []; }
}

function classroomImportData_() {
  try { return classroomCourses(); } catch (e) { return { courses: [], classes: [], problem: e.message }; }
}

function merge_(a, b) {
  var out = {};
  Object.keys(a).forEach(function (k) { out[k] = a[k]; });
  Object.keys(b).forEach(function (k) { out[k] = b[k]; });
  return out;
}

/** Every lesson in the course plan, written or not ("soon"), with the student's progress. */
function courseCards_(rec, cid) {
  return DATA.courses[cid || DATA.default_course].plan.map(function (c) {
    var L = DATA.lessons[c.id], p = rec && L ? rec.progress[c.id] : null;
    return { id: c.id, course: c.course, number: c.number, title: c.title, icon: c.icon, color: c.color, python: c.python, hardware: c.hardware,
             tagline: L ? L.tagline : '', minutes: L ? L.minutes : 0, soon: !L,
             pct: L && p ? percent_(p, L) : 0, stage: L ? currentStage_(L, p) : 'mission', stars: L ? lessonStars_(L, p) : 0 };
  });
}

function catalogData_(rec, cid, cfg) {
  var robot = robotState_(cid, rec ? rec.progress : {}, !!(rec && cfg && robotOpenFor_(rec, cfg)), rec ? robotBuild_(rec) : null);
  var R = robotPlan_(cid), sent = function (id) { return !!rec && reviewStatus_(rec.progress[id]) === 'submitted'; };
  // 🤖 a robot course: which lessons are this student's own (the basics, the ones they chose, the final assembly)
  var group = !robot || !rec ? null : { basics: R.basics.slice(), plan: robot.plan.set ? robot.plan.lessons.filter(function (id) { return robot.plan.queue.indexOf(id) < 0; }).concat(robot.plan.queue) : [], final: R.final.lesson,
                                         stage: robot.stage, next: robot.plan.next, final_open: robot.final.open };
  return { course: courseCards_(rec, cid).map(function (c) { c.ability = (robot && robot.ability_of[c.id]) || null; c.waiting = sent(c.id); return c; }), course_name: DATA.courses[cid].name,
    body: !!robotBody_(cid), build_help: !!robotHelp_(cid), cards: rec ? codeCardCount_(rec, cid) : null, robot_group: group };
}
/** The teacher sees every course. */
function allCourses_() {
  return DATA.course_ids.map(function (cid) { return { id: cid, name: DATA.courses[cid].name, short: DATA.courses[cid].short, cards: courseCards_(null, cid) }; });
}

function stageName_(stage) {
  var st = STAGES_.filter(function (s) { return s[0] === stage; })[0];
  return st ? st[1] : 'Done';
}

function dashboardData_(rec, cfg) {
  var classes = studentClassIds_(rec, cfg), cid = courseOf_(rec, cfg), cards = courseCards_(rec, cid), byId = {};
  cards.forEach(function (c) { byId[c.id] = c; });
  var today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var rows = cfg.assignments.filter(function (a) { return classes.indexOf(a.class_id) >= 0 && DATA.lessons[a.lesson_id] && byId[a.lesson_id]; })
    .sort(function (a, b) { return (a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : 0; })
    .map(function (a) {
      var c = byId[a.lesson_id];
      return { lesson: c, class_name: cfg.classes[a.class_id].name, due: a.due, note: a.note, pct: c.pct,
               overdue: !!(a.due && a.due < today && c.pct < 100 && reviewStatus_(rec.progress[a.lesson_id]) !== 'submitted'), review: reviewStatus_(rec.progress[a.lesson_id]), feedback: !!((cfg.feedback[rec.email] || {})[a.lesson_id]) };
    });
  var done = cards.filter(function (c) { return !c.soon && c.pct === 100; }).length;
  var reviews = Object.keys(rec.progress).filter(function (l) { return DATA.lessons[l] && ['submitted', 'returned'].indexOf(reviewStatus_(rec.progress[l])) >= 0; })
    .map(function (l) { var L = DATA.lessons[l], r = rec.progress[l].review || {}; return { lesson_id: l, title: L.number + '. ' + L.title, icon: L.icon, status: r.status, feedback: r.feedback || '' }; });
  var robot = robotFor_(rec, cfg, cid);                             // 🤖 the robot build: stage, team, challenge and plan
  var check = diagHome_(rec, cfg, cid);                             // 📊 a unit check to take now, or the student's growth after both
  return { rows: rows, next_up: nextUp_(rec, rows, cards, robot), robot: robot, robot_intro: robot ? (DATA.robot_intro || null) : null, check: check, badges: badgeList_(rec, cid), done: done, course_name: DATA.courses[cid].name, reviews: reviews,
           total: cards.length, classes: classes.map(function (c) { return cfg.classes[c].name; }) };
}

/** One clear thing to do: the lesson they were last working on, else the next assignment, else the next lesson. */
function nextUp_(rec, rows, cards, robot) {
  var pick = function (verb, c) { return { verb: verb, lesson: c, stage: stageName_(c.stage) }; };
  var started = Object.keys(rec.progress).filter(function (l) { return DATA.lessons[l]; })
    .sort(function (a, b) { return String(rec.progress[b].updated_at || '').localeCompare(String(rec.progress[a].updated_at || '')); });
  var byId = {};
  cards.forEach(function (c) { byId[c.id] = c; });
  var waiting = function (id) { return reviewStatus_(rec.progress[id]) === 'submitted'; };          // shipped: the teacher has it
  for (var i = 0; i < started.length; i++) if (byId[started[i]] && byId[started[i]].pct < 100 && !waiting(started[i])) return pick('Keep going', byId[started[i]]);
  for (var j = 0; j < rows.length; j++) if (rows[j].pct < 100 && !waiting(rows[j].lesson.id)) return pick('Start', rows[j].lesson);
  if (robot && robot.basics_done) return null;        // the basics are done: the student chooses what the robot learns next
  for (var k = 0; k < cards.length; k++) if (!cards[k].soon && cards[k].pct < 100 && !waiting(cards[k].id)) return pick('Start', cards[k]);
  return null;
}

function profileData_(rec, cid) {
  return { badges: badgeList_(rec, cid), history: rec.xp_log || [], catalog: avatarCatalog_(rec, false),
           parts: DATA.avatar_parts, levels: DATA.levels, xp_table: DATA.xp, xp_labels: DATA.labels };
}

/** The lesson as the browser gets it: no quiz answers (they're checked on the server). */
function publicLesson_(L) {
  var v = JSON.parse(JSON.stringify(L));
  v.quiz = L.quiz.map(function (q) { return { question: q.question, choices: q.choices }; });
  delete v.teacher_notes;
  return v;
}

/** The printed robot mounts a lesson's pictures show (picture type "mounts"), by id, with their photos. */
function lessonMounts_(L) {
  var out = {}, B = DATA.robot_body;
  if (B) (L.build || []).forEach(function (s) {
    var want = !s.picture ? null : s.picture.type === 'mounts' ? s.picture.show : s.picture.type === 'photo' ? s.picture.mounts : null;
    if (want && want.length) pictured_('robot_body').mounts.forEach(function (m) { if (want.indexOf(m.id) >= 0) out[m.id] = m; });
  });
  return out;
}

/** 📷 The photos a lesson's pictures show (picture type "photo", rules.LESSON_PHOTOS), by id. They are kept in Assets.gs. */
function lessonPhotos_(L) {
  var out = {};
  if (DATA.photos) (L.build || []).forEach(function (s) {
    if (s.picture && s.picture.type === 'photo') (s.picture.show || []).forEach(function (id) { var p = pictured_('photos')[id]; if (p) out[id] = p; });
  });
  return out;
}

function lessonPage_(lid, rec, cfg, base, teacher, simple) {
  var L = DATA.lessons[lid];
  var c = DATA.course_by_id[lid];
  if (L && rec && !teacher && L.course !== courseOf_(rec, cfg))
    return { name: 'error', title: 'Another grade', data: merge_(base, { message: '"' + L.title + '" is a lesson for another grade. Find your lessons on the Lessons page.' }) };
  if (!L) return { name: 'error', title: 'Coming soon', data: merge_(base, { message: c ? '"' + c.title + '" is coming soon.' : "We couldn't find that lesson." }) };
  var p = rec ? rec.progress[lid] || null : null;
  var state = p ? JSON.parse(JSON.stringify(p)) : newProgress_(L);
  if (p && p.quiz_answers) state.quiz_results = gradeQuiz_(L, p.quiz_answers);
  return { name: 'lesson', title: L.title, mainClass: 'lesson-main',
           data: merge_(base, { simple: simple || simpleFor_(rec, cfg, lid) ? (DATA.simple || {})[lid] || null : null, has_simple: teacher && !!(DATA.simple || {})[lid],
                                lesson: publicLesson_(L), mounts: lessonMounts_(L), photos: lessonPhotos_(L), state: state, stage: currentStage_(L, p), stages: stagesDone_(L, p),
                                lesson_xp: rec ? lessonXp_(rec, lid) : 0, xp_possible: possibleXp_(L), stars: lessonStars_(L, p),
                                pct: percent_(p, L), feedback: rec ? ((cfg.feedback[rec.email] || {})[lid] || '') : '',
                                ability: (function () { var rb = robotState_(L.course, rec ? rec.progress : {}); return (rb && rb.ability_of[lid]) || null; })(),
                                shipped_by: p && rec && p.shipped_by && p.shipped_by !== rec.email ? partnerName_(cfg, p.shipped_by) : null,
                                review: p && p.review ? reviewForStudent_(L, p.review) : (p && p.shipped_at ? { status: 'approved', legacy: true } : null),
                                next: rec && !teacher ? lessonNext_(rec, cfg, L) : null,          // 👉 where to go when this lesson is turned in
                                card: (function () { var c = codeCardOf_(L); return c ? merge_(c, { earned: !!rec && cardEarned_(rec.progress, lid) }) : null; })(),   // 🃏 the code card this lesson gives
                                build_help: !!(robotHelp_(L.course) && (robotPlan_(L.course) || { final: {} }).final.lesson === lid),   // 🧭 on Final Assembly
                                videos: lessonVideos_(cfg, lid), vocab: DATA.vocab || {}, makecode: DATA.makecode_url, help: rec ? !!helpGet_(rec.email) : false, my_fb: myFeedback_(rec, lid),
                                key: teacher ? { quiz: L.quiz.map(function (q) { return q.choices[q.answer]; }), notes: L.teacher_notes || '',
                                                 standards: L.standards_full || [] } : null }) };
}

function standardsData_() {
  return { lessons: lessonList_().map(function (L) { return { id: L.id, number: L.number, title: L.title, course: DATA.courses[L.course].short, standards: L.standards_full || [] }; }) };
}

/** Same rules as before: YouTube, Google Drive, Vimeo, or a direct video file. */
/** 🎬 The videos a lesson's Mission shows: the teacher's own links first (one or more, saved on the Videos page), then
 *  the starter videos the teacher has turned on (course/videos.py; none shows until they do). */
function lessonVideos_(cfg, lid) {
  var out = [];
  String((cfg.videos || {})[lid] || '').split(/[\s,]+/).forEach(function (url) {
    var e = embedInfo_(url);
    if (e) out.push({ title: '', about: '', mine: true, kind: e.kind, src: e.src, url: url });
  });
  var on = (cfg.video_on || {})[lid] || [];
  ((DATA.video_ideas || {})[lid] || []).forEach(function (v) {
    var e = on.indexOf(v.url) >= 0 ? embedInfo_(v.url) : null;
    if (e) out.push({ title: v.title, about: v.about, mine: false, kind: e.kind, src: e.src, url: v.url });
  });
  return out;
}
function embedInfo_(url) {
  if (!url || !/^https:\/\//.test(url)) return null;
  var m;
  if ((m = /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{6,20})/.exec(url)))
    return { kind: 'iframe', src: 'https://www.youtube-nocookie.com/embed/' + m[1] };
  if ((m = /^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/.exec(url))) return { kind: 'iframe', src: 'https://drive.google.com/file/d/' + m[1] + '/preview' };
  if ((m = /^https:\/\/(?:(?:www\.)?vimeo\.com|player\.vimeo\.com\/video)\/(\d+)(?:(?:\/|\?h=)([0-9a-f]{6,16})\b)?/.exec(url)))   // an unlisted video has a code after its number
    return { kind: 'iframe', src: 'https://player.vimeo.com/video/' + m[1] + '?' + (m[2] ? 'h=' + m[2] + '&' : '') + 'dnt=1' };
  if (/\.(mp4|webm|ogg)(\?|$)/i.test(url)) return { kind: 'video', src: url };
  return { kind: 'link', src: url };
}

// ---------------------------------------------------------------- install check
function escapeHtml_(s) {
  return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
}

/** Every pasted Script file must be there, complete (its last line sets its stamp), and from the same build. */
function installProblems_() {
  var out = [], stamps = typeof BUILD_STAMPS === 'undefined' ? {} : BUILD_STAMPS;
  Object.keys(BUILD_EXPECT).forEach(function (key) {
    var got = stamps[key], name = key + '.gs';
    if (!got) out.push(name + ' is missing or was cut short while pasting. Add it as a Script file named "' + key + '" and paste all of it.');
    else if (got !== BUILD_EXPECT[key]) out.push(name + ' is from a different version than Code.gs. Paste the new ' + name + '.');
  });
  return out;
}

/** Run this from the editor (choose checkInstall, press Run) to check everything; the result is in the log. */
function checkInstall() {
  var lines = [], ok = function (good, text) { lines.push((good ? '✅ ' : '❌ ') + text); };
  var problems = installProblems_();
  ok(!problems.length, problems.length ? 'Files: ' + problems.join(' | ') : 'All ' + BUILD_FILES.length + ' files are pasted, complete, and match (Code.gs ' + BUILD_ID + ')');
  try {
    ['styles', 'app'].forEach(function (k) { if (asset_(k).length < 1000) throw new Error(k + ' is empty'); });
    ok(true, 'The site\'s styles and code unpack');
  } catch (e) { ok(false, 'Assets.gs: ' + e.message); }
  try { ok(Object.keys(DATA.lessons).length > 0, Object.keys(DATA.lessons).length + ' lessons in Data.gs'); } catch (e) { ok(false, 'Data.gs: ' + e.message); }
  try { studentFolder_(); ok(true, 'Drive folder "' + DATA_FOLDER + '" is ready'); } catch (e) { ok(false, 'Drive folder: ' + e.message + ' (run setup)'); }
  try { var tr = LanguageApp.translate('Good morning', 'en', 'pt'); ok(!!tr, 'Translation to Portuguese works ("Good morning" → "' + tr + '")'); }
  catch (e) { ok(false, 'Translation: ' + e.message + ' (Portuguese pages will stay in English until this works)'); }
  try { var icon = faviconUrl_(); ok(true, 'Tab icon: ' + icon); } catch (e) { ok(false, 'Tab icon: ' + e.message); }
  try { config_(); ok(true, 'Settings file reads'); } catch (e) { ok(false, 'Settings: ' + e.message); }
  try { ok(true, 'Google Classroom: ' + classroomCoursesRaw_().length + ' active classes you teach'); }
  catch (e) { ok(false, 'Google Classroom: ' + e.message); }
  try { ok(true, 'Google Classroom assignments and grades: ' + classroomPushCheck_()); }
  catch (e) { ok(false, 'Google Classroom assignments and grades: ' + classroomError_(e)); }
  try { ok(true, 'Google Classroom topics (the robot build\'s unit): ' + classroomTopicCheck_()); }
  catch (e) { ok(false, 'Google Classroom topics: Google said "' + String((e && e.message) || e).slice(0, 200) + '". ' + PERMISSION_FIX_); }
  var missing = missingScopes_();
  if (missing) ok(!missing.length, missing.length ? 'Permissions: Google has not been told to allow ' + missing.join(', ') + '. ' + PERMISSION_FIX_
    : 'Permissions: everything in appsscript.json is allowed (' + BUILD_SCOPES.length + ' permissions)');
  try { ok(ScriptApp.getService().isEnabled(), 'Web app is deployed: ' + ScriptApp.getService().getUrl()); } catch (e) { ok(false, 'Deployment: ' + e.message); }
  var report = lines.join('\n');
  Logger.log(report);
  return report;
}

// ---------------------------------------------------------------- permissions
var PERMISSION_FIX_ = 'To fix it: check appsscript.json matches INSTALL.md and is saved, run resetPermissions, run checkInstall again and ' +
  'allow EVERYTHING Google lists (tick every box if it shows boxes), then make a new deployment version.';

/** The permissions appsscript.json should ask for that this account has not allowed, or null when Google won't say. */
function missingScopes_() {
  try {
    var info = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL);
    if (!info || typeof info.getAuthorizedScopes !== 'function') return null;
    var have = {};
    (info.getAuthorizedScopes() || []).forEach(function (x) { have[String(x)] = 1; });
    return BUILD_SCOPES.filter(function (x) { return !have[x]; }).map(function (x) { return x.replace('https://www.googleapis.com/auth/', ''); });
  } catch (e) { return null; }
}

/** Run this from the editor (choose resetPermissions, press Run) when Google never asked you to allow a new
 *  permission, or when something still "isn't allowed" after you allowed it. It makes Google forget what this
 *  script was allowed to do. Nothing else changes: no data, no classes, no student work. Then run checkInstall:
 *  Google asks again, for everything. */
function resetPermissions() {
  ScriptApp.invalidateAuth();
  var note = 'Permissions are reset. Now choose checkInstall and press Run. Google will ask you to allow access again: ' +
    'allow everything it lists (tick every box if it shows boxes). Then Deploy → Manage deployments → ✏️ → Version: New version → Deploy.';
  Logger.log(note);
  return note;
}

function plainPage_(title, body) {
  return withIcon_(HtmlService.createHtmlOutput('<!doctype html><html><head><base target="_top"><meta charset="utf-8"></head>' +
    '<body style="font:16px/1.5 system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#12283f">' + body + '</body></html>')
    .setTitle(title));
}

// ---------------------------------------------------------------- the HTML around every page
/** The site's CSS and JavaScript, stored gzip-compressed in Assets.gs (web-safe base64 of the gzipped text).
 *  The CSS is unpacked here for every page. The JavaScript is NOT: the page carries it still packed (about a
 *  quarter of the size) and the browser unpacks it. Only a browser that can't do that asks for it unpacked (codeApi_). */
var ASSET_CACHE_ = {};
function asset_(name) {
  if (ASSET_CACHE_[name] !== undefined) return ASSET_CACHE_[name];
  var blob = Utilities.newBlob(Utilities.base64DecodeWebSafe(ASSETS_GZ[name]), 'application/x-gzip');
  return (ASSET_CACHE_[name] = Utilities.ungzip(blob).getDataAsString('UTF-8'));
}
/** POST /api/code: the site's JavaScript as plain text, for a browser that could not unpack the copy in the page. */
function codeApi_() { return { ok: true, build: BUILD_ID, code: asset_('app') }; }

/** Text as web-safe base64: only letters, digits, - and _, so Apps Script can't mistake any of it for a comment. */
function safe64_(text) {
  return Utilities.base64EncodeWebSafe(Utilities.newBlob(text, 'text/plain').getBytes()).replace(/=+$/, '');
}

// Apps Script strips // and /* comments from <script> blocks, without noticing when they're inside strings.
// So the page gets exactly two tiny scripts written with no slashes at all, and all real code and data
// travel as safe64 text that the loader decodes and runs.
var CRASH_SCRIPT_ = '<script>window.addEventListener("error",function(e){var b=document.getElementById("ml-crash");' +
  'if(!b){b=document.createElement("div");b.id="ml-crash";b.style.cssText="position:fixed;left:8px;right:8px;bottom:8px;' +
  'z-index:9999;background:#fde2e2;color:#7a1010;border:2px solid #b32626;border-radius:10px;padding:10px 14px;' +
  'font:14px system-ui,sans-serif;white-space:pre-wrap";(document.body||document.documentElement).appendChild(b);' +
  'b.textContent="Something went wrong on this page. Please send this to your teacher:"}' +
  'b.textContent+=String.fromCharCode(10)+(e.message||"error")+(e.lineno?" (line "+e.lineno+")":"")});</script>';
// #ml-code holds this page's setup (window.ML) as web-safe base64. #ml-gz holds the site's JavaScript, gzipped, as
// web-safe base64: the browser unpacks it (DecompressionStream) and runs it. If it can't, it asks the server for the
// plain code (api "/api/code"). No "//" or "/*" may appear in this script: Apps Script would cut it as a comment.
var LOADER_SCRIPT_ = '<script>(function(){var t=document.getElementById("ml-code"),z=document.getElementById("ml-gz");' +
  'function u8(s){var b=atob(s.split("-").join("+").split("_").join(String.fromCharCode(47)));' +
  'var u=new Uint8Array(b.length);for(var i=0;i<b.length;i++){u[i]=b.charCodeAt(i)}return u}' +
  'function run(c){var s=document.createElement("script");s.textContent=c;document.body.appendChild(s)}' +
  'function start(){if(window.MLStart){window.MLStart()}}' +
  'var parts=t.textContent.split(".");for(var j=0;j<parts.length;j++){if(parts[j]){run(new TextDecoder().decode(u8(parts[j])))}}' +
  'if(!z){start();return}' +
  'function plain(){google.script.run.withSuccessHandler(function(r){if(r&&r.body&&r.body.code){run(r.body.code);start()}})' +
  '.withFailureHandler(function(){document.getElementById("main").textContent="Maker Lab could not load. Reload the page."}).api("' + '/' + 'api' + '/' + 'code","{}")}' +
  'try{new Response(new Blob([u8(z.textContent)]).stream().pipeThrough(new DecompressionStream("gzip"))).text()' +
  '.then(function(c){run(c);start()},plain)}catch(e){plain()}})();</script>';

function json_(v) { return JSON.stringify(v).replace(/</g, '\\u003c'); }

// AppVenture's fonts: Lilita One for headings, Nunito for text (system fonts if Google Fonts is blocked). A <link>, not a
// CSS @import, because Apps Script strips "//" inside <style> blocks.
var FONTS_HTML_ = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@500;700;800;900&family=Lexend:wght@400;600;700&family=Atkinson+Hyperlegible:wght@400;700&display=swap">';

/** What the browser knows about a page (window.ML): where it is, who is looking, the menu, and the page's data. */
function shell_(me, page) {
  // A teacher's menu: the three everyday pages, then the rest under "More" (a third value puts an item there)
  var nav = me.teacher
    ? [['/', 'My classes'], ['/teacher/review', reviewNavLabel_()], ['/lessons', 'Lessons'], ['/map', 'Skill trees', 1], ['/teacher/standards', 'Standards', 1], ['/teacher/feedback', 'Feedback', 1], ['/teacher/reports', 'Reports', 1], ['/teacher/videos', 'Videos', 1], ['/arcade', '🎮 Arcade', 1]]
    : [['/', 'Home'], ['/lessons', 'Lessons'], ['/map', 'Skill tree'], ['/me', 'My robot'], ['/arcade', '🎮 Arcade']];
  if (page.preview) nav = [['/', 'Home'], ['/lessons', 'Lessons'], ['/map', 'Skill tree'], ['/me', 'My robot'], ['/arcade', '🎮 Arcade']];
  if (page.hold) nav = [];                       // a required unit check: nothing else to go to until it is handed in
  return { base: appUrl_(), page: page.name, path: page.path || '/', teacher: me.teacher && !page.preview, nav: nav, hold: !!page.hold,
           preview: page.preview || null, data: page.data || {}, build: BUILD_ID,
           classes: me.teacher && !page.preview && !page.hold ? classBar_() : null };
}

function render_(me, page) {
  var ml = shell_(me, page);
  var globals = page.globals || {}, setup = 'window.ML=' + json_(ml) + ';';
  Object.keys(globals).forEach(function (k) { setup += 'window.' + k + '=' + json_(globals[k]) + ';'; });
  var code = [safe64_(setup)];
  var out = ['<!doctype html><html lang="en"><head><base target="_top"><meta charset="utf-8">', FONTS_HTML_,
    '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="csrf-token" content="apps-script">',
    '<style>', asset_('styles'), '</style></head><body class="apps-script ' + (page.bodyClass || '') + '">', CRASH_SCRIPT_,
    '<header class="topbar" id="topbar"></header>',
    '<main class="', page.mainClass || 'container', '" id="main">',
    page.html || '<p class="muted" style="padding:24px">Loading Maker Lab…</p><noscript>Maker Lab needs JavaScript turned on.</noscript>', '</main>',
    '<footer class="footer">micro:bit Maker Lab · <button type="button" class="linklike" id="footer-bug">🐞 Report a problem</button></footer>',
    '<div id="ml-code" hidden>', code.join('.'), '</div><div id="ml-gz" hidden>', ASSETS_GZ.app, '</div>', LOADER_SCRIPT_, '</body></html>'];
  return withIcon_(HtmlService.createHtmlOutput(out.join(''))
    .setTitle((page.title ? page.title + ' · ' : '') + APP_NAME)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1'));
}
