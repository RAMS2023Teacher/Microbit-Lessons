/* Class display for the projector: time left in class, the question of the day (the lesson's
 * essential question), a race track of where everyone is (with their robot), the standards in play, and recent wins. Shared by the Flask site and the Apps Script version:
 *   ClassScreen.start({ classId, className, backHref, units, load: () => Promise<data>, save: (settings) => Promise<data> })
 * Everything a student typed is put on the page with textContent, never as HTML. */
(function () {
  'use strict';

  function start(C) {
    const root = document.getElementById('screen-root');
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    let data = null;

    // ----- page skeleton (static markup only) -----
    root.innerHTML = '<div class="screen-stage" id="screen-stage">' +
      '<header class="screen-head"><div><h1 id="screen-class"></h1><p id="screen-lesson"></p></div>' +
      '<div class="screen-goal" id="screen-goal" hidden><div class="goal-top"><b>🎯 Class goal today</b><span id="goal-num"></span></div>' +
      '<div class="goal-bar"><i id="goal-fill"></i></div><div class="goal-note" id="goal-note"></div></div>' +
      '<b id="screen-total" class="screen-total"></b><div class="screen-tools">' +
      '<button type="button" class="help-pill" id="help-pill" hidden></button>' +
      '<button type="button" class="btn small ghost" id="bell-test" title="Help sound: click once so this computer can play it">🔔</button>' +
      '<button type="button" class="btn small arcade-btn" id="arcade-toggle">🎮 Open arcade</button>' +
      '<button type="button" class="btn small ghost" id="set-open">⚙ Set up</button>' +
      '<button type="button" class="btn small ghost" id="set-full">⛶ Full screen</button>' +
      '<a class="btn small ghost" id="screen-exit">Exit</a></div></header>' +
      '<section class="help-dock" id="help-dock" hidden><h2>✋ Needs help</h2><ul id="help-list"></ul></section>' +
      '<p class="screen-offline" id="screen-offline" hidden>Can\'t reach Maker Lab. Retrying…</p>' +
      '<p class="screen-offline" id="screen-fullhint" hidden>Press your keyboard\'s full-screen key (or F11) to fill the screen.</p>' +
      '<section class="card screen-setup" id="screen-setup" hidden><div class="setup-head"><h2>⚙ Set up</h2>' +
      '<button type="button" class="setup-x" id="set-close" aria-label="Close set up">✕</button></div>' +
      '<label class="field"><span>Today\'s lesson</span><select id="set-lesson"></select></label>' +
      '<label class="field"><span>Question of the day</span><textarea id="set-question" rows="2" maxlength="300" ' +
      'placeholder="Leave blank to use the lesson\'s essential question."></textarea></label>' +

      '<div class="grid-3 screen-set-grid"><label class="field"><span>Class ends at (for "time left")</span><input type="time" id="set-bell"></label>' +
      '<label class="field"><span>Show students as</span><select id="set-names"><option value="first">First names</option>' +
      '<option value="robot">Robot names</option></select></label>' +
      '<label class="field"><span>XP</span><select id="set-xp"><option value="each">Each student and class total</option>' +
      '<option value="total">Class total only</option><option value="hide">Hide XP</option></select></label>' +
      '<label class="field"><span>Class XP goal for today</span><input type="number" id="set-goal" min="0" step="50" ' +
      'placeholder="Auto: 60 per student"><small class="muted">0 turns the goal off</small></label>' +
      '<label class="field"><span>Show progress as</span><select id="set-view"><option value="track">Race track</option><option value="lab">🤖 Robot lab (the robot build)</option><option value="teams">🏆 Team leaderboard (the robot build)</option><option value="cycle">🔁 Robot lab, then leaderboard (takes turns)</option>' +
      '<option value="cards">Cards</option></select></label></div>' +
      '<div class="row"><button type="button" class="btn" id="set-save">Save</button><button type="button" class="btn ghost" id="set-done">Done</button>' +
      '<span class="muted small" id="set-status"></span></div></section>' +
      '<div class="screen-grid"><div class="screen-left"><section class="card screen-roster" aria-label="Where everyone is">' +
      '<div class="screen-roster-head"><h2 id="roster-title">Where everyone is</h2><span class="muted screen-turn" id="screen-turn" hidden></span><span class="muted" id="screen-counts"></span></div>' +
      '<div class="screen-students" id="screen-students"></div><div class="track-wrap" id="screen-track"></div><div class="lab-wrap" id="screen-lab" hidden></div><div class="teams-wrap" id="screen-teams" hidden></div>' +
      '<div class="track-elsewhere" id="screen-elsewhere"></div></section>' +
      '<section class="card"><h2>🎯 Standards we\'re working on</h2><ul class="screen-stds" id="screen-standards"></ul></section></div>' +
      '<aside class="screen-side">' +
      '<section class="card screen-timer" aria-label="Time"><div class="screen-clock-label" id="clock-label">Time left in class</div>' +
      '<div id="timer-big" class="timer-big" role="timer">--:--</div>' +
      '<div class="screen-now" id="clock-note"></div>' +
      '<div class="screen-bell-quick" id="bell-quick" hidden><label>Class ends at <input type="time" id="bell-quick-in"></label>' +
      '<button type="button" class="btn small" id="bell-quick-go">Count down</button></div>' +
      '</section>' +
      '<section class="card"><h2>❓ Question of the day</h2><p class="screen-big" id="screen-question"></p>' +
      '<p class="screen-bigidea" id="screen-bigidea"></p></section>' +
      '<section class="card screen-dues-card" id="screen-dues-card" hidden><h2>📅 Due dates</h2><ul class="screen-dues" id="screen-dues"></ul></section>' +
      '<section class="card"><h2 id="wins-title">🏆 Recent wins</h2><ul class="screen-wins" id="screen-wins"></ul></section>' +
      '</aside></div></div>';
    const $ = (id) => document.getElementById(id);
    $('screen-class').textContent = C.className || 'Class';
    const nameLen = (C.className || '').length;                  // long class names shrink instead of being cut off
    if (nameLen > 22) $('screen-class').style.fontSize = Math.max(1.05, 2.1 - (nameLen - 22) * 0.045) + 'rem';
    $('screen-exit').setAttribute('href', C.backHref || '/');
    $('set-lesson').appendChild(el('option', '', 'Automatic: the lesson most students are on')).value = '';
    (C.units || []).forEach((u) => {
      const g = $('set-lesson').appendChild(el('optgroup'));
      g.label = u.title;
      u.lessons.forEach((l) => { const o = g.appendChild(el('option', '', `${l.number}. ${l.title}`)); o.value = l.id; });
    });

    // ----- where everyone is -----
    function tile(s, showXp) {
      const t = el('div', `screen-tile ${s.status}${helpWho.has(s.who) ? ' needs-help' : ''}`);
      t.dataset.who = s.who || '';
      if (s.idle) { t.classList.add('zzz'); t.title = `No clicks or typing for ${s.idle} min`; }
      const av = t.appendChild(el('div', 'screen-avatar'));
      av.innerHTML = window.RobotAvatar.svg(s.avatar, 76);   // drawn from known parts, not typed text
      const info = t.appendChild(el('div', 'screen-who'));
      info.appendChild(el('b', '', s.name));
      if (window.RobotAvatar.card(s.avatar)) info.insertAdjacentHTML('beforeend', window.RobotAvatar.card(s.avatar, 'tiny'));
      info.appendChild(el('span', '', s.where));
      const meter = info.appendChild(el('span', 'meter'));
      meter.appendChild(el('i')).style.width = s.pct + '%';
      if (showXp) info.appendChild(el('small', '', `⚡ ${s.xp} XP · Lv ${s.level || 1}`));
      return t;
    }
    const ago = (iso) => {
      const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
      return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
    };
    // ----- race track: one stop per section of today's lesson; each robot sits where its student is -----
    const lastPos = {};
    function racer(st, moved) {
      const r = el('div', 'racer' + (moved ? ' moved' : '') + (st.status === 'waiting' ? ' idle' : '') + (helpWho.has(st.who) ? ' needs-help' : ''));
      r.dataset.who = st.who || '';
      const av = r.appendChild(el('div', 'racer-bot'));
      av.innerHTML = window.RobotAvatar.svg(st.avatar, 96);
      const info = r.appendChild(el('div', 'racer-info'));
      const nm = info.appendChild(el('b', '', st.name));
      nm.style.setProperty('--fit', st.name.length > 6 ? (6.5 / st.name.length).toFixed(3) : 1);   // long names shrink to fit
      if (window.RobotAvatar.card(st.avatar)) {
        info.insertAdjacentHTML('beforeend', window.RobotAvatar.card(st.avatar, 'racer-card'));
        const badge = av.appendChild(el('span', 'card-badge s-' + (st.avatar.card_style || 'plain'), String(st.avatar.card_text).split(' ')[0]));   // the card's emoji, for when the words don't fit
        badge.title = st.avatar.card_text;
      }
      if (data.settings.xp === 'each') info.appendChild(el('small', '', `Lv ${st.level || 1}`));
      r.title = `${st.name}${st.avatar && st.avatar.card_text ? ' (' + st.avatar.card_text + ')' : ''}: ${st.where}`;
      if (st.idle) { r.classList.add('zzz'); r.title += ` · no clicks or typing for ${st.idle} min`; }
      return r;
    }
    // Robots are as big as they can be while the busiest stop still fits on the screen.
    function fitRacers(wrap, track, lanes) {
      const fits = (b) => {
        track.style.setProperty('--bot', b + 'px');
        track.classList.toggle('small-bots', b < 56);
        const bottom = wrap.getBoundingClientRect().bottom - 4;   // screen coordinates, so the display's scaling doesn't matter
        return lanes.every((l) => !l.lastElementChild || l.lastElementChild.getBoundingClientRect().bottom <= bottom);
      };
      let lo = 24, hi = 120;                                   // biggest size that still fits, measured on the page
      while (lo < hi) { const mid = Math.ceil((lo + hi) / 2 / 2) * 2; if (fits(mid)) lo = mid; else hi = mid - 2; }
      fits(lo);
    }
    function renderTrack() {
      const wrap = $('screen-track'), stops = data.track || [], n = stops.length;
      wrap.textContent = '';
      // The Build stop is split into one stop per step, so the class spreads out along the track instead of piling up.
      const bi = stops.findIndex((x) => x.key === 'build'), steps = bi >= 0 ? Math.max(1, (data.lesson || {}).steps || 1) : 0;
      const cols = [{ icon: '🚦', name: 'Start' }];
      const first = {};                                        // stage index -> its first column
      stops.forEach((x, k) => {
        first[k] = cols.length;
        if (k === bi && steps > 1) for (let i = 0; i < steps; i++) cols.push({ step: i + 1, name: 'Step ' + (i + 1), icon: x.icon });
        else cols.push(x);
      });
      first[n] = cols.length;
      cols.push({ icon: '🏁', name: 'Finish!' });
      const track = wrap.appendChild(el('div', 'track'));
      track.style.setProperty('--cols', cols.length);
      const lanes = cols.map((c, i) => {
        const col = track.appendChild(el('div', 'track-col' + (i === 0 ? ' start' : i === cols.length - 1 ? ' finish' : '') + (c.step ? ' step' : '')));
        const head = col.appendChild(el('div', 'track-stop'));
        head.appendChild(el('span', 'track-icon', c.step ? String(c.step) : c.icon));
        head.appendChild(el('span', 'track-name', c.name));
        return col.appendChild(el('div', 'track-lane'));
      });
      const elsewhere = [];
      data.students.forEach((st) => {
        if (st.done == null && st.elsewhere) { elsewhere.push(st); return; }
        // on a stage's stop = working on that stage; in Build, on the stop of the step they're on; all done = finish line
        let pos = st.done == null ? 0 : st.done >= n ? first[n] : first[st.done];
        if (st.done === bi && steps > 1) pos += Math.max(0, Math.min(steps - 1, st.step || 0));
        const moved = lastPos[st.name] != null && pos > lastPos[st.name];
        lastPos[st.name] = pos;
        lanes[pos].appendChild(racer(st, moved));
      });
      lanes.forEach((lane) => { if (lane.children.length) lane.parentElement.classList.add('busy'); });
      // busy stops get more room; empty Build steps are just a narrow tick on the track
      track.style.minWidth = '0';
      // Stops with students share the width (up to 190px each before any extra goes to the crowded ones, more for a crowd); empty stops are
      // just their icon, and empty Build steps a small tick. A stop that is wide enough shows each student as a row
      // (robot, then name and calling card beside it), two rows across if it's very wide; narrow stops stack them.
      const layout = () => {
        if (!track.isConnected) return;
        const total = track.clientWidth, count = lanes.map((l) => l.children.length), busyN = count.filter(Boolean).length;
        const fixed = count.map((c, i) => (c ? 0 : cols[i].step ? 14 : 50)), free = total - fixed.reduce((x, y) => x + y, 0);
        const base = Math.min(190, free / Math.max(1, busyN)), extra = Math.max(0, free - base * busyN), kids = count.reduce((x, y) => x + y, 0) || 1;
        const px = count.map((c, i) => (c ? base + extra * c / kids : fixed[i]));
        track.style.gridTemplateColumns = px.map((w) => w.toFixed(1) + 'px').join(' ');
        // Three ways to draw the class, best first: (1) robots with the name and the whole calling card underneath,
        // when there's room for good-sized robots; (2) one student per row, robot then name and card beside it;
        // (3) rows with each card shown as its emoji on the robot, when the words would be cut off.
        const bot = () => parseFloat(track.style.getPropertyValue('--bot')) || 0, hasCards = !!track.querySelector('.racer-card');
        const cut = () => [...track.querySelectorAll('.racer-card')].some((c) => c.scrollWidth > c.clientWidth + 1 || c.scrollHeight > c.clientHeight + 1);
        const rows = (on) => lanes.forEach((l, i) => l.parentElement.classList.toggle('rows', on && count[i] > 0 && px[i] >= 114));
        track.classList.remove('card-icons');
        rows(false); fitRacers(wrap, track, lanes);
        if (bot() < 56 || (hasCards && cut())) {
          rows(true); fitRacers(wrap, track, lanes);
          if (hasCards && (cut() || bot() < 34)) { track.classList.add('card-icons'); fitRacers(wrap, track, lanes); }
        }
        track.querySelectorAll('.racer b').forEach((nm) => {     // names shrink until they fit their stop, instead of being cut off
          let f = parseFloat(nm.style.getPropertyValue('--fit')) || 1;
          nm.dataset.fit = nm.dataset.fit || f;
          f = parseFloat(nm.dataset.fit);
          nm.style.setProperty('--fit', f);
          while (nm.scrollWidth > nm.clientWidth && f > 0.42) { f -= 0.06; nm.style.setProperty('--fit', f.toFixed(2)); }
        });
      };
      layout();
      const refit = layout;                                    // again once fonts and layout settle
      requestAnimationFrame(refit);
      setTimeout(refit, 600);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
      const box = $('screen-elsewhere');
      box.textContent = '';
      if (elsewhere.length) {
        box.appendChild(el('b', '', 'On other lessons: '));
        elsewhere.forEach((st) => {
          const chip = box.appendChild(el('span', 'else-chip'));
          chip.appendChild(el('span', 'else-bot')).innerHTML = window.RobotAvatar.svg(st.avatar, 26);
          chip.appendChild(el('span', '', `${st.name} · ${st.elsewhere.split('.')[0]}`));
          chip.title = st.elsewhere;
        });
      }
    }

    // 🏁 every robot team, in a race to finish its three robot parts. The bar is the track: XP earned out of the XP
    // the three parts are worth (server: teamBoard_ in 45_teacher.js). The team furthest along is first.
    function renderTeams() {
      const box = $('screen-teams'), T = data.teams;
      box.textContent = '';
      if (!T.rows.length) { box.appendChild(el('p', 'teams-empty', 'No robot teams yet. Teams show up here when students choose their team in step 1 of the robot build.')); return; }
      const list = box.appendChild(el('ol', 'teams-list'));
      T.rows.forEach((r) => {
        const li = list.appendChild(el('li', 'team-row' + (r.place <= 3 && r.xp ? ' top' + r.place : '') + (r.done ? ' done' : '') + (r.finished ? ' finished' : '')));
        li.appendChild(el('span', 'team-place', r.place === 1 && r.xp ? '🥇' : r.place === 2 && r.xp ? '🥈' : r.place === 3 && r.xp ? '🥉' : String(r.place)));
        const bots = li.appendChild(el('span', 'team-bots'));
        r.avatars.forEach((a) => { bots.appendChild(el('span', 'team-bot')).innerHTML = window.RobotAvatar.svg(a, 40); });
        const who = li.appendChild(el('div', 'team-who'));
        const name = who.appendChild(el('b', 'team-name', r.team || r.people.join(' & ')));
        name.setAttribute('translate', 'no');
        const sub = who.appendChild(el('small', 'team-sub'));
        sub.appendChild(el('span', 'team-robot', '🤖 ' + (r.robot || 'no robot name yet')));
        if (r.team) sub.appendChild(el('span', 'team-people', ' · ' + r.people.join(', ')));
        if (r.challenge) {
          const ch = sub.appendChild(el('span', 'team-challenge', ' · ' + r.challenge.icon));
          ch.appendChild(el('span', 'team-challenge-name', ' ' + r.challenge.name));
          ch.title = r.challenge.name;
        }
        const parts = li.appendChild(el('span', 'team-parts'));
        parts.textContent = r.parts.join(' ') + (r.pending ? ' ⏳' + (r.pending > 1 ? '×' + r.pending : '') : '') + (r.done ? ' 🚀' : r.final_waiting ? ' 🚀⏳' : '');
        parts.title = r.parts.length + ' parts built' + (r.pending ? ', ' + r.pending + ' waiting for review' : '') + (r.done ? ', robot assembled' : '');
        const bar = li.appendChild(el('span', 'team-bar'));
        li.style.setProperty('--pct', r.pct + '%');
        bar.appendChild(el('i')).style.width = r.pct + '%';
        bar.title = r.pct + '% of the way to ' + T.parts + ' finished parts';
        const xp = li.appendChild(el('b', 'team-points', String(r.xp)));
        xp.appendChild(el('small', 'team-goal', r.finished ? ' 🏁' : ' / ' + r.goal));
        xp.title = r.xp + ' XP of ' + r.goal;
      });
      const P = T.xp;
      box.appendChild(el('p', 'teams-key', `🏁 Race to finish ${T.parts} robot parts. XP: ${P.mission} mission · ${P.step} each step · ${P.quiz} quiz · ${P.ship} turned in · ${P.complete} approved` +
        (T.no_team ? ` · ${T.no_team} student${T.no_team === 1 ? ' has' : 's have'} no team yet` : '')));
    }
    // 👀 Every team is on the screen at once, each in a row of the same size, so the teams at the bottom are seen as
    // much as the ones at the top. The box has a fixed height (the display is a 1600×900 stage), so as the class grows
    // the rows get smaller, then the list goes to two columns and to three (it reads down each column). A class too
    // big even for that is shrunk as a whole. Nothing is ever cut off or scrolled away.
    function fitTeams() {
      const box = $('screen-teams'), list = box.querySelector('.teams-list');
      if (!list || box.hidden) return;
      const n = list.children.length;
      // the robots' column is as wide as the biggest team needs, so the names line up and no space is wasted
      list.style.setProperty('--bots', Math.max(1, ...Array.from(list.children).map((li) => li.querySelectorAll('.team-bot').length)));
      list.style.zoom = '';
      if (!box.clientHeight) return;                                  // not on the screen yet: the next refresh fits it
      const fits = () => box.scrollHeight <= box.clientHeight + 1;
      const tries = [[1, ''], [1, 'many'], [2, 'cols'], [2, 'cols many'], [3, 'cols many tight']];
      for (let i = 0; i < tries.length; i++) {
        const cols = tries[i][0];
        list.className = 'teams-list ' + tries[i][1];
        list.style.gridTemplateRows = cols > 1 ? `repeat(${Math.ceil(n / cols)}, auto)` : '';
        list.style.setProperty('--cols', cols);
        list.setAttribute('data-cols', cols);
        if (fits()) return;
      }
      for (let k = 0; k < 6 && !fits(); k++) {                        // still too tall: shrink the whole list until it fits
        const z = parseFloat(list.style.zoom) || 1, over = box.scrollHeight - box.clientHeight;
        list.style.zoom = Math.max(.3, z * (list.offsetHeight - over - 2) / list.offsetHeight).toFixed(3);
      }
    }

    // 🔁 "Takes turns": the robot lab and the team leaderboard swap by themselves, so one screen shows both.
    // With only one of them to show (no robot plan, or lab.js missing) it stays on that one.
    let turn = 'lab';
    function canTurn() { return data.settings.view === 'cycle' && !!data.lab && !!window.RobotLab && !!data.teams; }
    function shownView() {
      if (data.settings.view !== 'cycle') return data.settings.view;
      if (canTurn()) return turn;
      return data.teams ? 'teams' : data.lab && window.RobotLab ? 'lab' : 'track';
    }
    function takeTurn() {
      if (document.hidden || !data || !canTurn()) return;
      turn = turn === 'lab' ? 'teams' : 'lab';
      render();
    }

    function render() {
      const view = shownView();
      const cards = view === 'cards';
      const lab = view === 'lab' && !!data.lab && !!window.RobotLab;                      // 🤖 the robot build (lib/lab.js)
      const teams = view === 'teams' && !!data.teams;                                     // 🏆 the robot teams, by points
      const box = $('screen-students');
      box.textContent = '';
      box.hidden = !cards;
      $('screen-track').hidden = cards || lab || teams;
      $('screen-elsewhere').hidden = cards || lab || teams;
      $('screen-lab').hidden = !lab;
      $('screen-teams').hidden = !teams;
      if (teams) renderTeams();
      if (!data.students.length) (cards ? box : lab ? $('screen-lab') : teams ? $('screen-teams') : $('screen-track')).textContent = 'No students in this class yet.';
      if (cards) data.students.forEach((s) => box.appendChild(tile(s, data.settings.xp === 'each')));
      else if (lab && data.students.length) {
        const r = window.RobotLab.render($('screen-lab'), data, { helpWho });
        $('roster-title').textContent = `🤖 Robot lab: ${r.parts} of ${r.of} parts built`;
      } else if (data.students.length && !teams) renderTrack();
      if (teams) $('roster-title').textContent = '🏆 Team leaderboard';
      else if (!lab) $('roster-title').textContent = cards ? 'Where everyone is' : `🏎️ Race to the finish: ${data.lesson.number}. ${data.lesson.title}`;
      $('screen-turn').hidden = !canTurn();                            // 🔁 says what is coming, so the swap is no surprise
      $('screen-turn').textContent = canTurn() ? (turn === 'lab' ? '🔁 Next: 🏆 leaderboard' : '🔁 Next: 🤖 robot lab') : '';
      const n = (st) => data.students.filter((s) => s.status === st).length;
      $('screen-counts').textContent = data.students.length ? `${n('working')} working · ${n('done')} done · ${n('waiting')} not started` + (data.students.some((x) => x.idle) ? ` · 💤 ${data.students.filter((x) => x.idle).length} idle` : '') : '';
      $('screen-total').hidden = data.settings.xp === 'hide';
      $('screen-total').textContent = `⚡ ${data.total_xp} class XP`;
      const g = data.goal;
      $('screen-goal').hidden = !g;
      if (g) {
        const pct = Math.min(100, Math.round(100 * g.today / g.target)), hit = g.today >= g.target;
        $('goal-num').textContent = `${g.today.toLocaleString()} / ${g.target.toLocaleString()} XP`;
        $('goal-fill').style.width = pct + '%';
        $('screen-goal').classList.toggle('hit', hit);
        $('goal-note').textContent = hit ? '🎉 Goal reached! Great work, everyone!' :
          `${(g.target - g.today).toLocaleString()} XP to go · every step, quiz and ship counts`;
      }
      $('screen-lesson').textContent = data.lesson ? `Today: ${data.lesson.number}. ${data.lesson.title}` : '';
      $('screen-question').textContent = data.question || 'Add a question in ⚙ Set up.';
      $('screen-bigidea').textContent = data.big_idea || '';
      const stds = $('screen-standards');
      stds.textContent = '';
      (data.standards || []).forEach((st) => {
        const li = stds.appendChild(el('li'));
        const top = li.appendChild(el('div', 'std-top'));
        top.appendChild(el('b', 'std-code', st.code));
        if (st.students) top.appendChild(el('span', 'std-count', `${st.students} student${st.students === 1 ? '' : 's'}`));
        li.appendChild(el('div', 'std-text', st.text));
        li.title = st.lessons.join(', ');
      });
      if (!(data.standards || []).length) stds.appendChild(el('li', 'muted', 'This lesson has no standards listed.'));
      // 📅 due dates: what was due in the last few days (at most one), then what is coming up; four rows at most
      const dues = data.dues || [], past = dues.filter((x) => x.left < 0).slice(-1), next = dues.filter((x) => x.left >= 0);
      const shownDues = past.concat(next).slice(0, 4), dueList = $('screen-dues');
      $('screen-dues-card').hidden = !shownDues.length;
      dueList.textContent = '';
      shownDues.forEach((x) => {
        const li = dueList.appendChild(el('li', x.left < 0 ? 'past' : x.left === 0 ? 'today' : x.left === 1 ? 'soon' : ''));
        const day = new Date(x.due + 'T12:00:00');
        li.appendChild(el('span', 'due-day', day.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })));
        li.appendChild(el('span', 'due-what', x.icon + ' ' + x.title));
        li.appendChild(el('b', 'due-left', x.left === 0 ? 'Today' : x.left === 1 ? 'Tomorrow' : x.left > 1 ? 'in ' + x.left + ' days' : x.left === -1 ? 'Yesterday' : -x.left + ' days ago'));
      });
      const later = past.length + next.length - shownDues.length;
      if (later > 0) dueList.appendChild(el('li', 'more muted', '+ ' + later + ' more later'));
      const wins = $('screen-wins');
      wins.textContent = '';
      drawArcade();
      if (!(data.wins || []).length) wins.appendChild(el('li', 'muted', 'Badges, finished lessons and perfect quizzes show up here.'));
      (data.wins || []).slice(0, shownDues.length ? Math.max(2, 5 - shownDues.length) : 5).forEach((w) => {
        const li = wins.appendChild(el('li'));
        li.appendChild(el('span', 'win-icon', w.icon));
        li.appendChild(el('span', 'win-text', w.text));
        li.appendChild(el('small', 'muted', ago(w.at)));
      });
      fillSetup();
      drawClock();
      if (shownDues.length) {     // the due dates took room in the side column: show fewer wins if it no longer fits the screen
        const side = document.querySelector('.screen-side'), over = () => side.getBoundingClientRect().bottom > window.innerHeight - 4;
        while (over() && wins.children.length > 1) wins.lastChild.remove();
        const more = dueList.querySelector('.more');
        if (over() && more) more.remove();
      }
      fitTeams();                 // last: the room the board has depends on the cards around it, which are filled in above
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitTeams());   // the display font is taller than the fallback

    // ----- Robot Rush: closed unless the teacher opens it here (or on the class page) -----
    let arcadeEnd = null;
    const arcadeOpen = () => arcadeEnd && arcadeEnd > Date.now();
    function drawArcade() {
      const a = data && data.arcade;
      if (a) arcadeEnd = a.open ? Date.now() + a.seconds_left * 1000 : null;
      const btn = $('arcade-toggle');
      btn.classList.toggle('on', !!arcadeOpen());
      btn.textContent = arcadeOpen() ? '🎮 Arcade open · Close' : '🎮 Open arcade';
    }
    $('arcade-toggle').addEventListener('click', async () => {
      const btn = $('arcade-toggle');
      btn.disabled = true;
      try {
        if (arcadeOpen()) {
          if (!confirm('Close the arcade? Students keep the play time they saved.')) return;
          await C.arcade('close');
        } else {
          const bell = bellSeconds();                 // open until the bell when it's set, otherwise for an hour
          await C.arcade('open', bell ? Math.max(5, Math.ceil(bell / 60)) : 60);
        }
        await refresh();
      } catch (e) {
        alert((e && e.message) || 'Could not change the arcade.');
      } finally { btn.disabled = false; }
    });

    // ----- ✋ help requests: checked every few seconds, a doorbell for each new one -----
    let helpWho = new Set(), seenHelp = null;
    const minsAgo = (iso) => { const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000)); return m < 1 ? 'just now' : m + ' min'; };
    function drawHelp(list) {
      list = list || [];
      const keys = list.map((r) => r.who + '|' + r.at);
      if (seenHelp && keys.some((k) => !seenHelp.has(k)) && window.SFX) window.SFX.play('help');
      seenHelp = new Set(keys);
      helpWho = new Set(list.map((r) => r.who));
      document.querySelectorAll('[data-who]').forEach((n) => n.classList.toggle('needs-help', helpWho.has(n.dataset.who)));
      const pill = $('help-pill'), dock = $('help-dock'), ul = $('help-list');
      pill.hidden = dock.hidden = !list.length;
      pill.textContent = `✋ ${list.length} need${list.length === 1 ? 's' : ''} help`;
      ul.textContent = '';
      list.forEach((r) => {
        const li = ul.appendChild(el('li'));
        li.appendChild(el('span', 'else-bot')).innerHTML = window.RobotAvatar.svg(r.avatar, 40);
        const info = li.appendChild(el('div', 'help-info'));
        info.appendChild(el('b', '', r.name));
        info.appendChild(el('span', '', r.where));
        if (r.note) info.appendChild(el('q', '', r.note));
        li.appendChild(el('small', 'muted', minsAgo(r.at)));
        const ok = li.appendChild(el('button', 'btn small go', '✓ Helped'));
        ok.type = 'button';
        ok.addEventListener('click', async () => { ok.disabled = true; try { drawHelp(await C.helped(r.who)); } catch (e) { ok.disabled = false; } });
      });
    }
    async function pollHelp() {
      if (!C.help || document.hidden) return;                      // never from a background tab
      try { drawHelp(await C.help()); } catch (e) { /* try again next time */ }
    }
    $('help-pill').addEventListener('click', () => $('help-dock').scrollIntoView({ block: 'nearest' }));
    $('bell-test').addEventListener('click', () => { if (window.SFX) { if (window.SFX.muted()) window.SFX.toggle(); window.SFX.play('help'); } });
    setInterval(pollHelp, 10000);                                  // 10 s: fast enough to notice, light on the server

    async function refresh() {
      if (document.hidden) return;
      try {
        data = await C.load();
        $('screen-offline').hidden = true;
        render();
        drawHelp(data.help);
      } catch (e) {
        $('screen-offline').hidden = false;
      }
    }

    // ----- setup panel: only the teacher needs this, so it stays closed -----
    let filled = false;
    function fillSetup() {
      if (filled) return;
      filled = true;
      $('set-lesson').value = data.auto_lesson ? '' : data.lesson.id;
      $('set-question').value = data.settings.question || '';
      $('set-names').value = data.settings.names;
      $('set-xp').value = data.settings.xp;
      $('set-bell').value = data.settings.bell || '';
      $('set-view').value = data.settings.view || 'track';
      $('set-goal').value = data.settings.goal === '' || data.settings.goal == null ? '' : data.settings.goal;
    }
    async function save(extra) {
      $('set-status').textContent = 'Saving…';
      try {
        data = await C.save(Object.assign({
          lesson_id: $('set-lesson').value, question: $('set-question').value, view: $('set-view').value,
          names: $('set-names').value, xp: $('set-xp').value, bell: $('set-bell').value, goal: $('set-goal').value,
        }, extra || {}));
        $('set-status').textContent = 'Saved ✓';
        render();
      } catch (e) {
        $('set-status').textContent = 'Could not save: ' + ((e && e.message) || 'try again');
      }
    }
    const closeSetup = () => { $('screen-setup').hidden = true; };
    $('set-open').addEventListener('click', (e) => { e.stopPropagation(); $('screen-setup').hidden = !$('screen-setup').hidden; });
    $('set-close').addEventListener('click', closeSetup);
    $('set-done').addEventListener('click', closeSetup);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSetup(); });
    document.addEventListener('click', (e) => {            // a click anywhere else on the display closes it
      if (!$('screen-setup').hidden && !$('screen-setup').contains(e.target) && e.target !== $('set-open')) closeSetup();
    });
    $('set-save').addEventListener('click', async () => { await save(); setTimeout(closeSetup, 700); });
    $('set-lesson').addEventListener('change', () => save());
    $('set-view').addEventListener('change', () => save());
    $('set-full').addEventListener('click', () => {
      const d = document;
      if (d.fullscreenElement) { d.exitFullscreen(); return; }
      const go = d.documentElement.requestFullscreen && d.fullscreenEnabled !== false ? d.documentElement.requestFullscreen() : Promise.reject();
      Promise.resolve(go).catch(() => {      // Apps Script's frame doesn't allow it: say how instead
        $('screen-fullhint').hidden = false;
        setTimeout(() => { $('screen-fullhint').hidden = true; }, 6000);
      });
    });

    // ----- the clock: time left until the bell (or the time now) -----
    const fmt = (s) => `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    function bellSeconds() {
      const b = data && data.settings.bell;
      if (!b || !/^\d{1,2}:\d{2}$/.test(b)) return null;
      const [h, m] = b.split(':').map(Number), end = new Date();
      end.setHours(h, m, 0, 0);
      return Math.max(0, Math.ceil((end - Date.now()) / 1000));
    }
    const clockText = (d) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    function drawClock() {
      const bell = bellSeconds(), now = clockText(new Date());
      const big = $('timer-big');
      if (bell !== null) {
        const end = new Date(new Date().setHours(...data.settings.bell.split(':').map(Number), 0, 0));
        $('clock-label').textContent = bell > 0 ? 'Time left in class' : 'Class is over';
        big.textContent = fmt(bell);
        big.classList.remove('clock');
        big.classList.toggle('over', bell === 0);
        big.classList.toggle('soon', bell > 0 && bell <= 300);
        $('clock-note').textContent = `Now ${now}  ·  Class ends ${clockText(end)}`;
        $('bell-quick').hidden = true;
      } else {
        $('clock-label').textContent = 'Time now';
        big.textContent = now;
        big.classList.remove('over', 'soon');
        big.classList.add('clock');
        $('clock-note').textContent = '';
        $('bell-quick').hidden = !data;
      }
    }
    $('bell-quick-go').addEventListener('click', () => {
      const v = $('bell-quick-in').value;
      if (!/^\d{1,2}:\d{2}$/.test(v)) return;
      $('set-bell').value = v;
      save({ bell: v });
    });
    setInterval(drawClock, 250);
    drawClock();

    // ----- always fit the screen: lay out at 1600×900 and scale, like a slide -----
    const W = 1600, H = 900;
    function fit() {
      const k = Math.min(window.innerWidth / W, window.innerHeight / H);
      const stage = $('screen-stage');
      stage.style.transform = `scale(${k})`;
      stage.style.left = `${Math.max(0, (window.innerWidth - W * k) / 2)}px`;
      stage.style.top = `${Math.max(0, (window.innerHeight - H * k) / 2)}px`;
    }
    window.addEventListener('resize', fit);
    document.addEventListener('fullscreenchange', fit);
    fit();

    refresh();
    setInterval(refresh, C.refreshMs || 20000);
    setInterval(takeTurn, C.turnMs || 20000);                       // 🔁 each view gets 20 seconds
    document.addEventListener('visibilitychange', refresh);
  }

  window.ClassScreen = { start };
})();
