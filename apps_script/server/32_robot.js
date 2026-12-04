// ---------------------------------------------------------------- 🤖 the robot course: abilities and choice
// A course with a `robot` plan (course/rules.py ROBOT) has a few basics in order, then the student chooses: every
// other lesson gives their robot an ability, in any order. An ability is earned by finishing any ONE of its lessons.
// The final lesson opens when the robot has the abilities in final.needs plus final.more others.
//
// A project that is shipped and waiting for the teacher counts for opening the next thing, so nobody is stuck
// waiting for a review. Locks are a guide, not a wall: a lesson the teacher assigned, or one already started, is open.
// A teacher can also open the robot build for a whole class (class.robot_open): then the basics aren't needed at all,
// for a class that already covered them another way.

function robotPlan_(cid) { return (DATA.courses[cid || DATA.default_course] || {}).robot || null; }

/** Is the robot build open, basics or not, for any class this student is in? */
function robotOpenFor_(rec, cfg) {
  return !!rec && studentClassIds_(rec, cfg).some(function (c) { return !!cfg.classes[c].robot_open; });
}

/** Where a student's robot stands. prog: their progress by lesson id (or {} for a preview). skipBasics: the class's switch.
 *  pick: the id of the challenge the student chose (rec.robot_challenge), if any. */
function robotState_(cid, prog, skipBasics, pick) {
  var R = robotPlan_(cid);
  if (!R) return null;
  prog = prog || {};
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
  var basicsNote = function () {
    return 'Finish the basics first: ' + basicsLeft.map(function (id) { return DATA.lessons[id].title; }).join(', ') + '.';
  };
  var abilities = R.abilities.map(function (a) {
    var missing = a.needs.filter(function (n) { return !has[n]; });
    var ok = !basicsLeft.length && !missing.length;
    var note = basicsLeft.length ? basicsNote() : missing.length ? 'Your robot needs this first: ' + missing.map(function (n) { return nameOf[n]; }).join(' and ') + '.' : '';
    a.lessons.forEach(function (id) { open[id] = ok; why[id] = note; abilityOf[id] = { id: a.id, icon: a.icon, name: a.name }; });
    return { id: a.id, icon: a.icon, name: a.name, blurb: a.blurb, earned: earned[a.id], waiting: !earned[a.id] && has[a.id], open: ok, note: note,
             required: R.final.needs.indexOf(a.id) >= 0,
             lessons: a.lessons.filter(function (id) { return DATA.lessons[id]; }).map(function (id) {
               var L = DATA.lessons[id], p = prog[id];
               return { id: id, title: L.title, icon: L.icon, color: L.color, hardware: L.hardware, minutes: L.minutes, tagline: L.tagline || '',
                        pct: p ? percent_(p, L) : 0, done: done(id), waiting: !done(id) && sent(id) };
             }) };
  });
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
  // 🎯 the challenges: one "fits" when the robot has one of its core abilities, and as many of its abilities as the final lesson asks for
  var iconOf = {};
  R.abilities.forEach(function (a) { iconOf[a.id] = a.icon; });
  var challenges = (R.challenges || []).map(function (c) {
    var uses = c.core.concat(c.also).map(function (u, i) { return { id: u, icon: iconOf[u], name: nameOf[u], has: !!has[u], core: i < c.core.length }; });
    var core = !c.core.length || uses.some(function (u) { return u.core && u.has; });
    var short = uses.length ? Math.max(0, R.final.more - uses.filter(function (u) { return u.has; }).length) : 0;
    return { id: c.id, icon: c.icon, name: c.name, task: c.task, uses: uses, fits: core && !short,
             why: core && !short ? '' : !core ? 'Your robot needs ' + uses.filter(function (u) { return u.core; }).map(function (u) { return u.name; }).join(' or ') + ' for this one.'
               : 'Learn ' + short + ' more of its parts to pick this one.' };
  });
  var picked = challenges.some(function (c) { return c.id === pick; }) ? pick : '';
  var needHave = R.final.needs.length - needLeft.length + Math.min(others, R.final.more);
  return { challenges: challenges, challenge: picked, parts: { have: needHave, need: R.final.needs.length + R.final.more },
            basics_done: !basicsLeft.length, basics_left: basicsLeft.length, basics_skipped: !!skipBasics, abilities: abilities, open: open, why: why, ability_of: abilityOf,
           count: R.abilities.filter(function (a) { return earned[a.id]; }).length,
           final: { lesson: R.final.lesson, title: FL ? FL.title : '', icon: FL ? FL.icon : '🚀', open: finalOpen, note: finalNote, done: done(R.final.lesson),
                    pct: FL && prog[R.final.lesson] ? percent_(prog[R.final.lesson], FL) : 0, more: R.final.more,
                    needs: R.final.needs.map(function (n) { return nameOf[n]; }) } };
}

/** 🎯 A student picks the challenge their robot will do in the final lesson ('' takes the pick back). It can change
 *  until the final lesson is finished. The teacher's student view saves nothing. */
function pickRobotChallenge(id) {
  if (whoIs_().teacher) return { ok: true, teacher: true };
  var ctx = student_(), cid = courseOf_(ctx.rec, ctx.cfg), R = robotPlan_(cid);
  if (!R) throw new Error('This course has no robot build.');
  diagHold_(ctx.rec, ctx.cfg);
  id = String(id || '');
  var st = robotState_(cid, ctx.rec.progress, robotOpenFor_(ctx.rec, ctx.cfg));
  if (id && !st.challenges.some(function (c) { return c.id === id; })) throw new Error('That challenge isn\'t on the list. Reload the page and pick again.');
  if (id && !st.final.open) throw new Error('Your robot needs more abilities before it gets a challenge.');
  var c = st.challenges.filter(function (x) { return x.id === id; })[0];
  if (c && !c.fits) throw new Error(c.why);
  if (st.final.done) throw new Error('Your robot is already assembled, so its challenge can\'t change.');
  if (id) ctx.rec.robot_challenge = { id: id, at: now_() }; else delete ctx.rec.robot_challenge;
  saveStudent_(ctx.rec);
  return { ok: true, challenge: id };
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

/** 🛠️ The robot's body for a course: the starter model, the printed mounts and the CAD Studio link (rules.py ROBOT_BODY). */
function robotBody_(cid) { var B = DATA.robot_body; return B && B.course === (cid || DATA.default_course) ? B : null; }

/** Is this lesson a basic of a robot course? (Basics keep their fixed order.) */
function robotBasic_(cid, lid) { var R = robotPlan_(cid); return !!R && R.basics.indexOf(lid) >= 0; }

/** The robot's abilities for a class list: icons a student has earned, from their summary. */
function robotIcons_(cid, lessons) {
  var R = robotPlan_(cid);
  if (!R) return null;
  return R.abilities.filter(function (a) { return a.lessons.some(function (id) { return (lessons[id] || {}).pct === 100; }); })
    .map(function (a) { return { icon: a.icon, name: a.name }; });
}
