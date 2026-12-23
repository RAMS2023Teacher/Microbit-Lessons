/* Draws every page except the lesson page (lesson.js) from the data the server sends (ML.data).
 * Student-typed text is always escaped (E) or set with textContent. */
(function () {
  'use strict';
  var ML = window.ML, d = ML.data || {}, E = ML.esc, main = document.getElementById('main');
  var A = ML.avatarAttr;
  var due = function (s) {
    if (!s) return '';
    var dt = new Date(s + 'T12:00:00');
    return dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  };
  var shortDate = function (iso) { return iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''; };
  var flash = function (msg, cat) {
    var box = document.createElement('div');
    box.className = 'flashes';
    box.innerHTML = '<div class="flash ' + (cat || 'info') + '"></div>';
    box.firstChild.textContent = msg;
    main.insertBefore(box, main.firstChild);
    window.scrollTo(0, 0);
  };
  // Run a teacher or student action, then reload the page (or show the error)
  var act = function (btn, name, args, then) {
    if (btn) btn.disabled = true;
    return ML.run.apply(null, [name].concat(args)).then(function (r) {
      if (then) then(r); else ML.reload();
    }).catch(function (e) { if (btn) btn.disabled = false; flash((e && e.message) || 'Something went wrong.', 'error'); });
  };
  var levelLine = function (lv) {
    return lv.xp + ' XP' + (lv.max ? '' : ' · ' + (lv.next - lv.xp) + ' to level ' + (lv.level + 1));
  };
  var stageLabel = function (cell) {
    if (cell.status === 'complete') return '✓ done';
    if (cell.review === 'submitted') return '📨 to review';
    if (cell.review === 'returned') return '🔧 sent back';
    if (cell.stage === 'build') return 'Build ' + cell.steps_done + '/' + cell.steps_total;
    return { mission: 'Mission', quiz: 'Quiz', ship: 'Ship it' }[cell.stage] || '';
  };
  var meter = function (pct) { return '<span class="meter" title="' + pct + '% done"><i style="width:' + pct + '%"></i></span>'; };

  // cid: review inside one class, so "next" and "back" stay in that class
  var reviewUrl = function (lid, email, cid) { return '/teacher/review/' + encodeURIComponent(lid) + '/' + encodeURIComponent(email) + (cid ? '/in/' + encodeURIComponent(cid) : ''); };
  var whenSent = function (iso) {
    if (!iso) return '';
    var t = new Date(iso), mins = Math.round((Date.now() - t.getTime()) / 60000);
    if (mins < 60) return mins <= 1 ? 'just now' : mins + ' min ago';
    if (mins < 60 * 20) return Math.round(mins / 60) + ' h ago';
    return t.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  };

  // 🤖 The robot build (server: 32_robot.js). It works like one long lesson with four stages:
  //   1 Choose your team      a partner, a group of three, or on your own
  //   2 Pick your challenge   the job the robot will do
  //   3 Learn your parts      the student picks lessons, then does them. Each teaches one part on a test stand (no body)
  //   4 Assemble your robot   one last lesson: build the body, put every part on it, code the challenge
  // The home page shows the four steps and what to do now (robotCard). The page /robot is where each step is done.
  var ROBOT_STEPS = [[1, '👥', 'Choose your team', 'Pick a partner or a group of 3, or work alone.'],
                     [2, '🎯', 'Pick your challenge', 'Choose the job your robot will do.'],
                     [3, '🧩', 'Learn your parts', 'Each lesson teaches one part on a test stand.'],
                     [4, '🛠️', 'Assemble your robot', 'Build the body, add your parts and code its job.']];
  var N = function (name) { return '<b translate="no">' + E(name) + '</b>'; };
  var teamNames = function (R) { return R.team.mates.map(function (m) { return m.name; }).join(' and '); };
  var pickedChallenge = function (R) { return R.challenges.filter(function (c) { return c.id === R.challenge; })[0] || null; };
  var plannedLessons = function (R) {
    var out = [];
    R.abilities.forEach(function (a) { a.lessons.forEach(function (l) { if (l.planned) out.push({ a: a, l: l }); }); });
    return out;
  };
  /** What each step shows once it is done (or how far along it is). */
  var stepState = function (R, n) {
    var c = pickedChallenge(R), plan = plannedLessons(R), sent = plan.filter(function (x) { return x.l.done || x.l.waiting; }).length;
    if (n === 1) return !R.team.set ? '' : R.team.solo ? 'On your own' : 'With ' + teamNames(R);
    if (n === 2) return c ? c.icon + ' ' + c.name : '';
    if (n === 3) return R.plan.set ? sent + ' of ' + plan.length + ' lessons done' : '';
    return R.final.done ? 'Robot assembled!' : '';
  };
  /** The lessons the student chose: the one to do now as a big button, then the whole list in the order to do them. */
  var lessonTodo = function (R) {
    var plan = plannedLessons(R), by = {}, order = [];
    plan.forEach(function (x) { by[x.l.id] = x; });
    plan.forEach(function (x) { if (x.l.done || x.l.waiting) order.push(x); });            // turned in first, like a checklist
    (R.plan.queue || []).forEach(function (id) { if (by[id]) order.push(by[id]); });
    plan.forEach(function (x) { if (order.indexOf(x) < 0) order.push(x); });
    var now = by[R.plan.next];
    var banner = !now ? '' : '<a class="banner mission-banner ' + E(now.l.color) + ' robot-next-lesson" href="/lessons/' + E(now.l.id) + '"><div class="banner-icon">' + E(now.l.icon) + '</div>' +
      '<div class="grow"><small>👉 Do this lesson now · ' + E(now.a.name) + '</small><h1>' + E(now.l.title) + '</h1><p>' + E(now.l.tagline || now.l.hardware) + '</p></div>' +
      '<span class="btn go big">' + (now.l.pct ? 'Keep going ' + now.l.pct + '%' : 'GO') + ' ▶</span></a>';
    return banner + '<ol class="plan-todo">' + order.map(function (x) {
      var a = x.a, l = x.l, isNow = now && l.id === now.l.id, state = l.done ? 'done' : l.waiting ? 'waiting' : !a.open ? 'locked' : l.pct ? 'going' : 'open';
      var right = l.done ? '<span class="ability-tag ok">✓ built</span>' : l.waiting ? '<span class="ability-tag wait">⏳ with your teacher</span>' :
        !a.open ? '<small class="todo-lock">🔒 ' + E(a.note) + '</small>' :
        isNow ? '<span class="ability-tag now">👉 now</span>' :
        '<a class="btn small ghost" href="/lessons/' + E(l.id) + '">' + (l.pct ? 'Keep going ' + l.pct + '%' : 'Start') + ' ▶</a>';
      return '<li class="plan-row ' + state + (isNow ? ' now' : '') + '" data-lesson="' + E(l.id) + '"><span class="todo-icon">' + E(a.icon) + '</span><div class="grow">' +
        (l.done || l.waiting || isNow ? '<a href="/lessons/' + E(l.id) + '"><b>' + E(l.title) + '</b></a>' : '<b>' + E(l.title) + '</b>') +
        '<small>' + E(a.name) + ' · ' + E(l.hardware) + '</small></div>' + right + '</li>';
    }).join('') + '</ol>';
  };
  /** 🃏 The team's stack of code cards: one from each lesson it turned in (the page /code-cards). */
  var cardsLink = function (R) { return R.cards ? '<a class="cards-link" href="/code-cards">🃏 My code cards (' + R.cards.have + ')</a>' : ''; };
  var cardsBanner = function (R) {
    return !R.cards ? '' : '<a class="help-banner cards-banner" href="/code-cards"><span class="help-banner-icon" aria-hidden="true">🃏</span><span class="grow"><b>My code cards (' + R.cards.have + ')</b> ' +
      'Code from every lesson you turned in. Copy it into your robot\'s program.</span><span class="btn small">Open ▶</span></a>';
  };
  /** Step 4 is one lesson: Final Assembly builds the body, puts every part on it and codes the challenge. */
  var buildTodo = function (R) {
    var F = R.final;
    return '<a class="banner mission-banner purple robot-final-banner" href="/lessons/' + E(F.lesson) + '"><div class="banner-icon">' + E(F.icon) + '</div><div class="grow"><small>' + (F.done ? 'Done' : '👉 Do this lesson now') + '</small><h1>' + E(F.title) + '</h1>' +
      '<p>Build the body, put your parts on it and write one program. Then test it on your challenge.</p></div><span class="btn go big">' + (F.done ? 'Open' : F.pct ? 'Keep going ' + F.pct + '%' : 'GO') + ' ▶</span></a>' +
      (R.help ? '<a class="help-banner" href="/robot-help"><span class="help-banner-icon" aria-hidden="true">🧭</span><span class="grow"><b>Build help</b> ' +
        'Where the parts are, your challenge step by step with starter code, and building videos.</span><span class="btn small">Open ▶</span></a>' : '') + cardsBanner(R) +
      (R.body ? '<p class="small muted robot-body-note">🛠️ Want ideas for the body? <a class="robot-body-link" href="/robot-body">See a starter robot and every mount</a></p>' : '');
  };
  /** A challenge's course, seen from above (course/rules.py ROBOT challenges: "course"). */
  var courseMap = function (c) {
    var C = c.course;
    if (!C) return '';
    var T = function (x, y, text, cls) { return '<text x="' + x + '" y="' + y + '" class="' + (cls || 'cm-label') + '" text-anchor="middle">' + E(text) + '</text>'; };
    var pts = function (list) { return list.map(function (q) { return q[0] + ',' + q[1]; }).join(' '); };
    var out = C.items.map(function (it) {
      var k = it[0];
      if (k === 'tape') return '<polyline class="cm-tape" points="' + pts(it[1]) + '"/>';
      if (k === 'ring') return '<circle class="cm-tape" cx="' + it[1] + '" cy="' + it[2] + '" r="' + it[3] + '"/>';
      if (k === 'path') return '<polyline class="cm-path" points="' + pts(it[1]) + '" marker-end="url(#cm-arrow)"/>';
      if (k === 'start') return '<rect class="cm-start" x="' + (it[1] - 22) + '" y="' + (it[2] - 14) + '" width="44" height="28" rx="5"/>' + T(it[1], it[2] + 3.5, 'START', 'cm-start-text');
      if (k === 'zone') return '<rect class="cm-zone" x="' + it[1] + '" y="' + it[2] + '" width="' + it[3] + '" height="' + it[4] + '" rx="5"/>' + T(it[1] + it[3] / 2, it[2] - 4, it[5]);
      if (k === 'wall') return '<rect class="cm-wall" x="' + it[1] + '" y="' + it[2] + '" width="' + it[3] + '" height="' + it[4] + '" rx="2"/>' + T(it[1] + it[3] / 2, it[2] + it[4] / 2 + 3.5, it[5], 'cm-wall-text');
      if (k === 'thing') return T(it[1], it[2] + 8, it[3], 'cm-icon') + T(it[1], it[2] + 21, it[4]);
      if (k === 'dim') {
        var flat = it[2] === it[4];
        return '<line class="cm-dim" x1="' + it[1] + '" y1="' + it[2] + '" x2="' + it[3] + '" y2="' + it[4] + '"/>' +
          (flat ? '<line class="cm-dim" x1="' + it[1] + '" y1="' + (it[2] - 4) + '" x2="' + it[1] + '" y2="' + (it[2] + 4) + '"/><line class="cm-dim" x1="' + it[3] + '" y1="' + (it[4] - 4) + '" x2="' + it[3] + '" y2="' + (it[4] + 4) + '"/>' +
                  '<rect class="cm-dim-bg" x="' + ((it[1] + it[3]) / 2 - 26) + '" y="' + (it[2] - 6) + '" width="52" height="12"/>' + T((it[1] + it[3]) / 2, it[2] + 3.5, it[5], 'cm-dim-text')
                : '<line class="cm-dim" x1="' + (it[1] - 4) + '" y1="' + it[2] + '" x2="' + (it[1] + 4) + '" y2="' + it[2] + '"/><line class="cm-dim" x1="' + (it[3] - 4) + '" y1="' + it[4] + '" x2="' + (it[3] + 4) + '" y2="' + it[4] + '"/>' +
                  '<text class="cm-dim-text" text-anchor="middle" transform="translate(' + (it[1] + 11) + ' ' + ((it[2] + it[4]) / 2) + ') rotate(-90)">' + E(it[5]) + '</text>');
      }
      return '';
    }).join('');
    return '<svg class="course-map" viewBox="0 0 320 200" role="img" aria-label="' + E('A map of the course, seen from above. ' + C.caption) + '">' +
      '<defs><marker id="cm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="cm-arrow"/></marker></defs>' +
      '<rect class="cm-floor" x="1" y="1" width="318" height="198" rx="10"/>' + out + '</svg>';
  };
  /** 🦿 Two lessons build one part (Servo Motors or DC Motors): how they differ, side by side, where the team ticks one. */
  var chooseHelp = function (a) {
    var C = a.choose;
    if (!C) return '';
    return '<div class="choose-help" data-ability="' + E(a.id) + '"><b class="choose-title">🤔 ' + E(C.title) + '</b><p class="small">' + E(C.intro) + '</p><div class="choose-grid">' +
      C.options.map(function (o) {
        var l = a.lessons.filter(function (x) { return x.id === o.lesson; })[0];
        return '<div class="choose-option" data-lesson="' + E(o.lesson) + '"><b>' + E(o.icon) + ' ' + E(l ? l.title : o.lesson) + '</b><span class="choose-best">' + E(o.best) + '</span><ul>' +
          o.points.map(function (t) { return '<li>' + E(t) + '</li>'; }).join('') + '</ul></div>';
      }).join('') + '</div>' + (C.note ? '<p class="small muted">' + E(C.note) + '</p>' : '') + '</div>';
  };
  /** A challenge's brief: the story, the course, what the robot does and what counts as a pass.
   *  choose: the team is deciding (a challenge with options shows them to pick from). Else the picked option is shown. */
  var challengeBrief = function (R, c, choose) {
    var mine = c.id === R.challenge, li = function (list) { return list.map(function (t) { return '<li>' + E(t) + '</li>'; }).join(''); };
    var also = c.uses.filter(function (u) { return !u.core; });
    var opt = mine ? c.options.filter(function (o) { return o.id === R.option; })[0] : null;
    var h = '<div class="brief" data-id="' + E(c.id) + '"><div class="brief-head"><span class="challenge-icon">' + E(c.icon) + '</span><div class="grow"><h3>' + E(c.name) + '</h3><p>' + E(c.story) + '</p></div></div>' +
      '<div class="brief-grid"><figure class="brief-map">' + courseMap(c) + '<figcaption>' + E(c.course ? c.course.caption : '') + '</figcaption></figure>' +
      '<div class="brief-do"><h4>🤖 What your robot does</h4><ol>' + li(c.steps) + '</ol></div></div>' +
      '<div class="brief-grid two"><div class="brief-pass"><h4>✅ You pass when</h4><ul class="plain">' + c.pass_when.map(function (t) { return '<li>☐ ' + E(t) + '</li>'; }).join('') + '</ul></div>' +
      (c.level_up.length ? '<div class="brief-up"><h4>⭐ Level up, if you have time</h4><ul>' + li(c.level_up) + '</ul></div>' : '') + '</div>' +
      (R.help ? '<p class="brief-help">🧭 <b>How do we build this?</b> <a href="/robot-help">Build help</a> has a step-by-step walkthrough and starter code for every challenge.</p>' : '');
    if (c.options.length && choose) {
      h += '<fieldset class="brief-options"><legend>🔬 Choose your sensor</legend><p class="small">Your robot measures one thing at the test station. Pick the sensor it will use.</p>' +
        c.options.map(function (o) {
          return '<label class="brief-option"><input type="radio" name="brief-option" value="' + E(o.id) + '"' + (opt && opt.id === o.id ? ' checked' : '') + '> <span><b>' + E(o.icon) + ' ' + E(o.name) + '</b><span class="brief-job">' + E(o.job) + '</span>' +
            '<small><b>At the station:</b> ' + E(o.station) + '</small><small><b>Lesson that teaches it:</b> ' + E(o.lesson) + '</small></span></label>';
        }).join('') + '</fieldset>';
    } else if (opt) {
      h += '<div class="brief-sensor"><h4>🔬 Your sensor: ' + E(opt.icon) + ' ' + E(opt.name) + '</h4><p>' + E(opt.job) + ' <b>At the station:</b> ' + E(opt.station) + '</p></div>';
    }
    h += '<p class="brief-parts small">🧩 <b>Parts:</b> every robot needs Make it move.' + (c.needs ? ' This challenge needs <b>' + E(c.needs) + '</b>.' : ' This challenge can use any parts you choose.') +
      (also.length ? ' It can also use ' + also.map(function (u) { return E(u.icon) + ' ' + E(u.name); }).join(', ') + '.' : '') + '</p>' +
      '<details class="brief-setup"><summary>🧰 To set up this course</summary><ul>' + li(c.setup) + '</ul></details></div>';
    return h;
  };
  var challengeBox = function (R, change) {
    var c = pickedChallenge(R);
    return !c ? '' : '<div class="challenge-picked"><span class="challenge-icon">' + E(c.icon) + '</span><div class="grow"><small>Your challenge</small><b>' + E(c.name) + '</b>' +
      '<p>' + E(c.task) + '</p></div>' + (change ? '<button class="linkish" type="button" data-act="go" data-view="2">Change challenge</button>'
        : '<span class="challenge-links"><a class="challenge-see" href="/robot" data-robot-view="2" data-robot-brief="' + E(c.id) + '">See the course</a>' +
          (R.final.done ? '' : '<a class="challenge-change" href="/robot" data-robot-view="2">Change challenge</a>') + '</span>') + '</div>';
  };
  /** The robot's picture, with the parts it has and the parts still planned. */
  var robotPicture = function (R) {
    var built = {}, active = {}, Lab = window.RobotLab;
    R.abilities.forEach(function (a) { built[a.id] = a.earned; active[a.id] = !a.earned && (a.waiting || a.lessons.some(function (l) { return l.pct > 0; })); });
    var chips = R.abilities.filter(function (a) { return a.earned || a.waiting || a.planned; }).map(function (a) {
      return '<span class="ability-chip ' + (a.earned ? 'earned' : a.waiting ? 'waiting' : 'todo') + '"><span class="ability-icon">' + E(a.icon) + '</span> ' + E(a.name) +
        (a.earned ? ' ✓' : a.waiting ? ' ⏳' : '') + '</span>';
    }).join('');
    return '<div class="robot-pic"><div class="robot-pic-svg">' + Lab.robotSvg(built, active, R.final.done, 'Your robot. ' + R.count + ' of ' + R.abilities.length + ' parts built.') + '</div>' +
      '<div class="robot-pic-side"><h3>' + (R.final.done ? 'Your robot' : 'Your robot so far') + '</h3><p class="robot-count"><b>' + R.count + (R.count === 1 ? ' part' : ' parts') + ' built.</b> ' +
      (R.count ? 'Each lesson you finish adds one.' : 'Each lesson you finish adds a part to this picture.') + '</p>' +
      (chips ? '<div class="robot-chips">' + chips + '</div><p class="small muted robot-key"><span class="key built"></span> built <span class="key ghost"></span> not built yet</p>' : '') + '</div></div>';
  };
  var robotWork = function (R) {
    return !(R.work && R.work.length) ? '' : '<div class="robot-work"><b>📋 Your robot assignments</b><ul class="plain">' + R.work.map(function (x) {
      return '<li class="' + (x.got ? 'got' : '') + '">' + (x.got ? '✅' : '⬜') + ' <b>' + E(x.label) + '</b>' + (x.what ? ' <span>' + E(x.what) + '</span>' : '') +
        (x.due ? ' <small class="muted">due ' + E(due(x.due)) + '</small>' : '') + '</li>';
    }).join('') + '</ul><p class="muted small">Each part you ship fills the next one, whichever part you choose.</p></div>';
  };

  // 🎬 the teacher's intro video at the top of the robot card (course/videos.py ROBOT_INTRO). Nothing loads from the video site
  // until a student presses play; a second press closes it.
  var videoOpenLink = function (slot, href) {            // under a playing video: a way out when the player will not start inside the page
    if (!/^https:\/\//.test(href || '')) return;
    var pr = document.createElement('p'), a = document.createElement('a'); pr.className = 'video-open';
    pr.appendChild(document.createTextNode('Video not playing? ')); a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open it in a new tab ↗';
    pr.appendChild(a); slot.appendChild(pr);
  };
  var introVideo = function (v) {
    if (!v || !v.src) return '';
    return '<div class="watch-card robot-intro" id="robot-intro"><button type="button" class="watch-play" data-intro-play="' + E(v.src) + '" data-open="' + E(v.url || '') + '" data-title="' + E(v.title) + '" aria-expanded="false">' +
      '<span class="watch-icon" aria-hidden="true">▶</span><span><b>🎬 Watch first: ' + E(v.title) + '</b>' + (v.about ? '<small>' + E(v.about) + '</small>' : '') + '</span></button><div class="video-slot"></div></div>';
  };
  var introVideoWire = function () {
    var b = document.querySelector('[data-intro-play]');
    if (!b) return;
    b.addEventListener('click', function () {
      var card = b.closest('.watch-card'), slot = card.querySelector('.video-slot');
      if (slot.firstChild) { slot.innerHTML = ''; card.classList.remove('playing'); b.setAttribute('aria-expanded', 'false'); return; }
      var f = document.createElement('iframe');
      f.src = b.getAttribute('data-intro-play'); f.title = b.getAttribute('data-title');
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
      slot.appendChild(f); videoOpenLink(slot, b.getAttribute('data-open')); card.classList.add('playing'); b.setAttribute('aria-expanded', 'true');
    });
  };

  // the card on the student's home: the four steps, and one clear thing to do now
  var robotCard = function (R) {
    var F = R.final, stage = R.stage;
    var h = ['<section class="card robot-card" id="robot-card" data-stage="' + (F.done ? 'done' : stage) + '"><h2>🤖 Build your robot</h2>' + introVideo(d.robot_intro) +
      '<p class="robot-lead">Four steps, in order. The yellow box shows what to do now.</p>'];
    h.push('<ol class="robot-steps">' + ROBOT_STEPS.map(function (s) {
      var n = s[0], cls = F.done || n < stage ? 'done' : n === stage ? 'now' : 'later', state = stepState(R, n);
      return '<li class="robot-step ' + cls + '" data-step="' + n + '"' + (cls === 'now' ? ' aria-current="step"' : '') + '><span class="step-num">' + (cls === 'done' ? '✓' : n) + '</span>' +
        '<div><b>' + s[1] + ' ' + s[2] + '</b><small>' + s[3] + '</small><span class="step-state">' +
        (cls === 'now' ? '👉 You are here' + (state ? ' · ' + E(state) : '') : cls === 'done' ? E(state || 'Done') : '🔒 ' + (stage ? 'after step ' + (n - 1) : n === 1 ? 'after the basics' : 'after step ' + (n - 1))) + '</span></div></li>';
    }).join('') + '</ol>');
    var open = function (label) { return '<p><a class="btn go big robot-open" href="/robot">' + label + ' ▶</a></p>'; };
    var nm = R.names || {};
    if (R.team.set) h.push('<p class="robot-names">' + (nm.robot || nm.team ? '🏷️ ' + (nm.robot ? 'Robot: <b translate="no">' + E(nm.robot) + '</b>' : '') + (nm.robot && nm.team ? ' · ' : '') +
      (nm.team ? 'Team: <b translate="no">' + E(nm.team) + '</b>' : '') + ' <a class="small" href="/robot" data-robot-view="1">change</a>'
      : '🏷️ <a href="/robot" data-robot-view="1">Name your robot and your team</a> <small class="muted">The names go on the class leaderboard.</small>') + '</p>');
    h.push('<div class="robot-now">');
    if (F.done) {
      var c = pickedChallenge(R);
      h.push('<h3>' + E(F.icon) + ' Your robot is assembled!</h3><p>' + (c ? 'It completed its challenge: <b>' + E(c.icon) + ' ' + E(c.name) + '</b>. ' : '') +
        'You can still add more parts.</p><p><a class="btn robot-open" href="/robot">Open my robot build ▶</a></p>');
    } else if (stage === 0) {
      h.push('<h3>First: the basics</h3><p><b>' + (R.basics_left === 1 ? 'Finish the last basics lesson.' : 'Finish the ' + R.basics_left + ' basics lessons left.') +
        '</b> They teach you the micro:bit. Then your robot build opens with step 1.</p>');
    } else if (stage === 1) {
      h.push('<h3>Step 1: Choose your team</h3><p><b>Who will you build your robot with?</b> Pick a partner or a group of 3. You can also work on your own.</p>' + open('Start my robot build'));
    } else if (stage === 2) {
      h.push('<h3>Step 2: Pick your challenge</h3><p><b>What job will your robot do?</b> Your challenge helps you choose your lessons in step 3.</p>' + open('Pick my challenge'));
    } else if (stage === 3 && !R.plan.set) {
      h.push('<h3>Step 3: Learn your parts</h3>' + challengeBox(R, false) + '<p><b>Which parts will your robot have?</b> Each lesson teaches one part. Choose the lessons you will do.</p>' + open('Choose my lessons'));
    } else if (stage === 3) {
      h.push('<h3>Step 3: Learn your parts</h3><p><b>One lesson at a time.</b> Each lesson teaches one part on a test stand. You build the robot itself in step 4, when every lesson is turned in.</p>' + lessonTodo(R) +
        (function () {
          var c = pickedChallenge(R);
          return '<p class="small robot-links"><a class="robot-open" href="/robot">Change my lessons</a>' + (c ? ' · <a class="challenge-see" href="/robot" data-robot-view="2" data-robot-brief="' + E(c.id) + '">See my challenge\'s course</a>' +
            ' · <a class="challenge-change" href="/robot" data-robot-view="2">Change challenge</a>' : '') + (R.help ? ' · <a class="help-link" href="/robot-help">🧭 Build help</a>' : '') + (R.cards ? ' · ' + cardsLink(R) : '') + '</p>';
        })());
    } else {
      h.push('<h3>Step 4: Assemble your robot</h3>' + challengeBox(R, false) + '<p><b>Your lessons are turned in. Now build the robot that does your challenge.</b> It is all in one lesson.</p>' + buildTodo(R));
    }
    h.push('</div>' + robotWork(R) + robotPicture(R) + '</section>');
    return h.join('');
  };

  if (!window.MLRobotLinks) {
    window.MLRobotLinks = true;
    document.addEventListener('click', function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest('[data-robot-view]') : null;
      if (!a) return;
      try { sessionStorage.setItem('ml:robot-view', a.getAttribute('data-robot-view')); sessionStorage.setItem('ml:robot-brief', a.getAttribute('data-robot-brief') || ''); } catch (e) { /* it opens at their own step */ }
    }, true);
  }
  // 🤖 /robot: the robot build, one stage at a time, like a lesson
  var robotPage = function () {
    var R = d.robot, view = R.final.done ? 4 : Math.max(1, R.stage), editPlan = false, msg = '', brief = '', namesMsg = '';
    if (ML.teacher || ML.preview) R.preview = true;          // a teacher's view (or their student view): every step opens, nothing is saved
    var can = function (n) { return R.preview || (R.stage > 0 && (n <= R.stage || R.final.done)); };
    try {                                           // a link like "Change challenge" on the home page opens this page at that step
      var want = Number(sessionStorage.getItem('ml:robot-view')), wantBrief = sessionStorage.getItem('ml:robot-brief') || '';
      sessionStorage.removeItem('ml:robot-view'); sessionStorage.removeItem('ml:robot-brief');
      if (want >= 1 && want <= 4 && can(want)) { view = want; brief = want === 2 ? wantBrief : ''; }
    } catch (e) { /* storage is off: the page opens at the step they are on */ }
    var stages = function () {
      return ROBOT_STEPS.map(function (s, i) {
        var n = s[0], done = R.final.done || n < R.stage, here = n === view && (R.stage > 0 || !!R.preview);
        return (i ? '<span class="stage-bar' + (R.final.done || n <= R.stage ? ' done' : '') + '"></span>' : '') +
          '<button type="button" class="stage' + (done ? ' done' : '') + (here ? ' here' : '') + '" data-act="go" data-view="' + n + '"' + (can(n) ? '' : ' disabled') +
          ' aria-current="' + (here ? 'step' : 'false') + '"><span class="stage-dot">' + (done && !here ? '✔' : s[1]) + '</span><span class="stage-name">' + n + '. ' + s[2] + '</span></button>';
      }).join('');
    };
    // 🏷️ Name your robot and your team. The box is on step 1, and on every later step until the team has a name
    // (a team that has moved on would not find it otherwise). After that a line shows the names, with "change".
    var namesBox = function () {
      var nm = R.names || {}, mates = R.team.mates.length;
      var out = '<div class="names-box panel-soft"><h3>🏷️ Name your robot' + (mates ? ' and your team' : '') + '</h3>' +
        '<p class="small">The names go on the class leaderboard, so keep them school friendly. ' + (mates ? 'Your whole team shares them. ' : '') + 'You can change them later.</p>' +
        '<div class="names-row"><label class="field"><span>Robot name</span><input id="robot-name" maxlength="24" placeholder="e.g. Sparky" value="' + E(nm.robot || '') + '" translate="no"></label>' +
        '<label class="field"><span>Team name</span><input id="team-name" maxlength="24" placeholder="e.g. The Bolts" value="' + E(nm.team || '') + '" translate="no"></label>' +
        '<button type="button" class="btn" data-act="names-save">Save names</button></div>' +
        (namesMsg ? '<p class="small ok names-msg" role="status">' + E(namesMsg) + '</p>' : '') + '</div>';
      namesMsg = '';
      return out;
    };
    var namesStrip = function () {
      var nm = R.names || {};
      if (!R.team.set || R.preview || view === 1 || R.stage === 0) return '';
      if (!nm.robot && !nm.team) return '<section class="card names-card">' + namesBox() + '</section>';
      var out = '<p class="robot-names names-line">🏷️ ' + (nm.robot ? 'Robot: <b translate="no">' + E(nm.robot) + '</b>' : '') + (nm.robot && nm.team ? ' · ' : '') +
        (nm.team ? 'Team: <b translate="no">' + E(nm.team) + '</b>' : '') + ' <button type="button" class="linkish" data-act="go" data-view="1">change</button>' +
        (namesMsg ? ' <span class="small ok names-msg" role="status">' + E(namesMsg) + '</span>' : '') + '</p>';
      namesMsg = '';
      return out;
    };
    var next = function (n, label) { return '<p class="robot-next"><button type="button" class="btn go big" data-act="go" data-view="' + n + '">' + label + ' ▶</button></p>'; };
    var classPick = function (first) {
      var list = R.team.classmates || [];
      if (!list.length) return '<p class="muted small">' + (R.preview ? 'Students pick from their classmates here.' : 'No classmates to pick yet.') + '</p>';
      return '<div class="team-add"><select id="team-pick" aria-label="' + first + '"><option value="">' + first + '</option>' + list.map(function (m) {
        return '<option value="' + E(m.id) + '" translate="no">' + E(m.name) + '</option>'; }).join('') + '</select>' +
        '<button type="button" class="btn go" data-act="team-add">Add to my team</button></div>';
    };
    var team = function () {
      var T = R.team, h = '<h2>Step 1: Choose your team</h2><p><b>Who will you build your robot with?</b> A team builds one robot and shares one challenge. Every robot lesson saves for the whole team.</p>';
      if (T.mates.length) {
        h += '<div class="team-now"><span class="team-icon">👥</span><div class="grow"><small>Your team</small><span>You and ' + T.mates.map(function (m) { return N(m.name); }).join(' and ') + '</span></div>' +
          '<button class="linkish" type="button" data-act="team-leave">Leave this team</button></div>';
        if (T.mates.length < 2) h += '<p class="small"><b>In a group of 3?</b> Add one more person.</p>' + classPick('Add a third person…');
        else h += '<p class="small muted">A team can have 3 people, so your team is full.</p>';
      } else if (T.set) {
        h += '<div class="team-now"><span class="team-icon">🧍</span><div class="grow"><small>Your team</small><span>You are working <b>on your own</b>.</span></div></div>' +
          '<p class="small"><b>Changed your mind?</b> Pick a partner.</p>' + classPick('Pick a classmate…');
      } else {
        h += '<div class="team-choices"><div class="panel-soft"><h3>👥 With a partner or a group of 3</h3><p>Pick the classmate you will build with. In a group of 3, add one person and then the other.</p>' +
          classPick('Pick a classmate…') + '</div>' +
          '<div class="panel-soft"><h3>🧍 On my own</h3><p>You build your own robot and choose everything yourself.</p><button type="button" class="btn" data-act="team-solo">I am working on my own</button></div></div>';
      }
      if (T.set) h += namesBox();
      return h + (T.set ? next(2, R.challenge ? 'Next: your challenge' : 'Next: pick your challenge') : '');
    };
    var challenge = function () {
      var locked = R.final.done, open = R.challenges.filter(function (c) { return c.id === brief; })[0];
      var now = pickedChallenge(R);
      var head = '<h2>Step 2: ' + (now ? 'Your challenge' : 'Pick your challenge') + '</h2>';
      if (open) {                                  // one challenge, in full: its course and what counts as a pass
        var mine = open.id === R.challenge;
        return head + '<p><button class="linkish" type="button" data-act="brief" data-id="">← All the challenges</button></p>' + challengeBrief(R, open, !locked) +
          '<p class="robot-next">' + (mine && !open.options.length ? '<span class="ability-tag ok challenge-mine">✓ Your challenge</span> ' : '') +
          (locked || (mine && !open.options.length) ? '' : '<button class="btn go big" type="button" data-act="challenge" data-id="' + E(open.id) + '" data-name="' + E(open.name) + '">' + (mine ? 'Save my sensor' : now ? 'Switch to this challenge' : 'Pick this challenge') + ' ▶</button> ') +
          (R.challenge ? '<button type="button" class="btn' + (mine ? ' go big' : '') + '" data-act="go" data-view="3">' + (R.plan.set ? 'Next: your lessons' : 'Next: choose your lessons') + ' ▶</button>' : '') + '</p>';
      }
      return head + (now ? '<div class="challenge-picked"><span class="challenge-icon">' + E(now.icon) + '</span><div class="grow"><small>Your challenge</small><b>' + E(now.name) + '</b><p>' + E(now.task) + '</p></div>' +
          '<button class="linkish" type="button" data-act="brief" data-id="' + E(now.id) + '">See the course</button></div>' : '') +
        '<p class="challenge-how">' + (!now ? '<b>What job will your robot do?</b> Open a challenge to see its course and what your robot has to do. You can change your pick later.'
          : locked ? 'Your robot is assembled, so its challenge can\'t change now.'
          : '<b>Want a different one?</b> Open any challenge below and press <b>Switch to this challenge</b>. Lessons you already turned in stay turned in.') +
        (R.team.mates.length && !locked ? ' Your whole team gets the same challenge.' : '') + '</p>' +
        '<div class="challenge-grid">' + R.challenges.map(function (c) {
          var mine = c.id === R.challenge;
          return '<div class="challenge-card fits' + (mine ? ' picked' : '') + '" data-id="' + E(c.id) + '"><div class="challenge-top"><span class="challenge-icon">' + E(c.icon) + '</span><b>' + E(c.name) + '</b>' +
            (mine ? '<span class="ability-tag ok challenge-mine">✓ Your challenge</span>' : '') + '</div>' +
            '<p>' + E(c.task) + '</p><div class="challenge-map">' + courseMap(c) + '</div>' +
            '<p class="challenge-uses"><small>' + (c.needs ? 'Needs <b>' + E(c.needs) + '</b>.' : 'Uses any parts you choose.') + '</small></p>' +
            '<button class="btn small go" type="button" data-act="brief" data-id="' + E(c.id) + '">See this challenge ▶</button></div>';
        }).join('') + '</div>' + (R.challenge ? next(3, R.plan.set ? 'Next: your lessons' : 'Next: choose your lessons') : '');
    };
    // step 3, choosing: a tick box for each lesson, grouped by the part it adds
    var chooser = function () {
      var c = pickedChallenge(R), rank = function (a) { return a.required ? 0 : a.fit === 'core' ? 1 : a.fit === 'also' ? 2 : 3; };
      var list = R.abilities.slice().sort(function (x, y) { return rank(x) - rank(y); });
      return '<h2>Step 3: Learn your parts</h2><p><b>First, choose your lessons. Each one teaches one part of your robot.</b> Tick the lessons you will do. You need <b>' + E(R.final.needs.join(' and ')) +
        '</b> and at least <b>' + R.plan.more + ' more parts</b>.' + (R.team.mates.length ? ' Your whole team does the same lessons.' : '') + '</p>' +
        (c ? '<div class="challenge-picked slim"><span class="challenge-icon">' + E(c.icon) + '</span><div class="grow"><small>Your challenge</small><b>' + E(c.name) + '</b>' +
          '<p>' + (c.needs ? 'It needs <b>' + E(c.needs) + '</b>. ' : '') + '⭐ marks the parts that fit it.</p></div>' +
          '<button class="linkish" type="button" data-act="go" data-view="2" data-brief="' + E(c.id) + '">See the course</button></div>' : '') +
        (R.plan.problem ? '<p class="missing plan-problem">' + E(R.plan.problem) + '</p>' : '') +
        '<div class="plan-list">' + list.map(function (a) {
          var tags = (a.earned ? '<span class="ability-tag ok">✓ built</span>' : a.waiting ? '<span class="ability-tag wait">⏳ with your teacher</span>' : '') +
            (a.required ? '<span class="ability-tag must">every robot needs this</span>' : '') +
            (a.fit === 'must' ? '<span class="ability-tag fit">⭐ your challenge needs this</span>' :
             a.fit === 'core' ? '<span class="ability-tag fit">⭐ your challenge needs ' + (R.abilities.filter(function (x) { return x.fit === 'core'; }).length > 1 ? 'one of these' : 'this') + '</span>' :
             a.fit === 'also' ? '<span class="ability-tag fit">⭐ fits your challenge</span>' : '');
          return '<div class="plan-ability' + (a.fit ? ' fits' : '') + (a.required ? ' must' : '') + (a.choose ? ' wide' : '') + '" data-ability="' + E(a.id) + '"><div class="ability-head"><span class="ability-icon">' + E(a.icon) + '</span><b>' + E(a.name) + '</b>' + tags + '</div>' +
            '<p class="ability-blurb">' + E(a.blurb) + (a.needs.length ? ' <b>It needs ' + E(a.needs.map(function (n) { return (R.abilities.filter(function (x) { return x.id === n; })[0] || {}).name; }).join(' and ')) + ' too.</b>' : '') + '</p>' +
            (a.lessons.length > 1 ? '<p class="small plan-or">Two ways to build it. Choose one:</p>' : '') + chooseHelp(a) +
            a.lessons.map(function (l) {
              var sent = l.done || l.waiting;
              return '<label class="plan-lesson' + (sent ? ' sent' : '') + '"><input type="checkbox" value="' + E(l.id) + '" data-ability="' + E(a.id) + '"' + (l.planned ? ' checked' : '') + (sent ? ' disabled' : '') + '> ' +
                '<span><b>' + E(l.title) + '</b><small>' + E(l.hardware) + (l.minutes ? ' · about ' + l.minutes + ' min' : '') + '</small></span></label>';
            }).join('') + '</div>';
        }).join('') + '</div>' +
        '<div class="plan-foot"><ul class="plain plan-check" id="plan-check" aria-live="polite"></ul>' +
        '<button type="button" class="btn go big" id="plan-save" data-act="plan-save">Save my lessons ▶</button>' +
        (R.plan.set ? ' <button type="button" class="linkish" data-act="plan-cancel">Cancel</button>' : '') + '</div>';
    };
    var planCheck = function () {
      var box = document.getElementById('plan-check');
      if (!box) return;
      var on = {};
      main.querySelectorAll('.plan-lesson input:checked').forEach(function (i) { on[i.getAttribute('data-ability')] = true; });
      var c = pickedChallenge(R), must = R.abilities.filter(function (a) { return a.required; });
      var others = R.abilities.filter(function (a) { return !a.required && on[a.id]; }).length;
      var core = R.abilities.filter(function (a) { return a.fit === 'core'; });
      var rows = must.map(function (a) { return [!!on[a.id], a.icon + ' ' + a.name]; });
      rows.push([others >= R.plan.more, R.plan.more + ' more parts (you chose ' + others + ')']);
      if (core.length) rows.push([core.some(function (a) { return on[a.id]; }), 'A part your challenge needs: ' + (c ? c.needs_one || c.needs : '')]);
      R.abilities.filter(function (a) { return a.fit === 'must'; }).forEach(function (a) { rows.push([!!on[a.id], 'Your challenge also needs: ' + a.icon + ' ' + a.name]); });
      R.abilities.forEach(function (a) {
        var miss = a.needs.filter(function (n) { return !on[n]; });
        if (on[a.id] && a.needs.length) rows.push([!miss.length, a.name + ' needs ' + a.needs.map(function (n) { return (R.abilities.filter(function (x) { return x.id === n; })[0] || {}).name; }).join(' and ')]);
      });
      box.innerHTML = rows.map(function (r) { return '<li class="' + (r[0] ? 'ok' : 'no') + '">' + (r[0] ? '✅' : '⬜') + ' ' + E(r[1]) + '</li>'; }).join('');
      var ok = rows.every(function (r) { return r[0]; }), save = document.getElementById('plan-save');
      save.classList.toggle('ghost', !ok);
      save.setAttribute('data-ready', ok ? '1' : '0');
    };
    var lessons = function () {
      if (!R.plan.set || editPlan) return chooser();
      var plan = plannedLessons(R), sent = plan.filter(function (x) { return x.l.done || x.l.waiting; }).length, all = sent === plan.length;
      return '<h2>Step 3: Learn your parts</h2><p><b>' + (all ? 'You turned in every lesson you chose.' : 'One lesson at a time.') + '</b> Each lesson teaches one part on a test stand. ' +
        (all ? '' : 'You build the robot itself in step 4, when every lesson is turned in.') + '</p>' +
        '<p class="robot-count">' + meter(Math.round(100 * sent / Math.max(1, plan.length))) + ' <b>' + sent + ' of ' + plan.length + '</b> lessons done</p>' + lessonTodo(R) +
        '<p class="small"><button class="linkish" type="button" data-act="plan-edit">' + (all ? 'Add more lessons' : 'Change my lessons') + '</button>' +
        (R.help ? ' · <a href="/robot-help">🧭 Build help: where the parts are, your challenge step by step, and videos</a>' : '') + '</p>' + cardsBanner(R) +
        (R.stage >= 4 ? next(4, 'Next: assemble your robot') : '');
    };
    var build = function () {
      var F = R.final, c = pickedChallenge(R);
      if (F.done) return '<h2>' + E(F.icon) + ' Your robot is assembled!</h2><p>' + (c ? 'It completed its challenge: <b>' + E(c.icon) + ' ' + E(c.name) + '</b>. ' : '') +
        'Well done. You can still add more parts: choose more lessons in step 3.</p>' + buildTodo(R);
      if (R.stage < 4) return '<h2>Step 4: Assemble your robot</h2><p><b>This step opens when your lessons are turned in.</b> One last lesson builds your robot\'s body, puts every part on it and codes its job.</p>' +
        (R.preview ? buildTodo(R) : '');
      return '<h2>Step 4: Assemble your robot</h2><p><b>Your lessons are turned in. Now build the robot that does your challenge.</b> It is all in one lesson.' + (R.team.mates.length ? ' Your team builds one robot together.' : '') + '</p>' + buildTodo(R) +
        '<h3 class="brief-title">🎯 Your challenge <button class="linkish" type="button" data-act="go" data-view="2">Change challenge</button></h3>' + (c ? challengeBrief(R, c, false) : '');
    };
    var draw = function (scroll) {
      var body = R.stage === 0 && !R.preview
        ? '<h2>First: the basics</h2><p><b>' + (R.basics_left === 1 ? 'Finish the last basics lesson.' : 'Finish the ' + R.basics_left + ' basics lessons left.') +
          '</b> They teach you the micro:bit. Then your robot build opens with step 1.</p><p><a class="btn go" href="/lessons">Go to my lessons ▶</a></p>'
        : [team, challenge, lessons, build][view - 1]();
      main.innerHTML = '<div class="page-head"><div><h1>🤖 Build your robot</h1><p class="muted">One mission in four steps. Do them in order.</p></div><a class="btn ghost" href="/">← Home</a></div>' +
        (R.preview ? '<p class="flash info robot-preview">👀 This is what students see. Nothing is saved in a teacher\'s view.</p>' : '') +
        '<nav class="stages robot-stages" id="robot-stages" aria-label="Robot build steps">' + stages() + '</nav>' +
        namesStrip() +
        '<section class="card robot-view" id="robot-view" data-view="' + view + '">' + body + (msg ? '<p class="missing robot-msg" role="alert">' + E(msg) + '</p>' : '') + '</section>' +
        robotWork(R) + '<section class="card robot-pic-card">' + robotPicture(R) + '</section>';
      msg = '';
      planCheck();
      if (scroll) window.scrollTo(0, 0);
    };
    // every button: ask the server, then draw the page again from its answer
    var call = function (btn, name, args, then, quiet) {        // quiet: runs after a save that keeps the page where it is
      if (btn) btn.disabled = true;
      ML.run.apply(null, [name].concat(args)).then(function (r) {
        if (r && r.teacher) msg = 'This is a preview. Nothing is saved in a teacher\'s view.';
        else { R = d.robot = r.robot; if (then) then(); if (quiet) quiet(); }
        draw(!!then);
      }).catch(function (e) { msg = (e && e.message) || 'Something went wrong. Try again.'; draw(false); });
    };
    main.addEventListener('change', function (ev) {
      if (!(ev.target.closest && ev.target.closest('.plan-lesson'))) return;
      var old = main.querySelector('.robot-msg');               // the last "not yet" message is out of date now
      if (old) old.parentNode.removeChild(old);
      planCheck();
    });
    main.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-act]') : null;
      if (!b || b.disabled) return;
      var act = b.getAttribute('data-act');
      if (act === 'go') { view = Number(b.getAttribute('data-view')); editPlan = false; brief = b.getAttribute('data-brief') || ''; draw(true); }
      else if (act === 'brief') { brief = b.getAttribute('data-id'); draw(true); }
      else if (act === 'team-add') {
        var pick = document.getElementById('team-pick');
        if (!pick || !pick.value) { msg = 'Pick a classmate from the list first.'; draw(false); return; }
        var name = pick.options[pick.selectedIndex].textContent;
        if (!confirm('Team up with ' + name + '? You will build one robot together.')) return;
        call(b, 'robotTeam', ['add', pick.value]);
      }
      else if (act === 'team-solo') call(b, 'robotTeam', ['solo'], function () { view = 2; });
      else if (act === 'team-leave') { if (confirm('Leave this team? Work you already did together stays with all of you.')) call(b, 'robotTeam', ['leave']); }
      else if (act === 'names-save') {
        call(b, 'nameRobot', [document.getElementById('robot-name').value, document.getElementById('team-name').value], null, function () { namesMsg = 'Saved. Your names are on the class leaderboard.'; });
      }
      else if (act === 'challenge') {
        var sensor = main.querySelector('input[name="brief-option"]:checked');
        if (main.querySelector('input[name="brief-option"]') && !sensor) { msg = 'Choose your sensor first. Then pick the challenge.'; draw(false); return; }
        var had = pickedChallenge(R);
        if (had && had.id !== b.getAttribute('data-id') && !confirm('Switch your challenge from ' + had.name + ' to ' + b.getAttribute('data-name') + '?' +
          (R.team.mates.length ? ' Your whole team switches.' : '') + ' If the new one needs a part you did not choose, you will pick one more lesson.')) return;
        call(b, 'pickRobotChallenge', [b.getAttribute('data-id'), sensor ? sensor.value : ''], function () { view = 3; brief = ''; });
      }
      else if (act === 'plan-edit') { editPlan = true; draw(true); }
      else if (act === 'plan-cancel') { editPlan = false; draw(true); }
      else if (act === 'plan-save') {
        var ids = [];
        main.querySelectorAll('.plan-lesson input:checked').forEach(function (i) { ids.push(i.value); });
        call(b, 'planRobot', [ids], function () { editPlan = false; view = 3; });
      }
    });
    draw(false);
  };

  // 📊 The unit check (server: 33_diagnostic.js). growthCard: a student's two scores and how each area changed.
  var growthCard = function (r) {
    var gain = r.pre == null ? null : r.post - r.pre;
    var h = '<h2>📊 How much you grew</h2><p class="check-scores">' + (r.pre == null ? '' : '<span>Before <b>' + r.pre + '</b> of ' + r.total + '</span> <i>➜</i> ') +
      '<span class="after">After <b>' + r.post + '</b> of ' + r.total + '</span>' +
      (gain == null ? '' : ' <span class="check-gain ' + (gain > 0 ? 'up' : 'flat') + '">' + (gain > 0 ? '+' + gain + ' more right' : gain === 0 ? 'the same' : gain + '') + '</span>') + '</p><div class="check-areas">';
    r.areas.forEach(function (x) {
      h += '<div class="check-area"><b>' + E(x.area) + '</b>' + (r.pre == null ? '' : '<span class="bar pre" title="Before"><i style="width:' + Math.round(100 * x.pre / x.total) + '%"></i></span><small>' + x.pre + ' of ' + x.total + ' before</small>') +
        '<span class="bar post" title="After"><i style="width:' + Math.round(100 * x.post / x.total) + '%"></i></span><small>' + x.post + ' of ' + x.total + ' after</small></div>';
    });
    var more = r.areas.filter(function (x) { return x.post / x.total < 0.7; }).map(function (x) { return x.area; });
    return h + '</div><p class="muted">' + (more.length ? 'Good areas to keep practising: <b>' + E(more.join(', ')) + '</b>.' : 'You are strong in every area. Nice work!') + '</p>';
  };

  // 🧭 One bar on every page about a class: switch class without going back to "My classes", and one click to each of the
  // class's pages. `here` is the page this is: grades, check, google or student (a student page has no switcher).
  var CLASS_TABS = [['grades', '', '📋 Gradebook'], ['review', '', '📨 Review'], ['check', '/check', '📊 Unit check'], ['google', '/google-classroom', '🎓 Google Classroom'],
    ['screen', '/screen', '📺 Class display'], ['view', '', '👀 Student view']];
  var classTabUrl = function (cid, tab) {
    return tab[0] === 'review' ? '/teacher/review/' + cid : tab[0] === 'view' ? '/student-view/' + cid : '/teacher/classes/' + cid + tab[1];
  };
  function classBar(cid, here) {
    var list = ML.classes || [], c = list.filter(function (x) { return x.id === cid; })[0];
    if (!c) return '';
    var pick = here !== 'student' && list.length > 1;
    return '<nav class="class-bar" aria-label="This class">' +
      (pick ? '<select id="class-pick" aria-label="Switch class" data-here="' + E(here) + '">' + list.map(function (x) {
        return '<option value="' + E(x.id) + '"' + (x.id === cid ? ' selected' : '') + '>' + E(x.name) + (x.waiting ? ' (' + x.waiting + ' to review)' : '') + '</option>'; }).join('') + '</select>'
        : '<b class="class-bar-name">' + E(c.name) + '</b>') +
      CLASS_TABS.filter(function (t) { return t[0] !== 'check' || c.check; }).map(function (t) {
        return '<a href="' + E(classTabUrl(cid, t)) + '"' + (t[0] === here ? ' class="here" aria-current="page"' : '') + '>' + t[2] +
          (t[0] === 'review' && c.waiting ? ' <b class="count">' + c.waiting + '</b>' : '') + '</a>';
      }).join('') + '</nav>';
  }
  // Switching class keeps you on the same kind of page (the other class's unit check, not its gradebook)
  function classBarWire() {
    var pick = document.getElementById('class-pick');
    if (!pick) return;
    pick.addEventListener('change', function () {
      var here = pick.getAttribute('data-here'), to = (ML.classes || []).filter(function (x) { return x.id === pick.value; })[0] || {};
      var tab = CLASS_TABS.filter(function (t) { return t[0] === here && (here !== 'check' || to.check); })[0] || CLASS_TABS[0];
      ML.go(classTabUrl(pick.value, tab));
    });
  }

  var pages = {};
  pages.robot = function () { robotPage(); };

  pages.error = function () {
    main.innerHTML = '<div class="card center"><h1>Hmm</h1><p></p><a class="btn" href="/">Go home</a></div>';
    main.querySelector('p').textContent = d.message;
    if (d.retry) setTimeout(ML.reload, 4000 + Math.random() * 4000);      // busy: try again by itself, spread out
  };

  pages.join = function () {
    main.innerHTML = '<div class="auth-card card"><h1>Join your class</h1>' +
      '<p class="muted">Your teacher will give you a 6-letter class code. You only do this once.</p>' +
      '<label class="field"><span>Class code</span><input id="j-code" maxlength="10" style="text-transform:uppercase;letter-spacing:.2em" autocomplete="off"></label>' +
      '<label class="field"><span>Your name (first name + last initial)</span><input id="j-name" maxlength="40" placeholder="Sam K." value="' + E(d.name) + '"></label>' +
      '<button class="btn wide" id="j-go" type="button">Join</button><p class="bad" id="j-msg" role="status"></p></div>';
    document.getElementById('j-go').addEventListener('click', function () {
      var b = this;
      b.disabled = true;
      ML.run('joinClass', document.getElementById('j-code').value, document.getElementById('j-name').value)
        .then(function () { ML.go('/'); })
        .catch(function (e) { b.disabled = false; document.getElementById('j-msg').textContent = e.message; });
    });
  };

  pages.dashboard = function () {
    var lv = d.level, h = [], nu = d.next_up, earned = d.badges.filter(function (b) { return b.earned; }).length;
    h.push('<section class="card player-card"><a class="avatar-tile" href="/me" title="Customize your robot"><span data-avatar="' + A(d.avatar) + '" data-size="96"></span></a>' +
      '<div style="flex:1"><h1>Hi ' + E(d.name) + '!</h1>' + (RobotAvatar.card(d.avatar) ? '<p class="card-line"><a href="/me" title="Change your calling card">' + RobotAvatar.card(d.avatar) + '</a></p>' : '<p class="card-line"><a class="small" href="/me">🪪 Pick a calling card</a></p>') + (d.avatar && d.avatar.name ? '<p class="muted">…and your robot <b>' + E(d.avatar.name) + '</b></p>' : '') +
      '<div class="level-row"><span class="level-badge">' + lv.level + '</span><div class="grow"><div class="level-title"><span>' + E(lv.title) + '</span>' +
      '<span>' + (lv.max ? 'max level!' : 'next: ' + lv.next) + '</span></div><div class="xpbar"><i style="width:' + lv.pct + '%"></i><b>⭐ ' + lv.xp + ' XP</b></div></div></div></div></section>');
    var back = (d.reviews || []).filter(function (x) { return x.status === 'returned'; }), wait = (d.reviews || []).filter(function (x) { return x.status === 'submitted'; });
    if (back.length) h.push('<section class="card review-home returned"><h2>🔧 Your teacher asked for changes</h2>' + back.map(function (x) {
      return '<a class="assign-row" href="/lessons/' + E(x.lesson_id) + '"><span class="icon-tile">' + E(x.icon) + '</span><span style="flex:1"><b>' + E(x.title) + '</b>' +
        (x.feedback ? '<br><small>💬 ' + E(x.feedback.length > 160 ? x.feedback.slice(0, 157) + '…' : x.feedback) + '</small>' : '') + '</span><span class="btn small">Fix it ▶</span></a>';
    }).join('') + '</section>');
    if (nu) h.push('<a class="banner mission-banner ' + E(nu.lesson.color) + '" href="/lessons/' + E(nu.lesson.id) + '"><div class="banner-icon">' + E(nu.lesson.icon) + '</div>' +
      '<div class="grow"><small>' + (nu.verb === 'Keep going' ? 'Keep going' : 'Next mission') + '</small><h1>' + E(nu.lesson.title) + '</h1>' +
      '<p>' + (nu.verb === 'Keep going' ? 'Next up: ' + E(nu.stage) : E(nu.lesson.tagline)) + '</p></div><span class="btn go big">GO ▶</span></a>');
    else if (!d.robot) h.push('<div class="card" style="padding:18px;margin:18px 0"><h2>🎉 You\'ve finished every lesson so far!</h2><p>Check the skill tree for what\'s coming next.</p></div>');
    if (d.check && d.check.todo) h.push('<a class="banner mission-banner teal check-banner" href="/check/' + E(d.check.todo) + '"><div class="banner-icon">📊</div><div class="grow"><small>' + E(d.check.todo_name) + ' · not graded</small>' +
      '<h1>' + (d.check.todo === 'pre' ? 'Show what you know' : 'Show how much you learned') + '</h1><p>' + d.check.count + ' questions, about ' + d.check.minutes + ' minutes. ' +
      (d.check.todo === 'pre' ? 'It is OK not to know yet.' : 'The same questions as before the unit.') + '</p></div><span class="btn go big">Start ▶</span></a>');
    if (d.check && d.check.result) h.push('<section class="card check-growth-card">' + growthCard(d.check.result) + '</section>');
    if (d.robot) h.push(robotCard(d.robot));
    h.push('<div class="stat-tiles"><div class="card stat"><span>🗺️</span><span class="big">' + d.done + '/' + d.total + '</span><small>Lessons done</small></div>' +
      '<div class="card stat"><span>🏅</span><span class="big">' + earned + '</span><small>Badges</small></div>' +
      '<div class="card stat"><span>⭐</span><span class="big">' + lv.xp + '</span><small>XP</small></div>' +
      '<a class="card stat" href="/map" style="text-decoration:none;color:inherit"><span>🌳</span><span class="big">Tree</span><small>See the skill tree</small></a></div>');
    h.push('<div class="home-grid"><section class="card" style="padding:18px"><h2>📋 My assignments</h2>');
    if (d.rows.length) d.rows.forEach(function (r) {
      h.push('<a class="assign-row" href="/lessons/' + E(r.lesson.id) + '"><span class="icon-tile ' + E(r.lesson.color) + '">' + E(r.lesson.icon) + '</span>' +
        '<span style="flex:1"><b>' + E(r.lesson.number) + '. ' + E(r.lesson.title) + '</b><br><small class="muted">' + E(r.class_name) +
        (r.due ? ' · due ' + E(due(r.due)) : '') + (r.overdue ? ' · <span class="bad">overdue</span>' : '') + (r.feedback ? ' · 💬 feedback' : '') +
        (r.review === 'submitted' && r.pct < 100 ? ' · 📨 with your teacher' : r.review === 'returned' ? ' · <b>🔧 fix it</b>' : '') + '</small>' +
        (r.note ? '<br><small>📌 ' + E(r.note) + '</small>' : '') + '</span>' + meter(r.pct) + '<b>' + r.pct + '%</b></a>');
    });
    else h.push('<p class="muted">No assignments yet. Start the next mission above, or pick any lesson.</p>');
    if (wait.length) h.push('<h3 class="small-head">📨 Waiting for your teacher</h3><ul class="plain waiting-list">' + wait.map(function (x) {
      return '<li><a href="/lessons/' + E(x.lesson_id) + '">' + E(x.icon) + ' ' + E(x.title) + '</a> <small class="muted">shipped, waiting for review</small></li>';
    }).join('') + '</ul>');
    h.push('</section><section class="card" style="padding:18px"><h2>🏅 Badge shelf</h2><div class="badge-shelf">');
    d.badges.forEach(function (b) {
      h.push('<span class="badge-slot' + (b.earned ? '' : ' locked') + '" title="' + E(b.name + ': ' + b.desc) + '">' + (b.earned ? E(b.icon) : '?') + '</span>');
    });
    h.push('</div><p class="muted small">Hover a badge to see how to earn it. <a href="/me">My robot &amp; badges →</a></p>' +
      '<div class="inline-form" style="margin-top:12px"><input id="join-code" placeholder="Join another class: code" maxlength="10"><button class="btn small" id="join-go" type="button">Join</button></div></section></div>');
    main.innerHTML = h.join('');
    introVideoWire();
    document.getElementById('join-go').addEventListener('click', function () {
      act(this, 'joinClass', [document.getElementById('join-code').value, '']);
    });
  };

  pages.catalog = function () {
    var cardHtml = function (c) {
      var flag = c.now ? '<span class="card-flag now">👉 Do this now</span>' : c.pct === 100 ? '<span class="card-flag done">✓ Done</span>' : c.waiting ? '<span class="card-flag wait">⏳ With your teacher</span>' : '';
      var inner = flag + '<span class="num">' + E(c.number) + '</span><span class="icon-tile ' + E(c.color) + '">' + E(c.icon) + '</span><h3>' + E(c.title) + '</h3>' +
        (c.soon ? '<p class="muted">Coming soon</p>' : '<p>' + E(c.tagline) + '</p>' + (c.pct ? meter(c.pct) : '')) +
        '<div class="tags">' + (c.ability ? '<span class="tag ability-tag">' + E(c.ability.icon) + ' ' + E(c.ability.name) + '</span>' : '') +
        '<span class="tag">' + (c.course === 'g6' ? '🧩 ' : '🐍 ') + E(c.python) + '</span><span class="tag">🔌 ' + E(c.hardware) + '</span>' +
        (c.stars ? '<span class="tag">' + '★'.repeat(c.stars) + '</span>' : '') + '</div>';
      return c.soon ? '<div class="card course-card soon">' + inner + '</div>' : '<a class="card course-card' + (c.now ? ' now' : '') + '" href="/lessons/' + E(c.id) + '">' + inner + '</a>';
    };
    var h = ['<h1>Lessons</h1>'];
    if (d.courses) {                     // the teacher sees every grade
      d.courses.forEach(function (co) {
        h.push('<h2 class="course-head">' + E(co.name) + '</h2><div class="course-grid">' + co.cards.map(cardHtml).join('') + '</div>');
      });
    } else {
      h.push('<p class="muted">' + E(d.course_name) + ' · ' + d.course.length + ' projects. You code in MakeCode' + (ML.data.editor === 'blocks' ? ' Blocks.' : ' Python.') + '</p>');
      // 🤖 a robot course: the student's own lessons come first (the basics, then the ones they chose, then the
      // assembly). Everything else is folded away, so the page answers "what do I do now?"
      var G = d.robot_group, by = {};
      d.course.forEach(function (c) { by[c.id] = c; });
      var grid = function (ids) { return '<div class="course-grid">' + ids.filter(function (id) { return by[id]; }).map(function (id) { return cardHtml(by[id]); }).join('') + '</div>'; };
      var fold = function (cls, title, inner) { return '<details class="lesson-fold ' + cls + '"><summary>' + title + '</summary>' + inner + '</details>'; };
      if (G && G.stage === 0) {
        var firstLeft = G.basics.filter(function (id) { return by[id] && by[id].pct < 100 && !by[id].waiting; })[0];
        if (firstLeft) by[firstLeft].now = true;
        var later = d.course.map(function (c) { return c.id; }).filter(function (id) { return G.basics.indexOf(id) < 0; });
        h.push('<h2 class="lesson-group">👉 Start here: the basics</h2><p class="muted">Do these four in order. Then your robot build opens.</p>' + grid(G.basics) +
          fold('later', '🤖 After the basics: the robot lessons (' + later.length + ')', '<p class="muted">You will choose which of these to do when you plan your robot.</p>' + grid(later)));
      } else if (G && G.plan.length) {
        if (by[G.next]) by[G.next].now = true;
        if (G.stage === 4 && by[G.final] && by[G.final].pct < 100) by[G.final].now = true;
        var rest = d.course.map(function (c) { return c.id; }).filter(function (id) { return G.basics.indexOf(id) < 0 && G.plan.indexOf(id) < 0 && id !== G.final; });
        h.push('<h2 class="lesson-group">🧩 Your robot lessons</h2><p class="muted">The lessons you chose. Each one teaches one part on a test stand.</p>' + grid(G.plan) +
          '<h2 class="lesson-group">🛠️ Then: assemble your robot</h2><p class="muted">' + (G.final_open ? 'Your lessons are turned in. Build the body and put it all together.' : 'This opens when the lessons above are turned in.') +
          (d.body ? ' <a href="/robot-body">See a starter robot and every mount</a>' : '') + (d.build_help ? ' · <a href="/robot-help">🧭 Build help: parts, walkthroughs and videos</a>' : '') + (d.cards ? ' · <a class="cards-link" href="/code-cards">🃏 My code cards (' + d.cards.have + ')</a>' : '') + '</p>' + grid([G.final]) +
          fold('basics', '✅ The basics (' + G.basics.length + ')', grid(G.basics)) +
          fold('more', '➕ Other parts you could add (' + rest.length + ')', '<p class="muted">Want one of these too? <a href="/robot">Open your robot build</a> and change your lessons.</p>' + grid(rest)));
      } else {
        if (G) h.push('<a class="banner mission-banner teal robot-plan-banner" href="/robot"><div class="banner-icon">🤖</div><div class="grow"><small>Build your robot</small><h1>' +
          (G.stage === 1 ? 'Choose your team' : G.stage === 2 ? 'Pick your challenge' : 'Choose your lessons') + '</h1><p>You pick which of these lessons your robot needs. Start in your robot build.</p></div><span class="btn go big">Open ▶</span></a>');
        h.push('<div class="course-grid">' + d.course.map(cardHtml).join('') + '</div>');
      }
    }
    main.innerHTML = h.join('');
  };

  // 📊 The unit check a student answers: every question on one page, "I don't know yet" on each, one try
  pages.check = function () {
    // c.hold: the check is required. The server sent it in place of the page the student asked for (ML.path), the menu
    // is gone, and there is no way out but handing it in. Then "Continue" loads the page they were going to.
    var c = d.check, h = [(c.hold ? '' : '<a class="muted small" href="/">← Home</a>') + '<section class="card check-card"><h1>📊 ' + E(c.title) + ': ' + E(c.name.toLowerCase()) + '</h1>'];
    var onward = c.hold && !/^\/check\//.test(ML.path || '') ? ML.path : '/';
    var done = function (r, which) {
      return '<div class="check-done"><div class="big-icon">✅</div><h2>Saved. Thank you!</h2>' +
        (which === 'pre' || !r ? '<p>You will answer the same questions after the unit. Then you will see how much you grew.</p>' : growthCard(r)) +
        '<p><a class="btn' + (c.hold ? ' go big' : '') + '" id="check-onward" href="' + E(onward) + '">' + (c.hold ? 'Continue ▶' : 'Back to Home') + '</a></p></div>';
    };
    if (c.taken) h.push(done(c.result, c.which));
    else if (!c.open) h.push('<p>This check is closed right now. Your teacher opens it.</p><p><a class="btn" href="/">Back to Home</a></p>');
    else {
      h.push('<div class="check-intro"><p><b>This is not graded.</b> ' + (c.which === 'pre' ? 'It shows your teacher what you already know, so the unit fits you.' : 'It shows how much you learned in this unit.') + '</p>' +
        (c.hold ? '<p class="check-first">👉 Everyone does this first. Your lessons open again as soon as you hand it in.</p>' : '') +
        '<ul><li>Work by yourself. No notes, no MakeCode.</li><li>If you do not know, choose <b>I don\'t know yet</b>. Please don\'t guess.</li><li>About ' + c.minutes + ' minutes. You get one try.</li></ul></div>');
      c.questions.forEach(function (q, n) {
        h.push('<fieldset class="check-q" data-q="' + E(q.id) + '"><legend>Question ' + (n + 1) + ' of ' + c.questions.length + '</legend><p class="check-ask">' + q.q + '</p>' +
          (q.code ? '<pre class="check-code" translate="no">' + E(q.code) + '</pre>' : '') +
          q.choices.map(function (ch) { return '<label class="choice"><input type="radio" name="q-' + E(q.id) + '" value="' + ch.i + '"> <span>' + ch.text + '</span></label>'; }).join('') +
          '<label class="choice dont-know"><input type="radio" name="q-' + E(q.id) + '" value="-1"> <span>I don\'t know yet</span></label></fieldset>');
      });
      h.push('<div class="check-foot"><span id="check-count" role="status"></span><button class="btn go big" id="check-send" type="button">Hand it in ▶</button></div><p class="bad" id="check-msg" role="status"></p>');
    }
    h.push('</section>');
    main.innerHTML = h.join('');
    var send = document.getElementById('check-send');
    if (!send) return;
    var answers = function () {
      var a = {};
      c.questions.forEach(function (q) { var el = main.querySelector('input[name="q-' + q.id + '"]:checked'); if (el) a[q.id] = Number(el.value); });
      return a;
    };
    var count = function () {
      var n = Object.keys(answers()).length;
      document.getElementById('check-count').textContent = n + ' of ' + c.questions.length + ' answered';
      main.querySelectorAll('.check-q').forEach(function (f) { f.classList.toggle('answered', !!f.querySelector('input:checked')); });
    };
    main.addEventListener('change', count); count();
    send.addEventListener('click', function () {
      var a = answers(), left = c.questions.filter(function (q) { return a[q.id] === undefined; });
      var msg = document.getElementById('check-msg');
      if (left.length) {
        msg.textContent = left.length + (left.length === 1 ? ' question is' : ' questions are') + ' not answered yet. You can choose "I don\'t know yet".';
        var first = main.querySelector('.check-q[data-q="' + left[0].id + '"]');
        main.querySelectorAll('.check-q').forEach(function (f) { f.classList.toggle('check-missing', !f.querySelector('input:checked')); });
        if (first.scrollIntoView) first.scrollIntoView({ block: 'center' });
        return;
      }
      msg.textContent = '';
      send.disabled = true;
      ML.run('submitDiagnostic', c.which, a).then(function (r) {
        main.querySelector('.check-card').innerHTML = '<h1>📊 ' + E(c.title) + ': ' + E(c.name.toLowerCase()) + '</h1>' +
          (r.teacher ? '<p class="muted">(Student view: nothing is saved.)</p>' : '') + done(r.result, c.which);
        window.scrollTo(0, 0);
      }).catch(function (e) { send.disabled = false; msg.textContent = (e && e.message) || 'Could not save. Try again.'; });
    });
  };

  pages.lesson = function () {
    main.className = 'lesson-main';
    window.__lessonPage();
  };

  // 📋 A "Copy the code" button in a .starter box: it copies every line of the box's code.
  var copyStarter = function (b) {
    var pre = b.closest('.starter').querySelector('pre'), text = pre.textContent;
    var done = function () { b.textContent = '✅ Copied'; setTimeout(function () { b.textContent = '📋 Copy the code'; }, 2500); };
    var byHand = function () {                      // no clipboard here: select the code, so Ctrl+C copies it
      var r = document.createRange(); r.selectNodeContents(pre); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      if (ok) done(); else b.textContent = 'Press Ctrl+C to copy';
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, byHand); else byHand();
  };

  // 🃏 Code cards (server: codeCardsPage_, course/code_cards.py). Every lesson a team turns in gives it one card: a few
  // lines of code it wrote in that lesson, and how to use them on the robot. The page shows the team's stack of cards.
  // Tap a card to turn it over: the code, a Copy button and three tips. A card that is not earned yet has no code here.
  pages['code-cards'] = function () {
    var K = d.deck, teacher = !!d.teacher, cards = K.cards, mine = cards.filter(function (c) { return c.earned; });
    var next = cards.filter(function (c) { return c.where === 'next'; }), other = cards.filter(function (c) { return c.where === 'other'; });
    var kept = null; try { kept = sessionStorage.getItem('ml:help-base'); } catch (e) { kept = null; }
    var base = K.motors || kept || 'servo'; if (!K.bases[base]) base = Object.keys(K.bases)[0] || 'servo';
    var open = mine.filter(function (c) { return c.id === K.open; })[0] ? K.open : '';
    var job = function (c) { var j = K.jobs[c.job] || {}; return '<span class="card-job job-' + E(c.job) + '">' + E((j.icon || '') + ' ' + (j.name || '')) + '</span>'; };
    var face = function (c) {
      return '<button type="button" class="code-card job-' + E(c.job) + '" data-card="' + E(c.id) + '">' + job(c) +
        '<span class="card-icon" aria-hidden="true">' + E(c.icon) + '</span><b>' + E(c.name) + '</b><small>' + E(c.does) + '</small>' +
        '<span class="card-open">Open ▶</span></button>';
    };
    var locked = function (c) {
      return '<a class="code-card locked" href="/lessons/' + E(c.lesson.id) + '"><span class="card-job">🔒 Not yet</span>' +
        '<span class="card-icon" aria-hidden="true">' + E(c.icon) + '</span><b>' + E(c.name) + '</b><small>' + E(c.does) + '</small>' +
        '<span class="card-open">Finish ' + E(c.lesson.title) + '</span></a>';
    };
    var list = function () {
      var keyJobs = Object.keys(K.jobs).filter(function (k) { return mine.some(function (c) { return c.job === k; }); });
      return '<div class="page-head"><div><h1 id="cards-title" tabindex="-1">🃏 My code cards</h1>' +
        '<p class="muted">' + (teacher ? 'Teacher view: every card is open. A team earns a lesson\'s card when it turns that lesson in.' :
          'Every lesson you turn in gives you a card. Use your cards to code your robot.') + '</p></div>' +
        (K.robot || teacher ? '<a class="btn ghost" href="/robot">← My robot build</a>' : '<a class="btn ghost" href="/">← Home</a>') + '</div>' +
        '<p class="deck-count" id="deck-count"><span class="deck-pile" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '<b>' + mine.length + '</b> of ' + cards.length + ' cards' + (mine.length === cards.length ? '. You have the whole deck! 🎉' : '') + '</p>' +
        '<div class="card-grid" id="my-cards">' + mine.map(face).join('') + '</div>' +
        '<p class="card-key small">' + keyJobs.map(function (k) { return '<span class="card-job job-' + E(k) + '">' + E(K.jobs[k].icon + ' ' + K.jobs[k].name) + '</span> ' + E(K.jobs[k].about); }).join(' &nbsp; ') + '</p>' +
        (next.length ? '<h2 class="cards-h">Cards you can earn next</h2><div class="card-grid" id="next-cards">' + next.map(locked).join('') + '</div>' : '') +
        (other.length ? '<details class="cards-other" id="other-cards"><summary>' + (teacher || !K.robot ? 'More cards' : 'Cards from lessons your team did not choose') + ' (' + other.length + ')</summary>' +
          '<div class="card-grid">' + other.map(locked).join('') + '</div></details>' : '') +
        (K.help ? '<p class="small muted cards-foot">Need a whole program for your challenge? <a href="/robot-help">🧭 Build help</a> has starter code.</p>' : '');
    };
    var one = function () {
      var i = 0; mine.forEach(function (c, n) { if (c.id === open) i = n; });
      var c = mine[i], code = c.codes ? c.codes[base] : c.code, prev = mine[i - 1], nxt = mine[i + 1];
      return '<div class="help-top"><button type="button" class="btn ghost small" data-card="">← All my cards</button>' +
        '<span class="muted card-n">Card ' + (i + 1) + ' of ' + mine.length + '</span></div>' +
        '<section class="card big-card job-' + E(c.job) + '" id="big-card">' +
        '<div class="big-card-head">' + job(c) + '<span class="card-icon" aria-hidden="true">' + E(c.icon) + '</span>' +
        '<div><h1 id="cards-title" tabindex="-1">' + E(c.name) + '</h1><p>' + E(c.does) + '</p></div></div>' +
        (c.codes ? '<div class="base-pick" role="group" aria-label="Which motors does your robot have?"><span>My robot has:</span>' +
          Object.keys(K.bases).map(function (k) { return '<button type="button" class="btn small' + (k === base ? ' go' : ' ghost') + '" data-base="' + E(k) + '" aria-pressed="' + (k === base) + '">' + E(K.bases[k]) + '</button>'; }).join('') + '</div>' : '') +
        '<div class="starter"><div class="starter-bar"><span>The code</span><button type="button" class="btn small" data-copy>📋 Copy the code</button></div>' +
        '<pre class="code-block" tabindex="0"><code translate="no">' + E(code) + '</code></pre></div>' +
        '<h2 class="cards-h">How to use it</h2><ul class="help-list card-use">' + c.use.map(function (u) { return '<li>' + u + '</li>'; }).join('') + '</ul>' +
        '<p class="small muted">' + (c.free ? 'Every team starts with this card.' : 'You earned this card in') +
        ' <a href="/lessons/' + E(c.lesson.id) + '">' + E(c.lesson.icon + ' ' + c.lesson.title) + '</a>' + (c.free ? ' shows how to fill it in.' : '. Open the lesson to see the whole program.') + '</p></section>' +
        '<div class="help-nav">' + (prev ? '<button type="button" class="btn ghost" data-card="' + E(prev.id) + '">← ' + E(prev.name) + '</button>' : '<span></span>') +
        (nxt ? '<button type="button" class="btn go" data-card="' + E(nxt.id) + '">' + E(nxt.name) + ' →</button>' : '<button type="button" class="btn ghost" data-card="">All my cards</button>') + '</div>';
    };
    main.innerHTML = '<div id="cards-root"></div>';
    var root = document.getElementById('cards-root');
    var draw = function (focus) {
      root.innerHTML = open ? one() : list();
      if (ML.fixLinks) ML.fixLinks(root);
      if (!focus) return;
      var el = document.getElementById(focus) || root.querySelector(focus);
      if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
      if (focus === 'cards-title') window.scrollTo(0, 0);
    };
    draw();
    root.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('button') : null; if (!b) return;
      if (b.hasAttribute('data-card')) { open = b.getAttribute('data-card'); draw('cards-title'); }
      else if (b.hasAttribute('data-base')) { base = b.getAttribute('data-base'); try { sessionStorage.setItem('ml:help-base', base); } catch (e) { /* it still works */ } draw('[data-base="' + base + '"]'); }
      else if (b.hasAttribute('data-copy')) copyStarter(b);
    });
  };

  // 🧭 Build help (server: robotHelpPage_, course/robot_help.py). Made for 7th graders who get lost in a long page: it
  // opens on a menu of big buttons and then shows ONE small thing at a time: one step of the walkthrough, one shelf,
  // one group of videos. Text that comes with tags (<b>, <code>) was made by the build from Markdown; everything else
  // goes through E().
  pages['robot-help'] = function () {
    var H = d.help, mine = d.mine || {}, list = d.challenges || [];
    var keep = function (k, v) { try { sessionStorage.setItem('ml:help-' + k, v); } catch (e) { /* it still works, it just forgets */ } };
    var kept = function (k) { try { return sessionStorage.getItem('ml:help-' + k); } catch (e) { return null; } };
    var view = 'home', shelf = -1, pick = mine.challenge || (list[0] || {}).id || '';
    var base = mine.motors || kept('base') || 'servo'; if (!H.bases[base]) base = 'servo';
    var groups = [], byGroup = {};
    H.videos.forEach(function (v) { if (!byGroup[v.group]) { byGroup[v.group] = []; groups.push(v.group); } byGroup[v.group].push(v); });
    var vgroup = groups[0] || '';
    var ticks = {}; try { ticks = JSON.parse(localStorage.getItem('ml:help-ticks') || '{}') || {}; } catch (e) { ticks = {}; }
    var STEPS = [['Build', 'Build it'], ['Wire', 'Wire it'], ['Code', 'Get the code'], ['Test', 'Test it'], ['Fix', 'Fix it'], ['Finish', 'Finish']];
    var stepOf = function () { var n = parseInt(kept('step:' + pick), 10); return n >= 0 && n < STEPS.length ? n : 0; };
    var stepAt = stepOf();

    var ul = function (items) { return items.length ? '<ul class="help-list">' + items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' : ''; };
    var top = function (title) { return '<div class="help-top"><button type="button" class="btn ghost small" data-view="home">← Build help</button><h1 id="help-title" tabindex="-1">' + title + '</h1></div>'; };
    var codeBox = function (code, label) {
      return '<div class="starter"><div class="starter-bar"><span>' + E(label) + '</span><button type="button" class="btn small" data-copy>📋 Copy the code</button></div>' +
        '<pre class="code-block" tabindex="0"><code translate="no">' + E(code) + '</code></pre>' +
        '<p class="starter-foot">' + code.split('\n').length + ' lines. The button copies every line.</p></div>';
    };
    var checks = function (kind, rows) {       // a list to tick off. The ticks stay in this browser; nothing is handed in
      return '<ul class="help-checks">' + rows.map(function (r, i) {
        var id = kind + ':' + pick + ':' + i;
        return '<li><label><input type="checkbox" data-tick="' + E(id) + '"' + (ticks[id] ? ' checked' : '') + '><span>' + r + '</span></label></li>';
      }).join('') + '</ul>';
    };

    var home = function () {
      var tile = function (v, icon, name, about) { return '<button type="button" class="help-tile" data-view="' + v + '"><span class="help-tile-icon" aria-hidden="true">' + icon + '</span><b>' + name + '</b><small>' + about + '</small></button>'; };
      return '<div class="page-head"><div><h1 id="help-title" tabindex="-1">🧭 Build help</h1><p class="muted">What do you need?</p></div><a class="btn ghost" href="/robot">← My robot build</a></div>' +
        '<div class="help-menu">' + (list.length ? tile('guide', '🎯', 'My challenge', 'Step by step, with starter code') : '') +
        tile('parts', '📦', 'Find a part', 'Photos of our shelves') + tile('rules', '✅', 'Lab rules', H.rules.length + ' quick rules') +
        tile('videos', '🎬', 'Videos', 'Watch how to build') +
        (d.cards ? '<a class="help-tile" href="/code-cards"><span class="help-tile-icon" aria-hidden="true">🃏</span><b>My code cards</b><small>' + d.cards.have + ' cards of code from your lessons</small></a>' : '') +
        (d.body ? '<a class="help-tile" href="/robot-body"><span class="help-tile-icon" aria-hidden="true">🛠️</span><b>Mounts</b><small>See the starter robot</small></a>' : '') + '</div>';
    };

    var guide = function () {
      var g = H.guides[pick], c = list.filter(function (x) { return x.id === pick; })[0], B = H.bases[base];
      if (!g || !c) return top('🎯 My challenge') + '<p>There is no walkthrough yet.</p>';
      var wires = B.wire.concat(g.eyes ? [B.wire_eyes] : [], g.wire), body = '';
      if (stepAt === 0) body = '<p class="help-lead">Put these on your robot.</p>' + ul(g.robot) +
        '<p class="help-links"><button type="button" class="btn small ghost" data-view="parts">📦 Find a part</button>' +
        (d.body ? ' <a class="btn small ghost" href="/robot-body">🛠️ See the mounts</a>' : '') + '</p>';
      else if (stepAt === 1) body = '<p class="help-warn">⚠️ <b>Batteries out. USB out.</b> Then move wires.<br>🔋 <b>Red and black must never touch.</b> Batteries go back in last.</p>' +
        (B.videos || []).map(function (v) {                          // 🎬 the teacher's how-to videos for this kind of robot
          return '<div class="video-card wire-video"><button type="button" class="btn small go" data-play="' + E(v.src) + '" data-open="' + E(v.open || '') + '" data-title="' + E(v.title) + '" data-label="🎬 Watch: ' + E(v.short) + '">🎬 Watch: ' + E(v.short) + '</button>' +
            '<div class="video-slot"></div></div>';
        }).join('') + ul(wires);
      else if (stepAt === 2) body = '<ol class="help-mini"><li>Open MakeCode. Start a new project. Choose <b>Python</b>.</li><li>Press <b>Copy the code</b>.</li>' +
        '<li>Paste it over everything in MakeCode.</li><li>Put <b>your own numbers</b> in section 1.</li></ol>' +
        codeBox(g.code[base], 'Starter code: ' + B.name.toLowerCase()) +
        g.extra.map(function (e) { return '<p><b>' + E(e.title) + '.</b> ' + E(e.note) + '</p>' + codeBox(e.code, e.title); }).join('') +
        (d.cards ? '<p class="help-links">Want to add something? <a class="btn small ghost" href="/code-cards">🃏 My code cards (' + d.cards.have + ')</a></p>' : '') +
        (g.swap.length ? '<details class="help-more"><summary>Is your robot different?</summary>' +
          g.swap.map(function (t) { return '<p><b>' + E(t[0]) + '.</b> ' + t[1] + '</p>'; }).join('') + '</details>' : '');
      else if (stepAt === 3) body = '<p class="help-lead"><b>First time: wheels in the air.</b> Then test on the floor. Finish one test before the next.</p>' +
        checks('t', g.stages.map(function (t) { return '<b>' + E(t[0]) + '.</b> ' + t[1]; }));
      else if (stepAt === 4) body = '<h3>Numbers you can change</h3><p>Change one number. Download. Test again.</p><dl class="tune-list">' +
        g.tune.map(function (t) { return '<dt><code>' + E(t[0]) + '</code></dt><dd>' + t[1] + '</dd>'; }).join('') + '</dl>' +
        '<h3>Something wrong? Tap your problem.</h3>' +
        g.watch.map(function (t) { return '<details class="help-fix"><summary>' + E(t[0]) + '</summary><p>' + t[1] + '</p></details>'; }).join('');
      else body = '<p class="help-lead">You pass when:</p>' + checks('p', c.pass_when.map(function (t) { return E(t); })) +
        '<p class="help-done">All ticked? 🎉 Show your teacher.</p><p class="help-warn">🔋 <b>Take the batteries out</b> before you put your robot away.</p>';
      return top('🎯 My challenge') + '<section class="card help-card">' +
        '<div class="guide-pick"><label class="field"><span>' + (mine.challenge ? 'Challenge' : 'Choose a challenge') + '</span><select id="guide-pick">' +
        list.map(function (x) { return '<option value="' + E(x.id) + '"' + (x.id === pick ? ' selected' : '') + '>' + E(x.icon + ' ' + x.name) + (x.id === mine.challenge ? ' (yours)' : '') + '</option>'; }).join('') +
        '</select></label><div class="base-pick" role="group" aria-label="Which motors does your robot have?"><span>My robot has:</span>' +
        Object.keys(H.bases).map(function (k) { return '<button type="button" class="btn small' + (k === base ? ' go' : ' ghost') + '" data-base="' + E(k) + '" aria-pressed="' + (k === base) + '">' + E(H.bases[k].name) + '</button>'; }).join('') + '</div></div>' +
        (mine.challenge ? '' : '<p class="small muted">Your team has no challenge yet. <a href="/robot">Pick one in My robot build.</a></p>') +
        '<div class="guide-head"><span class="challenge-icon">' + E(c.icon) + '</span><div><b>' + E(c.name) + '</b><p>' + E(g.goal) + '</p></div></div>' +
        '<ol class="help-steps">' + STEPS.map(function (s, i) {
          return '<li><button type="button" class="help-step' + (i === stepAt ? ' on' : i < stepAt ? ' done' : '') + '" data-step="' + i + '"' + (i === stepAt ? ' aria-current="step"' : '') + '><span class="help-step-n">' + (i + 1) + '</span>' + s[0] + '</button></li>';
        }).join('') + '</ol>' +
        '<div class="help-panel"><h2 id="step-title" tabindex="-1">Step ' + (stepAt + 1) + ' of ' + STEPS.length + ': ' + STEPS[stepAt][1] + '</h2>' + body + '</div>' +
        '<div class="help-nav">' + (stepAt > 0 ? '<button type="button" class="btn ghost" data-step="' + (stepAt - 1) + '">← Back</button>' : '<span></span>') +
        (stepAt < STEPS.length - 1 ? '<button type="button" class="btn go" data-step="' + (stepAt + 1) + '">Next: ' + STEPS[stepAt + 1][1] + ' →</button>' :
          '<button type="button" class="btn ghost" data-view="home">Done ✓</button>') + '</div></section>';
    };

    var parts = function () {
      var x = H.shelves[shelf];
      if (!x) return top('📦 Find a part') + '<section class="card help-card"><p class="help-lead">What are you looking for? Tap a photo.</p><div class="shelf-menu">' +
        H.shelves.map(function (s, i) { return '<button type="button" class="shelf-tile" data-shelf="' + i + '"><img src="' + E(s.photo) + '" alt=""><b>' + E(s.short) + '</b></button>'; }).join('') +
        '</div><p class="small muted">Every bin has a label. Put each part back in its own bin.</p></section>';
      return top('📦 ' + E(x.short)) + '<section class="card help-card"><div class="shelf' + (x.tall ? ' tall' : '') + '"><img src="' + E(x.photo) + '" alt="Photo: ' + E(x.title) + '. ' + E(x.where) + '">' +
        '<div class="shelf-text"><h2>' + E(x.title) + '</h2><p class="shelf-where">📍 ' + E(x.where) + '</p>' + ul(x.items) + (x.tip ? '<p class="shelf-tip">💡 ' + E(x.tip) + '</p>' : '') + '</div></div>' +
        '<div class="help-chips"><button type="button" class="help-chip" data-shelf="-1">← All the parts</button>' +
        H.shelves.map(function (s, i) { return i === shelf ? '' : '<button type="button" class="help-chip" data-shelf="' + i + '">' + E(s.short) + '</button>'; }).join('') + '</div></section>';
    };

    var rules = function () {
      return top('✅ Lab rules') + '<section class="card help-card"><div class="rule-grid">' +
        H.rules.map(function (r) { return '<div class="rule-card"><span class="rule-icon" aria-hidden="true">' + E(r.icon) + '</span><div><h3>' + E(r.title) + '</h3><p>' + E(r.text) + '</p></div></div>'; }).join('') +
        '</div></section>';
    };

    var videos = function () {
      return top('🎬 Videos') + '<section class="card help-card"><p class="help-lead">What do you need help with?</p>' +
        '<div class="help-chips" role="group" aria-label="Kinds of video">' + groups.map(function (g) { return '<button type="button" class="help-chip' + (g === vgroup ? ' on' : '') + '" data-vgroup="' + E(g) + '" aria-pressed="' + (g === vgroup) + '">' + E(g) + '</button>'; }).join('') + '</div>' +
        '<div class="video-grid">' + (byGroup[vgroup] || []).map(function (v) {
          var yt = /^https:\/\/www\.youtube\.com\/watch\?v=([\w-]{6,20})$/.exec(v.url);
          return '<div class="video-card"><h3>' + E(v.title) + '</h3><p>' + E(v.about) + '</p><p class="video-links">' +
            (yt ? '<button type="button" class="btn small go" data-play="https://www.youtube-nocookie.com/embed/' + E(yt[1]) + '" data-title="' + E(v.title) + '">▶ Play here</button> ' : '') +
            '<a href="' + E(v.url) + '" target="_blank" rel="noopener">' + (yt ? 'Open on YouTube' : 'Open the page') + ' ↗</a> <small class="muted">' + E(v.from) + '</small></p><div class="video-slot"></div></div>';
        }).join('') + '</div><p class="small muted">These show VEX IQ robots. Your robot uses the same pieces.</p></section>';
    };

    main.innerHTML = '<div id="help-page"></div>';
    var root = document.getElementById('help-page');   // listeners go on this, so they leave with the page
    var draw = function (focus) {
      root.setAttribute('data-view', view);
      root.innerHTML = { home: home, guide: guide, parts: parts, rules: rules, videos: videos }[view]();
      if (ML.fixLinks) ML.fixLinks(root);
      if (!focus) return;
      var el = document.getElementById(focus) || root.querySelector(focus);
      if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
      if (focus === 'help-title') window.scrollTo(0, 0); else if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    };
    draw();

    root.addEventListener('change', function (ev) {
      var t = ev.target;
      if (t.id === 'guide-pick') { pick = t.value; stepAt = stepOf(); draw('#guide-pick'); }
      else if (t.hasAttribute && t.hasAttribute('data-tick')) {
        if (t.checked) ticks[t.getAttribute('data-tick')] = 1; else delete ticks[t.getAttribute('data-tick')];
        try { localStorage.setItem('ml:help-ticks', JSON.stringify(ticks)); } catch (e) { /* the tick still shows until the page is left */ }
      }
    });
    root.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('button') : null; if (!b) return;
      if (b.hasAttribute('data-view')) { view = b.getAttribute('data-view'); shelf = -1; draw('help-title'); }
      else if (b.hasAttribute('data-shelf')) { shelf = parseInt(b.getAttribute('data-shelf'), 10); draw('help-title'); }
      else if (b.hasAttribute('data-vgroup')) { vgroup = b.getAttribute('data-vgroup'); draw('[data-vgroup].on'); }
      else if (b.hasAttribute('data-step')) { stepAt = parseInt(b.getAttribute('data-step'), 10) || 0; keep('step:' + pick, stepAt); draw('step-title'); }
      else if (b.hasAttribute('data-base')) { base = b.getAttribute('data-base'); keep('base', base); draw('[data-base="' + base + '"]'); }
      else if (b.hasAttribute('data-copy')) copyStarter(b);
      else if (b.hasAttribute('data-play')) {
        var card = b.closest('.video-card'), slot = card.querySelector('.video-slot');
        if (slot.firstChild) { slot.innerHTML = ''; card.classList.remove('playing'); b.textContent = b.getAttribute('data-label') || '▶ Play here'; return; }
        card.classList.add('playing');
        var f = document.createElement('iframe');
        f.src = b.getAttribute('data-play'); f.title = b.getAttribute('data-title');
        f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
        slot.appendChild(f); videoOpenLink(slot, b.getAttribute('data-open')); b.textContent = '✖ Close the video';
      }
    });
  };

  // 🛠️ The robot's body: a VEX IQ robot with 3D-printed mounts for the micro:bit parts (server: robotBody_, course/rules.py
  // ROBOT_BODY; the mounts are in hardware/vexiq/). The big button opens the starter model in the teacher's VEX IQ CAD Studio.
  // 🛠️ Design your robot's body: a design mission with no code. Five steps, each with a box to tick. The ticks are
  // kept in this browser only (nothing is handed in): the student shows the design to the teacher in step 5.
  pages['robot-body'] = function () {
    var B = d.body, h = [], KEY = 'ml-body-steps', done = {};
    try { done = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { done = {}; }
    var step = function (n, title, inner, check) {
      return '<section class="card body-step' + (done[n] ? ' done' : '') + '" data-step="' + n + '"><div class="body-step-head"><span class="body-step-num">' + n + '</span><h2>' + title + '</h2></div>' +
        inner + '<label class="body-check"><input type="checkbox" data-step="' + n + '"' + (done[n] ? ' checked' : '') + '> <span>' + check + '</span></label></section>';
    };
    h.push('<div class="page-head"><div><h1>🛠️ Design your robot\'s body</h1><p class="muted">A design mission with no code. Plan where every part goes before you build.</p></div>' +
      '<a class="btn ghost" href="/">← Home</a></div>');
    h.push('<p class="body-progress" id="body-progress" aria-live="polite"></p>');
    h.push(step(1, 'Look at the starter robot',
      '<div class="body-hero"><img src="' + E(B.picture) + '" alt="The starter robot: a gray VEX IQ plate with orange mounts, two black wheels, a red board with a micro:bit lying flat behind it, and a sensor at the front.">' +
      '<div class="body-hero-text"><p>The body is built from VEX IQ. Every <b class="mount-word">orange</b> part is a 3D-printed mount that holds one micro:bit part.</p>' +
      (B.cad ? '<p><a class="btn go big" id="body-cad" href="' + E(B.cad) + '" target="_blank" rel="noopener">Open it in CAD Studio ↗</a></p>' +
        '<p class="muted small">It opens in a new tab. Drag to spin the robot.</p>' : '') +
      '<p><b>Find these six things on the model:</b></p><ol class="body-steps">' +
      '<li><b>The deck</b>: one VEX IQ plate. Every other part pins to it.</li>' +
      '<li><b>Two geared motors</b> under the front, with a wheel on each shaft.</li>' +
      '<li><b>Two standoffs</b> at the back. They are skids that keep the robot level.</li>' +
      '<li><b>The battery pack</b>, in its mount under the deck.</li>' +
      '<li><b>The motor driver board</b> on top. The micro:bit plugs into its end and lies flat.</li>' +
      '<li><b>The ultrasonic sensor</b>, looking out of the front.</li></ol></div></div>',
      'I found all six on the model.'));
    h.push(step(2, 'Choose your mounts',
      '<p>Each mount is a small plate with VEX IQ pin holes. One part clicks into each mount. Pick the mounts for the parts <b>your</b> robot uses.</p>' +
      '<div class="body-kits"><div class="panel-soft"><h3>🏎️ For a DC motor robot</h3><p>Two geared motor mounts, the motor driver board mount and the battery pack mount. This is the starter robot.</p></div>' +
      '<div class="panel-soft"><h3>🤖 For a servo robot</h3><p>Two servo mounts, the motor driver board mount and the battery pack mount. The servos plug straight into the board.</p></div></div>' +
      '<div class="mount-grid">' + B.mounts.map(function (m) {
        return '<div class="mount-card"><img src="' + E(m.picture) + '" alt=""><h3>' + E(m.name) + '</h3>' +
          '<p><b>Holds:</b> ' + E(m.holds) + '</p><p><b>Size:</b> ' + E(m.size) + ' VEX holes</p><p class="small">' + E(m.how) + '</p></div>';
      }).join('') + '</div>',
      'I know which mounts my robot needs.'));
    h.push(step(3, 'Make it yours',
      '<p>Now change the starter robot in CAD Studio, or start again with your own idea. The mounts are in the <b>micro:bit Robot</b> group of the parts list.</p>' +
      '<ul class="body-checks"><li>Click a part to move it, turn it or delete it.</li>' +
      '<li>Add a mount for each sensor your robot will use.</li>' +
      '<li>Try a different shape: longer, wider, or with the wheels at the back.</li></ul>',
      'I changed at least one thing.'));
    h.push(step(4, 'Check your design',
      '<p>Spin your model and answer each question. Fix the design if an answer is no.</p><ul class="body-checks">' +
      '<li>Does every part your robot needs have a place?</li>' +
      '<li>Do both wheels and the skids touch the ground?</li>' +
      '<li>Is there room behind the board for the micro:bit, and can the USB cable reach it?</li>' +
      '<li>Can you take the battery pack out to change the batteries?</li>' +
      '<li>Can the sensor see past the wheels and the wires?</li></ul>',
      'My design passes every check.'));
    h.push(step(5, 'Save it, show it, build it',
      '<p>In CAD Studio, press <b>Save</b>. It keeps your design as a file on your Chromebook. Show your design to your teacher before you build.</p>' +
      '<p><b>To pin a mount on:</b></p><ol class="body-steps">' +
      '<li>Lay the mount flat on a VEX plate or beam. Line up the holes.</li>' +
      '<li>Push VEX pins through from the VEX side. Use at least two pins for each mount.</li>' +
      '<li>Some holes are under the part. Pin the mount on first, then click the part in.</li></ol>',
      'My teacher has seen my design.'));
    main.innerHTML = h.join('');
    var total = 5, show = function () {
      var n = 0; for (var i = 1; i <= total; i++) if (done[i]) n++;
      document.getElementById('body-progress').innerHTML = (n === total ? '🎉 <b>All 5 steps done.</b> Time to build!' : '<b>' + n + ' of ' + total + '</b> steps done') + ' ' + meter(Math.round(100 * n / total));
    };
    main.querySelectorAll('.body-check input').forEach(function (box) {
      box.addEventListener('change', function () {
        var n = box.getAttribute('data-step');
        if (box.checked) done[n] = 1; else delete done[n];
        box.closest('.body-step').classList.toggle('done', box.checked);
        try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { /* the ticks just won't be remembered */ }
        show();
      });
    });
    show();
  };

  pages.help = function () {
    main.innerHTML = '<div class="card" style="padding:22px;max-width:820px;margin:0 auto"><h1>🧰 Using MakeCode</h1>' +
      '<ol class="help-steps"><li>Click the green <b>Open MakeCode</b> button in any lesson (or go to <a href="' + E(d.makecode) + '" target="_blank" rel="noopener">makecode.microbit.org</a>).</li>' +
      '<li>Click <b>New Project</b> and give it the lesson\'s name.</li>' + (d.editor === 'blocks' ? '<li>Stay in <b>Blocks</b>. Drag blocks out of the colored drawers in the middle.</li>' : '<li>At the top, switch from <b>Blocks</b> to <b>Python</b>.</li>') +
      '<li>Test your code on the <b>simulator</b> (the micro:bit picture on the left).</li>' +
      '<li>To put it on a real micro:bit: plug it in with the USB cable and click <b>Download</b>. The first time, MakeCode asks to ' +
      '<b>connect</b> (pair) your micro:bit: pick it from the list. After that, Download sends your code straight to it.</li>' +
      '<li>If it saves a .hex file instead, drag the file onto the <b>MICROBIT</b> drive in the Files app.</li>' +
      '<li>When you finish a lesson: <b>Share</b> → <b>Share Project</b> → <b>Copy</b>, then paste the link in <b>Ship it</b>.</li></ol>' +
      (d.editor === 'blocks' ? '<div class="panel-soft box-tip"><h3>Blocks snap together</h3><p>Drop a block until it clicks into place. A gray, see-through block isn\'t connected, so it won\'t run.</p></div></div>'
        : '<div class="panel-soft box-tip"><h3>Python cares about spaces</h3><p>Lines inside a loop or an <code>if</code> are pushed in (indented) the same amount. If something breaks, check the spaces first.</p></div></div>') +
      ((d.wires || []).length ? '<section class="card wires-help" id="wires"><h2>🔌 Which wire is which?</h2><p>Wires are named by what is on each end. Check both ends before you take one.</p>' +
        '<figure class="vz" data-visual="' + E(JSON.stringify({ type: 'wires', wires: d.wires })) + '"></figure></section>' : '');
  };

  pages.map = function () {
    main.className = 'container wide';
    var lv = d.level, h = ['<div class="page-head"><div><h1>Skill tree' + (d.map.course ? ' <small class="muted">' + E(d.map.course.name) + '</small>' : '') + '</h1>' +
      (d.map.courses ? '<p class="row">' + d.map.courses.map(function (co) { return '<a class="btn small' + (co.id === d.map.course.id ? '' : ' ghost') + '" href="/map/' + E(co.id) + '">' + E(co.name) + '</a>'; }).join(' ') + '</p>' : '') +
      '<p class="muted">Each lesson you finish builds a gadget and a robot part, and powers the paths after it.</p></div>'];
    if (!ML.teacher) h.push('<a class="level-chip card" href="/me"><span data-avatar="' + A(d.avatar) + '" data-size="52"></span><span><b>Level ' + lv.level + ' · ' +
      E(lv.title) + '</b><span class="xpbar"><i style="width:' + lv.pct + '%"></i></span><small class="muted">' + levelLine(lv) + '</small></span></a>');
    h.push('</div><div class="lab-hero" id="lab-hero"></div><div class="map-layout"><div class="map-scroll card"><div class="map" id="map" aria-label="Lesson map"></div></div><aside class="map-side">' +
      '<div class="card map-detail" id="map-detail" aria-live="polite"></div><div class="card map-legend"><h3>Legend</h3><ul>' +
      '<li><span class="dot complete"></span> Built (gold edge)</li><li><span class="dot progress"></span> In progress</li><li><span class="dot open"></span> Unlocked, ready to go</li>' +
      '<li><span class="dot locked"></span> Locked (grey outline)</li><li>📌 Assigned by your teacher</li><li>★ 3 stars: perfect quiz · an extension · shipped</li></ul></div></aside></div>');
    main.innerHTML = h.join('');
    window.MAP = d.map;
    window.ME = ML.teacher ? null : d.avatar;
    window.LESSON_URL = '/lessons/__ID__';
    if (window.__runMap) window.__runMap();
  };

  pages.profile = function () {
    var lv = d.level, h = [];
    h.push('<h1>My robot &amp; badges</h1><div class="profile-grid"><section class="card builder-card"><h2>Build your robot</h2><div class="avatar-builder"><div class="avatar-stage">' +
      '<div id="avatar-preview"></div><div id="card-preview" class="card-preview"></div><label class="field"><span>Robot name</span><input id="avatar-name" maxlength="20" placeholder="e.g. Sparky" value="' + E(d.avatar.name) + '"></label>' +
      '<button type="button" class="btn wide" id="avatar-save">Save my robot</button><button type="button" class="btn ghost wide small" id="avatar-random">🎲 Surprise me</button>' +
      '<p class="save-status small" id="avatar-status" role="status"></p>' + (ML.teacher ? '' : '<p class="pill-xp" id="spend">⚡ <b>' + (d.spendable || 0) + '</b> XP to spend</p>') + '</div><div class="avatar-parts"><div class="part-tabs" role="tablist">');
    Object.keys(d.parts).forEach(function (k, i) { h.push('<button type="button" role="tab" class="part-tab' + (i ? '' : ' active') + '" data-part="' + E(k) + '">' + E(d.parts[k]) + '</button>'); });
    h.push('</div><div class="part-options" id="part-options"></div><p class="muted small">🔒 Locked parts and calling cards unlock as you level up, earn badges and score in the arcade. 🛒 Some you can buy with XP to spend.</p></div></div></section>' +
      '<section class="card level-card"><h2>Level ' + lv.level + ': ' + E(lv.title) + '</h2><div class="xpbar big"><i style="width:' + lv.pct + '%"></i></div><p class="muted">' +
      lv.xp + ' XP' + (lv.max ? ' · max level!' : ' · ' + (lv.next - lv.xp) + ' XP to level ' + (lv.level + 1)) + '</p><ol class="level-ladder">');
    d.levels.forEach(function (l, i) {
      h.push('<li class="' + (lv.xp >= l[0] ? 'reached' : '') + (i + 1 === lv.level ? ' here' : '') + '"><b>' + (i + 1) + '</b> ' + E(l[1]) + ' <small>' + l[0] + ' XP</small></li>');
    });
    var x = d.xp_table;
    h.push('</ol><details><summary>How do I earn XP?</summary><table class="xp-table">' +
      [['Mission accepted', x.mission], ['Every build step (all its tests checked)', x.step],
       ['Quiz passed', x.quiz + ' (+' + x.quiz_perfect + ' perfect, +' + x.quiz_first_try + ' perfect first try)'],
       ['Every extension you add', x.extension], ['Project shipped', x.ship], ['Whole lesson complete', x.complete], ['Every badge', x.badge]]
        .map(function (r) { return '<tr><td>' + r[0] + '</td><td>+' + r[1] + '</td></tr>'; }).join('') + '</table></details></section></div>');
    var earned = d.badges.filter(function (b) { return b.earned; }).length;
    h.push('<section class="card"><h2>Badges <small class="muted">' + earned + ' / ' + d.badges.length + '</small></h2><div class="badge-grid">');
    d.badges.forEach(function (b) {
      h.push('<div class="badge-tile' + (b.earned ? '' : ' locked') + '" title="' + E(b.desc) + '"><span class="badge-icon">' + (b.earned ? E(b.icon) : '🔒') + '</span><b>' +
        E(b.name) + '</b><small>' + E(b.desc) + '</small>' + (b.earned ? '<small class="earned">Earned ' + shortDate(b.earned_at) + '</small>' : '') + '</div>');
    });
    h.push('</div></section><section class="card"><h2>Recent XP</h2><ul class="xp-history">');
    if (d.history.length) d.history.slice(0, 15).forEach(function (e) { h.push('<li><b>+' + e.amount + '</b> ' + E(e.reason) + ' <small class="muted">' + shortDate(e.at) + '</small></li>'); });
    else h.push('<li class="muted">No XP yet. Start a lesson on the <a href="/map">skill tree</a>!</li>');
    h.push('</ul></section>');
    main.innerHTML = h.join('');
    window.AVATAR = d.avatar;
    window.CATALOG = d.catalog;
    if (window.__runProfile) window.__runProfile();
  };

  // ---------------------------------------------------------------- Robot Rush: the arcade, its leaderboard and the power-up shop
  var mmss = function (sec) { sec = Math.max(0, Math.floor(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
  pages.arcade = function () {
    var h = [], st = d.state || {}, openUntil = st.open ? Date.now() + st.seconds_left * 1000 : null;
    var games = d.games || [{ id: 'rush', icon: '🏃', name: 'Robot Rush', desc: '', unlocked: true }], game = 'rush';
    try { game = localStorage.getItem('ml-game') || 'rush'; } catch (e) { /* default */ }
    var G = function () { return games.filter(function (x) { return x.id === game; })[0] || games[0]; };
    if (!G().unlocked && !d.practice) game = games[0].id;
    game = G().id;
    h.push('<div class="page-head"><div><h1>🎮 Arcade</h1><p class="muted">' + d.race_seconds + '-second races with your own robot. Pick a game:</p>' +
      '<div class="game-tabs" id="game-tabs">' + games.map(function (x) {
        return '<button type="button" class="game-tab' + (x.unlocked ? '' : ' is-locked') + '" data-game="' + E(x.id) + '"><span class="game-tab-icon">' + x.icon + '</span><span><b>' + E(x.name) + '</b>' +
          '<small>' + (x.unlocked ? (x.best ? 'Your best: ' + x.best : E(x.desc)) : '🔒 ' + E(x.how)) + '</small></span></button>';
      }).join('') + '</div></div>' +
      (d.practice ? '<span class="pill-xp">Teacher preview: scores aren\'t saved</span>' : '<span class="pill-xp" id="spend">⚡ <b>' + d.spendable + '</b> XP to spend</span>') + '</div>');
    h.push('<div class="arcade-grid"><div><section class="card arcade-play" id="play-card"><div id="play-gate"></div>' +
      '<div class="game-wrap" id="game-wrap" hidden><canvas id="rush" aria-label="Arcade race"></canvas>' +
      '<div class="game-pad" id="game-pad"></div></div><div id="result"></div></section>' +
      '<section class="card"><h2>🛒 Power-up shop</h2><p class="muted small">Spend XP on upgrades for your robot. Your level never goes down: it counts all the XP you ever earned.</p>' +
      '<div class="power-grid" id="power-grid"></div><p class="small">🎨 Costumes, jerseys, hats, beards and more robot looks to buy in <a href="/me">My robot</a>.</p><p class="bad small" id="shop-msg" role="status"></p></section></div>' +
      '<section class="card board-card"><h2>🏆 <span id="board-game"></span> leaderboard</h2><div class="board-tabs"><button type="button" class="here" data-b="today">Today</button>' +
      '<button type="button" data-b="all">All time</button></div><ol class="board" id="board"></ol>' +
      '<p class="muted small" id="board-best"></p><p class="small">🎁 Big scores win robot parts you can\'t buy. See them in <a href="/me">My robot</a>.</p></section></div>');
    main.innerHTML = h.join('');
    var $ = function (id) { return document.getElementById(id); }, which = 'today', boards = d.boards || {}, board = boards[game] || d.board || { today: [], all: [] };
    function pickGame(id) {
      if (racing) return;
      var x = games.filter(function (y) { return y.id === id; })[0];
      if (!x) return;
      game = id;
      try { localStorage.setItem('ml-game', id); } catch (e) { /* fine */ }
      board = boards[game] || { today: [], all: [] };
      document.querySelectorAll('.game-tab').forEach(function (b) { b.classList.toggle('here', b.dataset.game === game); });
      $('board-game').textContent = x.name;
      $('board-best').innerHTML = x.best ? 'Your best ever: <b>' + x.best + '</b>' : '';
      $('result').textContent = '';
      drawBoard(); drawGate();
    }
    document.querySelectorAll('.game-tab').forEach(function (b) { b.addEventListener('click', function () { pickGame(b.dataset.game); }); });

    function drawBoard() {
      var rows = board[which] || [], ol = $('board');
      ol.textContent = '';
      if (!rows.length) { ol.innerHTML = '<li class="muted">No races yet' + (which === 'today' ? ' today' : '') + '. Be the first!</li>'; return; }
      rows.forEach(function (r, i) {
        var li = document.createElement('li');
        li.className = r.me ? 'me' : '';
        li.innerHTML = '<span class="rank">' + (['🥇', '🥈', '🥉'][i] || (i + 1)) + '</span><span data-avatar="' + A(r.avatar || {}) + '" data-size="40"></span><b></b><span class="score">' + r.score + '</span>';
        li.querySelector('b').textContent = r.name + (r.me ? ' (you)' : '');
        li.querySelector('b').setAttribute('translate', 'no');
        if (RobotAvatar.card(r.avatar)) { li.classList.add('has-card'); li.querySelector('b').insertAdjacentHTML('afterend', RobotAvatar.card(r.avatar, 'tiny')); }
        ol.appendChild(li);
      });
      RobotAvatar.renderAll(ol);
    }
    document.querySelectorAll('.board-tabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        which = b.dataset.b;
        document.querySelectorAll('.board-tabs button').forEach(function (x) { x.classList.toggle('here', x === b); });
        drawBoard();
      });
    });

    function drawShop() {
      var box = $('power-grid');
      box.innerHTML = (d.shop || []).map(function (u) {
        var pips = '';
        for (var i = 0; i < u.max; i++) pips += '<i class="' + (i < u.level ? 'on' : '') + '"></i>';
        var btn = u.next_cost == null ? '<span class="maxed">MAX</span>' :
          '<button type="button" class="btn small' + (d.spendable >= u.next_cost && !d.practice ? ' go' : ' locked') + '" data-buy="' + E(u.id) + '">' + (u.level ? 'Upgrade' : 'Buy') + ' · ' + u.next_cost + ' XP</button>';
        return '<div class="power"><span class="power-icon">' + u.icon + '</span><div><b>' + E(u.name) + '</b><span class="pips">' + pips + '</span><small>' + E(u.desc) + '</small></div>' + btn + '</div>';
      }).join('');
      box.querySelectorAll('[data-buy]').forEach(function (b) {
        b.addEventListener('click', function () {
          var u = d.shop.filter(function (x) { return x.id === b.dataset.buy; })[0];
          if (d.spendable < u.next_cost || d.practice) {
            $('shop-msg').textContent = d.practice ? 'Students buy power-ups with XP they earn.' : 'You need ' + (u.next_cost - d.spendable) + ' more XP to spend. Finish more steps to earn it!';
            if (window.Celebrate) window.Celebrate.nope(b, $('shop-msg'));
            return;
          }
          if (!confirm('Buy ' + u.name + ' level ' + (u.level + 1) + ' for ' + u.next_cost + ' XP?')) return;
          b.disabled = true;
          ML.api('/api/shop/buy', { item: 'power:' + u.id }).then(function (r) {
            $('shop-msg').textContent = r.ok ? '' : (r.error || 'Could not buy that.');
            if (window.Celebrate) { if (r.ok) window.Celebrate.buy(b); else window.Celebrate.nope(b, $('shop-msg')); }
            if (r.ok) { d.shop = r.shop; d.spendable = r.spendable; d.powerups = r.powerups; d.race_seconds = r.race_seconds; $('spend').innerHTML = '⚡ <b>' + r.spendable + '</b> XP to spend'; }
            drawShop();
          });
        });
      });
    }

    var tick = null, bank = st.bank || 0;
    function drawGate() {
      var gate = $('play-gate'), left = openUntil ? Math.max(0, Math.round((openUntil - Date.now()) / 1000)) : 0;
      if (!G().unlocked && !d.practice) {
        gate.innerHTML = '<div class="gate"><span class="gate-lock">🔒</span><div><b>' + E(G().name) + ' is locked.</b><span>' + E(G().how) + ' to unlock it. ' + E(G().desc) + '</span></div></div>';
      } else if (d.practice || (left > 0 && bank > 0)) {
        gate.innerHTML = '<div class="gate open"><div><b>' + (d.practice ? 'Practice race: ' + E(G().name) : G().icon + ' ' + E(G().name) + ' is open!') + '</b>' +
          (d.practice ? '' : '<span>You have <b id="gate-bank">' + mmss(bank) + '</b> of play time. Each race uses ' + d.race_seconds + ' seconds.</span>') + '</div>' +
          '<button type="button" class="btn go big" id="start">▶ Start race</button></div>';
        $('start').addEventListener('click', start);
      } else if (left > 0) {
        gate.innerHTML = '<div class="gate"><span class="gate-lock">⏳</span><div><b>The arcade is open, but you\'re out of play time.</b>' +
          '<span>Finish a lesson to earn ' + d.minutes + ' minutes of play time. Spend XP on power-ups while you work!</span></div></div>';
      } else {
        gate.innerHTML = '<div class="gate"><span class="gate-lock">🔒</span><div><b>The arcade is closed.</b>' +
          '<span>Your teacher opens it in class. Finish a lesson to earn ' + d.minutes + ' minutes of play time' +
          (bank ? ': you have <b>' + mmss(bank) + '</b> saved.' : '.') + '</span></div></div>';
      }
    }
    function countdown() {
      clearInterval(tick);
      tick = setInterval(function () {
        if (openUntil && openUntil <= Date.now()) { clearInterval(tick); openUntil = null; if (!racing) drawGate(); }
      }, 1000);
    }
    var racing = false;
    function start() {
      var btn = $('start');
      btn.disabled = true;
      ML.api('/api/arcade/start', { game: game }).then(function (r) {
        if (!r.ok) { $('play-gate').innerHTML = '<p class="bad"></p>'; $('play-gate').firstChild.textContent = r.error; return; }
        racing = true;
        bank = r.bank || 0;
        $('play-gate').hidden = true; $('result').textContent = ''; $('game-wrap').hidden = false;
        $('game-wrap').scrollIntoView({ block: 'center', behavior: 'smooth' });
        var pad = $('game-pad'), circuit = game === 'circuit';
        pad.innerHTML = circuit
          ? '<button type="button" class="btn" id="pad-left">◀ Left</button><button type="button" class="btn go" id="pad-boost">🔋 Boost</button><button type="button" class="btn" id="pad-right">Right ▶</button>'
          : '<button type="button" class="btn" id="pad-up">▲ Up</button><button type="button" class="btn go" id="pad-dash">🚀 Dash</button><button type="button" class="btn" id="pad-down">▼ Down</button>';
        var hold = function (id, fn) {
          var b = $(id);
          b.addEventListener('pointerdown', function (e) { e.preventDefault(); fn(true); });
          ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, function () { fn(false); }); });
        };
        var run = circuit
          ? CircuitDriver.play($('rush'), { avatar: d.avatar, seconds: r.seconds, powerups: r.powerups, controls: function (c) { hold('pad-left', c.left); hold('pad-right', c.right); $('pad-boost').onclick = c.boost; } })
          : RobotRush.play($('rush'), { avatar: d.avatar, seconds: r.seconds, powerups: r.powerups, controls: function (c) { $('pad-up').onclick = c.up; $('pad-down').onclick = c.down; $('pad-dash').onclick = c.dash; } });
        run.then(function (res) {
          racing = false;
          var line = circuit ? '🏁 ' + res.laps + ' lap' + (res.laps === 1 ? '' : 's') + ' · 💡 ' + res.leds + ' LEDs · ' + res.electrons + ' electrons'
            : res.meters + ' m · 🔩 ' + res.bolts + ' bolts';
          $('result').innerHTML = '<div class="result-card"><b>Finished!</b><span class="big-score">' + res.score + '</span><span class="muted small">' +
            line + (res.smashed ? ' · 💥 ' + res.smashed + ' smashed' : '') + '</span><p id="res-note" class="small">Saving…</p><p id="res-won" class="won-parts" hidden></p></div>';
          return ML.api('/api/arcade/finish', { run_id: r.run_id, score: res.score }).then(function (f) {
            var note = $('res-note');
            if (!f.ok) { note.className = 'bad small'; note.textContent = f.error; }
            else if (f.practice) note.textContent = 'Practice race: scores are not saved for the teacher.';
            else {
              note.textContent = f.new_best ? '🎉 New personal best!' : f.new_day_best ? '⭐ Your best today!' : 'Your best: ' + f.best;
              board = boards[game] = f.board || board; drawBoard();
              G().best = f.best; $('board-best').innerHTML = 'Your best ever: <b>' + f.best + '</b>';
              var tab = document.querySelector('.game-tab[data-game="' + game + '"] small'); if (tab) tab.textContent = 'Your best: ' + f.best;
              if ((f.unlocked || []).length) {
                $('res-won').hidden = false;
                $('res-won').innerHTML = '🎁 <b>You won ' + f.unlocked.map(E).join(', ') + '!</b> Put ' + (f.unlocked.length > 1 ? 'them' : 'it') + ' on in <a href="/me">My robot</a>.';
                if (window.Celebrate && window.Celebrate.confetti) window.Celebrate.confetti();
              }
              if (f.state) { openUntil = f.state.open ? Date.now() + f.state.seconds_left * 1000 : null; bank = f.state.bank || 0; }
            }
            $('play-gate').hidden = false;
            drawGate();
            var s = $('start');
            if (s) s.textContent = '▶ Race again';
          });
        });
      }).catch(function () { btn.disabled = false; });
    }
    drawShop();
    pickGame(game);
    if (openUntil) countdown();
  };

  // ---------------------------------------------------------------- teacher pages
  pages['teacher-home'] = function () {
    // Today's backup is built a few students at a time, in the background, so this page never waits for it.
    var backupTimer = null, backupTick = function () {
      if (document.hidden) { backupTimer = setTimeout(backupTick, 5000); return; }
      ML.background('backupTick').then(function (r) { if (r && !r.done && backupTimer !== 'stop') backupTimer = setTimeout(backupTick, 1500); });
    };
    backupTimer = setTimeout(backupTick, 2500);
    ML.onLeave(function () { clearTimeout(backupTimer); backupTimer = 'stop'; });
    var waiting = d.classes.reduce(function (t, c) { return t + (c.waiting || 0); }, 0);
    var h = ['<h1>My classes</h1>'];
    if (waiting) h.push('<a class="banner review-banner" href="/teacher/review"><div class="banner-icon">📨</div><div class="grow"><small>Waiting for you</small><h2>' + waiting + ' shipped project' + (waiting > 1 ? 's' : '') + ' to review</h2>' +
      '<p>Students finish a lesson when you approve it.</p></div><span class="btn">Review ▶</span></a>');
    h.push('<div class="class-cards">');
    var bar = {};
    (ML.classes || []).forEach(function (x) { bar[x.id] = x; });
    d.classes.forEach(function (c) {
      // the card opens the gradebook; the row under it goes straight to the class's other pages
      h.push('<div class="class-tile"><a class="card class-card" href="/teacher/classes/' + E(c.id) + '"><span class="grade-tag ' + E(c.grade) + '">' + E(c.grade_name) + '</span><h2>' + E(c.name) + '</h2><div class="join-code small">Code <b>' + E(c.code) +
        '</b></div><p class="muted">' + c.students + ' students · ' + c.assignments + ' assignments' + (c.classroom ? '<br>🔗 Google Classroom' : '') + '</p></a>' +
        '<div class="class-quick"><a class="' + (c.waiting ? 'hot' : '') + '" href="/teacher/review/' + E(c.id) + '">📨 Review' + (c.waiting ? ' <b>' + c.waiting + '</b>' : '') + '</a>' +
        '<a href="/teacher/classes/' + E(c.id) + '/screen">📺 Display</a>' +
        ((bar[c.id] || {}).check ? '<a href="/teacher/classes/' + E(c.id) + '/check">📊 Unit check</a>' : '') +
        '<a href="/student-view/' + E(c.id) + '">👀 Student view</a></div></div>');
    });
    var linked = d.classes.filter(function (c) { return c.classroom; }).length;
    h.push('<div class="card class-card new"><h2>+ New class</h2><input id="new-class" placeholder="e.g. Period 3 Makers" maxlength="80"><select id="new-grade"><option value="">Pick a grade…</option>' + (d.grades || []).map(function (g) { return '<option value="' + E(g.id) + '">' + E(g.name) + '</option>'; }).join('') + '</select><button class="btn" id="new-go" type="button">Create</button></div>' +
      '<div class="card class-card new"><h2>🔗 Google Classroom</h2><p class="muted small">Bring in your Classroom classes and their students. No join codes needed.</p>' +
      '<a class="btn" href="/teacher/google-import">Import classes</a>' + (linked ? ' <button class="btn ghost small" id="gc-sync-all" type="button">Update all rosters</button>' : '') + '</div></div>' +
      '<details class="card home-fold" id="home-settings"><summary><b>⚙️ Settings and data</b> <small class="muted">Tab icon · backups · getting started</small></summary>' +
      '<section class="card tab-icon-card"><h2>Tab icon</h2><p class="muted small">The little picture in the browser tab, for you and your students.</p>' +
      '<div class="tab-icon-row"><img id="tab-icon-now" alt="" width="32" height="32"><select id="tab-icon-pick"></select>' +
      '<input id="tab-icon-url" placeholder="…or paste a picture address (https://…png)" hidden style="flex:1;min-width:240px">' +
      '<button class="btn small" id="tab-icon-go" type="button">Save</button></div>' +
      '<p class="muted small">After saving, reload the page to see it in the tab.</p>' +
      (d.logo_refused ? '<p class="small bad">Google wouldn\'t accept the logo from your Drive, so the tab shows 🤖. Pick one of the emoji instead.</p>' : '') +
      '</section>' +
      '<section class="card data-card" id="data-card"><h2>🗄️ Your data</h2><p class="muted small">Loading…</p></section>' +
      '<section class="card tip"><h2>Getting started</h2><ol><li><b>Import classes</b> from Google Classroom, or create a class. Each class also gets a 6-letter <b>join code</b>.</li>' +
      '<li>Share this page\'s web address with students. Students on an imported roster are already in. Anyone else types the code and their name once. No passwords.</li>' +
      '<li>Assign lessons with due dates. The gradebook shows who\'s done what.</li><li>Open any lesson to see the <b>teacher answer key</b>. Add videos on the <a href="/teacher/videos">Videos</a> page.</li></ol></section></details>');
    main.innerHTML = h.join('');
    // Your data: where Maker Lab keeps everything, backups, and other "Maker Lab data" folders (owner only)
    var drawData = function (info) {
      var box = document.getElementById('data-card'), h2 = [];
      h2.push('<h2>🗄️ Your data</h2>');
      h2.push(info.folder.url ? '<p>Maker Lab keeps everything in <a href="' + E(info.folder.url) + '" target="_blank" rel="noopener">' + E(info.folder.name) +
        '</a> in your Google Drive: <b>' + info.students + '</b> students, <b>' + info.classes + '</b> classes.</p>'
        : info.folder.missing ? '<p class="bad">Maker Lab can\'t open its data folder right now. Your data is not lost: nothing new was made. Try again in a minute.</p>'
        : '<p class="muted">No data yet.</p>');
      h2.push('<p class="small">' + (info.today ? (info.today.done ? '✅ Today\'s backup is done.' : '⏳ Today\'s backup: ' + info.today.students + ' students so far.') : 'Today\'s backup hasn\'t started yet.') +
        ' <button class="btn small ghost" id="backup-go" type="button">Back up now</button></p>');
      if (info.backups.length) h2.push('<p class="small">Backups: ' + info.backups.map(function (b) {
        return b.url ? '<a href="' + E(b.url) + '" target="_blank" rel="noopener">' + E(b.day) + '</a> (' + b.students + ')' : E(b.day);
      }).join(' · ') + '</p>');
      if (info.others.length) h2.push('<p class="small bad">⚠️ Your Drive has ' + info.others.length + ' other "Maker Lab data" folder(s): ' +
        info.others.map(function (o) { return '<a href="' + E(o.url) + '" target="_blank" rel="noopener">open</a>'; }).join(', ') +
        '. Maker Lab only uses the one above. Don\'t delete anything; ask Claude if you\'re not sure which is right.</p>');
      box.innerHTML = h2.join('');
      document.getElementById('backup-go').addEventListener('click', function () {
        var b = this; b.disabled = true; b.textContent = 'Backing up…';
        ML.run('backupNow').then(drawData).catch(function (e) { b.disabled = false; b.textContent = 'Back up now'; flash(e.message, 'error'); });
      });
    };
    // Your data asks Drive for folders and backups (slow), so it loads only when the section is opened. It stays open once opened.
    var fold = document.getElementById('home-settings'), asked = false, askData = function () {
      if (asked) return;
      asked = true;
      ML.run('dataInfo').then(drawData).catch(function () { asked = false; document.getElementById('data-card').querySelector('p').textContent = 'Couldn\'t load right now.'; });
    };
    try { if (localStorage.getItem('ml:home-settings') === '1' || !d.classes.length) fold.open = true; } catch (e) { /* storage is off: it starts closed */ }
    if (fold.open) askData();
    fold.addEventListener('toggle', function () {
      try { localStorage.setItem('ml:home-settings', fold.open ? '1' : '0'); } catch (e) { /* fine */ }
      if (fold.open) askData();
    });
    document.getElementById('new-go').addEventListener('click', function () {
      act(this, 'createClass', [document.getElementById('new-class').value, document.getElementById('new-grade').value], function (c) { ML.go('/teacher/classes/' + c.id); });
    });
    var pick = document.getElementById('tab-icon-pick'), url = document.getElementById('tab-icon-url');
    document.getElementById('tab-icon-now').src = d.tab_icon_url;
    (d.tab_icons || []).forEach(function (t) { var o = pick.appendChild(document.createElement('option')); o.value = t.id; o.textContent = t.label; });
    pick.appendChild(document.createElement('option')).value = 'custom';
    pick.lastChild.textContent = 'My own picture…';
    var custom = /^https:/.test(d.tab_icon);
    pick.value = custom ? 'custom' : d.tab_icon;
    url.hidden = !custom;
    if (custom) url.value = d.tab_icon;
    pick.addEventListener('change', function () { url.hidden = pick.value !== 'custom'; });
    document.getElementById('tab-icon-go').addEventListener('click', function () {
      var btn = this;
      act(btn, 'setTabIcon', [pick.value === 'custom' ? url.value : pick.value], function (r) {
        btn.disabled = false;
        document.getElementById('tab-icon-now').src = r.url;
        flash('Saved. Reload the page to see the new tab icon.', 'success');
      });
    });
    var all = document.getElementById('gc-sync-all');
    if (all) all.addEventListener('click', function () {
      act(this, 'syncAllClassroom', [], function (r) { alert(syncReport(r.classes)); ML.reload(); });
    });
  };

  var syncReport = function (list) {
    return list.map(function (c) {
      if (c.error) return c.name + ': ' + c.error;
      return c.name + ': ' + c.students + ' students' + (c.added ? ', ' + c.added + ' new' : '') + (c.left ? ', ' + c.left + ' left' : '') +
        (c.missing ? '. ' + c.missing + ' had no email shared by Classroom (they can still join with the code)' : '');
    }).join('\n') || 'Nothing to update.';
  };

  pages['gc-import'] = function () {
    var h = ['<a class="muted small" href="/">← My classes</a><h1>Import from Google Classroom</h1>'];
    if (d.problem) {
      h.push('<section class="card"><p class="bad">' + E(d.problem) + '</p><p class="muted small">After fixing it, deploy a new version and reload this page.</p></section>');
      main.innerHTML = h.join('');
      return;
    }
    if (!d.courses.length) {
      h.push('<section class="card"><p>No active Google Classroom classes where you are a teacher.</p></section>');
      main.innerHTML = h.join('');
      return;
    }
    h.push('<section class="card"><p class="muted">Pick what each Classroom class becomes in Maker Lab. Students on the roster are in the class ' +
      'the first time they open Maker Lab, with the name from Classroom. Nothing is changed in Google Classroom.</p>' +
      '<div class="table-scroll"><table class="gradebook"><thead><tr><th>Google Classroom class</th><th>In Maker Lab</th><th>Grade</th></tr></thead><tbody>');
    var guessGrade = function (text) { var m = /\b(6|7)(?:th)?\b|\b(six|seven)/i.exec(text || ''); return !m ? '' : (m[1] || m[2].toLowerCase()) === '6' || /six/i.test(m[2] || '') ? 'g6' : 'g7'; };
    d.courses.forEach(function (c) {
      var opts = '<option value="">Skip</option><option value="new"' + (c.linked ? '' : '') + '>New Maker Lab class</option>';
      d.classes.forEach(function (k) { opts += '<option value="' + E(k.id) + '"' + (c.linked === k.id ? ' selected' : '') + '>Link to: ' + E(k.name) + '</option>'; });
      h.push('<tr><th class="who"><span><b>' + E(c.name) + '</b>' + (c.section ? '<small>' + E(c.section) + '</small>' : '') + '</span></th>' +
        '<td><select class="gc-pick" data-id="' + E(c.id) + '">' + opts + '</select>' + (c.linked ? ' <small class="muted">already linked</small>' : '') + '</td>' +
        '<td><select class="gc-grade" data-id="' + E(c.id) + '"><option value="">Pick a grade…</option>' + (d.grades || []).map(function (g) {
          var pre = c.linked ? (d.classes.filter(function (k) { return k.id === c.linked; })[0] || {}).grade : guessGrade(c.name + ' ' + c.section);
          return '<option value="' + E(g.id) + '"' + (g.id === pre ? ' selected' : '') + '>' + E(g.name) + '</option>';
        }).join('') + '</select></td></tr>');
    });
    h.push('</tbody></table></div><button class="btn" id="gc-go" type="button">Import</button></section>');
    main.innerHTML = h.join('');
    document.getElementById('gc-go').addEventListener('click', function () {
      var choices = Array.prototype.map.call(document.querySelectorAll('.gc-pick'), function (x) {
        return { course_id: x.dataset.id, target: x.value, grade: document.querySelector('.gc-grade[data-id="' + x.dataset.id + '"]').value };
      }).filter(function (c) { return c.target; });
      if (!choices.length) { flash('Pick at least one class to import.', 'error'); return; }
      if (choices.some(function (c) { return !c.grade; })) { flash('Pick 6th or 7th grade for every class you import.', 'error'); return; }
      act(this, 'importClassroom', [choices], function (r) { alert(syncReport(r.classes)); ML.go('/'); });
    });
  };

  pages.classroom = function () {
    main.className = 'container wide';
    var c = d.cls, h = [];
    h.push(classBar(c.id, 'grades') + '<div class="page-head"><div><h1>' + E(c.name) + '</h1></div>' +
      '<div class="join-code">Join code <b>' + E(c.code) + '</b><small>' + E(d.url) + '</small></div></div>' +
      '<p class="jump-bar">Jump to: <button type="button" class="linklike" data-jump="sec-grades">Gradebook</button> · ' +
      '<button type="button" class="linklike" data-jump="arcade-card">Robot Rush arcade</button> · ' +
      '<button type="button" class="linklike" data-jump="sec-assign">Assign lessons</button> · ' +
      '<button type="button" class="linklike" data-jump="sec-roster">Roster (' + d.students.length + ')</button></p>' +
      '<p class="grade-pick">Course: <select id="grade-pick">' + (d.grades || []).map(function (g) { return '<option value="' + E(g.id) + '"' + (g.id === d.grade ? ' selected' : '') + '>' + E(g.name) + '</option>'; }).join('') +
      '</select> <small class="muted">Students in this class see only this course\'s lessons.</small></p>' +
      (d.robot_course ? '<p class="robot-open"><label class="check"><input type="checkbox" id="robot-open"' + (c.robot_open ? ' checked' : '') + '> <b>🤖 Start the robot build now.</b> ' +
        'Students choose robot abilities straight away, without finishing lessons 1-4 first.</label> <small class="muted" id="robot-open-msg" role="status">' +
        (c.robot_open ? 'On: every ability is open for this class.' : 'Off: lessons 1-4 come first.') + '</small>' +
        (d.robot_body ? ' <a class="small" href="/robot-body">🛠️ The robot\'s body: starter model and mounts →</a>' : '') + '</p>' : ''));
    if ((d.simple_lessons || []).length) h.push('<div class="simple-pick"><b>📱 No-scroll lessons.</b> <small class="muted">One small step on each screen. Saved work counts in both versions.</small> ' +
      '<button type="button" class="btn small ghost" data-simple-all="1">Turn on for every lesson</button> <button type="button" class="btn small ghost" data-simple-all="">Turn all off</button><small class="muted" id="simple-msg" role="status"></small>' +
      d.simple_lessons.map(function (l) {
        return '<p><label class="check"><input type="checkbox" data-simple="' + E(l.id) + '"' + (l.on ? ' checked' : '') + '> Use it for <b>' + E(l.title) + '</b> in this class</label> ' +
          '<a class="small" href="/lessons/' + E(l.id) + '/simple">Try it yourself →</a> <small class="muted" role="status"></small></p>';
      }).join('') + '</div>');
    if (d.unit_check && ((c.diag || {}).pre || (c.diag || {}).post)) h.push('<p class="unit-check-link"><a class="btn small" href="/teacher/classes/' + E(c.id) + '/check">📊 Unit check</a> ' +
      '<small class="muted"><b>Open for students now: ' + [(c.diag || {}).pre ? 'before' : '', (c.diag || {}).post ? 'after' : ''].filter(Boolean).join(' and ') + '.</b></small></p>');
    if (c.classroom) {
      h.push('<section class="card tip gc-link"><b>🔗 Linked to Google Classroom:</b> ' + E(c.classroom.name) + (c.classroom.section ? ' (' + E(c.classroom.section) + ')' : '') +
        ' <small class="muted">roster updated ' + E(shortDate(c.classroom.synced_at)) + '</small> ' +
        '<button class="btn small" id="gc-sync" type="button">Update roster</button> <button class="linklike small" id="gc-unlink" type="button">unlink</button>' +
        (c.classroom.missing ? '<p class="small bad">' + c.classroom.missing + ' student(s) had no email shared by Classroom. They can join with the code above.</p>' : '') +
        '<p class="muted small">Students on the roster just open the web address above, signed in to their school account. No code needed.</p></section>');
    }
    h.push('<section class="card" id="sec-grades"><h2>Gradebook</h2>');
    if (!d.students.length) h.push('<p class="muted">No students yet. Share the web address above and the code <b>' + E(c.code) + '</b>.</p>');
    else if (!d.cols.length) h.push('<p class="muted">No assignments yet — assign lessons below.</p>');
    else {
      var hasRobot = d.students.some(function (s) { return s.robot; });
      h.push('<div class="table-scroll"><table class="gradebook"><thead><tr><th>Student</th>' + (hasRobot ? '<th title="Robot abilities each student has earned">🤖 Robot</th>' : ''));
      d.cols.forEach(function (a) { h.push('<th title="' + E(a.title) + '">' + E(a.number) + '. ' + E(a.title) + '<small data-due-of="' + E(a.id) + '">' + (a.due ? 'due ' + E(due(a.due)) : '') + '</small></th>'); });
      h.push('</tr></thead><tbody>');
      var names = {};
      d.students.forEach(function (s) { names[s.email] = s.name; });
      d.students.forEach(function (s) {
        var link = '/teacher/classes/' + E(c.id) + '/students/' + encodeURIComponent(s.email);
        h.push('<tr' + (s.not_yet ? ' class="muted"' : '') + '><th class="who"><span data-avatar="' + A(s.avatar || {}) + '" data-size="34"></span><span><a href="' + link + '">' + E(s.name) + '</a><small>' +
          (s.not_yet ? 'hasn\'t opened Maker Lab yet' : 'Lv ' + s.level + ' · ' + (s.xp || 0) + ' XP') + '</small></span></th>');
        if (hasRobot) h.push('<td class="robot-cell">' + ((s.robot || []).map(function (a) { return '<span title="' + E(a.name) + '">' + E(a.icon) + '</span>'; }).join(' ') || '<small class="muted">none yet</small>') + '</td>');
        d.cols.forEach(function (a) {
          var cell = d.grid[s.email + '|' + a.id];
          h.push('<td class="cell ' + cell.status + (cell.late ? ' late' : '') + '"><a href="' + link + '#' + E(a.lesson_id) + '">' + meter(cell.pct) + '<span class="cell-detail">' + cell.pct + '%' +
            (cell.status !== 'not-started' ? ' · ' + E(stageLabel(cell)) : '') + (cell.quiz_total ? ' · Q ' + cell.quiz_best + '/' + cell.quiz_total : '') +
            (cell.late ? ' <b class="bad">late</b>' : '') + (cell.partner ? ' · 👥 ' + E([cell.partner, cell.partner2].filter(Boolean).map(function (e) { return names[e] || 'partner'; }).join(' and ')) : '') + '</span></a>' +
            (cell.review === 'submitted' ? '<a class="cell-link review-now" href="' + reviewUrl(a.lesson_id, s.email, c.id) + '">📨 Review it</a>'
              : cell.share ? '<a class="cell-link" href="' + reviewUrl(a.lesson_id, s.email, c.id) + '" title="Their MakeCode project and your review">🔗 project</a>' : '') + '</td>');
        });
        h.push('</tr>');
      });
      h.push('</tbody></table></div><p class="muted small">Stage = where they are (Mission, Build step, Quiz, Ship it) · Q = best quiz score · 📨 = shipped, waiting for your review · 🔧 = you sent it back · ✓ done = you approved it · 🔗 = their MakeCode project and your review. ' +
        'The gradebook catches up with new work within about a minute.</p>');
    }
    h.push('</section><section class="card arcade-teacher" id="arcade-card"></section>');
    h.push('<section class="card" id="sec-assign"><h2>Assign lessons</h2><div class="assign-plan"><div class="assign-list"><div class="assign-picker">');
    h.push('<fieldset><legend>The course</legend>');
    d.course.forEach(function (l) {
      if (l.soon) { h.push('<label class="check muted"><input type="checkbox" disabled> ' + E(l.number) + '. ' + E(l.title) + ' <small>(coming soon)</small></label>'); return; }
      var on = d.assigned.indexOf(l.id) >= 0;
      h.push('<label class="check' + (on ? ' muted' : '') + '"><input type="checkbox" class="as-pick" value="' + E(l.id) + '"' + (on ? ' disabled checked' : '') + '> ' +
        E(l.icon) + ' ' + E(l.number) + '. ' + E(l.title) + ' <a href="/lessons/' + E(l.id) + '" class="small">preview</a></label>');
    });
    h.push('</fieldset>');
    h.push('</div><div class="row"><label class="field"><span>Same due date for all ticked (optional)</span><input type="date" id="as-due"></label><label class="field grow"><span>Note to students (optional)</span>' +
      '<input id="as-note" maxlength="500" placeholder="e.g. Bring your breakout board!"></label></div>' +
      (c.classroom ? '<label class="check"><input type="checkbox" id="as-gc" checked> Also post them to Google Classroom <small class="muted">(' + E(c.classroom.name) + ')</small></label>' : '') +
      '<button class="btn" id="as-go" type="button">Assign selected</button>');
    if (d.cols.length) {
      h.push('<h3>Assigned</h3><ul class="plain">');
      d.cols.forEach(function (a) {
        h.push('<li>' + E(a.number) + '. ' + E(a.title) + ' <small class="muted" data-due-of="' + E(a.id) + '">' + (a.due ? 'due ' + E(due(a.due)) : '') + '</small>' +
          (a.classroom ? ' <small class="ok">🎓 in Classroom</small>' : '') +
          ' <button type="button" class="linklike small un-assign" data-id="' + E(a.id) + '">remove</button></li>');
      });
      h.push('</ul>');
    }
    h.push('</div><div class="assign-cal"><h3>📅 Due date calendar</h3><div id="due-cal"></div><p class="small" id="cal-msg" role="status"></p></div></div>');
    h.push('</section><section class="card" id="sec-roster"><h2>Roster (' + d.students.length + ')</h2><ul class="roster plain wide">');
    if (d.students.length) d.students.forEach(function (s) {
      h.push('<li><span data-avatar="' + A(s.avatar || {}) + '" data-size="26"></span> <a href="/teacher/classes/' + E(c.id) + '/students/' + encodeURIComponent(s.email) + '">' +
        E(s.name) + '</a> <small class="muted">' + E(s.email) + (s.not_yet ? ' · not signed in yet' : ' · Lv ' + s.level) + '</small></li>');
    });
    else h.push('<li class="muted">Nobody yet.</li>');
    h.push('</ul><details class="danger-zone"><summary>Delete this class</summary><p class="small">Type <b>' + E(c.name) + '</b> to confirm. Student work is kept.</p>' +
      '<input id="del-name"> <button class="btn small danger" id="del-go" type="button">Delete class</button></details></section>');
    main.innerHTML = h.join('');
    var $ = function (id) { return document.getElementById(id); };
    // 📅 the due date calendar (lib/duecal.js): dates for lessons that are assigned, plans for ones that aren't yet
    var pickBox = function (lid) { return document.querySelector('.as-pick[value="' + lid + '"]'); };
    var calSay = function (text, kind) { var m = $('cal-msg'); m.textContent = text; m.className = 'small ' + (kind === 'error' ? 'bad' : 'ok'); };
    var asLabel = function () {
      var n = document.querySelectorAll('.as-pick:checked:not(:disabled)').length;
      $('as-go').textContent = n ? 'Assign ' + n + ' lesson' + (n === 1 ? '' : 's') : 'Assign selected';
    };
    var colOf = {};
    d.cols.forEach(function (a) { colOf[a.lesson_id] = a; });
    var cal = window.DueCal.mount($('due-cal'), {
      lessons: d.course.filter(function (l) { return !l.soon; }).map(function (l) {
        var a = colOf[l.id];
        return { id: l.id, label: l.number + '. ' + l.title, aid: a ? a.id : '', due: a ? a.due || '' : '', classroom: !!(a && a.classroom) };
      }),
      ticked: function (lid) { var b = pickBox(lid); return !!b && b.checked && !b.disabled; },
      tick: function (lid) { var b = pickBox(lid); if (b && !b.disabled) b.checked = true; },
      changed: asLabel,
      say: calSay,
      save: function (dues) {
        return ML.run('setDueDates', c.id, dues).then(function (r) {
          Object.keys(r.due || {}).forEach(function (aid) {
            document.querySelectorAll('[data-due-of="' + aid + '"]').forEach(function (el) { el.textContent = r.due[aid] ? 'due ' + due(r.due[aid]) : ''; });
          });
          return r;
        });
      },
    });
    document.querySelectorAll('.as-pick').forEach(function (b) {
      b.addEventListener('change', function () { calSay(''); if (!b.checked) cal.drop(b.value); else if ($('as-due').value) cal.fill($('as-due').value); asLabel(); });
    });
    $('as-due').addEventListener('change', function () { cal.fill(this.value); });
    $('as-go').addEventListener('click', function () {
      var ids = Array.prototype.map.call(document.querySelectorAll('.as-pick:checked:not(:disabled)'), function (x) { return x.value; });
      var toGc = $('as-gc') && $('as-gc').checked, btn = this;
      if (!ids.length) { calSay('Tick a lesson first, or put one on the calendar.', 'error'); return; }
      act(btn, 'assignLessons', [c.id, ids, $('as-due').value, $('as-note').value, cal.planned], function (r) {
        if (!toGc || !(r.ids || []).length) { ML.reload(); return; }
        btn.textContent = 'Posting to Classroom…';
        ML.run('postToClassroom', c.id, r.ids, 0).then(function (g) {
          ML.reload(g.errors.length ? 'Assigned, but Classroom said: ' + g.errors[0] : 'Assigned, and posted to Google Classroom. Tap Continue.');
        }).catch(function (e) { ML.reload('Assigned. Posting to Classroom didn\'t work: ' + e.message); });
      });
    });
    document.querySelectorAll('.un-assign').forEach(function (b) {
      b.addEventListener('click', function () { if (confirm('Remove this assignment? Student work is kept.')) act(b, 'updateAssignment', [b.dataset.id, '', '', true]); });
    });
    if ($('gc-sync')) $('gc-sync').addEventListener('click', function () { act(this, 'syncClassroom', [c.id], function (r) { alert(syncReport([r])); ML.reload(); }); });
    if ($('gc-unlink')) $('gc-unlink').addEventListener('click', function () {
      if (confirm('Unlink from Google Classroom? Students who never joined with the code leave this class (their work is kept).')) act(this, 'unlinkClassroom', [c.id]);
    });
    $('del-go').addEventListener('click', function () { act(this, 'deleteClass', [c.id, $('del-name').value], function () { ML.go('/'); }); });
    if ($('robot-open')) $('robot-open').addEventListener('change', function () {
      var box = this;
      act(box, 'setRobotOpen', [c.id, box.checked], function (r) {
        box.disabled = false; box.checked = r.robot_open;
        $('robot-open-msg').textContent = r.robot_open ? 'On: every ability is open for this class. Students see it the next time they open Maker Lab.' : 'Off: lessons 1-4 come first.';
      });
    });
    main.querySelectorAll('[data-simple-all]').forEach(function (b) {
      b.addEventListener('click', function () {
        var on = !!b.getAttribute('data-simple-all');
        act(b, 'setSimple', [c.id, '*', on], function () {
          b.disabled = false;
          main.querySelectorAll('[data-simple]').forEach(function (x) { x.checked = on; x.closest('p').querySelector('[role=status]').textContent = ''; });
          $('simple-msg').textContent = on ? ' On for every lesson in this class.' : ' Off. Students see the full versions.';
        });
      });
    });
    main.querySelectorAll('[data-simple]').forEach(function (box) {
      box.addEventListener('change', function () {
        act(box, 'setSimple', [c.id, box.getAttribute('data-simple'), box.checked], function (r) {
          box.disabled = false; box.checked = r.on;
          box.closest('p').querySelector('[role=status]').textContent = r.on ? 'On. Students see it the next time they open the lesson.' : 'Off. Students see the full version.';
        });
      });
    });
    classBarWire();
    main.querySelectorAll('[data-jump]').forEach(function (b) { b.addEventListener('click', function () { var to = $(b.getAttribute('data-jump')); if (to) to.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); });
    $('grade-pick').addEventListener('change', function () {
      var sel = this;
      if (!confirm('Switch this class to "' + sel.options[sel.selectedIndex].text + '"? Students keep all their work and XP.')) { sel.value = d.grade; return; }
      act(sel, 'setClassGrade', [c.id, sel.value]);
    });
    // Robot Rush: closed unless the teacher opens it for this class
    var arc = d.arcade, arcEnd = null, arcTick = null;
    function drawArcade() {
      var left = arcEnd ? Math.max(0, Math.round((arcEnd - Date.now()) / 1000)) : 0, b = arc.board || { today: [] };
      $('arcade-card').innerHTML = '<div class="arcade-teacher-head"><h2>🎮 Robot Rush</h2><a class="btn ghost small" href="/arcade">Try it yourself</a></div>' +
        '<p class="muted small">The arcade is closed unless you open it here or on the 📺 Class display. Finishing a lesson earns a student ' + arc.minutes +
        ' minutes of play time, which they can only use while the arcade is open for this class. Spending XP on power-ups never lowers a level.</p><div class="row">' +
        (left ? '<b class="ok">Open · closes in <span id="arc-left">' + mmss(left) + '</span></b> <button class="btn small ghost" type="button" data-arc="close">Close now</button>'
          : '<button class="btn small" type="button" data-arc="open">Open for this class (1 hour)</button>') +
        ' <button class="btn small ghost" type="button" data-arc="gift">Give everyone ' + arc.minutes + ' minutes</button></div>' +
        '<h3>Today\'s top racers</h3>' + (b.today.length ? '<ol class="board small-board">' + b.today.slice(0, 5).map(function (r, i) {
          return '<li><span class="rank">' + (['🥇', '🥈', '🥉'][i] || (i + 1)) + '</span><span data-avatar="' + A(r.avatar || {}) + '" data-size="30"></span><b>' + E(r.name) + '</b><span class="score">' + r.score + '</span></li>';
        }).join('') + '</ol>' : '<p class="muted small">No races yet today.</p>');
      RobotAvatar.renderAll($('arcade-card'));
      $('arcade-card').querySelectorAll('[data-arc]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (btn.dataset.arc === 'gift' && !confirm('Give every student in this class ' + arc.minutes + ' minutes of play time?')) return;
          act(btn, 'arcadeClass', [c.id, btn.dataset.arc, 60], function (r) {
            arc = r; arcEnd = r.seconds_left ? Date.now() + r.seconds_left * 1000 : null; drawArcade();
            if (r.gifted != null) flash('Gave ' + r.gifted + ' students ' + arc.minutes + ' minutes of play time.', 'ok');
          });
        });
      });
      clearInterval(arcTick);
      ML.onLeave(function () { clearInterval(arcTick); });
      if (left) arcTick = setInterval(function () {
        var l = Math.max(0, Math.round((arcEnd - Date.now()) / 1000));
        if ($('arc-left')) $('arc-left').textContent = mmss(l);
        if (!l) drawArcade();
      }, 1000);
    }
    if (arc) { arcEnd = arc.seconds_left ? Date.now() + arc.seconds_left * 1000 : null; drawArcade(); }
  };

  pages.student = function () {
    var s = d.student, h = [];
    var near = d.around || {}, stuUrl = function (x) { return '/teacher/classes/' + E(d.cls.id) + '/students/' + encodeURIComponent(x.email); };
    h.push(classBar(d.cls.id, 'student') + '<p class="student-step"><a class="muted small" href="/teacher/classes/' + E(d.cls.id) + '">← ' + E(d.cls.name) + '</a>' +
      (d.around ? '<span class="student-step-nav">' + (near.prev ? '<a class="btn ghost small" id="stu-prev" href="' + stuUrl(near.prev) + '">◀ <span translate="no">' + E(near.prev.name) + '</span></a>' : '') +
        '<small class="muted">Student ' + near.n + ' of ' + near.of + '</small>' +
        (near.next ? '<a class="btn ghost small" id="stu-next" href="' + stuUrl(near.next) + '"><span translate="no">' + E(near.next.name) + '</span> ▶</a>' : '') + '</span>' : '') + '</p>' +
      '<section class="card player-card"><span class="avatar-tile"><span data-avatar="' + A(s.avatar) + '" data-size="80"></span></span><div style="flex:1"><h1></h1>' +
      '<p class="muted">' + E(s.email) + ' · Level ' + s.level.level + ' (' + E(s.level.title) + ') · ' + s.xp + ' XP · ' +
      s.badges.map(function (b) { return E(b.icon); }).join(' ') + '</p>' +
      (s.team ? '<p class="small student-challenge student-team">👥 Robot team: with <b translate="no">' + E(s.team) + '</b></p>' : '') +
      (s.robot_names ? '<p class="small student-challenge student-names">🏷️ ' + (s.robot_names.robot ? 'Robot name: <b translate="no">' + E(s.robot_names.robot) + '</b> ' : '') +
        (s.robot_names.team ? 'Team name: <b translate="no">' + E(s.robot_names.team) + '</b> ' : '') +
        '<button type="button" class="linklike small" id="names-clear" title="Takes both names off for the whole team. They can choose new ones.">remove these names</button></p>' : '') +
      (s.challenge ? '<p class="small student-challenge">🎯 Robot challenge: <b>' + E(s.challenge.icon) + ' ' + E(s.challenge.name) + '</b>' + (s.challenge.option ? ' with the <b>' + E(s.challenge.option) + '</b>' : '') + '. ' + E(s.challenge.task) + '</p>' : '') +
      (s.robot_plan && s.robot_plan.length ? '<p class="small student-challenge student-plan">🧩 Lessons they chose: ' + s.robot_plan.map(E).join(' · ') + '</p>' : '') + '</div>' +
      '<div class="inline-form"><input id="bx" type="number" min="0" max="200" placeholder="XP" style="width:80px"><input id="br" placeholder="Reason" maxlength="120">' +
      '<label class="small"><input type="checkbox" id="bp"> 🍎 Teacher\'s Pick</label><button class="btn small" id="bgo" type="button">Give</button></div></section>');
    if (!d.items.length) h.push('<p class="muted">No lessons started or assigned yet.</p>');
    d.items.forEach(function (it) {
      var p = it.p || {}, steps = p.steps || {};
      h.push('<section class="card" id="' + E(it.id) + '" style="padding:18px;margin-top:16px"><h2>' + E(it.icon) + ' ' + E(it.number) + '. ' + E(it.title) +
        ' <small class="muted">' + it.pct + '%' + (it.assigned ? ' · assigned' : '') + '</small></h2>' + meter(it.pct) + '<dl class="work">' +
        (it.partner ? '<dt>Partner</dt><dd>👥 Worked with ' + E(it.partner) + '</dd>' : '') +
        '<dt>Mission</dt><dd><small class="muted">' + E(it.talk_q.replace(/<[^>]+>/g, '')) + '</small><br><span data-text="talk"></span></dd><dt>Build</dt><dd><ol class="small">');
      it.steps.forEach(function (st, k) {
        var r = steps[k] || {};
        h.push('<li>' + (r.done ? '✅' : '⬜') + ' ' + E(st.title) + (st.ask && r.answer ? '<br><small class="muted">' + E(st.ask) + '</small> <span class="ans">' + E(r.answer) + '</span>' : '') +
          (st.fields.length && r.fields ? '<br><small>' + st.fields.map(function (f, i) { return E(f) + ': <b>' + E((r.fields || [])[i] || '') + '</b>'; }).join(' · ') + '</small>' : '') + '</li>');
      });
      h.push('</ol></dd><dt>Quiz</dt><dd>' + (p.quiz_total ? 'best ' + p.quiz_best + '/' + p.quiz_total + ' · ' + p.quiz_attempts + ' attempt(s)' : '—') + '</dd>' +
        '<dt>Ship it</dt><dd>' + (p.shipped_at ? '📦 shipped ' + E(shortDate(p.shipped_at)) : 'not yet') +
        (p.share ? ' · <a href="' + E(p.share) + '" target="_blank" rel="noopener">🔗 open their MakeCode project</a>' : '') +
        (it.review === 'submitted' ? '<br><a class="btn small" href="' + reviewUrl(it.id, s.email, d.cls.id) + '">📨 Review it</a>'
          : it.graded ? '<br><span class="chip ' + E(it.graded.status) + '">' + (it.graded.status === 'approved' ? '✅ Approved' : '🔧 Sent back') + '</span>' +
            (it.graded.max ? ' <small>' + it.graded.total + ' of ' + it.graded.max + '</small>' : '') + (it.graded.feedback ? ' <small class="muted">“' + E(it.graded.feedback) + '”</small>' : '') +
            ' <a class="small" href="' + reviewUrl(it.id, s.email, d.cls.id) + '">open review</a>'
          : it.review === 'approved' && p.shipped_at ? '<br><small class="muted">✅ Shipped before reviews: counts as done.</small> <a class="small" href="' + reviewUrl(it.id, s.email, d.cls.id) + '">review it anyway</a>' : '') +
        (it.extensions.length ? '<br><small>Extensions: ' + (it.extensions.filter(function (e, k) { return (p.ext || {})[k]; }).map(E).join(', ') || 'none yet') + '</small>' : '') +
        it.reflect_q.map(function (q, k) { return '<br><small class="muted">' + E(q) + '</small> <span class="ans">' + E((p.reflect || [])[k] || '—') + '</span>'; }).join('') + '</dd></dl>' +
        '<div class="feedback-form"><label class="field"><span>Feedback (the student sees it in the lesson)</span><textarea rows="2" class="fb-text" data-lesson="' + E(it.id) + '">' +
        E(it.feedback) + '</textarea></label><button class="btn small fb-go" type="button" data-lesson="' + E(it.id) + '">Save feedback</button></div></section>');
    });
    main.innerHTML = h.join('');
    main.querySelector('h1').textContent = s.name;
    var nc = document.getElementById('names-clear');
    if (nc) nc.addEventListener('click', function () {
      if (!confirm('Remove the robot name and the team name for this whole team? They can choose new ones.')) return;
      act(nc, 'clearRobotNames', [d.cls.id, s.email], function () { nc.parentNode.textContent = 'Names removed. The team can choose new ones.'; });
    });
    d.items.forEach(function (it) {
      var t = document.querySelector('#' + CSS.escape(it.id) + ' [data-text="talk"]');
      if (t) t.textContent = (it.p && it.p.talk) || '—';
    });
    document.querySelectorAll('.fb-go').forEach(function (b) {
      b.addEventListener('click', function () {
        var text = document.querySelector('.fb-text[data-lesson="' + b.dataset.lesson + '"]').value;
        act(b, 'saveFeedback', [s.email, b.dataset.lesson, text], function () { b.disabled = false; flash('Feedback saved.', 'success'); });
      });
    });
    document.getElementById('bgo').addEventListener('click', function () {
      act(this, 'giveBonus', [s.email, document.getElementById('bx').value, document.getElementById('br').value, document.getElementById('bp').checked],
        function (r) { flash('Given! ' + (r.xp ? r.xp + ' XP' : '') + ' It shows up next time ' + s.name + ' opens Maker Lab.', 'success'); document.getElementById('bgo').disabled = false; });
    });
  };

  // ---------------------------------------------------------------- 📨 reviewing shipped projects (server: 62_review.js)
  pages['review-queue'] = function () {
    var h = ['<div class="page-head"><div><h1>📨 Review</h1><p class="muted">Shipped projects wait here, oldest first. A lesson only counts as done once you approve it.</p></div>'];
    h.push('</div>');
    var counts = d.counts || {}, here = d.classes.filter(function (c) { return c.id === d.cid; })[0];
    if (d.classes.length > 1) h.push('<nav class="scope-tabs" id="rq-class" aria-label="Which class to review">' +
      '<a href="/teacher/review"' + (d.cid ? '' : ' class="here" aria-current="page"') + '>All classes <b>' + (d.total || 0) + '</b></a>' +
      d.classes.map(function (c) { return '<a href="/teacher/review/' + E(c.id) + '"' + (c.id === d.cid ? ' class="here" aria-current="page"' : '') + (counts[c.id] ? '' : ' data-empty="1"') + '>' + E(c.name) + ' <b>' + (counts[c.id] || 0) + '</b></a>'; }).join('') + '</nav>');
    if (!d.queue.length) h.push('<section class="card center review-empty"><div class="big-icon">🎉</div><h2>All caught up</h2><p class="muted">Nothing is waiting for review' + (here ? ' in ' + E(here.name) : '') + '.</p>' +
      (d.cid && d.total ? '<p><a class="btn" href="/teacher/review">See all classes (' + d.total + ' waiting) ▶</a></p>' : '') + '</section>');
    else {
      h.push('<p><a class="btn go" id="rq-start" href="' + reviewUrl(d.queue[0].lesson_id, d.queue[0].email, d.cid) + '">Start reviewing ' + (here ? E(here.name) : 'all classes') + ' (' + d.queue.length + ') ▶</a></p><section class="card"><ul class="review-list plain">');
      d.queue.forEach(function (x) {
        h.push('<li><a class="review-row" href="' + reviewUrl(x.lesson_id, x.email, d.cid) + '"><span data-avatar="' + A(x.avatar || {}) + '" data-size="40"></span>' +
          '<span class="grow"><b>' + E(x.name) + '</b>' + (x.partner ? ' <span class="muted">+ ' + E(x.partner) + '</span>' : '') +
          '<br><small class="muted">' + E(x.class_name) + '</small></span>' +
          '<span class="grow"><span class="review-lesson">' + E(x.icon) + ' ' + E(x.number) + '. ' + E(x.title) + '</span>' +
          (x.round > 1 ? ' <span class="chip returned">fixed · try ' + x.round + '</span>' : '') + '</span>' +
          '<small class="muted">' + E(whenSent(x.submitted_at)) + '</small><span class="btn small">Review</span></a></li>');
      });
      h.push('</ul></section>');
    }
    main.innerHTML = h.join('');
  };

  // One page for the whole queue, so reviewing is quick: the next project is fetched while you grade this one, and
  // Approve / Send back shows it straight away while the save finishes behind it (the bar at the bottom says so).
  pages.review = function () {
    main.className = 'container wide';
    var rest = (d.rest || []).slice(), cache = {}, saving = 0, failed = [], leaveTo = '';
    var scope = d.scope || null, queueUrl = '/teacher/review' + (scope ? '/' + scope.id : ''), waitingAll = d.waiting_all || 0, reviewed = 0;
    var keyOf = function (x) { return x.lesson_id + '|' + x.email; };
    var fetchWork = function (x) { var k = keyOf(x); return cache[k] || (cache[k] = ML.run('reviewWork', x.email, x.lesson_id, true)); };
    var bar = document.body.appendChild(document.createElement('div'));
    bar.id = 'rv-status'; bar.className = 'rv-status'; bar.setAttribute('role', 'status'); bar.hidden = true;
    var toastTimer = null;
    var note = function (text, cls, sticky) {
      clearTimeout(toastTimer);
      if (failed.length) {
        bar.hidden = false; bar.className = 'rv-status bad'; bar.textContent = '';
        var f = failed[0], p = bar.appendChild(document.createElement('span'));
        p.textContent = '⚠️ The review for ' + f.name + ' was not saved (' + f.error + '). ';
        var again = bar.appendChild(document.createElement('button'));
        again.type = 'button'; again.className = 'btn small'; again.textContent = 'Try again';
        again.addEventListener('click', function () { failed.shift(); send(f); });
        return;
      }
      if (leaveTo && !saving) {                       // they clicked a link while a save was still going: go now
        try { window.top.location.href = leaveTo; return; } catch (e) {
          bar.hidden = false; bar.className = 'rv-status ok'; bar.innerHTML = 'All saved. <a class="btn small" target="_top">Continue ▶</a>';
          bar.querySelector('a').setAttribute('href', leaveTo); return;
        }
      }
      if (saving) { bar.hidden = false; bar.className = 'rv-status'; bar.textContent = '⏳ Saving ' + saving + ' review' + (saving > 1 ? 's' : '') + '…' + (leaveTo ? ' then leaving this page.' : ''); return; }
      if (!text) { bar.hidden = true; return; }
      bar.hidden = false; bar.className = 'rv-status ' + (cls || 'ok'); bar.textContent = text;
      if (!sticky) toastTimer = setTimeout(function () { bar.hidden = true; }, 3500);
    };
    var send = function (job) {
      saving++; note();
      ML.run('gradeWork', job.email, job.lid, job.body).then(function (res) {
        saving--;
        if (job.body.status === 'approved' && window.Celebrate) window.Celebrate.sound('coin');
        note((job.body.status === 'approved' ? '✅ Approved for ' : '🔧 Sent back to ') + res.students.join(' and ') + '. Saved.');
      }).catch(function (e) {
        saving--; job.error = (e && e.message) || 'something went wrong';
        failed.push(job); note();
      });
    };
    document.addEventListener('click', function (ev) {            // don't lose a save by leaving in the middle of it
      var a = ev.target.closest ? ev.target.closest('a[href]') : null;
      if (!a || !saving || a.getAttribute('target') === '_blank' || /^#/.test(a.getAttribute('href'))) return;
      ev.preventDefault(); leaveTo = a.href; note();
    }, true);
    var advance = function () {
      var nx = rest.shift();
      window.scrollTo(0, 0);
      if (!nx) {
        var others = scope ? Math.max(0, waitingAll - reviewed) : 0;       // still waiting in the other classes
        main.innerHTML = '<section class="card center review-empty"><div class="big-icon">🎉</div><h2>All caught up' + (scope ? ' in ' + E(scope.name) : '') + '</h2><p class="muted">That was the last project waiting for review' + (scope ? ' in this class' : '') + '.</p>' +
          (others ? '<p><a class="btn go" href="/teacher/review">Review the other classes (' + others + ' waiting) ▶</a></p>' : '') +
          '<a class="btn" href="' + (scope ? '/teacher/classes/' + E(scope.id) : '/') + '">' + (scope ? 'Back to ' + E(scope.name) : 'Back to my classes') + '</a></section>';
        return;
      }
      main.innerHTML = '<section class="card center review-empty"><div class="big-icon">📨</div><h2>Loading the next project…</h2></section>';
      fetchWork(nx).then(drawReview).catch(function (e) {
        main.innerHTML = '<section class="card center review-empty"><h2>Couldn\'t load the next project</h2><p class="bad"></p><a class="btn" href="' + queueUrl + '">Back to the review queue</a></section>';
        main.querySelector('p').textContent = (e && e.message) || '';
      });
    };
    // Quick comments: tap a button to add (or take out) a sentence, so common feedback needn't be typed. Your own
    // buttons are kept in this browser.
    var QUICK = [['👍', 'Went well', ['Great work: everything runs the way the mission asks.', 'Your code is neat and easy to read.',
        'Nice extension: you really made it your own.', 'Thoughtful reflection.', 'Great teamwork with your partner.']],
      ['🔧', 'To fix', ['Your share link doesn\'t open your project. In MakeCode, click Share again and paste the new link.',
        'Your code doesn\'t run yet. Check the indentation and compare it with the checkpoint step.',
        'Part of the mission is missing. Go back through the build steps and test each one.',
        'Add an extension and test it, so the project is your own.',
        'Your reflection needs more detail: explain it in your own words.']]];
    var mine = [];
    try { mine = JSON.parse(localStorage.getItem('ml-review-comments') || '[]').filter(function (x) { return typeof x === 'string'; }).slice(0, 12); } catch (e) { mine = []; }
    var saveMine = function () { try { localStorage.setItem('ml-review-comments', JSON.stringify(mine)); } catch (e) { /* fine */ } };
    function drawQuick() {
      var box = document.getElementById('rb-quick'), ta = document.getElementById('rb-feedback');
      if (!box || !ta) return;
      box.textContent = '';
      var has = function (t) { return ta.value.indexOf(t) >= 0; };
      var chip = function (t, own) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'quick-chip' + (own ? ' own' : ''); b.title = t;
        b.textContent = t.length > 46 ? t.slice(0, 44) + '…' : t;
        b.setAttribute('aria-pressed', String(has(t)));
        b.addEventListener('click', function () {
          if (has(t)) ta.value = ta.value.replace(t, '').replace(/ {2,}/g, ' ').trim();
          else ta.value = (ta.value.trim() ? ta.value.trim() + ' ' : '') + t;
          drawQuick();
        });
        return b;
      };
      QUICK.concat(mine.length ? [['⭐', 'My comments', mine]] : []).forEach(function (g) {
        var row = box.appendChild(document.createElement('div'));
        row.className = 'quick-row';
        var lab = row.appendChild(document.createElement('span'));
        lab.className = 'quick-label'; lab.textContent = g[0] + ' ' + g[1];
        g[2].forEach(function (t) {
          row.appendChild(chip(t, g[2] === mine));
          if (g[2] !== mine) return;
          var x = row.appendChild(document.createElement('button'));
          x.type = 'button'; x.className = 'quick-x'; x.textContent = '×'; x.setAttribute('aria-label', 'Delete my comment: ' + t);
          x.addEventListener('click', function () { mine.splice(mine.indexOf(t), 1); saveMine(); drawQuick(); });
        });
      });
      var add = box.appendChild(document.createElement('button'));
      add.type = 'button'; add.className = 'linklike small'; add.id = 'rb-quick-save'; add.textContent = '＋ Save what I typed as a button';
      add.addEventListener('click', function () {
        var t = ta.value.trim(), msg = document.getElementById('rb-msg');
        QUICK.forEach(function (g) { g[2].forEach(function (q) { t = t.replace(q, ''); }); });
        mine.forEach(function (q) { t = t.replace(q, ''); });
        t = t.replace(/ {2,}/g, ' ').trim();
        if (t.length < 3) { msg.textContent = 'Type a comment of your own first, then save it.'; return; }
        if (t.length > 200) { msg.textContent = 'Keep a saved comment under 200 letters.'; return; }
        if (mine.length >= 12) { msg.textContent = 'You have 12 saved comments. Delete one with × first.'; return; }
        mine.push(t); saveMine(); msg.textContent = ''; drawQuick();
      });
    }
    drawReview(d);

    function drawReview(d) {
    var s = d.student, L = d.lesson, r = d.review || {}, scores = {}, h = [];
    Object.keys(r.scores || {}).forEach(function (k) { scores[k] = r.scores[k]; });
    var mc = 'https://makecode.microbit.org/';
    var pref = 'code';
    try { pref = localStorage.getItem('ml-review-view') || 'code'; } catch (e) { /* fine */ }
    var views = d.project ? [
      { id: 'code', label: 'Code + simulator', src: mc + '#pub:' + d.project },
      { id: 'sim', label: 'Simulator only', src: mc + '---run?id=' + encodeURIComponent(d.project) },
    ] : [];
    var first = views.filter(function (v) { return v.id === pref; })[0] || views[0];      // the view you used last (the simulator alone loads faster)
    var chip = { submitted: ['submitted', '📨 Waiting for you'], approved: ['approved', '✅ Approved'], returned: ['returned', '🔧 Sent back'], draft: ['draft', '✏️ Being changed'] }[d.status] || ['draft', 'Not shipped yet'];
    h.push('<div class="page-head"><div><a class="muted small" href="' + queueUrl + '">← Review queue' + (scope ? ': ' + E(scope.name) : ': all classes') + '</a>' +
      '<h1>' + E(L.icon) + ' ' + E(L.number) + '. ' + E(L.title) + ' <span class="chip ' + chip[0] + '">' + chip[1] + '</span></h1>' +
      '<p class="review-who"><span data-avatar="' + A(s.avatar || {}) + '" data-size="34"></span><b>' + E(s.name) + '</b>' +
      (d.partner ? ' <span>with 👥 ' + E(d.partner) + '</span>' : '') +
      ((d.classmates || []).length ? ' <button type="button" class="linklike small" id="rv-partner-open">👥 ' + (d.partner ? 'add a third person' : 'add a partner') + '</button>' : '') +
      (d.classes.length ? ' <span class="muted">· ' + d.classes.map(function (c) { return '<a href="/teacher/classes/' + E(c.id) + '/students/' + encodeURIComponent(s.email) + '#' + E(L.id) + '">' + E(c.name) + '</a>'; }).join(', ') + '</span>' : '') +
      (d.submitted_at ? ' <span class="muted">· shipped ' + E(whenSent(d.submitted_at)) + '</span>' : '') +
      (d.round > 1 ? ' <span class="chip returned">try ' + d.round + '</span>' : '') + '</p></div>' +
      (rest.length ? '<button type="button" class="btn ghost" id="rv-skip">Skip to next (' + rest.length + ' left' + (scope ? ' in ' + E(scope.name) : '') + ') ▶</button>' : '') + '</div>');
    if ((d.classmates || []).length) h.push('<div class="card tip rv-partner" id="rv-partner" hidden><b>👥 ' + (d.partner ? 'Was this a group of three?' : 'Did ' + E(s.name.split(' ')[0]) + ' work with a partner on one Chromebook?') + '</b> ' +
      'Link them and this project, its share link and your review count for every student in the group. A group can have three students. <span class="inline-form"><select id="rv-partner-pick" aria-label="Partner"><option value="">Pick the partner…</option>' +
      d.classmates.map(function (m) { return '<option value="' + E(m.id) + '">' + E(m.name) + '</option>'; }).join('') + '</select> ' +
      '<button type="button" class="btn small" id="rv-partner-go">Link as partners</button></span> <span class="small bad" id="rv-partner-msg" role="status"></span></div>');
    h.push('<div class="review-grid"><div class="review-main">');
    // the project, running in MakeCode
    h.push('<section class="card mc-card">');
    if (views.length) {
      h.push('<div class="mc-bar"><div class="seg" role="tablist" aria-label="How to show the project">' + views.map(function (v, i) {
        return '<button type="button" role="tab" class="seg-btn" data-view="' + v.id + '" aria-selected="' + (v === first) + '">' + E(v.label) + '</button>';
      }).join('') + '</div><a class="btn small ghost" href="' + E(d.share) + '" target="_blank" rel="noopener">Open in MakeCode ↗</a></div>' +
        '<div class="mc-frame"><iframe id="mc-embed" title="' + E(s.name) + '\'s MakeCode project" src="' + E(first.src) + '" ' +
        'sandbox="allow-popups allow-forms allow-scripts allow-same-origin" allow="usb; autoplay; camera; microphone" loading="lazy"></iframe></div>' +
        '<p class="muted small">Their shared project, read-only: changes you make here don\'t touch theirs. If it stays blank, use <b>Open in MakeCode ↗</b>. Share link: <a href="' + E(d.share) + '" target="_blank" rel="noopener">' + E(d.share) + '</a></p>');
    } else if (d.share) {
      h.push('<h2>Their project</h2><p class="bad">This link isn\'t a MakeCode share link, so it can\'t be shown here.</p><p><a href="' + E(d.share) + '" target="_blank" rel="noopener">' + E(d.share) + ' ↗</a></p>' +
        '<p class="muted small">Send it back and ask them to use <b>Share</b> in MakeCode, then paste the link it gives (it starts with https://makecode.microbit.org/).</p>');
    } else h.push('<h2>Their project</h2><p class="muted">No share link yet.</p>');
    h.push('</section>');
    // what Maker Lab checked
    var c = d.checks;
    h.push('<section class="card review-checks"><h2>What Maker Lab checked</h2><ul class="plain check-list">' +
      '<li>' + (c.steps_done === c.steps_total ? '✅' : '⬜') + ' Build steps: <b>' + c.steps_done + ' of ' + c.steps_total + '</b></li>' +
      '<li>' + (c.quiz_best != null && c.quiz_best >= Math.ceil(c.quiz_total * 0.75) ? '✅' : '⬜') + ' Quiz: best <b>' + (c.quiz_best == null ? '—' : c.quiz_best) + ' of ' + c.quiz_total + '</b>' +
      (c.quiz_first != null ? ' <span class="muted">(first try ' + c.quiz_first + ')</span>' : '') + '</li>' +
      (d.extensions.length ? '<li>' + (d.extensions.some(function (e) { return e.done; }) ? '✅' : '⬜') + ' Extensions they say they added: ' +
        (d.extensions.filter(function (e) { return e.done; }).map(function (e) { return '<b>' + E(e.title) + '</b> <small class="muted">(' + E(e.level) + ')</small>'; }).join(', ') || 'none') + '</li>' : '') +
      '</ul><p class="muted small">Extensions are ticked by the student. Look for them in the code.</p></section>');
    if (d.reflect.length) {
      h.push('<section class="card"><h2>Their reflection</h2><dl class="work">');
      d.reflect.forEach(function (q) { h.push('<dt>' + E(q.q) + '</dt><dd class="ans">' + (q.a ? E(q.a) : '<span class="muted">—</span>') + '</dd>'); });
      h.push('</dl></section>');
    }
    if (L.mission) h.push('<details class="card review-mission"><summary>The mission they were given</summary><div>' + L.mission + '</div></details>');
    if (d.history.length) {
      h.push('<section class="card"><h2>Earlier reviews</h2><ol class="plain history">');
      d.history.slice().reverse().forEach(function (x) {
        h.push('<li><span class="chip ' + E(x.status) + '">' + (x.status === 'approved' ? '✅ Approved' : '🔧 Sent back') + '</span> <small class="muted">' + E(shortDate(x.at)) +
          (x.max ? ' · ' + x.total + ' of ' + x.max : '') + '</small>' + (x.feedback ? '<br>' + E(x.feedback) : '') + '</li>');
      });
      h.push('</ol></section>');
    }
    h.push('</div>');
    // the rubric
    h.push('<aside class="card rubric-card" aria-labelledby="rb-title"><h2 id="rb-title">Rubric</h2>');
    if (d.standards.length) h.push('<div class="rubric-standards"><small>Standards in this lesson</small>' + d.standards.map(function (st) {
      return '<details><summary><b>' + E(st.code) + '</b> ' + E(st.text) + '</summary><p class="small">' + E(st.how) + '</p></details>';
    }).join('') + '</div>');
    d.rubric.forEach(function (row) {
      h.push('<fieldset class="rubric-row" data-row="' + E(row.id) + '"><legend>' + E(row.label) + '</legend><div class="levels">' + row.levels.map(function (lv, i) {
        return '<button type="button" class="level-btn" data-score="' + (i + 1) + '" aria-pressed="' + (scores[row.id] === i + 1) + '"><b>' + (i + 1) + '</b><span>' + E(lv) + '</span></button>';
      }).join('') + '</div></fieldset>');
    });
    h.push('<p class="rubric-total">Total: <b id="rb-total"></b></p>' +
      '<label class="field"><span>Feedback for ' + E(s.name.split(' ')[0]) + (d.partner ? ' and ' + E(d.partner.split(' and ').map(function (n) { return n.split(' ')[0]; }).join(' and ')) : '') + '</span>' +
      '<textarea id="rb-feedback" rows="5" maxlength="1500" placeholder="Name one thing that works well, and one thing to try next."></textarea></label>' +
      '<div class="quick-comments" id="rb-quick"></div>' +
      '<p class="small bad" id="rb-msg" role="status"></p>' +
      '<div class="rubric-actions"><button class="btn" id="rb-approve" type="button">✅ Approve</button><button class="btn ghost warn" id="rb-return" type="button">🔧 Send back for changes</button></div>' +
      '<p class="muted small">Approve finishes the lesson for them: 100%, XP, play time, and the next lesson. Send back shows them your feedback and asks them to fix it and ship again.' +
      (d.partner ? ' <b>Everyone in the group</b> gets the same review.' : '') + '</p></aside></div>');
    main.innerHTML = h.join('');
    if (window.RobotAvatar) window.RobotAvatar.renderAll(main);
    var $ = function (id) { return document.getElementById(id); };
    if ($('rv-skip')) $('rv-skip').addEventListener('click', advance);
    if ($('rv-partner-open')) {
      $('rv-partner-open').addEventListener('click', function () { $('rv-partner').hidden = !$('rv-partner').hidden; if (!$('rv-partner').hidden) $('rv-partner-pick').focus(); });
      $('rv-partner-pick').addEventListener('change', function () { $('rv-partner-msg').textContent = ''; });
      $('rv-partner-go').addEventListener('click', function () {
        var btn = this, who = $('rv-partner-pick').value;
        if (!who) { $('rv-partner-msg').textContent = 'Pick the partner first.'; return; }
        btn.disabled = true; btn.textContent = 'Linking…';
        ML.run('linkPartners', s.email, L.id, who).then(function () {
          delete cache[keyOf({ email: s.email, lesson_id: L.id })];
          return fetchWork({ email: s.email, lesson_id: L.id });
        }).then(function (fresh) { rest = rest.filter(function (x) { return !(x.lesson_id === L.id && x.email === who); }); drawReview(fresh); })
          .catch(function (e) { btn.disabled = false; btn.textContent = 'Link as partners'; $('rv-partner-msg').textContent = (e && e.message) || 'Could not link them.'; });
      });
    }
    if (rest.length) fetchWork(rest[0]).catch(function () { delete cache[keyOf(rest[0] || {})]; });      // get the next one ready while you read this one
    $('rb-feedback').value = r.feedback || '';
    drawQuick();
    var max = d.rubric.length * 4;
    var drawTotal = function () {
      var t = 0, n = 0;
      d.rubric.forEach(function (row) { if (scores[row.id]) { t += scores[row.id]; n++; } });
      $('rb-total').textContent = t + ' of ' + max + (n < d.rubric.length ? ' (' + (d.rubric.length - n) + ' row' + (d.rubric.length - n > 1 ? 's' : '') + ' to score)' : '');
    };
    drawTotal();
    main.querySelectorAll('.rubric-row').forEach(function (fs) {
      fs.addEventListener('click', function (e) {
        var b = e.target.closest('.level-btn');
        if (!b) return;
        scores[fs.dataset.row] = Number(b.dataset.score);
        fs.querySelectorAll('.level-btn').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        fs.classList.remove('unscored');
        drawTotal();
      });
    });
    main.querySelectorAll('.seg-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        main.querySelectorAll('.seg-btn').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
        $('mc-embed').src = views.filter(function (v) { return v.id === b.dataset.view; })[0].src;
        try { localStorage.setItem('ml-review-view', b.dataset.view); } catch (e) { /* fine */ }
      });
    });
    var grade = function (btn, status) {
      var msg = $('rb-msg'), fb = $('rb-feedback').value.trim();
      msg.textContent = '';
      if (status === 'approved') {
        var missing = d.rubric.filter(function (row) { return !scores[row.id]; });
        if (missing.length) {
          missing.forEach(function (row) { main.querySelector('.rubric-row[data-row="' + CSS.escape(row.id) + '"]').classList.add('unscored'); });
          msg.textContent = 'Score each row of the rubric first.';
          if (window.Celebrate) window.Celebrate.nope(btn, msg);
          return;
        }
      } else if (fb.length < 3) {
        msg.textContent = 'Tell them what to fix: write a little feedback first.';
        if (window.Celebrate) window.Celebrate.nope(btn, msg);
        $('rb-feedback').focus();
        return;
      }
      var copy = {};
      Object.keys(scores).forEach(function (k) { copy[k] = scores[k]; });
      send({ email: s.email, lid: L.id, name: s.name + (d.partner ? ' and ' + d.partner : ''), body: { status: status, scores: copy, feedback: fb } });
      reviewed++;
      advance();
    };
    $('rb-approve').addEventListener('click', function () { grade(this, 'approved'); });
    $('rb-return').addEventListener('click', function () { grade(this, 'returned'); });
    }
  };

  // 🎬 Videos for lessons: the teacher's own links, and starter videos from YouTube that show only once the teacher
  // has previewed them and turned them on (server: saveVideos, lessonVideos_; the list is course/videos.py).
  pages.videos = function () {
    var ideas = d.ideas || {}, on = d.on || {};
    var total = Object.keys(ideas).reduce(function (t, k) { return t + ideas[k].length; }, 0);
    var h = ['<h1>🎬 Lesson videos</h1><p class="muted">A lesson\'s videos show at the top of its <b>Mission</b>, under "Watch first". Nothing plays until a student presses play.</p>' +
      '<div class="card video-how"><p><b>Your own videos.</b> Paste a link for any lesson: Google Drive (shared with "Anyone with the link" or your school), Vimeo, YouTube, or a direct .mp4 link. ' +
      'More than one? Put a space between the links. Your videos come first.</p>' +
      (total ? '<p><b>Starter videos.</b> ' + total + ' YouTube videos picked by their titles to get you started. <b>Nobody has watched them for this course, so none is shown to students until you turn it on.</b> ' +
        'Preview one, then tick <i>Show to students</i>.</p><p class="row"><button class="btn small ghost" id="vid-all" type="button">Tick every starter video</button> ' +
        '<button class="btn small ghost" id="vid-none" type="button">Untick all</button> <span class="muted" id="vid-count"></span></p>' : '') + '</div><div class="card" style="padding:18px">'];
    d.courses.forEach(function (co) { h.push('<h2 class="course-head">' + E(co.name) + '</h2>'); co.cards.filter(function (l) { return !l.soon; }).forEach(function (l) {
      h.push('<div class="video-lesson"><label class="field video-field"><span>' + E(l.icon) + ' ' + E(l.number) + '. ' + E(l.title) + '</span><input type="text" inputmode="url" class="vid" data-lesson="' + E(l.id) + '" value="' +
        E((d.urls || {})[l.id] || '') + '" placeholder="Your own video: a Google Drive link"></label>' +
        ((ideas[l.id] || []).length ? '<ul class="video-ideas">' + ideas[l.id].map(function (v) {
          return '<li><label class="video-idea"><input type="checkbox" class="vid-on" data-lesson="' + E(l.id) + '" value="' + E(v.url) + '"' + ((on[l.id] || []).indexOf(v.url) >= 0 ? ' checked' : '') +
            '> <span>Show to students</span></label> <span class="video-idea-text"><b>' + E(v.title) + '</b> <small class="muted">' + E(v.about) + '</small></span> ' +
            '<a class="video-preview" href="' + E(v.url) + '" target="_blank" rel="noopener">Preview ↗</a></li>';
        }).join('') + '</ul>' : '') + '</div>');
    }); });
    h.push('<button class="btn" id="vid-go" type="button">Save videos</button></div>');
    main.innerHTML = h.join('');
    var boxes = function () { return Array.prototype.slice.call(document.querySelectorAll('.vid-on')); };
    var count = function () { var c = document.getElementById('vid-count'); if (c) c.textContent = boxes().filter(function (b) { return b.checked; }).length + ' of ' + total + ' ticked. Save to keep your changes.'; };
    boxes().forEach(function (b) { b.addEventListener('change', count); });
    [['vid-all', true], ['vid-none', false]].forEach(function (x) {
      var b = document.getElementById(x[0]);
      if (b) b.addEventListener('click', function () { boxes().forEach(function (c) { c.checked = x[1]; }); count(); });
    });
    count();
    document.getElementById('vid-go').addEventListener('click', function () {
      var map = {}, shown = {};
      document.querySelectorAll('.vid').forEach(function (i) { if (i.value.trim()) map[i.dataset.lesson] = i.value.trim(); });
      boxes().forEach(function (b) { if (b.checked) (shown[b.dataset.lesson] = shown[b.dataset.lesson] || []).push(b.value); });
      act(this, 'saveVideos', [map, shown], function (r) {
        flash('Saved. Your own videos: ' + r.count + ' lesson(s). Starter videos shown to students: ' + r.on + '.', 'success'); document.getElementById('vid-go').disabled = false;
      });
    });
  };

  // Google Classroom: post Maker Lab assignments there, and send draft grades (server: 48_classroom_push.js)
  pages.google = function () {
    var c = d.cls, gc = d.gc, HOWS = [['rubric', 'Rubric score from your review (approved projects only)'], ['both', 'Average of % complete and best quiz'],
      ['complete', '% complete'], ['quiz', 'Best quiz score']];
    var draw = function () {
      var h = [classBar(c.id, 'google') + '<h1>🎓 Google Classroom <small class="muted">' + E(c.name) + '</small></h1>'];
      if (!gc.linked) {
        h.push('<section class="card"><p>This class isn\'t linked to a Google Classroom class yet.</p>' +
          '<p><a class="btn" href="/teacher/google-import">Import or link a class</a></p></section>');
      } else {
        var posted = gc.work.filter(function (w) { return w.posted; }), not = gc.work.filter(function (w) { return !w.posted; });
        h.push('<p class="muted">Linked to <b>' + E(gc.linked.name) + (gc.linked.section ? ' (' + E(gc.linked.section) + ')' : '') + '</b>' +
          (gc.linked.link ? ' · <a href="' + E(gc.linked.link) + '" target="_blank" rel="noopener">open in Classroom ↗</a>' : '') + '</p>');
        h.push('<section class="card"><h2>1. Post assignments</h2>');
        if (!gc.work.length) h.push('<p class="muted">Assign some lessons on the class page first.</p>');
        else {
          h.push('<ul class="plain gc-work">');
          gc.work.forEach(function (w) {
            h.push('<li>' + (w.posted
              ? '<span>✅ <b>' + E(w.title) + '</b> <small class="muted">in Classroom · ' + E(w.posted.points) + ' points' + (w.due ? ' · due ' + E(due(w.due)) : '') + '</small>' +
                (w.posted.link ? ' <a class="small" href="' + E(w.posted.link) + '" target="_blank" rel="noopener">open ↗</a>' : '') + '</span>'
              : '<label class="check"><input type="checkbox" class="gc-post" value="' + E(w.id) + '" checked> <b>' + E(w.title) + '</b>' +
                (w.due ? ' <small class="muted">due ' + E(due(w.due)) + '</small>' : '') + '</label>') + '</li>');
          });
          h.push('</ul>');
          if (not.length) h.push('<div class="row"><label class="field"><span>Points for each</span><input id="gc-points" type="number" min="1" max="1000" value="' + E(gc.points) + '" style="width:110px"></label>' +
            '<button class="btn" id="gc-post-go" type="button">Post to Google Classroom</button></div>' +
            '<p class="muted small">Each one appears in Classroom as an assignment with a link to the lesson. Students do the work in Maker Lab.</p>');
          else h.push('<p class="muted small">Every assignment is in Classroom.</p>');
        }
        h.push('<p class="save-status small" id="gc-post-msg" role="status"></p></section>');
        var rb = gc.robot, rbSlots = rb ? rb.slots : [];
        if (rb) {
          h.push('<section class="card gc-robot" id="gc-robot"><h2>2. 🤖 The robot build</h2>' +
            '<p>In the robot build every student chooses different abilities, so a lesson-by-lesson assignment would sit empty for most of them. ' +
            'Maker Lab posts <b>one assignment per ability instead</b>: Ability 1, Ability 2 and so on, plus the ' + E(rb.final_label) + ', all together under one Classroom topic (the unit). ' +
            'Each one has its own grade.</p><p class="muted small"><b>Any ability lesson counts.</b> A student\'s <b>Ability 1</b> grade is the first ability project they ship, <b>Ability 2</b> the second, and so on, whichever lessons they choose. ' +
            'You review each project as usual; <b>Send grades</b> below then puts each student\'s score on the right assignment.</p>');
          // the unit's name (the Classroom topic) and what goes in front of every title: typed here, shown as they will look in Classroom
          var nameFields = function (go) {
            return '<div class="row gc-robot-names"><label class="field"><span>Unit name <small class="muted">(the Classroom topic)</small></span><input id="gc-robot-topic-name" maxlength="100" value="' + E(rb.topic_name) + '" placeholder="' + E(rb.default_name) + '"></label>' +
              '<label class="field"><span>In front of each title <small class="muted">(empty for none)</small></span><input id="gc-robot-prefix" maxlength="60" value="' + E(rb.prefix) + '"></label>' + (go || '') + '</div>' +
              '<p class="muted small gc-robot-preview" id="gc-robot-preview" role="status"></p>';
          };
          if (rb.own.length) h.push('<p class="tip small">' + E(rb.own.join(', ')) + (rb.own.length === 1 ? ' already has its' : ' already have their') + ' own Classroom assignment, so ' +
            (rb.own.length === 1 ? 'it doesn\'t' : 'they don\'t') + ' fill an ability here too (no double grade). ' + (rb.own.length === 1 ? 'It still counts' : 'They still count') + ' toward the ' + E(rb.final_label) + ' in Maker Lab.</p>');
          if (rbSlots.length) {
            h.push('<ul class="plain gc-work">' + rbSlots.map(function (sl) {
              return '<li><span>✅ <b>' + E(sl.title) + '</b> <small class="muted">in Classroom · ' + E(sl.posted.points) + ' points</small>' +
                (sl.posted.link ? ' <a class="small" href="' + E(sl.posted.link) + '" target="_blank" rel="noopener">open ↗</a>' : '') + '</span>' +
                '<label class="gc-due small">due <input type="date" class="gc-robot-due" data-key="' + E(sl.key) + '" value="' + E(sl.due) + '" aria-label="Due date for ' + E(sl.label) + '"></label></li>';
            }).join('') + '</ul>');
            h.push('<details class="gc-robot-rename"><summary>✏️ Rename the unit or the titles</summary>' + nameFields('<button type="button" class="btn small" id="gc-robot-rename-go">Save the names</button>') +
              '<p class="muted small">This renames the topic and the assignments in Classroom. Grades and due dates stay as they are.</p></details>');
            h.push('<p class="small ' + (rb.topic ? 'muted' : 'bad') + '">' + (rb.topic ? 'They are together under the topic ' + E(rb.topic_name) + ' in Classroom.'
              : 'Not under a topic yet. ' + E(rb.topic_note) + ' <button type="button" class="btn small ghost" id="gc-robot-topic">Try the topic again</button>') + '</p>');
            var abil = rbSlots.filter(function (sl) { return sl.key !== 'final'; }).length, hasFinal = rbSlots.length > abil;
            if (abil < rb.max || !hasFinal) h.push('<div class="row">' + (abil < rb.max ? '<button type="button" class="btn small ghost" id="gc-robot-more">＋ Add Ability ' + (abil + 1) + '</button>' : '') +
              (!hasFinal ? '<button type="button" class="btn small ghost" id="gc-robot-final-add">＋ Add the ' + E(rb.final_label) + '</button>' : '') + '</div>');
          } else {
            h.push(nameFields() + '<div class="row gc-robot-form"><label class="field"><span>How many abilities to grade</span><select id="gc-robot-n">' +
              [1, 2, 3, 4, 5, 6].filter(function (n) { return n <= rb.max; }).map(function (n) { return '<option value="' + n + '"' + (n === rb.suggest ? ' selected' : '') + '>' + n + (n === rb.suggest ? ' (what the ' + E(rb.final_label) + ' needs)' : '') + '</option>'; }).join('') +
              '</select></label><label class="field"><span>Points for each</span><input id="gc-robot-points" type="number" min="1" max="1000" value="' + E(gc.points) + '" style="width:110px"></label>' +
              '<label class="check"><input type="checkbox" id="gc-robot-final" checked> and the <b>' + E(rb.final_label) + '</b></label></div>' +
              '<div class="gc-robot-dues" id="gc-robot-dues"></div>' +
              '<div class="row"><button class="btn" id="gc-robot-go" type="button">Post the robot build</button></div>');
          }
          h.push('<p class="save-status small" id="gc-robot-msg" role="status"></p></section>');
        }
        h.push('<section class="card"><h2>' + (rb ? '3' : '2') + '. Send grades</h2>');
        if (!posted.length && !rbSlots.length) h.push('<p class="muted">Post an assignment first. Google only lets Maker Lab grade assignments that Maker Lab posted.</p>');
        else {
          h.push('<label class="field"><span>How to score</span><select id="gc-how">' + HOWS.map(function (x) { return '<option value="' + x[0] + '">' + E(x[1]) + '</option>'; }).join('') + '</select></label>');
          posted.forEach(function (w) { h.push('<label class="check"><input type="checkbox" class="gc-grade" value="' + E(w.id) + '" checked> ' + E(w.title) + ' <small class="muted">' + E(w.posted.points) + ' points</small></label>'); });
          rbSlots.forEach(function (sl) { h.push('<label class="check"><input type="checkbox" class="gc-grade" value="robot:' + E(sl.key) + '" checked> ' + E(sl.title) + ' <small class="muted">' + E(sl.posted.points) + ' points</small></label>'); });
          h.push('<div class="row"><button class="btn" id="gc-grade-go" type="button">Send draft grades</button></div>' +
            '<p class="muted small">Grades are saved as <b>drafts</b>. Students see them when you press <b>Return</b> in Classroom. Sending again updates the drafts.</p>' +
            '<ul class="plain gc-results" id="gc-results" role="status"></ul>');
        }
        h.push('</section>');
      }
      h.push('<details class="card"><summary>The old way: copy grades for the separate sender script</summary><p class="small">For classes that use <code>maker-lab-classroom.gs</code> (docs/GOOGLE_CLASSROOM.md).</p>');
      d.cols.forEach(function (a) { h.push('<label class="check"><input type="checkbox" class="gc-l" value="' + E(a.lesson_id) + '" checked> ' + E(a.number) + '. ' + E(a.title) + '</label>'); });
      h.push('<select id="gc-old-how"><option value="both">Average of % complete and quiz</option><option value="complete">% complete</option><option value="quiz">Best quiz score</option></select> ' +
        '<button class="btn small ghost" id="gc-go" type="button">Copy grades</button> <span class="save-status small" id="gc-msg"></span>' +
        '<textarea id="gc-out" rows="4" readonly hidden aria-label="Grades package"></textarea></details>');
      main.innerHTML = h.join(''); classBarWire();
      var $ = function (id) { return document.getElementById(id); };
      if ($('gc-post-go')) $('gc-post-go').addEventListener('click', function () {
        var btn = this, ids = Array.prototype.map.call(document.querySelectorAll('.gc-post:checked'), function (x) { return x.value; });
        if (!ids.length) { $('gc-post-msg').textContent = 'Tick at least one assignment.'; return; }
        btn.disabled = true; btn.textContent = 'Posting…';
        ML.run('postToClassroom', c.id, ids, $('gc-points').value).then(function (r) {
          gc = r; draw();
          var msg = document.getElementById('gc-post-msg');
          msg.textContent = 'Posted ' + r.posted + ' assignment' + (r.posted === 1 ? '' : 's') + ' to Classroom.' + (r.errors.length ? ' Problems: ' + r.errors.join(' | ') : '');
          msg.className = 'save-status small ' + (r.errors.length ? 'bad' : 'ok');
        }).catch(function (e) { btn.disabled = false; btn.textContent = 'Post to Google Classroom'; $('gc-post-msg').textContent = e.message; $('gc-post-msg').className = 'save-status small bad'; });
      });
      if ($('gc-grade-go')) $('gc-grade-go').addEventListener('click', function () {
        var btn = this, ids = Array.prototype.map.call(document.querySelectorAll('.gc-grade:checked'), function (x) { return x.value; }), how = $('gc-how').value, out = $('gc-results');
        if (!ids.length) return;
        btn.disabled = true; out.textContent = '';
        var next = function () {                       // one assignment per call, so a big class never runs out of time
          var id = ids.shift();
          if (!id) { btn.disabled = false; btn.textContent = 'Send draft grades'; return; }
          btn.textContent = 'Sending… (' + (ids.length + 1) + ' left)';
          var li = out.appendChild(document.createElement('li'));
          var slot = /^robot:/.test(id) ? id.slice(6) : '';              // a robot build slot, or a lesson's assignment
          li.textContent = '⏳ ' + (slot ? gc.robot.slots.filter(function (sl) { return sl.key === slot; })[0] : gc.work.filter(function (w) { return w.id === id; })[0]).title;
          (slot ? ML.run('gradeRobotBuild', c.id, slot, how) : ML.run('gradeToClassroom', c.id, id, how)).then(function (r) {
            li.textContent = (r.errors.length ? '⚠️ ' : '✅ ') + r.title + ': ' + r.sent + ' sent' + (r.same ? ', ' + r.same + ' already up to date' : '') +
              (r.none ? ', ' + r.none + (slot ? ' with nothing to grade yet' : how === 'rubric' ? ' not approved yet' : ' not started') : '') +
              (r.unmatched ? ', ' + r.unmatched + ' not matched (Classroom didn\'t share their email)' : '') + (r.errors.length ? '. ' + r.errors.slice(0, 3).join(' | ') : '');
            if (r.errors.length) li.className = 'bad';
          }).catch(function (e) { li.textContent = '⚠️ ' + e.message; li.className = 'bad'; }).then(next);
        };
        next();
      });
      // 🤖 the robot build: post the slots, add one later, change a due date
      var robotSay = function (text, bad) { var m = document.getElementById('gc-robot-msg'); if (m) { m.textContent = text; m.className = 'save-status small ' + (bad ? 'bad' : 'ok'); } };
      var robotPost = function (btn, o) {
        var words = btn.textContent;
        btn.disabled = true; btn.textContent = 'Posting…';
        ML.run('postRobotBuild', c.id, o).then(function (r) {
          gc = r; draw();
          robotSay((r.posted ? 'Posted ' + r.posted + ' assignment' + (r.posted === 1 ? '' : 's') + ' to Classroom. ' : r.robot.topic ? 'They are under the topic now. ' : '') +
            (r.errors.length ? 'Problems: ' + r.errors.join(' | ') : ''), r.errors.length || (!r.posted && !r.robot.topic));
        }).catch(function (e) { btn.disabled = false; btn.textContent = words; robotSay(e.message, true); });
      };
      var robotNow = function (more, addFinal) {                           // what is posted already, plus what was asked for
        var abil = gc.robot.slots.filter(function (sl) { return sl.key !== 'final'; }).length;
        return { abilities: abil + (more || 0), final: addFinal || gc.robot.slots.length > abil, points: 0 };
      };
      if ($('gc-robot-prefix')) {                                            // how the names will look in Classroom, as they are typed
        var one = function (v) { return v.replace(/\s+/g, ' ').trim(); };
        var titleOf = function (label) { var pre = one($('gc-robot-prefix').value); return !pre ? label : pre + (/[:\-–—|>·•]$/.test(pre) ? ' ' : ': ') + label; };
        var preview = function () {
          $('gc-robot-preview').textContent = 'In Classroom: the topic “' + (one($('gc-robot-topic-name').value) || gc.robot.default_name) + '”, with assignments “' + titleOf('Ability 1') + '”, “' + titleOf('Ability 2') + '” … “' + titleOf(gc.robot.final_label) + '”.';
        };
        $('gc-robot-prefix').addEventListener('input', preview); $('gc-robot-topic-name').addEventListener('input', preview); preview();
      }
      if ($('gc-robot-rename-go')) $('gc-robot-rename-go').addEventListener('click', function () {
        var btn = this;
        btn.disabled = true; btn.textContent = 'Renaming…';
        ML.run('renameRobotBuild', c.id, $('gc-robot-topic-name').value, $('gc-robot-prefix').value).then(function (r) {
          gc = r; draw();
          robotSay(r.errors.length ? 'Problems: ' + r.errors.join(' | ') : 'Renamed in Maker Lab and in Classroom.', r.errors.length);
        }).catch(function (e) { btn.disabled = false; btn.textContent = 'Save the names'; robotSay(e.message, true); });
      });
      if ($('gc-robot-n')) {
        var drawDues = function () {
          var n = Number($('gc-robot-n').value), keys = [], old = {};
          Array.prototype.forEach.call(document.querySelectorAll('.gc-robot-new-due'), function (x) { old[x.getAttribute('data-key')] = x.value; });
          for (var i = 1; i <= n; i++) keys.push([String(i), 'Ability ' + i]);
          if ($('gc-robot-final').checked) keys.push(['final', gc.robot.final_label]);
          $('gc-robot-dues').innerHTML = '<p class="muted small">Due dates (optional). You can change them later.</p>' + keys.map(function (k) {
            return '<label class="field"><span>' + E(k[1]) + '</span><input type="date" class="gc-robot-new-due" data-key="' + E(k[0]) + '" value="' + E(old[k[0]] || '') + '"></label>';
          }).join('');
        };
        $('gc-robot-n').addEventListener('change', drawDues);
        $('gc-robot-final').addEventListener('change', drawDues);
        drawDues();
        $('gc-robot-go').addEventListener('click', function () {
          var dues = {};
          Array.prototype.forEach.call(document.querySelectorAll('.gc-robot-new-due'), function (x) { if (x.value) dues[x.getAttribute('data-key')] = x.value; });
          robotPost(this, { abilities: Number($('gc-robot-n').value), final: $('gc-robot-final').checked, points: $('gc-robot-points').value, dues: dues,
                            topic: $('gc-robot-topic-name').value, prefix: $('gc-robot-prefix').value });
        });
      }
      if ($('gc-robot-more')) $('gc-robot-more').addEventListener('click', function () { robotPost(this, robotNow(1, false)); });
      if ($('gc-robot-final-add')) $('gc-robot-final-add').addEventListener('click', function () { robotPost(this, robotNow(0, true)); });
      if ($('gc-robot-topic')) $('gc-robot-topic').addEventListener('click', function () { robotPost(this, robotNow(0, false)); });
      Array.prototype.forEach.call(document.querySelectorAll('.gc-robot-due'), function (box) {
        box.addEventListener('change', function () {
          var key = box.getAttribute('data-key');
          box.disabled = true; robotSay('Saving…');
          ML.run('setRobotDue', c.id, key, box.value).then(function (r) {
            gc = r; draw();
            robotSay(r.problem ? 'The due date is ' + r.problem : 'Due date saved, here and in Classroom.', !!r.problem);
          }).catch(function (e) { box.disabled = false; robotSay(e.message, true); });
        });
      });
      $('gc-go').addEventListener('click', function () {
        var ids = Array.prototype.map.call(document.querySelectorAll('.gc-l:checked'), function (x) { return x.value; });
        act(this, 'classroomPackage', [c.id, $('gc-old-how').value, ids], function (pkg) {
          var out = $('gc-out'), text = JSON.stringify(pkg);
          out.value = text; out.hidden = false; out.select();
          $('gc-go').disabled = false;
          (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(
            function () { $('gc-msg').textContent = 'Copied ✓ Paste it into the sender.'; },
            function () { $('gc-msg').textContent = 'Select the text below and copy it.'; });
        });
      });
    };
    draw();
  };

  // ---------------------------------------------------------------- lesson feedback, and the report to paste to Claude
  pages.feedback = function () {
    main.className = 'container wide';
    var R = d.reasons || {}, FACES = ['😣', '😕', '😐', '🙂', '🤩'];
    var reasonText = function (rs) { return Object.keys(rs).sort(function (a, b) { return rs[b] - rs[a]; }).map(function (k) { return (R[k] || k).toLowerCase() + ' ' + rs[k]; }).join(', '); };
    var pct = function (a, b) { return b ? Math.round(100 * a / b) + '%' : '–'; };
    var hasData = function (l) { return l.rated || l.steps.some(function (x) { return x.flags || x.help; }) || l.quiz.some(function (q) { return q.answered || q.flags; }); };
    var hotSteps = function (l) { return l.steps.filter(function (x) { return x.flags || x.help; }).sort(function (a, b) { return (b.flags * 2 + b.help) - (a.flags * 2 + a.help); }); };
    var hotQuiz = function (l) { return l.quiz.filter(function (q) { return q.flags || (q.answered && q.missed / q.answered >= 0.3); }); };

    function markdown(only) {
      var out = ['# Maker Lab lesson feedback', '', d.grade_name + ' · ' + d.generated + ' · ' + d.students + ' students in Maker Lab · student names removed', '',
        'Please use this to improve the lessons in the Maker Lab repository. Each lesson is a YAML file (path given). ' +
        'Steps are numbered the way students see them (Step 1 = the first build step). Quiz "missed" counts first tries only.', ''];
      d.lessons.filter(function (l) { return only ? l.id === only : hasData(l); }).forEach(function (l) {
        out.push('## Lesson ' + l.number + ': ' + l.title, '', 'File: `' + l.file + '`', '');
        out.push('- Students started: ' + l.started + ', finished: ' + l.finished);
        out.push('- Rating: ' + (l.rated ? l.avg + ' / 5 from ' + l.rated + ' students (' + l.ratings.map(function (c, i) { return (i + 1) + '★ ' + c; }).join(', ') + ')' : 'no ratings yet'), '');
        var hs = hotSteps(l);
        if (hs.length) {
          out.push('### Build steps students found confusing or needed help with', '', '| Step | Title | Confusing flags | Reasons | Help requests |', '|---|---|---|---|---|');
          hs.forEach(function (x) { out.push('| ' + x.n + ' | ' + x.title + ' | ' + x.flags + ' | ' + (reasonText(x.reasons) || '–') + ' | ' + x.help + ' |'); });
          out.push('');
          hs.filter(function (x) { return x.notes.length; }).forEach(function (x) { x.notes.forEach(function (n) { out.push('- Step ' + x.n + ': "' + n + '"'); }); });
          if (hs.some(function (x) { return x.notes.length; })) out.push('');
        }
        var hq = l.quiz.filter(function (q) { return q.answered || q.flags; });
        if (hq.length) {
          out.push('### Quiz', '', '| Q | Question | Missed on first try | Confusing flags |', '|---|---|---|---|');
          hq.forEach(function (q) { out.push('| ' + q.n + ' | ' + q.question.replace(/\|/g, '/') + ' | ' + pct(q.missed, q.answered) + ' (' + q.missed + '/' + q.answered + ') | ' + q.flags + (q.flags ? ' (' + reasonText(q.reasons) + ')' : '') + ' |'); });
          out.push('');
          hq.forEach(function (q) { q.notes.forEach(function (n) { out.push('- Q' + q.n + ': "' + n + '"'); }); });
          if (hq.some(function (q) { return q.notes.length; })) out.push('');
        }
        if (l.hardest.length) { out.push('### "What was the hardest part?"', ''); l.hardest.forEach(function (t) { out.push('- ' + t.replace(/\s+/g, ' ')); }); out.push(''); }
        if (l.change.length) { out.push('### "What would make this lesson better?"', ''); l.change.forEach(function (t) { out.push('- ' + t.replace(/\s+/g, ' ')); }); out.push(''); }
      });
      return out.join('\n');
    }

    var h = ['<div class="page-head"><div><h1>Lesson feedback</h1><p class="muted">What students flagged as confusing, how they rated each lesson, ' +
      'and which quiz questions they missed on the first try. No names are shown or copied.</p><p class="row">' +
      (d.grades || []).map(function (g) { return '<a class="btn small' + (g.id === d.grade ? '' : ' ghost') + '" href="/teacher/feedback/' + E(g.id) + '">' + E(g.name) + '</a>'; }).join(' ') +
      '</p></div><div class="row"><button class="btn go" id="fb-copy" type="button">📋 Copy report for Claude</button>' +
      '<button class="btn ghost" id="fb-dl" type="button">⬇ Download .md</button></div></div>' +
      '<p class="muted small">Paste the report into Claude and ask it to improve the lessons. Student notes are copied as they typed them, so skim them for names first.</p>'];
    var any = false;
    d.lessons.forEach(function (l) {
      if (!hasData(l)) return;
      any = true;
      var hs = hotSteps(l).slice(0, 5), hq = hotQuiz(l);
      h.push('<section class="card fb-card"><div class="fb-head"><h2>' + E(l.number) + '. ' + E(l.title) + '</h2><span class="fb-stars">' +
        (l.rated ? FACES[Math.max(0, Math.round(l.avg) - 1)] + ' <b>' + l.avg + '</b> / 5 <small class="muted">(' + l.rated + ')</small>' : '<small class="muted">no ratings yet</small>') +
        '</span><button class="btn small ghost fb-one" type="button" data-id="' + E(l.id) + '">📋 Copy this lesson</button></div>' +
        '<p class="muted small">' + l.started + ' started · ' + l.finished + ' finished</p><div class="grid-2">');
      h.push('<div><h3>🤔 Confusing steps</h3>' + (hs.length ? '<ul class="fb-list">' + hs.map(function (x) {
        return '<li><b>Step ' + x.n + ':</b> ' + E(x.title) + ' <span class="fb-n">' + (x.flags ? x.flags + ' 🤔' : '') + (x.help ? ' ' + x.help + ' ✋' : '') + '</span>' +
          (x.flags ? '<small>' + E(reasonText(x.reasons)) + '</small>' : '') + x.notes.slice(0, 3).map(function (n) { return '<q>' + E(n) + '</q>'; }).join('') + '</li>';
      }).join('') + '</ul>' : '<p class="muted small">Nothing flagged.</p>') + '</div>');
      h.push('<div><h3>🧠 Quiz trouble</h3>' + (hq.length ? '<ul class="fb-list">' + hq.map(function (q) {
        return '<li><b>Q' + q.n + ':</b> ' + E(q.question) + ' <span class="fb-n">' + pct(q.missed, q.answered) + ' missed</span>' + (q.flags ? '<small>' + q.flags + ' 🤔 ' + E(reasonText(q.reasons)) + '</small>' : '') + '</li>';
      }).join('') + '</ul>' : '<p class="muted small">No question missed by 30% or more.</p>') + '</div></div>');
      var words = l.hardest.slice(0, 3).map(function (t) { return '<q>' + E(t) + '</q>'; }).concat(l.change.slice(0, 3).map(function (t) { return '<q class="change">' + E(t) + '</q>'; }));
      if (words.length) h.push('<h3>💬 In their words</h3><div class="fb-quotes">' + words.join('') + '</div>');
      h.push('</section>');
    });
    if (!any) h.push('<section class="card"><p class="muted">No feedback yet for this grade. Students flag confusing steps with 🤔 and rate each lesson at the end.</p></section>');
    main.innerHTML = h.join('');
    var copyText = function (text, btn) {
      var done = function () { var t = btn.textContent; btn.textContent = '✓ Copied'; setTimeout(function () { btn.textContent = t; }, 1600); };
      var fallback = function () { var ta = document.body.appendChild(document.createElement('textarea')); ta.value = text; ta.select(); try { document.execCommand('copy'); done(); } catch (e) { /* select it */ } ta.remove(); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    };
    document.getElementById('fb-copy').addEventListener('click', function () { copyText(markdown(), this); });
    document.querySelectorAll('.fb-one').forEach(function (b) { b.addEventListener('click', function () { copyText(markdown(b.dataset.id), b); }); });
    document.getElementById('fb-dl').addEventListener('click', function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([markdown()], { type: 'text/markdown' }));
      a.download = 'maker-lab-feedback-' + d.grade + '-' + d.generated + '.md';
      document.body.appendChild(a); a.click(); a.remove();
    });
  };

  // ---------------------------------------------------------------- 🐞 problem reports (from students, the teacher and page errors)
  pages.reports = function () {
    main.className = 'container wide';
    var show = 'new', K = d.kinds || {};
    var when = function (iso) { return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };
    function markdown(list) {
      var out = ['# Maker Lab problem reports', '', list.length + ' report(s) · student names removed · app version ' + ((list[0] || {}).version || '?'), '',
        'Please use these to find and fix bugs in the Maker Lab repository (Apps Script app in apps_script/, lessons in course/lessons/).', ''];
      list.forEach(function (b, i) {
        out.push('## ' + (i + 1) + '. ' + (K[b.kind] || b.kind) + ' · ' + b.at.slice(0, 16).replace('T', ' '), '');
        if (b.text) out.push('> ' + b.text.replace(/\n+/g, ' '), '');
        out.push('- Page: `' + b.page + '`' + (b.lesson_title ? ' · lesson ' + b.lesson_title + ' (`' + b.file + '`)' : '') +
          (b.stage ? ' · stage ' + b.stage : '') + (b.step_title ? ' · ' + b.step_title : ''));
        out.push('- Browser: ' + b.browser + ' · screen ' + b.screen + (b.lang && b.lang !== 'en' ? ' · language ' + b.lang : '') + ' · version ' + b.version);
        if (b.errors && b.errors.length) { out.push('- Page errors:'); b.errors.forEach(function (e) { out.push('  - `' + e.replace(/`/g, "'") + '`'); }); }
        out.push('');
      });
      return out.join('\n');
    }
    function draw() {
      var list = d.bugs.filter(function (b) { return show === 'all' || b.status === show; });
      var counts = { new: 0, fixed: 0 };
      d.bugs.forEach(function (b) { counts[b.status] = (counts[b.status] || 0) + 1; });
      var h = ['<div class="page-head"><div><h1>🐞 Problem reports</h1><p class="muted">What students reported with "Report a problem", plus page errors ' +
        'caught on their own. Students\' names are shown here but never copied into the report for Claude.</p><p class="row">' +
        [['new', 'New (' + counts.new + ')'], ['fixed', 'Fixed (' + counts.fixed + ')'], ['all', 'All (' + d.bugs.length + ')']].map(function (t) {
          return '<button type="button" class="btn small' + (t[0] === show ? '' : ' ghost') + '" data-show="' + t[0] + '">' + t[1] + '</button>';
        }).join(' ') + '</p></div><div class="row"><button class="btn go" id="bug-copy" type="button">📋 Copy for Claude</button></div></div>'];
      if (!list.length) h.push('<section class="card"><p class="muted">No ' + (show === 'all' ? '' : show + ' ') + 'reports. 🎉</p></section>');
      list.forEach(function (b) {
        h.push('<section class="card bug-card ' + E(b.status) + '"><div class="fb-head"><b class="bug-kind">' + E(K[b.kind] || b.kind) + '</b>' +
          '<span class="muted small">' + E(when(b.at)) + ' · <span translate="no">' + E(b.name) + '</span></span>' +
          '<span class="row"><button class="btn small ' + (b.status === 'fixed' ? 'ghost' : 'go') + '" type="button" data-id="' + E(b.id) + '" data-st="' + (b.status === 'fixed' ? 'new' : 'fixed') + '">' +
          (b.status === 'fixed' ? 'Mark new' : '✓ Fixed') + '</button><button class="btn small ghost" type="button" data-id="' + E(b.id) + '" data-st="deleted">Delete</button></span></div>' +
          (b.text ? '<p class="bug-text">' + E(b.text) + '</p>' : '') +
          '<p class="small muted">' + E(b.page) + (b.lesson_title ? ' · ' + E(b.lesson_title) : '') + (b.step_title ? ' · ' + E(b.step_title) : b.stage ? ' · ' + E(b.stage) : '') +
          (b.lang && b.lang !== 'en' ? ' · ' + E(b.lang) : '') + ' · ' + E(b.screen) + '</p>' +
          (b.errors && b.errors.length ? '<details><summary class="small">Page errors (' + b.errors.length + ')</summary><pre class="code-block small">' + E(b.errors.join('\n')) + '</pre></details>' : '') +
          '</section>');
      });
      main.innerHTML = h.join('');
      main.querySelectorAll('[data-show]').forEach(function (b) { b.addEventListener('click', function () { show = b.dataset.show; draw(); }); });
      main.querySelectorAll('[data-st]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.dataset.st === 'deleted' && !confirm('Delete this report?')) return;
          act(b, 'bugUpdate', [b.dataset.id, b.dataset.st], function (r) { d.bugs = r.bugs; draw(); });
        });
      });
      document.getElementById('bug-copy').addEventListener('click', function () {
        var text = markdown(list), btn = this;
        var ok = function () { btn.textContent = '✓ Copied'; setTimeout(function () { btn.textContent = '📋 Copy for Claude'; }, 1600); };
        var fallback = function () { var ta = document.body.appendChild(document.createElement('textarea')); ta.value = text; ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { /* select */ } ta.remove(); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback); else fallback();
      });
    }
    draw();
  };

  // 📊 The unit check report for one class: growth by student, question and standard, what it suggests, what isn't covered
  pages['check-report'] = function () {
    var c = d.cls, back = classBar(c.id, 'check') || '<a class="muted small" href="/teacher/classes/' + E(c.id) + '">← ' + E(c.name) + '</a>';
    if (d.none) { main.innerHTML = back + '<section class="card" style="padding:18px"><h1>📊 Unit check</h1><p>' + E(d.course_name) + ' has no unit check yet. Its questions go in <code>course/diagnostic.yaml</code>.</p></section>'; classBarWire(); return; }
    var T = d.totals, pct = function (v) { return v == null ? '<span class="muted">–</span>' : v + '%'; };
    var chg = function (a, b2) { if (a == null || b2 == null) return '<span class="muted">–</span>'; var g = b2 - a; return '<b class="chg ' + (g >= 10 ? 'up' : g < 0 ? 'down' : 'flat') + '">' + (g > 0 ? '+' : '') + g + '</b>'; };
    var of = function (n) { return n == null ? '–' : n + ' of ' + T.total + ' (' + Math.round(100 * n / T.total) + '%)'; };
    var h = [back + '<section class="card check-report-head"><h1>📊 ' + E(d.title) + ' <small class="muted">' + E(c.name) + '</small></h1>' +
      '<p class="muted">' + T.total + ' questions, about ' + d.minutes + ' minutes. Students answer the same questions before the unit and after it. It is not graded, and students never see the right answers.</p>' +
      '<p class="check-required"><b>An open check is required.</b> A student who has not done it gets the check in place of every page, with no menu, and lessons are refused until they hand it in. ' +
      'A student who is already working is stopped within about a minute. “Before the unit” starts out open for every class. Close a check to let absent students carry on without it.</p>' +
      '<div class="check-switches">' + ['pre', 'post'].map(function (w) {
        var on = d.open[w], name = w === 'pre' ? 'Before the unit' : 'After the unit';
        return '<div class="check-switch' + (on ? ' on' : '') + '"><b>' + name + '</b><span>' + (on ? '🟢 Open: students must do it before anything else' : '⚪ Closed') + '</span>' +
          '<button class="btn small' + (on ? ' ghost' : ' go') + '" type="button" data-open="' + w + '" data-on="' + (on ? '' : '1') + '">' + (on ? 'Close it' : 'Open it') + '</button>' +
          '<small class="muted">' + (w === 'pre' ? T.pre_n : T.post_n) + ' of ' + T.students + ' students have done it</small></div>';
      }).join('') + '</div><p class="small"><a href="/teacher/classes/' + E(c.id) + '/check/paper">🖨️ The questions on paper, with the answer key and standards</a> <span class="muted">· To try it as a student: 👀 Student view, then the banner on Home. Nothing is saved there.</span></p></section>'];
    if (!T.pre_n && !T.post_n) {
      h.push('<section class="card tip" style="padding:18px"><b>No answers yet.</b> While “Before the unit” is open, each student gets it the next time they open Maker Lab. Give the class about ' + d.minutes + ' minutes at the start of a period. The report fills in here.</section>');
    } else {
      // the headline numbers
      h.push('<div class="stat-tiles check-tiles"><div class="card stat"><span>📝</span><span class="big">' + T.both_n + '</span><small>did both checks</small></div>' +
        '<div class="card stat"><span>⬅️</span><span class="big">' + (T.pre_avg == null ? '–' : T.pre_avg) + '</span><small>average before, of ' + T.total + '</small></div>' +
        '<div class="card stat"><span>➡️</span><span class="big">' + (T.post_avg == null ? '–' : T.post_avg) + '</span><small>average after, of ' + T.total + '</small></div>' +
        '<div class="card stat"><span>📈</span><span class="big">' + (T.gain_avg == null ? '–' : (T.gain_avg > 0 ? '+' : '') + T.gain_avg) + '</span><small>average change, in questions</small></div></div>');
      if (T.both_n) h.push('<section class="card" style="padding:18px"><h2>Growth for your SLG</h2><p class="check-goal"><b>' + T.met_n + ' of ' + T.both_n + '</b> students (' + Math.round(100 * T.met_n / T.both_n) + '%) met the goal: ' + T.bar + ' or more of ' + T.total + ' (80%) after the unit, or ' + T.grow + ' or more questions (30 points) of growth.</p><p>Of the <b>' + T.both_n + '</b> students who did both checks:</p><ul class="check-bands">' +
        '<li><b>' + T.bands.up_big + '</b> got at least ' + T.big + ' more questions right</li><li><b>' + T.bands.up + '</b> got 1 to ' + (T.big - 1) + ' more right</li>' +
        '<li><b>' + T.bands.same + '</b> stayed the same</li><li><b>' + T.bands.down + '</b> got fewer right</li></ul>' +
        '<p><b>' + T.bar_pre + '</b> scored ' + T.bar + ' or more of ' + T.total + ' (80%) before the unit. <b>' + T.bar_post + '</b> did after it.</p>' +
        '<p class="small muted">The before and after numbers on this page use only the students who did both, so the same students are compared.</p></section>');
      else h.push('<p class="small muted">No student has done both checks yet, so there is no growth to show. The numbers below are from “' + (T.post_n ? 'After' : 'Before') + ' the unit” only.</p>');
      // what the numbers suggest
      if (d.findings.length) h.push('<section class="card" style="padding:18px"><h2>What this suggests for your teaching</h2><p class="small muted">Worked out from the numbers below. Use your own judgement: you know the class.</p><ul class="check-findings">' +
        d.findings.map(function (f) { return '<li class="' + E(f.kind) + '"><b>' + ({ good: '✅ ', fix: '🔧 ', watch: '👀 ', note: 'ℹ️ ' }[f.kind] || '') + E(f.title) + '.</b> ' + E(f.text) + '</li>'; }).join('') + '</ul></section>');
      // by standard
      h.push('<section class="card" style="padding:18px"><h2>By standard</h2><div class="table-wrap"><table class="check-table"><thead><tr><th>Standard</th><th>Taught in</th><th>Questions</th><th>Before</th><th>After</th><th>Change</th></tr></thead><tbody>' +
        d.standards.map(function (x) {
          return '<tr class="' + (x.post != null && x.post < 60 ? 'low' : '') + '"><td><b>' + E(x.code) + '</b> <small class="muted">' + E(x.topic) + '</small><br><small>' + E(x.text) + '</small></td>' +
            '<td>' + x.lessons.length + (x.lessons.length === 1 ? ' lesson' : ' lessons') + (x.choice_only ? '<br><small class="warn-text">only in lessons students choose</small>' : '') + '</td>' +
            '<td>' + (x.questions || '<small class="muted">none</small>') + '</td><td>' + pct(x.pre) + '</td><td>' + pct(x.post) + '</td><td>' + chg(x.pre, x.post) + '</td></tr>';
        }).join('') + '</tbody></table></div><p class="small muted">Percent of answers that were right. A standard with one question is one question: read it with care.</p></section>');
      // by question
      h.push('<section class="card" style="padding:18px"><h2>By question</h2><div class="table-wrap"><table class="check-table"><thead><tr><th>#</th><th>Question</th><th>Before</th><th>After</th><th>Change</th><th>“I don\'t know yet”</th><th>Most common wrong answer</th></tr></thead><tbody>' +
        d.questions.map(function (q) {
          return '<tr class="' + (q.post != null && q.post < 60 ? 'low' : '') + '"><td>' + q.n + '</td><td>' + q.q + (q.code ? '<pre class="check-code small" translate="no">' + E(q.code) + '</pre>' : '') +
            '<small class="muted">✔ ' + q.right + ' · ' + E(q.standard) + ' · taught in ' + q.lessons.map(function (l) { return E(l.title); }).join(', ') +
            (q.reached == null ? '' : ' · ' + q.reached + ' of ' + (T.both_n || T.post_n) + ' finished one') + '</small></td>' +
            '<td>' + pct(q.pre) + '</td><td>' + pct(q.post) + '</td><td>' + chg(q.pre, q.post) + '</td><td>' + pct(q.dk_pre) + ' → ' + pct(q.dk_post) + '</td>' +
            '<td>' + (q.wrong ? q.wrong.text + ' <small class="muted">(' + q.wrong.pct + '%)</small>' : '<span class="muted">–</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div></section>');
    }
    // by student, with the table to copy
    var tsv = ['Student\tBefore (of ' + T.total + ')\tAfter (of ' + T.total + ')\tChange\tMet the goal'].concat(d.students.map(function (x) {
      return x.name + '\t' + (x.pre == null ? '' : x.pre) + '\t' + (x.post == null ? '' : x.post) + '\t' + (x.gain == null ? '' : x.gain) + '\t' + (x.met == null ? '' : x.met ? 'yes' : 'no');
    })).join('\n');
    h.push('<section class="card" style="padding:18px"><h2>By student</h2><div class="table-wrap"><table class="check-table students"><thead><tr><th>Student</th><th>Before</th><th>After</th><th>Change</th><th>Met the goal</th><th></th></tr></thead><tbody>' +
      d.students.map(function (x) {
        var again = function (w, has) { return has ? '<button class="linkish small" type="button" data-reset="' + w + '" data-email="' + E(x.email) + '">let them redo ' + (w === 'pre' ? 'before' : 'after') + '</button>' : ''; };
        return '<tr><td><a href="/teacher/classes/' + E(c.id) + '/students/' + encodeURIComponent(x.email) + '" data-name></a></td><td>' + of(x.pre) + '</td><td>' + of(x.post) + '</td>' +
          '<td>' + (x.gain == null ? '<span class="muted">–</span>' : '<b class="chg ' + (x.gain > 0 ? 'up' : x.gain < 0 ? 'down' : 'flat') + '">' + (x.gain > 0 ? '+' : '') + x.gain + '</b>') + '</td>' +
          '<td>' + (x.met == null ? '<span class="muted">–</span>' : x.met ? '✅ yes' : 'not yet') + '</td>' +
          '<td>' + [again('pre', x.pre != null), again('post', x.post != null)].filter(Boolean).join(' · ') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p><button class="btn small" id="check-copy" type="button">📋 Copy this table for a spreadsheet</button> <span class="small muted" id="check-copied" role="status"></span></p>' +
      '<textarea id="check-tsv" class="check-tsv" readonly rows="3" aria-label="The table, to paste into a spreadsheet"></textarea></section>');
    // what the unit does not cover
    var one = d.standards.filter(function (x) { return x.lessons.length === 1; }), noQ = d.standards.filter(function (x) { return !x.questions; }), pick = d.standards.filter(function (x) { return x.choice_only; });
    var codes = function (list) { return list.map(function (x) { return '<b>' + E(x.code) + '</b> ' + E(x.topic); }).join(', '); };
    var taughtN = d.standards.filter(function (x) { return x.lessons.length; }).length;
    h.push('<section class="card" style="padding:18px"><h2>Standards coverage</h2><p>This unit teaches <b>' + taughtN + '</b> of the <b>' + d.framework_total + '</b> grade 6-8 standards in the Massachusetts DLCS framework.</p><ul class="check-cover">' +
      (one.length ? '<li><b>Taught in only one lesson</b> (thin coverage): ' + codes(one) + '</li>' : '') +
      (pick.length ? '<li><b>Only in lessons students choose</b> (some students never meet them): ' + codes(pick) + '</li>' : '') +
      (noQ.length ? '<li><b>Taught, but no question checks them</b> (look at students\' projects for these): ' + codes(noQ) + '</li>' : '') + '</ul>' +
      '<details class="check-untaught"><summary>The ' + (d.framework_total - taughtN) + ' standards this unit does not teach</summary>' + d.not_taught.map(function (t) {
        return '<h3>' + E(t.topic) + '</h3><ul>' + t.standards.map(function (x) { return '<li><b>' + E(x.code) + '</b> ' + E(x.text) + '</li>'; }).join('') + '</ul>';
      }).join('') + '</details><p class="small muted">Not teaching a standard in this unit is not a problem by itself: another unit or grade may cover it.</p></section>');
    main.innerHTML = h.join(''); classBarWire();
    main.querySelectorAll('[data-name]').forEach(function (a, i) { a.textContent = d.students[i].name; });       // a name is text, never HTML
    document.getElementById('check-tsv').value = tsv;
    document.getElementById('check-copy').addEventListener('click', function () {
      var box = document.getElementById('check-tsv'), said = document.getElementById('check-copied');
      box.focus(); box.select();
      var ok = function () { said.textContent = 'Copied. Paste it into a Google Sheet.'; }, no = function () { said.textContent = 'Press Ctrl+C to copy the text in the box.'; };
      try { navigator.clipboard.writeText(tsv).then(ok, function () { try { if (document.execCommand('copy')) ok(); else no(); } catch (e) { no(); } }); } catch (e) { no(); }
    });
    main.querySelectorAll('[data-open]').forEach(function (b2) {
      b2.addEventListener('click', function () { act(b2, 'setDiagnostic', [c.id, b2.getAttribute('data-open'), !!b2.getAttribute('data-on')]); });
    });
    main.querySelectorAll('[data-reset]').forEach(function (b2) {
      b2.addEventListener('click', function () {
        if (!window.confirm('Delete this student\'s answers for this check, so they can do it again?')) return;
        act(b2, 'resetDiagnostic', [c.id, b2.getAttribute('data-email'), b2.getAttribute('data-reset')]);
      });
    });
  };

  // 🖨️ The unit check on paper: the student sheet, then the answer key with the standard each question checks
  pages['check-paper'] = function () {
    var L = 'ABCD', h = ['<a class="muted small no-print" href="/teacher/classes/' + E(d.cls.id) + '/check">← Unit check report</a>' +
      '<p class="no-print"><button class="btn" id="paper-print" type="button">🖨️ Print</button> <span class="small muted">The student sheet comes first. The answer key starts on a new page.</span></p>' +
      '<section class="card paper"><h1>' + E(d.title) + '</h1><p class="paper-name">Name: ______________________ &nbsp; Class: ______ &nbsp; ☐ Before the unit &nbsp; ☐ After the unit</p>' +
      '<p><b>This is not graded.</b> Circle one answer for each question. If you do not know, circle <b>E</b>. Please don\'t guess.</p>'];
    d.questions.forEach(function (q) {
      h.push('<div class="paper-q"><p><b>' + q.n + '.</b> ' + q.q + '</p>' + (q.code ? '<pre class="paper-code" translate="no">' + E(q.code) + '</pre>' : '') + '<ol type="A">' +
        q.choices.map(function (ch) { return '<li>' + ch + '</li>'; }).join('') + '<li>I don\'t know yet</li></ol></div>');
    });
    h.push('</section><section class="card paper paper-key"><h1>' + E(d.title) + ': answer key</h1><p class="muted">' + E(d.course_name) + ' · ' + d.questions.length + ' questions, about ' + d.minutes + ' minutes · Massachusetts DLCS standards (2016), grades 6-8</p>' +
      '<table class="check-table"><thead><tr><th>#</th><th>Answer</th><th>Area</th><th>Standard</th><th>Taught in</th></tr></thead><tbody>' + d.questions.map(function (q) {
        return '<tr><td>' + q.n + '</td><td><b>' + L[q.answer] + '</b> ' + q.choices[q.answer] + '</td><td>' + E(q.area) + '</td><td><b>' + E(q.standard) + '</b><br><small>' + E(q.standard_text) + '</small></td><td><small>' + E(q.lessons.join(', ')) + '</small></td></tr>';
      }).join('') + '</tbody></table><p class="small muted">On a Chromebook the choices are in a different order for each student. On paper they are in this order.</p></section>');
    main.innerHTML = h.join('');
    document.getElementById('paper-print').addEventListener('click', function () { window.print(); });
  };

  pages.standards = function () {
    var h = ['<h1>MA DLCS standards</h1><p class="muted">What each lesson covers, and how.</p>'];
    d.lessons.forEach(function (l) {
      h.push('<section class="card" style="padding:16px;margin-bottom:14px"><h2><span class="grade-tag">' + E(l.course || '') + '</span> ' + E(l.number) + '. ' + E(l.title) + '</h2><ul>' +
        l.standards.map(function (st) { return '<li><b>' + E(st.code) + '</b> ' + E(st.text) + '<br><small class="muted">In this lesson: ' + E(st.how) + '</small></li>'; }).join('') + '</ul></section>');
    });
    main.innerHTML = h.join('');
  };

  // ---------------------------------------------------------------- class display (projector)
  pages.screen = function () {
    main.innerHTML = '<div id="screen-root"></div>';
    var id = d.cls.id;
    window.ClassScreen.start({
      classId: id, className: d.cls.name, backHref: '/teacher/classes/' + id, units: d.units, refreshMs: 20000,
      load: function () { return ML.run('screenData', id); },
      save: function (body) { return ML.run('screenSave', id, body); },
      arcade: function (action, minutes) { return ML.run('arcadeClass', id, action, minutes); },
      help: function () { return ML.run('helpList', id); },
      helped: function (who) { return ML.run('helpResolve', id, who); },
    });
  };

  window.MLStart = function () {
    d = ML.data || {};                           // again each time: a page can also be drawn in place of another (shim.js)
    main = document.getElementById('main');
    if (pages[ML.page]) pages[ML.page]();
    if (window.RobotAvatar) window.RobotAvatar.renderAll();
    if (window.Visuals) window.Visuals.renderAll();
    ML.fixLinks(document);
    if (window.MLTranslate) window.MLTranslate.start();
    if (window.MLReview) window.MLReview.start();
    try { if (sessionStorage.getItem('ml-reopen-prefs')) { sessionStorage.removeItem('ml-reopen-prefs'); window.MLPrefs.open(); } } catch (e) { /* fine */ }
  };
})();
