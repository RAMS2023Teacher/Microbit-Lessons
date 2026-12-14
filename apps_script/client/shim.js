/* Connects the pages to the Apps Script server.
 *  - fetch('/api/...') becomes google.script.run.api(path, body), one request at a time, with back-to-back saves
 *    to the same place merged so a slow save can never overwrite a newer one.
 *  - links like /lessons/x become ?p=/lessons/x on this web app's address.
 *  - most moves between pages ask the server only for the next page's data and draw it in place (ML.go below),
 *    because loading the whole site again takes several seconds at school.
 *  - draws the top bar. */
(function () {
  'use strict';
  var ML = window.ML || {};

  // Every server call goes through the one function every version has: api(). ML.run('createClass', ...) becomes
  // api('/api/run', {fn: 'createClass', args: [...]}) and the server picks the function (40_api.js, RUN_).
  // All calls wait in ONE line (one request at a time per browser), identical waiting requests are shared, and
  // "busy" answers (Google's "too many simultaneous invocations", a lock timeout, the server's BUSY) are tried again
  // with growing, spread-out waits. Those errors mean the request did not run, so trying again is safe.
  var BUSY = /simultaneous|too many|BUSY|lock|try again later|invoked too many|quota|service unavailable|timed out/i;
  var queue = Promise.resolve(), waiting = 0, pendingRun = {}, pending = null;
  function rawApi(path, body) {
    return new Promise(function (ok, no) {
      google.script.run.withSuccessHandler(ok).withFailureHandler(function (e) { no(new Error((e && e.message) || String(e))); }).api(path, body);
    });
  }
  function busyNote(on) {
    var n = document.getElementById('busy-note');
    if (!n && on) { n = document.createElement('div'); n.id = 'busy-note'; n.className = 'busy-note'; n.textContent = '⏳ Busy… saving your work'; document.body.appendChild(n); }
    if (n) n.hidden = !on;
  }
  function attempt(path, body, n) {
    return rawApi(path, body).then(function (r) {
      if (r && r.status === 503) throw new Error((r.body && r.body.error) || 'BUSY');
      return r;
    }).catch(function (e) {
      if (n < 5 && BUSY.test(e.message)) {
        busyNote(true);
        var wait = 1200 * Math.pow(1.8, n) + Math.random() * 1500;
        return new Promise(function (r) { setTimeout(r, wait); }).then(function () { return attempt(path, body, n + 1); });
      }
      if (BUSY.test(e.message)) throw new Error('Maker Lab is very busy right now. Your work is safe. Wait a few seconds and try again.');
      throw e;
    });
  }
  function inLine(fn) {
    waiting++;
    var p = queue.catch(function () {}).then(fn);
    var done = function () { if (--waiting === 0) busyNote(false); };
    queue = p.then(done, done);
    return p;
  }
  function seeHold(r) { if (r && r.body && r.body.check_due && ML.holdCheck) ML.holdCheck(); return r; }   // the server refused: a unit check comes first
  function callApi(path, body) { return inLine(function () { return attempt(path, body, 0); }).then(seeHold); }
  function run(name) {
    var args = Array.prototype.slice.call(arguments, 1);
    if (name === 'api') return callApi(args[0], args[1]);
    var key = name + '|' + JSON.stringify(args);
    if (pendingRun[key]) return pendingRun[key];                   // the same request is already waiting: share it
    var p = callApi('/api/run', JSON.stringify({ fn: name, args: args })).then(function (r) {
      if (r && r.body && r.body.ok) return r.body.value;
      throw new Error((r && r.body && r.body.error) || 'Something went wrong.');
    });
    pendingRun[key] = p;
    var clear = function () { delete pendingRun[key]; };
    p.then(clear, clear);
    return p;
  }
  ML.run = run;
  // A call nobody waits for (the teacher's daily backup): outside the line, never tried again, never an error.
  ML.background = function (name) {
    var args = Array.prototype.slice.call(arguments, 1);
    return rawApi('/api/run', JSON.stringify({ fn: name, args: args })).then(function (r) { return r && r.body && r.body.ok ? r.body.value : null; }, function () { return null; });
  };

  // ------------------------------------------------------------ fetch
  function apiCall(path, body) {
    var key = path + '|' + (body.i === undefined ? '' : body.i);
    if (pending && pending.key === key && !pending.started && !body.submit && !/quiz|partner|shop|arcade|help|feedback/.test(path)) {
      Object.keys(body).forEach(function (k) { pending.body[k] = body[k]; });      // merge saves that haven't started yet
      return pending.promise;
    }
    var job = { key: key, body: body, started: false };
    job.promise = inLine(function () {
      job.started = true;
      if (pending === job) pending = null;
      return attempt(path, JSON.stringify(job.body), 0).then(seeHold);
    });
    pending = job;
    return job.promise;
  }
  function response(status, body) {
    return { ok: status < 400, status: status, json: function () { return Promise.resolve(body); } };
  }
  var realFetch = window.fetch ? window.fetch.bind(window) : null;
  window.fetch = function (url, opts) {
    url = String(url);
    if (url.indexOf('/api/') === 0) {
      var body = {};
      try { body = opts && opts.body ? JSON.parse(opts.body) : {}; } catch (e) { body = {}; }
      if (!opts || !opts.method || opts.method === 'GET') body = {};
      return apiCall(url, body).then(function (r) { return response(r.status, r.body); },
        function (e) { return response(500, { ok: false, error: (e && e.message) || 'Could not reach Maker Lab.' }); });
    }
    return realFetch(url, opts);
  };
  /** POST to the lesson API; resolves with the response body. */
  ML.api = function (path, body) {
    return window.fetch(path, { method: 'POST', body: JSON.stringify(body || {}) }).then(function (r) { return r.json(); });
  };

  // ------------------------------------------------------------ links
  ML.href = function (path) {
    var hash = '', i = path.indexOf('#');
    if (i >= 0) { hash = path.slice(i); path = path.slice(0, i); }
    return ML.base + '?p=' + encodeURIComponent(path) + hash;
  };
  // The page lives in a sandboxed frame that may only move the whole tab right after a click. After a slow save the
  // click is "too old" and Chrome refuses (problem reports: "does not have permission to navigate the target frame").
  // Then we show a button instead: tapping it is a fresh click, so the link always works.
  function hardGo(path, note) {
    var url = ML.href(path);
    try { window.top.location.href = url; } catch (e) { goButton(url, note); }
  }
  ML.go = function (path, note) {
    if (softOk(path)) softGo(path, { note: note }); else hardGo(path, note);
  };

  // ------------------------------------------------------------ moving between pages in place
  // Only between the simple pages below. Lessons, the arcade, the class display, a unit check and reviewing one
  // student's work always load in full: they keep timers and unsaved work that must start clean.
  // If anything about an in-place move goes wrong, the link loads the old way.
  var SIMPLE = { dashboard: 1, catalog: 1, map: 1, profile: 1, help: 1, 'robot-body': 1, 'robot-help': 1, 'code-cards': 1, 'teacher-home': 1, classroom: 1, student: 1, 'review-queue': 1,
                 'gc-import': 1, google: 1, feedback: 1, reports: 1, standards: 1, videos: 1, 'check-report': 1 };
  var FULL_LOAD = new RegExp('^[/](lessons[/]|arcade|student-view[/]|exit-student-view|check[/]|teacher[/]review[/][^/]+[/])|[/]screen$|[/]check[/]paper$');
  var hist = null;
  try { hist = window.google && google.script && google.script.history && google.script.history.push ? google.script.history : null; } catch (e) { hist = null; }
  var navId = 0, navUser = false, leaving = [];
  /** A page with a timer of its own says how to stop it when the page is left in place. */
  ML.onLeave = function (fn) { leaving.push(fn); };
  function softOk(path) {
    return !!hist && !ML.hold && SIMPLE[ML.page] === 1 && typeof path === 'string' && path.charAt(0) === '/' && path.indexOf('#') < 0 && !FULL_LOAD.test(path);
  }
  function waitNote(on) {
    var n = document.getElementById('nav-wait'), m = document.getElementById('main');
    if (!n && on) { n = document.createElement('div'); n.id = 'nav-wait'; n.className = 'nav-wait'; n.setAttribute('role', 'status'); n.innerHTML = '<i></i><span class="sr-only">Loading the page</span>'; document.body.appendChild(n); }
    if (n) n.hidden = !on;
    if (m) { m.classList.toggle('nav-leaving', !!on); if (on) m.setAttribute('aria-busy', 'true'); else m.removeAttribute('aria-busy'); }
  }
  // o.user: the person clicked a link (it wins over a page reloading itself). o.back: the Back button (the address is already right).
  function softGo(path, o) {
    o = o || {};
    if (navUser && !o.user && !o.back) return;                        // a clicked link is already on its way
    var id = ++navId;
    navUser = !!(o.user || o.back);
    waitNote(true);
    callApi('/api/page', JSON.stringify({ path: path })).then(function (r) {
      if (id !== navId) return;
      var b = r && r.status === 200 ? r.body : null;
      if (b && b.ml && b.ml.hold) { navUser = false; waitNote(false); ML.holdCheck(); return; }      // a required unit check came first
      if (!b || !b.ml || b.ml.build !== ML.build || !(SIMPLE[b.ml.page] === 1 || b.ml.page === 'error' || b.ml.page === 'join')) throw new Error('full load');
      navUser = false;
      draw(b, o);
    }).catch(function () {
      if (id !== navId) return;
      navUser = false; waitNote(false);
      hardGo(path, o.note);
    });
  }
  function draw(b, o) {
    var same = b.ml.path === ML.path, y = window.pageYOffset || 0;
    leaving.splice(0).forEach(function (fn) { try { fn(); } catch (e) { /* a stopped timer is all we wanted */ } });
    ['page', 'path', 'teacher', 'nav', 'hold', 'preview', 'data', 'classes'].forEach(function (k) { ML[k] = b.ml[k]; });
    var old = document.getElementById('main'), fresh = document.createElement('main');      // a new element: the old page's listeners go with the old one
    fresh.id = 'main'; fresh.className = b.mainClass || 'container';
    old.parentNode.replaceChild(fresh, old);
    waitNote(false);
    topbar();
    if (!same && !o.back) { try { hist.push({ p: ML.path }, { p: ML.path }); } catch (e) { hist = null; } }
    if (window.MLStart) window.MLStart();
    if (ML.data && ML.data.rewards && window.showRewards) window.showRewards(ML.data.rewards);
    if (ML.data && ML.data.arcade_state) ML.arcadePill(ML.data.arcade_state);
    if (same) window.scrollTo(0, y);
    else { window.scrollTo(0, 0); fresh.setAttribute('tabindex', '-1'); try { fresh.focus({ preventScroll: true }); } catch (e) { /* fine */ } }
  }
  if (hist && hist.setChangeHandler) {
    try {
      hist.setChangeHandler(function (e) {                             // Back and Forward
        var p = (e && e.location && e.location.parameter && e.location.parameter.p) || '/';
        if (softOk(p)) softGo(p, { back: true }); else hardGo(p);
      });
    } catch (e) { /* Back then loads the page the old way */ }
  }
  document.addEventListener('click', function (ev) {
    if (ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    var a = ev.target && ev.target.closest ? ev.target.closest('a[data-path]') : null;
    if (!a || a.getAttribute('target') !== '_top' || a.hasAttribute('download')) return;
    var path = a.getAttribute('data-path');
    if (!softOk(path)) return;
    ev.preventDefault();
    softGo(path, { user: true });
  });
  function goButton(url, note) {
    var box = document.getElementById('go-box');
    if (!box) { box = document.createElement('div'); box.id = 'go-box'; box.className = 'go-box'; box.setAttribute('role', 'dialog'); document.body.appendChild(box); }
    box.innerHTML = '<div class="go-card"><p></p><a class="btn go big" target="_top">Continue ▶</a></div>';
    box.querySelector('p').textContent = note || 'All saved. Tap Continue to load the page.';
    box.querySelector('a').setAttribute('href', url);
    box.querySelector('a').focus();
  }
  // A sandboxed frame on another origin may set top.location.href but can't call top.location.reload().
  ML.reload = function (note) { ML.go(ML.path || '/', typeof note === 'string' ? note : ''); };
  function fixLinks(root) {
    var links = (root || document).querySelectorAll('a[href^="/"]:not([href^="//"])');
    for (var i = 0; i < links.length; i++) {
      var a = links[i], path = a.getAttribute('href');
      a.setAttribute('href', ML.href(path));
      a.setAttribute('data-path', path);
      if (!a.getAttribute('target')) a.setAttribute('target', '_top');
    }
  }
  ML.fixLinks = fixLinks;
  new MutationObserver(function () { fixLinks(document); }).observe(document.documentElement, { childList: true, subtree: true });
  // In-page links (#something) would follow <base target="_top"> and load a blank page: keep them in the page.
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href^="#"]') : null;
    if (!a || ev.defaultPrevented) return;
    ev.preventDefault();
    var el = document.getElementById(a.getAttribute('href').slice(1));
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, true);

  // ------------------------------------------------------------ helpers for pages.js and lesson.js
  ML.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  ML.avatarAttr = function (a) { return ML.esc(JSON.stringify(a || {})); };

  // ------------------------------------------------------------ top bar
  function topbar() {
    var bar = document.getElementById('topbar'), d = ML.data || {}, h = [];
    if (!bar) return;
    h.push('<a class="brand" href="/" translate="no"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>Maker Lab</a><nav>');
    var more = [], moreHere = false;
    (ML.nav || []).forEach(function (n) {
      var here = n[0] === ML.path || (n[0] !== '/' && ML.path.indexOf(n[0]) === 0);
      var a = '<a href="' + n[0] + '"' + (here ? ' class="here"' : '') + '>' + ML.esc(n[1]) + '</a>';
      if (n[2]) { more.push(a); moreHere = moreHere || here; } else h.push(a);
    });
    // the pages a teacher opens less often, folded under one button so the menu stays on one line
    if (more.length) h.push('<span class="nav-more"><button type="button" id="nav-more" class="nav-more-btn' + (moreHere ? ' here' : '') +
      '" aria-haspopup="true" aria-expanded="false" aria-controls="nav-more-menu">More ▾</button><span class="nav-more-menu" id="nav-more-menu" hidden>' + more.join('') + '</span></span>');
    if (!ML.teacher && d.level && !ML.hold) {
      h.push('<a class="usermenu-lite" href="/me" title="My robot &amp; badges"><span class="nav-avatar" data-avatar="' + ML.avatarAttr(d.avatar) +
        '" data-size="30"></span><span class="nav-xp"><b id="nav-level">Lv ' + d.level.level + '</b><span class="nav-xp-bar"><i id="nav-xp-fill" style="width:' +
        d.level.pct + '%"></i></span></span> <span translate="no">' + ML.esc(d.name || '') + '</span></a>');
    }
    h.push('<button type="button" class="prefs-btn" id="prefs-open" translate="no" title="Display settings and language" aria-label="Display settings and language">Aa</button>' +
      '<button type="button" class="sound-toggle" id="sound-toggle" title="Sound on or off"></button></nav>');
    bar.innerHTML = h.join('');
    var pb = document.getElementById('prefs-open');
    if (window.MLPrefs) pb.addEventListener('click', function () { window.MLPrefs.open(); }); else pb.remove();
    var mb = document.getElementById('nav-more'), mm = document.getElementById('nav-more-menu');
    if (mb) {
      var shut = function () { mm.hidden = true; mb.setAttribute('aria-expanded', 'false'); };
      mb.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!mm.hidden) return shut();
        mm.hidden = false; mb.setAttribute('aria-expanded', 'true');
      });
      mm.addEventListener('click', function (e) { if (e.target.closest('a')) shut(); });
      bar.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mm.hidden) { shut(); mb.focus(); } });
      if (!topbar.wired) { topbar.wired = true; document.addEventListener('click', function () { var m = document.getElementById('nav-more-menu'), b = document.getElementById('nav-more'); if (m && !m.hidden) { m.hidden = true; b.setAttribute('aria-expanded', 'false'); } }); }
    }
    var st = document.getElementById('sound-toggle');
    var drawSound = function () { var off = window.SFX && window.SFX.muted(); st.textContent = off ? '🔇' : '🔊'; st.setAttribute('aria-label', off ? 'Turn sound on' : 'Turn sound off'); };
    if (window.SFX) { drawSound(); st.addEventListener('click', function () { window.SFX.toggle(); drawSound(); }); } else st.remove();
  }
  // "Arcade open" in the top bar, while the teacher has the arcade open and the student has play time (35_arcade.js)
  ML.arcadePill = function (st) {
    var bar = document.querySelector('#topbar nav'), pill = document.getElementById('nav-arcade');
    if (!bar || ML.teacher) return;
    if (!st || !st.can_play) { if (pill) pill.remove(); return; }
    if (!pill) {
      pill = document.createElement('a');
      pill.id = 'nav-arcade'; pill.className = 'arcade-pill'; pill.setAttribute('href', ML.href('/arcade')); pill.setAttribute('target', '_top');
      bar.insertBefore(pill, bar.firstChild);
    }
    pill.textContent = '🎮 Arcade open · ' + Math.floor(st.bank / 60) + ':' + String(st.bank % 60).padStart(2, '0') + ' to play';
  };

  ML.updateLevel = function (lv) {
    if (!lv) return;
    var b = document.getElementById('nav-level'), f = document.getElementById('nav-xp-fill');
    if (b) b.textContent = 'Lv ' + lv.level;
    if (f) f.style.width = lv.pct + '%';
  };

  topbar();
  if (ML.preview) {                              // 👀 student view: always show how to get out
    var bar = document.createElement('div');
    bar.className = 'preview-bar';
    bar.innerHTML = '👀 <b>Student view</b>: ' + ML.esc(ML.preview.cls) + ' (' + ML.esc(ML.preview.grade) + '). This is what students see; nothing is saved. ' +
      '<a class="btn small" href="/exit-student-view">Exit student view</a>';
    document.body.insertBefore(bar, document.body.firstChild);
  }
  // ------------------------------------------------------------ 📊 a required unit check (server: 33_diagnostic.js)
  // While a check is open and not handed in, the server sends the check for every page and refuses lesson work. A
  // student who was already on a page when the teacher opened it finds out here: from a refused save, or from asking
  // the server now and then. The box can't be closed. Its button is a real click, so the tab is allowed to load.
  ML.holdCheck = function () {
    if (ML.hold || ML.teacher || ML.preview || document.getElementById('check-hold')) return;
    var box = document.createElement('div');
    box.id = 'check-hold'; box.className = 'go-box check-hold'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'check-hold-title');
    box.innerHTML = '<div class="go-card"><div class="big-icon" aria-hidden="true">📊</div><h2 id="check-hold-title">Time for the unit check</h2>' +
      '<p>Your teacher opened it for the whole class. It comes first, and it is not graded. You come back to this page when you hand it in.</p>' +
      '<a class="btn go big" target="_top">Start the check ▶</a></div>';
    box.querySelector('a').setAttribute('href', ML.href(ML.path || '/'));
    document.body.appendChild(box);
    box.querySelector('a').focus();
    document.addEventListener('keydown', function (e) {                // keep the keyboard on the one button
      if (e.key === 'Tab' || e.key === 'Escape') { e.preventDefault(); box.querySelector('a').focus(); }
    }, true);
  };
  if (!ML.teacher && !ML.preview && !ML.hold && ML.data && ML.data.check_watch) {
    var askedAt = Date.now();                                           // the page itself was just checked by the server
    var askCheck = function () {
      if (document.hidden || document.getElementById('check-hold') || Date.now() - askedAt < 40000) return;
      askedAt = Date.now();
      ML.api('/api/check', {}).then(function (r) { if (r && r.due) ML.holdCheck(); }).catch(function () {});
    };
    setInterval(askCheck, 45000 + Math.floor(Math.random() * 15000));   // spread out, so a class doesn't all ask at once
    document.addEventListener('visibilitychange', function () { if (!document.hidden) askCheck(); });
  }

  var fb = document.getElementById('footer-bug');
  if (fb) { if (window.MLBugs) fb.addEventListener('click', function () { window.MLBugs.open(); }); else fb.remove(); }
  if (ML.data && ML.data.arcade_state && ML.path !== '/arcade') ML.arcadePill(ML.data.arcade_state);
  fixLinks(document);
  var firstRewards = function () { if (window.showRewards && ML.data && ML.data.rewards) window.showRewards(ML.data.rewards); };
  if (document.readyState === 'complete') setTimeout(firstRewards, 0);        // the code is unpacked after the page loads
  else window.addEventListener('load', firstRewards);
  window.ML = ML;
})();
