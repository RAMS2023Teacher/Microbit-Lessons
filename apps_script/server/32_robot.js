// ---------------------------------------------------------------- 🤖 the robot course: abilities and choice
// A course with a `robot` plan (course/rules.py ROBOT) has a few basics in order, then the robot build. The build works
// like one long lesson with four stages (the page /robot, and the card on the student's home):
//   1 Team       the student picks a partner or a group of three, or works alone       rec.robot_team
//   2 Challenge  the team picks the job their robot will do                             rec.robot_challenge
//   3 Lessons    the team chooses which lessons to do, then does them. Each lesson teaches one part on a test stand,
//                with no robot body, and adds that part to the robot                       rec.robot_plan
//   4 Assemble   one last lesson: build the body, put every part on it, one program, the challenge
// A team shares one challenge and one plan, and every robot lesson saves for the whole team (teamUp_ below).
//
// An ability is earned by finishing any ONE of its lessons. The final lesson opens when the robot has the abilities in
// final.needs plus final.more others. A project that is shipped and waiting for the teacher counts for opening the
// next thing, so nobody is stuck waiting for a review. Locks are a guide, not a wall: a lesson the teacher assigned, or
// one already started, is open. A teacher can also open the robot build for a whole class (class.robot_open): then the
// basics aren't needed at all, for a class that already covered them another way.

function robotPlan_(cid) { return (DATA.courses[cid || DATA.default_course] || {}).robot || null; }

/** Is the robot build open, basics or not, for any class this student is in? */
function robotOpenFor_(rec, cfg) {
  return !!rec && studentClassIds_(rec, cfg).some(function (c) { return !!cfg.classes[c].robot_open; });
}

/** What a student chose for their robot build, from their file: { team, challenge, plan }. */
function robotBuild_(rec) {
  var T = rec && rec.robot_team, P = rec && rec.robot_plan;
  return { team: T ? { mates: (T.mates || []).slice(), names: T.names || {} } : null,
           challenge: ((rec && rec.robot_challenge) || {}).id || '', option: ((rec && rec.robot_challenge) || {}).option || '',
           names: { robot: ((rec && rec.robot_names) || {}).robot || '', team: ((rec && rec.robot_names) || {}).team || '' },
           plan: P && P.lessons ? P.lessons.slice() : null };
}

/** The parts a challenge can't be done without. A challenge with options (the environment robot's sensors) needs the
 *  one part its chosen option names. */
function robotCore_(c, option) {
  var o = ((c && c.options) || []).filter(function (x) { return x.id === option; })[0];
  return !c ? [] : o ? [o.ability] : c.core;
}
/** The parts a challenge needs every one of, on top of its core (the rescue bot's radio: it has to signal another robot). */
function robotMust_(c) { return (c && c.must) || []; }

/** Is this plan (a list of lesson ids) enough for a robot and for the challenge? '' when it is, else what to fix.
 *  A plan needs every ability in final.needs, final.more others, one part the challenge can't do without, and
 *  whatever its abilities need first. */
function robotPlanProblem_(R, lessons, challengeId, option) {
  var inPlan = {}, nameOf = {}, byId = {};
  R.abilities.forEach(function (a) {
    nameOf[a.id] = a.name; byId[a.id] = a;
    inPlan[a.id] = a.lessons.some(function (id) { return lessons.indexOf(id) >= 0; });
  });
  var or = function (ids) { return ids.map(function (n) { return nameOf[n]; }).join(' or '); };
  var need = R.final.needs.filter(function (n) { return !inPlan[n]; });
  if (need.length) return 'Every robot needs ' + need.map(function (n) { return nameOf[n]; }).join(' and ') + '. Choose ' +
    need.map(function (n) { return byId[n].lessons.map(function (id) { return DATA.lessons[id] ? DATA.lessons[id].title : id; }).join(' or '); }).join(' and ') + '.';
  var others = R.abilities.filter(function (a) { return R.final.needs.indexOf(a.id) < 0 && inPlan[a.id]; }).length;
  if (others < R.final.more) return 'Choose ' + (R.final.more - others) + ' more ' + (R.final.more - others === 1 ? 'part' : 'parts') + '. A robot needs ' +
    or(R.final.needs) + ' and ' + R.final.more + ' other parts.';
  var c = (R.challenges || []).filter(function (x) { return x.id === challengeId; })[0];
  var core = robotCore_(c, option);
  if (core.length && !core.some(function (n) { return inPlan[n]; })) return 'Your challenge, ' + c.name + ', needs ' + or(core) + '. Choose ' + (core.length > 1 ? 'one of them' : 'it') + ' too.';
  var must = robotMust_(c).filter(function (n) { return !inPlan[n]; });
  if (must.length) return 'Your challenge, ' + c.name + ', also needs ' + must.map(function (n) { return nameOf[n]; }).join(' and ') + '. Choose ' + (must.length > 1 ? 'those' : 'that') + ' too.';
  for (var i = 0; i < R.abilities.length; i++) {
    var a = R.abilities[i], miss = a.needs.filter(function (n) { return !inPlan[n]; });
    if (inPlan[a.id] && miss.length) return a.name + ' needs ' + miss.map(function (n) { return nameOf[n]; }).join(' and ') + ' first. Choose ' + (miss.length > 1 ? 'those' : 'that') + ' too.';
  }
  return '';
}

/** Where a student's robot stands. prog: their progress by lesson id (or {} for a preview). skipBasics: the class's switch.
 *  build: what the student chose (robotBuild_), if anything. */
function robotState_(cid, prog, skipBasics, build) {
  var R = robotPlan_(cid);
  if (!R) return null;
  prog = prog || {}; build = build || {};
  var pick = build.challenge || '';
  var done = function (id) { var L = DATA.lessons[id]; return !!(L && complete_(L, prog[id])); };
  var sent = function (id) { return done(id) || reviewStatus_(prog[id]) === 'submitted'; };       // finished, or with the teacher
  var basicsLeft = skipBasics ? [] : R.basics.filter(function (id) { return DATA.lessons[id] && !sent(id); });
  var has = {}, earned = {}, nameOf = {};
  R.abilities.forEach(function (a) {
    nameOf[a.id] = a.name;
    earned[a.id] = a.lessons.some(done);
    has[a.id] = a.lessons.some(sent);
  });
  var open = {}, why = {}, abilityOf = {};
  // the plan: the lessons the student chose, and any robot lesson they already turned in
  var chosen = (R.challenges || []).filter(function (c) { return c.id === pick; })[0] || null;
  var option = chosen && (chosen.options || []).some(function (o) { return o.id === build.option; }) ? build.option : '';
  var core = robotCore_(chosen, option), mustHave = robotMust_(chosen);
  var planList = [], planned = {};
  R.abilities.forEach(function (a) {
    a.lessons.forEach(function (id) {
      if (DATA.lessons[id] && (sent(id) || (build.plan && build.plan.indexOf(id) >= 0))) { planned[id] = true; planList.push(id); }
    });
  });
  var planProblem = build.plan ? robotPlanProblem_(R, planList, pick, option) : '';
  var planSet = !!build.plan && !planProblem;
  var planLeft = planList.filter(function (id) { return !sent(id); });
  var basicsNote = function () {
    return 'Finish the basics first: ' + basicsLeft.map(function (id) { return DATA.lessons[id].title; }).join(', ') + '.';
  };
  var abilities = R.abilities.map(function (a) {
    var missing = a.needs.filter(function (n) { return !has[n]; });
    var ok = !basicsLeft.length && !missing.length;
    var note = basicsLeft.length ? basicsNote() : missing.length ? 'Your robot needs this first: ' + missing.map(function (n) { return nameOf[n]; }).join(' and ') + '.' : '';
    a.lessons.forEach(function (id) { open[id] = ok; why[id] = note; abilityOf[id] = { id: a.id, icon: a.icon, name: a.name }; });
    return { id: a.id, icon: a.icon, name: a.name, blurb: a.blurb, earned: earned[a.id], waiting: !earned[a.id] && has[a.id], open: ok, note: note,
             required: R.final.needs.indexOf(a.id) >= 0, needs: a.needs.slice(),
             fit: !chosen ? '' : mustHave.indexOf(a.id) >= 0 ? 'must' : core.indexOf(a.id) >= 0 ? 'core' : chosen.also.indexOf(a.id) >= 0 ? 'also' : '',
             choose: a.choose || null,                     // 🦿 two lessons build this part: how they differ, to help a team pick
             planned: a.lessons.some(function (id) { return planned[id]; }),
             lessons: a.lessons.filter(function (id) { return DATA.lessons[id]; }).map(function (id) {
               var L = DATA.lessons[id], p = prog[id];
               return { id: id, title: L.title, icon: L.icon, color: L.color, hardware: L.hardware, minutes: L.minutes, tagline: L.tagline || '',
                        pct: p ? percent_(p, L) : 0, done: done(id), waiting: !done(id) && sent(id), planned: !!planned[id] };
             }) };
  });
  // 👉 the order to do the chosen lessons in: one already started, then the motors (every robot needs them), then the
  // rest; a lesson that isn't open yet goes last. The first one is "do this now" on the student's home.
  var queue = [];
  abilities.forEach(function (a, ai) {
    a.lessons.forEach(function (l) {
      if (l.planned && !l.done && !l.waiting) queue.push({ id: l.id, rank: (a.open ? 0 : 1000) + (l.pct ? 0 : 100) + (a.required ? 0 : a.needs.length ? 20 : 10) + ai / 100 });
    });
  });
  queue.sort(function (x, y) { return x.rank - y.rank; });
  var needLeft = R.final.needs.filter(function (n) { return !has[n]; });
  var others = R.abilities.filter(function (a) { return R.final.needs.indexOf(a.id) < 0 && has[a.id]; }).length;
  var moreLeft = Math.max(0, R.final.more - others);
  var finalOpen = !basicsLeft.length && !needLeft.length && !moreLeft;
  var finalNote = basicsLeft.length ? basicsNote() : finalOpen ? '' :
    'Opens when your robot can ' + R.final.needs.map(function (n) { return nameOf[n].toLowerCase().replace(/^make it /, ''); }).join(' and ') +
    ' and has ' + R.final.more + ' more abilities of your choice. Still needed: ' +
    needLeft.map(function (n) { return nameOf[n]; }).concat(moreLeft ? [moreLeft + ' more abilit' + (moreLeft === 1 ? 'y' : 'ies')] : []).join(' and ') + '.';
  open[R.final.lesson] = finalOpen;
  why[R.final.lesson] = finalNote;
  var FL = DATA.lessons[R.final.lesson];
  // 🎯 the challenges, each with the parts it can use (core: it can't be done without one of these)
  var iconOf = {};
  R.abilities.forEach(function (a) { iconOf[a.id] = a.icon; });
  var lessonsOf = {};
  R.abilities.forEach(function (a) { lessonsOf[a.id] = a.lessons.filter(function (l) { return DATA.lessons[l]; }).map(function (l) { return DATA.lessons[l].title; }).join(' or '); });
  var challenges = (R.challenges || []).map(function (c) {
    var mine = c.id === pick ? core : c.core, all = robotMust_(c), seenUse = {};
    var uses = c.core.concat(all, c.also).filter(function (u) { if (seenUse[u]) return false; seenUse[u] = 1; return true; })
      .map(function (u, i) { return { id: u, icon: iconOf[u], name: nameOf[u], has: !!has[u], core: mine.indexOf(u) >= 0 || all.indexOf(u) >= 0 }; });
    var one = mine.length ? mine.map(function (n) { return nameOf[n]; }).join(' or ') : '', every = all.map(function (n) { return nameOf[n]; }).join(' and ');
    return { id: c.id, icon: c.icon, name: c.name, task: c.task, uses: uses,
             needs: one && every ? one + ', and ' + every : one || every, needs_one: one, needs_all: every,
             story: c.story || '', course: c.course || null, steps: c.steps || [], pass_when: c.pass_when || [], level_up: c.level_up || [], setup: c.setup || [],
             options: (c.options || []).map(function (o) {
               return { id: o.id, icon: o.icon, name: o.name, job: o.job, station: o.station, part: nameOf[o.ability], lesson: lessonsOf[o.ability] };
             }) };
  });
  var picked = chosen ? pick : '';
  var team = build.team ? { set: true, solo: !build.team.mates.length,
                            mates: build.team.mates.map(function (e) { return { id: e, name: build.team.names[e] || e.split('@')[0] }; }) }
                        : { set: false, solo: false, mates: [] };
  var allDone = done(R.final.lesson);
  // the stage the student is at: 0 the basics, 1 team, 2 challenge, 3 lessons, 4 design and build
  var stage = allDone ? 4 : basicsLeft.length ? 0 : !team.set ? 1 : !picked ? 2 : !planSet || planLeft.length || !finalOpen ? 3 : 4;
  var needHave = R.final.needs.length - needLeft.length + Math.min(others, R.final.more);
  return { stage: stage, team: team, names: build.names || { robot: '', team: '' }, challenges: challenges, challenge: picked, option: option, parts: { have: needHave, need: R.final.needs.length + R.final.more },
           plan: { set: planSet, problem: planProblem, lessons: planList, left: planLeft.length, more: R.final.more,
                   queue: queue.map(function (q) { return q.id; }), next: queue.length && queue[0].rank < 1000 ? queue[0].id : '' },
            basics_done: !basicsLeft.length, basics_left: basicsLeft.length, basics_skipped: !!skipBasics, abilities: abilities, open: open, why: why, ability_of: abilityOf,
           count: R.abilities.filter(function (a) { return earned[a.id]; }).length,
           final: { lesson: R.final.lesson, title: FL ? FL.title : '', icon: FL ? FL.icon : '🚀', open: finalOpen, note: finalNote, done: allDone,
                    pct: FL && prog[R.final.lesson] ? percent_(prog[R.final.lesson], FL) : 0, more: R.final.more,
                    needs: R.final.needs.map(function (n) { return nameOf[n]; }) } };
}

/** After a lesson: the one place to go next, so nobody has to hunt for it: { href, label, icon, small }, or null.
 *  A robot course: the next lesson the team chose, then the final assembly. Any other course: the next lesson in order. */
function lessonNext_(rec, cfg, L) {
  var cid = L.course, R = robotPlan_(cid), prog = (rec && rec.progress) || {};
  var sent = function (id) { var X = DATA.lessons[id]; return !X || id === L.id || complete_(X, prog[id]) || reviewStatus_(prog[id]) === 'submitted'; };
  var to = function (id, small) { var X = DATA.lessons[id]; return { href: '/lessons/' + id, label: X.title, icon: X.icon, small: small }; };
  var build = function (label, small) { return { href: '/robot', label: label, icon: '🤖', small: small }; };
  var inOrder = function (ids) { ids = ids.filter(function (id) { return !sent(id); }); return ids.length ? to(ids[0], 'Your next lesson') : null; };
  if (!R) return inOrder(DATA.courses[cid].plan.map(function (c) { return c.id; }));
  var open = robotOpenFor_(rec, cfg), basics = open ? null : inOrder(R.basics);
  if (basics) return basics;
  if (L.id === R.final.lesson) return build('See my finished robot', 'Robot build');
  var st = robotState_(cid, prog, open, robotBuild_(rec));
  if (!st.team.set) return build('Start my robot build', 'The basics are done. Next: choose your team');
  if (!st.challenge) return build('Pick my challenge', 'Robot build, step 2');
  if (!st.plan.set) return build('Choose my lessons', 'Robot build, step 3');
  var left = st.plan.queue.filter(function (id) { return !sent(id); });
  if (left.length) return to(left[0], 'Your next robot lesson');
  return sent(R.final.lesson) && R.final.lesson !== L.id ? build('Open my robot build', 'Robot build') : to(R.final.lesson, 'Your lessons are turned in. Now assemble your robot');
}

/** A student's robot build, for their home and the /robot page. withClass: also the classmates they could team up with. */
function robotFor_(rec, cfg, cid, withClass) {
  var st = robotState_(cid, rec.progress, robotOpenFor_(rec, cfg), robotBuild_(rec));
  if (!st) return null;
  st.body = !!robotBody_(cid);                                    // 🛠️ a "design the body" page to link to
  st.help = !!robotHelp_(cid);                                    // 🧰 a "build help" page to link to
  st.cards = codeCardCount_(rec, cid);                            // 🃏 how many code cards the team has
  st.work = robotWorkFor_(rec, cfg, cid);                         // the robot build's assignments in Google Classroom, if the teacher posted them
  if (withClass) {
    var mine = st.team.mates.map(function (m) { return m.id; });
    st.team.classmates = mine.length >= GROUP_MAX_ - 1 ? [] : classmates_({ rec: rec, cfg: cfg }).filter(function (m) { return mine.indexOf(m.id) < 0; })
      .map(function (m) { return { id: m.id, name: m.name }; });
  }
  return st;
}

/** The robot build as the teacher sees it: the first robot course, nothing chosen yet, every stage open to look at. */
function robotPreview_() {
  var cid = DATA.course_ids.filter(function (c) { return !!robotPlan_(c); })[0];
  if (!cid) return null;
  var st = robotState_(cid, {}, true, {});
  st.body = !!robotBody_(cid);
  st.help = !!robotHelp_(cid);
  st.cards = codeCardCount_(null, cid);
  st.team.classmates = [];
  st.preview = true;
  return st;
}

/** Every robot build action starts here: the student, their course's plan, and the build must be open for them. */
function robotCtx_() {
  var ctx = student_();
  ctx.cid = courseOf_(ctx.rec, ctx.cfg);
  ctx.R = robotPlan_(ctx.cid);
  if (!ctx.R) throw new Error('This course has no robot build.');
  diagHold_(ctx.rec, ctx.cfg);
  ctx.st = robotState_(ctx.cid, ctx.rec.progress, robotOpenFor_(ctx.rec, ctx.cfg), robotBuild_(ctx.rec));
  if (!ctx.st.basics_done) throw new Error('Finish the basics first. Then you can start your robot build.');
  return ctx;
}
function robotDone_(ctx) { return { ok: true, robot: robotFor_(ctx.rec, ctx.cfg, ctx.cid, true) }; }

/** The teammates who also list this student: a team is only a team while both sides say so. */
function robotMates_(ctx) {
  var me = ctx.rec.email, out = [];
  ((ctx.rec.robot_team || {}).mates || []).forEach(function (e) {
    var mate = loadStudent_(e);
    if (mate && ((mate.robot_team || {}).mates || []).indexOf(me) >= 0) out.push(mate);
  });
  return out;
}
/** One robot, one challenge and one plan: what this student just chose is saved for their teammates too. */
function robotShare_(ctx) {
  robotMates_(ctx).forEach(function (mate) {
    ['robot_challenge', 'robot_plan', 'robot_names'].forEach(function (k) {
      if (ctx.rec[k]) mate[k] = JSON.parse(JSON.stringify(ctx.rec[k])); else delete mate[k];
    });
    saveStudent_(mate);
  });
}

/** 👥 Stage 1: the team. action 'add' (a classmate joins, with their teammates), 'solo' (working alone) or 'leave'.
 *  There's no accept step, the same as partners in a lesson: the teammate is sitting right there. */
function robotTeam(action, id) {
  if (whoIs_().teacher) return { ok: true, teacher: true };
  var ctx = robotCtx_(), me = ctx.rec.email, mine = ((ctx.rec.robot_team || {}).mates || []).slice();
  var leave = function () {                         // the others stay together
    mine.forEach(function (e) {
      var mate = loadStudent_(e), T = mate && mate.robot_team;
      if (!T || (T.mates || []).indexOf(me) < 0) return;
      T.mates = T.mates.filter(function (x) { return x !== me; });
      if (T.names) delete T.names[me];
      saveStudent_(mate);
    });
  };
  if (action === 'add') {
    var email = String(id || '').toLowerCase();
    if (mine.indexOf(email) < 0) {
      if (mine.length >= GROUP_MAX_ - 1) throw new Error('Your team is full. A team can have ' + GROUP_MAX_ + ' people.');
      if (!classmates_(ctx).some(function (m) { return m.id === email; })) throw new Error('You can only team up with someone in your class.');
      var recs = {};
      recs[me] = ctx.rec;
      var load = function (e) { return recs[e] || (recs[e] = partnerRecord_(ctx.cfg, e)); };
      var group = [me];
      mine.concat([email], (load(email).robot_team || {}).mates || []).forEach(function (e) { if (group.indexOf(e) < 0) group.push(e); });
      if (group.length > GROUP_MAX_) throw new Error(mine.length ? 'That classmate already has a team, and a team can have only ' + GROUP_MAX_ + ' people.'
        : 'That classmate\'s team is full. A team can have ' + GROUP_MAX_ + ' people.');
      // one robot: the team keeps the first challenge and plan that anyone on it already chose (mine first)
      var keep = {};
      group.forEach(function (e) {
        var r = load(e);
        ['robot_challenge', 'robot_plan', 'robot_names'].forEach(function (k) { if (!keep[k] && r[k]) keep[k] = r[k]; });
      });
      group.forEach(function (e) {
        var r = recs[e], names = {};
        group.forEach(function (x) { if (x !== e) names[x] = recs[x].name || x.split('@')[0]; });
        r.robot_team = { mates: group.filter(function (x) { return x !== e; }), names: names, by: me, at: now_() };
        Object.keys(keep).forEach(function (k) { r[k] = JSON.parse(JSON.stringify(keep[k])); });
        saveStudent_(r);
      });
    }
  } else if (action === 'solo') {
    leave();
    ctx.rec.robot_team = { mates: [], names: {}, at: now_() };
    saveStudent_(ctx.rec);
  } else if (action === 'leave') {
    leave();
    delete ctx.rec.robot_team;
    saveStudent_(ctx.rec);
  } else throw new Error('Reload the page and try again.');
  return robotDone_(ctx);
}

/** 🏷️ A team names its robot and itself. The names show on the class display's team leaderboard, so they are cleaned:
 *  short, plain characters, and none of the words on the list below. A teacher can take a name off (clearRobotNames). */
var NAME_MAX_ = 24;
// caught anywhere in the name, and caught only as a whole word ("ass" but not "class", "hell" but not "hello")
var NAME_BLOCK_ = ['fuck', 'shit', 'bitch', 'cunt', 'pussy', 'penis', 'vagina', 'porn', 'whore', 'slut', 'nigg', 'fagg', 'retard', 'rapist', 'suicide', 'nazi', 'hitler'];
var NAME_BLOCK_WORDS_ = ['dick', 'cock', 'boob', 'sex', 'sexy', 'nude', 'naked', 'fag', 'rape', 'kkk', 'ass', 'damn', 'hell', 'crap', 'piss', 'drug', 'weed', 'vape', 'beer', 'gun'];
function cleanRobotName_(text) {
  var t = String(text == null ? '' : text).replace(/[^A-Za-z0-9 '!?&.-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX_).trim();
  if (!t) return '';
  // letters only, with look-alike digits turned back into letters: "5h1t" reads as "shit"
  var plain = t.toLowerCase().replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/[^a-z ]/g, '');
  var words = plain.split(' '), joined = plain.replace(/ /g, '');
  var bad = NAME_BLOCK_.some(function (w) { return joined.indexOf(w) >= 0; }) ||
    NAME_BLOCK_WORDS_.some(function (w) { return words.indexOf(w) >= 0 || words.indexOf(w + 's') >= 0; });
  if (bad) throw new Error('Pick a different name. Names are shown to your whole class, so keep them school friendly.');
  return t;
}
function nameRobot(robot, team) {
  if (whoIs_().teacher) return { ok: true, teacher: true };
  var ctx = robotCtx_();
  if (!ctx.rec.robot_team) throw new Error('Choose your team first. Then name your robot.');
  var names = { robot: cleanRobotName_(robot), team: cleanRobotName_(team), by: ctx.rec.email, at: now_() };
  if (names.robot || names.team) ctx.rec.robot_names = names; else delete ctx.rec.robot_names;
  saveStudent_(ctx.rec);
  robotShare_(ctx);
  return robotDone_(ctx);
}
/** The teacher takes a team's names off (for a name that should not be on the board). The whole team loses them. */
function clearRobotNames(cid, email) {
  var cfg = teacher_();
  if (!cfg.classes[cid]) throw new Error('No such class.');
  var rec = loadStudentFresh_(String(email || '').toLowerCase());
  if (!rec) throw new Error('No work saved for that student yet.');
  [rec].concat(((rec.robot_team || {}).mates || []).map(function (e) { return loadStudentFresh_(e); })).forEach(function (r) {
    if (r && r.robot_names) { delete r.robot_names; saveStudent_(r); }
  });
  return { ok: true };
}

/** 🎯 Stage 2: the challenge the robot will do in the final lesson ('' takes the pick back). It can change until the
 *  final lesson is finished. The whole team gets the same one. A challenge with options (the environment robot's
 *  sensors) is picked together with one of them. The teacher's student view saves nothing. */
function pickRobotChallenge(id, option) {
  if (whoIs_().teacher) return { ok: true, teacher: true };
  var ctx = robotCtx_();
  id = String(id || ''); option = String(option || '');
  var c = ctx.R.challenges.filter(function (x) { return x.id === id; })[0];
  if (id && !c) throw new Error('That challenge isn\'t on the list. Reload the page and pick again.');
  if (ctx.st.final.done) throw new Error('Your robot is already assembled, so its challenge can\'t change.');
  var opts = (c && c.options) || [];
  if (opts.length && !opts.some(function (o) { return o.id === option; })) throw new Error('Choose your sensor first. Then pick the challenge.');
  if (id) ctx.rec.robot_challenge = { id: id, at: now_() }; else delete ctx.rec.robot_challenge;
  if (id && opts.length) ctx.rec.robot_challenge.option = option;
  saveStudent_(ctx.rec);
  robotShare_(ctx);
  var out = robotDone_(ctx);
  out.challenge = id;
  return out;
}

/** 🧩 Stage 3: the lessons the team chose to do. Lessons already turned in always stay in the plan. */
function planRobot(lessons) {
  if (whoIs_().teacher) return { ok: true, teacher: true };
  var ctx = robotCtx_(), R = ctx.R, all = {};
  R.abilities.forEach(function (a) { a.lessons.forEach(function (l) { if (DATA.lessons[l]) all[l] = 1; }); });
  var list = [];
  (Array.isArray(lessons) ? lessons : []).forEach(function (l) { l = String(l); if (all[l] && list.indexOf(l) < 0) list.push(l); });
  if (!ctx.st.challenge) throw new Error('Pick your challenge first.');
  var sentIds = [];                             // already turned in: these count whether or not they are ticked
  ctx.st.abilities.forEach(function (a) { a.lessons.forEach(function (l) { if (l.done || l.waiting) sentIds.push(l.id); }); });
  var problem = robotPlanProblem_(R, list.concat(sentIds), ctx.st.challenge, ctx.st.option);
  if (problem) throw new Error(problem);
  ctx.rec.robot_plan = { lessons: list, at: now_() };
  saveStudent_(ctx.rec);
  robotShare_(ctx);
  return robotDone_(ctx);
}

/** 👥 A robot team does every robot lesson together. Called when a student on a team opens a robot lesson someone has
 *  started, and on their first save: the teammates become the lesson's group (p.partner, p.partner2), the same as if
 *  they had picked each other in the lesson. Returns true when it linked them (the caller saves and mirrors).
 *  Not for: the basics, a lesson with a partner already, or one the student chose to do alone (p.team_off). */
function robotTeamLesson_(L) {
  var R = robotPlan_(L.course);
  return !!R && (R.final.lesson === L.id || R.abilities.some(function (a) { return a.lessons.indexOf(L.id) >= 0; }));
}
function teamUp_(ctx, L, p) {
  var T = ctx.rec.robot_team, me = ctx.rec.email;
  if (!T || !(T.mates || []).length || !p || p.team_off || mates_(p).length || !robotTeamLesson_(L)) return false;
  var group = [];
  robotMates_(ctx).forEach(function (mate) {
    var q = mate.progress[L.id];
    if (q && (q.team_off || mates_(q).some(function (x) { return x !== me && T.mates.indexOf(x) < 0; }))) return;   // they do this one another way
    mergeProgress_(p, q);
    group.push(mate.email);
  });
  if (!group.length) return false;
  setMates_(p, group);
  p.partner_by = me;
  p.team = true;
  ctx.new_group = true;
  return true;
}
/** Opening a robot lesson: link the team when anyone on it has started the lesson, so the page shows the shared work. */
function teamOpen_(rec, cfg, L) {
  var T = rec.robot_team;
  if (!T || !(T.mates || []).length || !robotTeamLesson_(L)) return;
  var p = rec.progress[L.id];
  if (p && (p.team_off || mates_(p).length)) return;
  var ctx = { rec: rec, cfg: cfg, me: { email: rec.email } };
  if (!p && !robotMates_(ctx).some(function (m) { return !!m.progress[L.id]; })) return;     // nobody has started: nothing to share yet
  var made = !p;
  if (made) p = rec.progress[L.id] = newProgress_(L);
  if (!teamUp_(ctx, L, p)) { if (made) delete rec.progress[L.id]; return; }
  mirrorToPartner_(ctx, L, p);
  syncRewards_(rec, cfg);
  saveStudent_(rec);
}

/** The abilities a student has turned in, in the order they first shipped them: [{ id, icon, name, at, lessons: [ids] }].
 *  The order never changes once a project is shipped, so "their 2nd ability" stays the same project (48_classroom_push.js).
 *  skip: lesson ids that are graded on their own and so don't count here. */
function robotTurnedIn_(R, prog, skip) {
  var out = [];
  prog = prog || {}; skip = skip || {};
  R.abilities.forEach(function (a, order) {
    var at = '', ids = [];
    a.lessons.forEach(function (id) {
      var L = DATA.lessons[id], p = prog[id];
      if (!L || !p || skip[id]) return;
      var t = p.first_shipped_at || p.shipped_at || p.completed_at || '';
      if (!t) return;
      ids.push(id);
      if (!at || t < at) at = t;
    });
    if (ids.length) out.push({ id: a.id, icon: a.icon, name: a.name, at: at, lessons: ids, order: order });
  });
  return out.sort(function (x, y) { return x.at < y.at ? -1 : x.at > y.at ? 1 : x.order - y.order; });
}

/** 🖼️ The pictures are in Assets.gs (PICTURES), not in Data.gs: one file with everything in it grew too big to paste
 *  into the editor in one piece. DATA holds "pic:<name>" where a picture goes. This gives DATA[key] with the pictures
 *  put back, for the pages that show them. It is worked out once per run, and only when a page asks. */
var PICTURED = {};
function pictured_(key) {
  if (!DATA[key]) return null;
  var pics = typeof PICTURES === 'undefined' ? {} : PICTURES;
  var fill = function (v) {
    if (typeof v === 'string') return v.indexOf('pic:') === 0 && pics[v.slice(4)] ? pics[v.slice(4)] : v;
    if (Array.isArray(v)) return v.map(fill);
    if (v && typeof v === 'object') { var o = {}; Object.keys(v).forEach(function (k) { o[k] = fill(v[k]); }); return o; }
    return v;
  };
  if (!PICTURED[key]) PICTURED[key] = fill(DATA[key]);
  return PICTURED[key];
}

/** 🛠️ The robot's body for a course: the starter model, the printed mounts and the CAD Studio link (rules.py ROBOT_BODY). */
function robotBody_(cid) { var B = DATA.robot_body; return B && B.course === (cid || DATA.default_course) ? B : null; }

/** 🧰 Build help for a course: where the parts are in the room (photos), the building rules, a video library, and a
 *  walkthrough with starter code for each challenge (course/robot_help.py). */
function robotHelp_(cid) { var H = DATA.robot_help; return H && H.course === (cid || DATA.default_course) ? H : null; }

/** The Build help page's data. `mine` is the team's own challenge and motors, so the page opens on their walkthrough
 *  with the starter code for their robot. A teacher (no rec) gets every guide and no pick. */
function robotHelpPage_(rec, cid) {
  var H = robotHelp_(cid), R = robotPlan_(cid), B = rec ? robotBuild_(rec) : {}, plan = B.plan || [], motors = '';
  Object.keys(H.bases).forEach(function (k) { if (plan.indexOf(H.bases[k].lesson) >= 0) motors = k; });
  return { help: pictured_('robot_help'), mine: { challenge: H.guides[B.challenge] ? B.challenge : '', motors: motors }, body: !!robotBody_(cid), cards: codeCardCount_(rec, cid),
           challenges: (R ? R.challenges : []).filter(function (c) { return !!H.guides[c.id]; }).map(function (c) {
             return { id: c.id, icon: c.icon, name: c.name, task: c.task, pass_when: c.pass_when };
           }) };
}

/** 🃏 Code cards for a course: one small card of code for each lesson (course/code_cards.py). A team earns a lesson's
 *  card when it turns the lesson in, so by Final Assembly it has a deck of code to copy from. */
function codeCards_(cid) { var C = DATA.code_cards; return C && C.course === (cid || DATA.default_course) ? C : null; }

/** The card a lesson gives: { id, icon, name }, or null. The free card is nobody's prize. */
function codeCardOf_(L) {
  var C = L ? codeCards_(L.course) : null, c = C ? C.cards.filter(function (x) { return x.lesson === L.id && !x.free; })[0] : null;
  return c ? { id: c.id, icon: c.icon, name: c.name } : null;
}

/** Has this student got a lesson's card? Turned in counts (finished, or with the teacher), the same as for the robot's parts. */
function cardEarned_(prog, id) {
  var L = DATA.lessons[id];
  return !!L && (complete_(L, prog[id]) || reviewStatus_(prog[id]) === 'submitted');
}

/** How many cards a student has, for the robot build's "My code cards" button: { have, of }. */
function codeCardCount_(rec, cid) {
  var C = codeCards_(cid), prog = (rec && rec.progress) || {};
  if (!C) return null;
  return { have: C.cards.filter(function (c) { return c.free || !rec || cardEarned_(prog, c.lesson); }).length, of: C.cards.length };
}

/** The Code cards page. A card that is not earned yet comes without its code. where: 'mine' (earned), 'next' (a lesson
 *  the team still has to do), 'other' (a lesson the team did not choose). A teacher (no rec) gets every card open.
 *  motors: the team's kind of motors, for the cards whose code differs between a servo robot and a DC motor robot. */
function codeCardsPage_(rec, cfg, cid, open) {
  var C = codeCards_(cid), R = robotPlan_(cid), prog = (rec && rec.progress) || {};
  var plan = rec ? robotBuild_(rec).plan || [] : [], basics = R && !(rec && robotOpenFor_(rec, cfg)) ? R.basics : [];
  var motors = '', planned = '';
  var cards = C.cards.map(function (c) {
    var L = DATA.lessons[c.lesson] || {}, got = !rec || c.free || cardEarned_(prog, c.lesson);
    var mine = basics.indexOf(c.lesson) >= 0 || plan.indexOf(c.lesson) >= 0 || (R && R.final.lesson === c.lesson);
    if (c.base && rec && cardEarned_(prog, c.lesson)) motors = c.base;
    if (c.base && plan.indexOf(c.lesson) >= 0) planned = c.base;
    var out = { id: c.id, icon: c.icon, name: c.name, job: c.job, does: c.does, free: c.free, earned: got, where: got ? 'mine' : mine ? 'next' : 'other',
                lesson: { id: c.lesson, title: L.title || '', icon: L.icon || '' } };
    if (got) { out.use = c.use; if (c.codes) out.codes = c.codes; else out.code = c.code; }
    return out;
  });
  return { cards: cards, jobs: C.jobs, motors: motors || planned, open: open || '', help: !!robotHelp_(cid), robot: !!R && !!rec,
           bases: (function () { var H = robotHelp_(cid), b = {}; if (H) Object.keys(H.bases).forEach(function (k) { b[k] = H.bases[k].name; }); return b; })() };
}

/** Is this lesson a basic of a robot course? (Basics keep their fixed order.) */
function robotBasic_(cid, lid) { var R = robotPlan_(cid); return !!R && R.basics.indexOf(lid) >= 0; }

/** The robot's abilities for a class list: icons a student has earned, from their summary. */
function robotIcons_(cid, lessons) {
  var R = robotPlan_(cid);
  if (!R) return null;
  return R.abilities.filter(function (a) { return a.lessons.some(function (id) { return (lessons[id] || {}).pct === 100; }); })
    .map(function (a) { return { icon: a.icon, name: a.name }; });
}
