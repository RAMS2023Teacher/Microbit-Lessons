/* The no-scroll version of a lesson (course/simple/*.yaml): one small action on each screen, and nothing to scroll.
 * lesson.js opens it when the class uses it, or when a teacher tries it at /lessons/<id>/simple. The screens run in one
 * line: mission, every build step, the quiz one question at a time, then shipping. Steps are saved under the same
 * numbers as the full version, so a student's work, XP and review are the same in both.
 *   SimpleLesson.html(d)   the page frame        SimpleLesson.start(h)   draws the screens; h is lesson.js's toolbox */
(function () {
  'use strict';
  const PINS = ['VCC', 'Trig', 'Echo', 'GND'], ROWS = [26, 27, 28, 29];
  const SHARE = /^https:\/\/(makecode\.microbit\.org|makecode\.com)\/\S+$/i;

  function start(h) {
    const { d, L, S, E, C, $, api, ML } = h, D = d.simple, stage = $('stage-view'), KEY = 'ml:simple:' + L.id;
    const store = (v) => { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
    const row = (i) => S.steps[i] || (S.steps[i] = { tests: [], answer: '', fields: [], done: false });
    const flat = (html) => String(html || '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    const passed = new Set(), taps = {};
    function codeOf(c, all) {                               // a screen that shows the lesson's own code says only which lines
      const f = c.from; if (!f) return;
      const src = f.keep.map((n) => all[n - 1]);
      c.code = f.show.map((n) => [n, src[n - 1], f.new.includes(n) ? 1 : 0]);
      c.copy = f.copy === 'all' ? src.join('\n') : f.copy ? f.new.map((n) => src[n - 1]).join('\n') : '';
    }
    D.steps.forEach((cards, i) => cards.forEach((c) => codeOf(c, (L.build[i].code || '').split('\n'))));
    D.addons.forEach((a) => { a.copy = a.copy || L.ship.extensions[a.ext].code; a.code = a.copy.split('\n').map((x, k) => [k + 1, x, 1]); });
    let at = 0, helpOn = !!d.help, helpTimer = null, busy = false, picks = [], quiz = null, addon = null, oldLink = false;
    const sentLink = S.share || '';
    Object.keys(S.ext || {}).some((k) => { addon = S.ext[k] ? D.addons.find((a) => a.ext === +k) || null : null; return !!addon; });

    // ------------------------------------------------------------ every screen, in order
    const list = [{ id: 'intro', stage: 'mission', draw: intro }, { id: 'parts', stage: 'mission', draw: parts }];
    if (!ML.teacher) list.push({ id: 'partner', stage: 'mission', draw: partnerScreen });
    list[list.length - 1].leave = async () => { if (h.stages().mission) return true; return ok(await api('mission', { simple: true })); };
    D.steps.forEach((cards, i) => cards.forEach((c, j) => list.push({ id: `s${i}.${j}`, stage: 'build', step: i, card: c, no: j, of: cards.length,
      draw: { do: doScreen, tap: tapScreen, number: numberScreen, write: numberScreen, pick: pickOne, sensor: sensorScreen }[c.kind], leave: j === cards.length - 1 ? () => saveStep(i) : null })));
    L.quiz.forEach((q, i) => list.push({ id: 'q' + i, stage: 'quiz', q: i, draw: quizScreen, leave: i === L.quiz.length - 1 ? gradeQuiz : null }));
    list.push({ id: 'score', stage: 'quiz', draw: scoreScreen },
      { id: 'pick', stage: 'ship', draw: pickScreen }, { id: 'addon', stage: 'ship', draw: addonScreen },
      { id: 'sentence', stage: 'ship', draw: sentenceScreen, leave: saveShip }, { id: 'share', stage: 'ship', draw: shareScreen, leave: saveShip },
      { id: 'send', stage: 'ship', draw: sendScreen }, { id: 'status', stage: 'ship', draw: statusScreen });
    const find = (id) => list.findIndex((s) => s.id === id);

    function firstScreen() {
      const done = h.stages(), st = h.reviewStatus();
      if (st === 'submitted' || st === 'approved' || st === 'returned') return find('status');
      if (ML.teacher || !done.mission) return 0;
      if (!done.build) {
        const i = D.steps.findIndex((x, k) => !row(k).done), keep = store();
        return find(`s${i}.${keep.step === i && D.steps[i][keep.no] ? keep.no : 0}`);
      }
      return find(done.quiz ? 'pick' : 'q0');
    }

    // ------------------------------------------------------------ the frame of a screen
    function label(s) {
      if (s.stage === 'mission') return 'Get ready';
      if (s.stage === 'build') return `Step ${s.step + 1} of ${D.steps.length}`;
      if (s.stage === 'quiz') return s.id === 'score' ? 'Quiz' : `Quiz ${s.q + 1} of ${L.quiz.length}`;
      return 'Finish';
    }
    /** o: {title, lines, body, wide, next, ready, stuck, noBack}. The Next button is grey until the screen is done. */
    function frame(o) {
      const s = list[at], isReady = o.ready !== false || passed.has(s.id) || (s.stage === 'build' && row(s.step).done) || ML.teacher;
      stage.innerHTML = `<section class="panel sl-card${o.wide ? ' wide' : ''}${o.big ? ' big' : ''}" data-readable>` +
        `<div class="sl-title"><h1 id="sl-h" tabindex="-1">${o.title}</h1><button type="button" class="read-aloud" data-read title="Read to me">🔊</button></div>` +
        `<div class="sl-mid">${(o.lines || []).length ? `<ul class="sl-lines">${o.lines.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}` +
        `${o.body ? `<div class="sl-body">${o.body}</div>` : ''}</div><p class="sl-msg" id="sl-msg" role="status"></p>` +
        `<div class="sl-nav"><button type="button" class="btn ghost" id="sl-back"${at && !o.noBack ? '' : ' disabled'}>◀ Back</button>` +
        `<button type="button" class="btn sl-stuck${helpOn ? ' on' : ''}" id="help-ask">${helpOn ? '✋ Help is coming' : "✋ I'm stuck"}</button>` +
        (o.next === null ? '<span></span>' : `<button type="button" class="btn go big" id="sl-next" data-nudge="Done with this? Press here.">${o.next || 'Next'} ▶</button>`) + `</div></section>`;
      const pct = Math.round(100 * at / (list.length - 1));
      $('sl-fill').style.width = pct + '%'; $('sl-bar').setAttribute('aria-valuenow', pct); $('sl-where').textContent = label(s);
      if ($('sl-jump')) $('sl-jump').value = s.id;
      if (window.Visuals) window.Visuals.renderAll(stage);
      h.wire(stage);
      $('sl-back').addEventListener('click', () => go(at - 1, -1));
      $('help-ask').addEventListener('click', () => stuck(o.stuck || ['Read this screen again, slowly.', 'Go back one screen. Is that part finished?'], s.card && s.card.video));
      if ($('sl-next')) { ready(isReady); $('sl-next').addEventListener('click', () => next(o)); }
    }
    function ready(on) { h.setLocked($('sl-next'), !on); }
    const say = (t) => h.put('sl-msg', t);
    /** `when`: a screen for some students only, like the ones with DC motors. It goes by what they tapped in an earlier
     *  `pick`: [[step, blank, how the choice starts]]. Nothing tapped yet, or typed in the full version: everyone sees it. */
    const hidden = (s) => !!s.card && (s.card.when || []).some(([st, f, starts]) => {
      const v = String((row(st - 1).fields || [])[f] || ''), q = D.steps[st - 1].find((c) => c.kind === 'pick' && c.field === f);
      return q.choices.map(flat).includes(v) && !v.startsWith(starts);
    });
    function go(i, way) {
      partnerHome();
      at = Math.max(0, Math.min(list.length - 1, i));
      while (way !== 0 && hidden(list[at])) at += way || 1;
      const s = list[at];
      ML.ctx = { lesson: L.id, stage: s.stage, step: s.stage === 'build' ? s.step : null };
      if (s.stage === 'build' && !ML.teacher) store({ step: s.step, no: s.no });
      s.draw(s);
      const t = $('sl-h'); if (t) t.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    async function next(o) {
      if (busy) return;
      const btn = $('sl-next'), s = list[at];
      if (btn.classList.contains('locked')) { say(o.need || 'Finish this screen first.'); C.nope(btn, $('sl-msg')); return; }
      if (s.leave) {
        const words = btn.textContent;
        busy = true; btn.disabled = true; btn.textContent = 'Saving…';
        let fine = false;
        try { fine = await s.leave(); } catch (e) { say('That didn\'t save. Press the button again.'); }
        busy = false; btn.disabled = false; btn.textContent = words;
        if (!fine) return;
      }
      passed.add(s.id); C.sound('tick');
      go(at + 1);
    }
    const ok = (r) => { if (r && (r.ok || r.teacher)) return true; say((r && r.error) || 'That didn\'t save. Press the button again.'); return false; };

    async function saveStep(i) {
      const r0 = row(i), first = D.steps[i].map((c, j) => taps[`s${i}.${j}`]).filter(Boolean);
      if (r0.done && !r0.dirty) return true;
      const body = { i, screens: true };
      if (first.length) body.answer = first.join(' · ');
      if ((r0.fields || []).length) body.fields = r0.fields;
      const r = await api('step', body);
      if (!ok(r)) return false;
      if (!r.teacher && !r.step_done) { say('Your teacher changed this lesson. Reload the page.'); return false; }
      r0.done = true; r0.dirty = false;
      return true;
    }

    // ------------------------------------------------------------ mission
    function intro() {
      frame({ title: D.mission.title, lines: D.mission.lines, body: h.picture(L.mission.picture), next: "Let's go", stuck: ['Press the green button to start.'] });
      if ((d.videos || []).length) stage.querySelector('.sl-lines').appendChild(videoButton(d.videos[0].title || 'Watch the video', d.videos[0]));
    }
    function parts() {
      const groups = h.needGroups(L.mission).filter((g) => g.stations.length || !L.mission.stations);
      frame({ title: '🧺 Get your parts', wide: true, body: `<div class="sl-parts">${groups.map((g) => `<div class="need-group">${h.needHead(g, L.mission)}<ul class="need-list">` +
        g.items.map((it) => `<li><label><input type="checkbox" data-need="${it.i}"><span>${it.html}</span></label></li>`).join('') + '</ul></div>').join('')}</div>`,
        next: 'I have everything', ready: false, need: 'Tick each part when you have it.', stuck: ['The number is the station in our room. Look for the sign.', 'Send one partner to get parts. The other one ticks the boxes.'] });
      const boxes = [...stage.querySelectorAll('[data-need]')], got = h.needTicks();
      boxes.forEach((b) => { b.checked = got.indexOf(+b.dataset.need) >= 0; });
      const count = () => ready(ML.teacher || boxes.every((b) => b.checked));
      boxes.forEach((b) => b.addEventListener('change', () => { h.saveNeed(boxes.filter((x) => x.checked).map((x) => +x.dataset.need)); count(); }));
      count();
    }
    // The partner box lives in the More menu; this screen borrows it, so there is only one.
    function partnerScreen() {
      frame({ title: '👥 Who are you working with?', body: '<div id="sl-partner"></div>', lines: h.partnered() ? ['You work together on this lesson.', 'It saves for everyone. Press Next.'] : ['Sharing a Chromebook? Pick your partner here.', 'Working alone? Just press Next.'], stuck: ['Your partner must be in your class.', 'Pick their name, then press Add partner.'] });
      $('sl-partner').appendChild($('partner-box'));
    }
    function partnerHome() { const b = $('partner-box'), p = $('partner-panel'); if (b && p && b.parentElement !== p) p.appendChild(b); }

    // ------------------------------------------------------------ build
    function rowOf(pin) {                                   // the sensor can sit either way round: go by the label the student read
      const f = sensorFields(), k = f.indexOf(pin);
      return ROWS[k >= 0 ? k : PINS.indexOf(pin)];
    }
    function sensorFields() {
      const i = D.steps.findIndex((cs) => cs.some((c) => c.kind === 'sensor'));
      return i < 0 ? [] : (row(i).fields || []).map((x) => PINS.find((p) => p.toLowerCase() === String(x || '').trim().toLowerCase()) || '');
    }
    const fill = (t) => String(t).replace(/\{(\w+)\}/g, (m, pin) => (PINS.includes(pin) ? rowOf(pin) : m));
    function code(c) {
      if (!c.code) return '';
      if (c.code.length > 20) return `<div class="sl-whole"><button type="button" class="btn go big copy copy-all" data-code="${E(c.copy)}">📋 Copy the whole program</button><p>It is ${c.code.length} lines long.</p></div>`;
      const cut = c.code[0][0] > 1, small = c.code.length > 9 || c.code.some((x) => x[1].length > 52);
      return `<div class="code-box sl-code${small ? ' small' : ''}${cut && c.copy ? ' bar' : ''}">${c.copy ? `<button type="button" class="btn small copy copy-all" data-code="${E(c.copy)}">📋 Copy</button>` : ''}<pre>` +
        (cut ? '<span class="ln sl-cut" data-n="⋮"> </span>' : '') +
        c.code.map(([n, line, isNew]) => `<span class="ln${isNew && c.code.some((x) => !x[2]) ? ' new' : isNew || small ? '' : ' old'}" data-n="${n}">${h.highlight(line) || ' '}</span>`).join('') + '</pre></div>';
    }
    function doScreen(s) {
      const c = s.card, wired = c.wire !== undefined;
      frame({ title: c.title, lines: c.lines.map(fill), next: c.button, big: !wired && !c.code && !c.makecode && !c.open && !c.picture, stuck: (c.stuck || []).map(fill),
        body: wired ? '<div class="sl-wire" id="sl-wire"></div>' : c.code ? code(c) : c.makecode ? `<a class="btn go big sl-make" href="${E(d.makecode)}" target="_blank" rel="noopener">🧰 Open MakeCode ↗</a>` : c.open ? `<a class="btn go big sl-make" href="${E(c.open[0])}" target="_blank">${E(c.open[1])}</a>` : h.picture(c.picture === 'lesson' ? L.build[s.step].picture : c.picture) });
      if (c.video) stage.querySelector('.sl-lines').appendChild(videoButton(c.video[0].title, { kind: 'iframe', src: c.video[0].src, title: c.video[0].title, url: c.video[0].open }));
      if (wired) drawWires(c.wire, s.step);
    }
    /** The first n parts of this step's own wiring picture; the last one glows ('4-6': parts 4 to 6 do). */
    function drawParts(n, step) {
      const bb = L.build[step].breadboard, last = bb.steps[bb.steps.length - 1].add, all = n === 'all', group = /^(\d+)-(\d+)$/.exec(n), count = all ? last.length : group ? +group[2] : n;
      const from = group ? +group[1] - 1 : count - 1;             // the parts that glow
      const parts = bb.steps.slice(0, -1).concat(from > 0 ? [{ add: last.slice(0, from) }] : [], count ? [{ add: last.slice(Math.max(0, from), count) }] : []);
      if (!parts.length) parts.push({ add: [] });
      const now = parts.length - 1;
      if (bb.board === 'driver' && count < last.length) parts.push({ add: last.slice(count) });      // not drawn yet, but it keeps every motor in the same place on each screen
      const used = [].concat(...bb.steps.map((x) => x.add)).filter((p) => p.type === 'wire'), ends = [].concat(...used.map((p) => [p.from, p.to])).map(String);
      const clips = ends.filter((x) => /^mb\./.test(x)).every((x) => ['P0', 'P1', 'P2', '3V', 'GND'].includes(x.slice(3)));
      const off = !bb.steps.some((x) => x.add.some((p) => Object.keys(p).some((k) => typeof p[k] === 'string' && /^([a-j]\d+|[TB][+-]\d+)$/.test(p[k]))));
      window.Breadboard.render($('sl-wire'), Object.assign({}, bb, { steps: parts, mb: clips ? 'clips' : 'breakout' }, clips && off && bb.board === undefined ? { board: false } : {}), now, { crop: true, plain: all || !count });
      $('sl-wire').querySelector('svg').setAttribute('aria-label', 'Wiring picture: ' + last.slice(0, count).map((p) => (p.type === 'wire' ? `${p.color} wire from ${p.from} to ${p.to}` : p.label || p.type)).join('; '));
    }
    function drawWires(n, step) {
      if (!D.circuit.length) { drawParts(n, step); return; }
      const all = n === 'all', count = all ? D.circuit.length : n, hole = (pin, r) => r + rowOf(pin);
      const steps = [{ add: [{ type: 'hcsr04', id: 'sonar', vcc: hole('VCC', 'j'), trig: hole('Trig', 'j'), echo: hole('Echo', 'j'), gnd: hole('GND', 'j') }] }];
      D.circuit.slice(0, count).forEach(([color, from, pin]) => steps.push({ add: [{ type: 'wire', color, from: 'mb.' + from, to: hole(pin, 'f') }] }));
      window.Breadboard.render($('sl-wire'), { steps, mb: 'clips' }, steps.length - 1, { crop: true, plain: all });
      $('sl-wire').querySelector('svg').setAttribute('aria-label', 'Wiring picture: ' + D.circuit.slice(0, count).map((w) => `${w[0]} wire from ${w[1]} to ${w[2]}, row ${rowOf(w[2])}`).join('; '));
    }
    const choice = (html, k) => `<button type="button" class="sl-choice" data-k="${k}"><span class="letter">${'ABC'[k] || 'D'}</span><span>${html}</span></button>`;
    function tapScreen(s) {
      const c = s.card;
      frame({ title: c.title, wide: true, body: `<div class="sl-choices">${c.choices.map(choice).join('')}</div><p class="sl-hint" id="sl-hint" role="status"></p>`, ready: false, need: 'Tap an answer first.',
        stuck: ['Read each answer out loud. Which one did you see happen?', 'Not sure? Tap one. If it is wrong, you get a hint.'] });
      stage.querySelectorAll('.sl-choice').forEach((b) => b.addEventListener('click', () => {
        const k = +b.dataset.k, right = k === c.answer, hint = $('sl-hint');
        if (!taps[s.id]) taps[s.id] = `First tap: ${flat(c.choices[k])} ${right ? '✓' : '✗'}`;
        stage.querySelectorAll('.sl-choice').forEach((x) => x.classList.toggle('no', x === b && !right));
        b.classList.toggle('yes', right);
        hint.className = 'sl-hint ' + (right ? 'yes' : 'no');
        hint.innerHTML = right ? '<b>Yes!</b> Press Next.' : `<b>Not quite. Here's a hint:</b> ${c.hints[k]}`;
        C.sound(right ? 'pass' : 'tick');
        if (right) { passed.add(s.id); ready(true); }
      }));
    }
    function sensorScreen(s) {
      const opts = ['VCC', 'GND', 'Another label'], now = sensorFields()[0];
      frame({ title: s.card.title, wide: true, body: `<p class="sl-lead">${s.card.lines.join(' ')}</p><div class="sl-choices">${opts.map(choice).join('')}</div><p class="sl-hint" id="sl-hint" role="status"></p>`, ready: !!now, need: 'Tap the label you see.',
        stuck: ['Row 26 is the first pin you pushed in. Find 26 on the breadboard.', 'Read the tiny word on the sensor right above that pin.'] });
      const mark = (k) => stage.querySelectorAll('.sl-choice').forEach((x) => x.classList.toggle('yes', +x.dataset.k === k));
      if (now) mark(opts.indexOf(now));
      stage.querySelectorAll('.sl-choice').forEach((b) => b.addEventListener('click', () => {
        const k = +b.dataset.k, hint = $('sl-hint'), r = row(s.step);
        mark(k < 2 ? k : -1);
        if (k === 2) { hint.className = 'sl-hint no'; hint.innerHTML = 'Check that the first pin is in row <b>26</b>. Still another label? Your sensor is a different kind. Press <b>I\'m stuck</b>.'; ready(!!sensorFields()[0]); return; }
        r.fields = k ? PINS.slice().reverse() : PINS.slice(); r.dirty = true; passed.add(s.id);
        hint.className = 'sl-hint yes'; hint.textContent = 'Got it. The next pictures match your sensor.'; ready(true);
      }));
    }
    function setField(r, k, v) { r.fields = r.fields || []; for (let j = 0; j < k; j++) if (r.fields[j] === undefined) r.fields[j] = ''; r.fields[k] = v; r.dirty = true; }
    /** A question with no wrong answer: the tap is saved in one of the step's blanks. */
    function pickOne(s) {
      const c = s.card, r = row(s.step), words = c.choices.map(flat);
      frame({ title: c.title, wide: true, body: `${c.lines.length ? `<p class="sl-lead">${c.lines.join(' ')}</p>` : ''}<div class="sl-choices${words.length > 3 ? ' two' : ''}">${c.choices.map(choice).join('')}</div>`,
        ready: words.includes((r.fields || [])[c.field]), need: 'Tap the one you want.', stuck: c.stuck });
      const mark = () => stage.querySelectorAll('.sl-choice').forEach((x) => x.classList.toggle('picked', words[+x.dataset.k] === (r.fields || [])[c.field]));
      mark();
      stage.querySelectorAll('.sl-choice').forEach((b) => b.addEventListener('click', () => { setField(r, c.field, words[+b.dataset.k]); C.sound('tick'); mark(); ready(true); }));
    }
    function numberScreen(s) {                              // `number` wants a digit, `write` a word or two
      const c = s.card, r = row(s.step), num = c.kind === 'number', good = (v) => (num ? /\d/ : /\S\S/).test(v || ''); r.fields = r.fields || [];
      frame({ title: c.title, lines: c.lines, ready: good(r.fields[c.field]), need: num ? 'Type the number you see.' : 'Type your answer in the box.', stuck: c.stuck,
        body: `<label class="sl-number${num ? '' : ' words'}"><input id="sl-num" ${num ? 'inputmode="decimal" maxlength="6"' : 'maxlength="60"'} autocomplete="off" aria-label="${E(flat(c.title))}">${c.unit ? `<b>${E(c.unit)}</b>` : ''}</label>` });
      const inp = $('sl-num'); inp.value = r.fields[c.field] || '';
      inp.addEventListener('input', () => { setField(r, c.field, inp.value.trim()); ready(good(inp.value) || ML.teacher); });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('sl-next').click(); });
    }

    // ------------------------------------------------------------ quiz: one question on a screen, graded on the server
    function quizScreen(s) {
      const q = L.quiz[s.q];
      frame({ title: q.question, wide: true, ready: picks[s.q] != null, need: 'Tap an answer first.', next: s.q === L.quiz.length - 1 ? 'Check my answers' : 'Next',
        body: `<div class="sl-choices${q.choices.length > 3 ? ' two' : ''}">${q.choices.map(choice).join('')}</div>`, stuck: ['Read each answer out loud. Cross out the silly ones first.', 'Pick your best guess. You can take the quiz again.'] });
      const mark = () => stage.querySelectorAll('.sl-choice').forEach((x) => x.classList.toggle('picked', +x.dataset.k === picks[s.q]));
      mark();
      stage.querySelectorAll('.sl-choice').forEach((b) => b.addEventListener('click', () => { picks[s.q] = +b.dataset.k; C.sound('tick'); mark(); ready(true); }));
    }
    async function gradeQuiz() {
      const r = await api('quiz', { answers: L.quiz.map((q, i) => (picks[i] == null ? (ML.teacher ? 0 : -1) : picks[i])) });
      if (!r.quiz) { say(r.error || 'Could not check that. Press the button again.'); return false; }
      quiz = r.quiz;
      return true;
    }
    function scoreScreen() {
      if (!quiz) { go(find('q0')); return; }
      const miss = quiz.results.map((r, i) => (r.correct ? '' : `<li><b>${L.quiz[i].question}</b> ${r.why}</li>`)).join('');
      frame({ title: quiz.passed ? `🎉 You passed! ${quiz.score} of ${quiz.total}` : `${quiz.score} of ${quiz.total}. Almost! Try again.`, wide: true, noBack: true,
        body: miss ? `<p class="sl-lead">Read these first:</p><ul class="sl-miss">${miss}</ul>` : '<p class="sl-lead">Every answer is right.</p>', next: quiz.passed ? 'Next' : null, stuck: ['Read the reasons on this screen. They are the answers.', 'Then take the quiz again.'] });
      C.sound(quiz.passed ? 'pass' : 'tick');
      if (!quiz.passed || ML.teacher) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn go big'; b.id = 'sl-retry'; b.textContent = 'Try again ↻';
        if (!quiz.passed) { if ($('sl-next')) $('sl-next').remove(); stage.querySelector('.sl-nav').appendChild(b); if (stage.querySelector('.sl-nav > span')) stage.querySelector('.sl-nav > span').remove(); b.addEventListener('click', () => { picks = []; list.forEach((s) => { if (s.stage === 'quiz') passed.delete(s.id); }); go(find('q0')); }); }
      }
    }

    // ------------------------------------------------------------ ship it
    const shipBody = () => ({ simple: true, share: S.share || '', ext: addon ? [addon.ext] : Object.keys(S.ext || {}).filter((k) => S.ext[k]).map(Number), reflect: S.reflect || [] });
    async function saveShip() { return ok(await api('ship', shipBody())); }
    function pickScreen() {
      frame({ title: 'Pick one thing to add', wide: true, ready: !!addon, need: 'Tap the one you want.', stuck: [`Can't choose? Pick ${E(D.addons[0].title)}. It is the shortest.`],
        body: `<div class="sl-tiles">${D.addons.map((a, k) => `<button type="button" class="sl-tile" data-k="${k}"><span aria-hidden="true">${E(a.icon)}</span><b>${E(a.title)}</b><small>${E(a.about)}</small></button>`).join('')}</div>` });
      const mark = () => stage.querySelectorAll('.sl-tile').forEach((x) => x.classList.toggle('picked', D.addons[+x.dataset.k] === addon));
      mark();
      stage.querySelectorAll('.sl-tile').forEach((b) => b.addEventListener('click', () => { addon = D.addons[+b.dataset.k]; C.sound('tick'); mark(); ready(true); }));
    }
    function addonScreen() {
      const a = addon || D.addons[0];
      frame({ title: `${E(a.icon)} ${E(a.title)}`, lines: a.lines, body: code(a), next: 'It works', stuck: a.stuck });
    }
    function sentenceScreen() {
      const start = D.reflect.starter.replace(/\s*\.\.\.$/, '') + ' ';
      const text = (S.reflect || [])[0] || start, good = (t) => t.trim().length >= 3 && t.trim() !== start.trim();
      frame({ title: '✏️ ' + E(D.reflect.ask), wide: true, body: '<textarea id="sl-text" rows="3" maxlength="600" aria-label="Your sentence"></textarea><p class="sl-lead">Finish the sentence.</p>', ready: good(text), need: 'Finish the sentence first.',
        stuck: ['Try your project. What do you see or hear? Type that.', 'One short sentence is enough.'] });
      const t = $('sl-text'); t.value = text;
      t.addEventListener('input', () => { S.reflect = [t.value].concat((S.reflect || []).slice(1)); ready(good(t.value) || ML.teacher); });
      t.focus(); t.setSelectionRange(t.value.length, t.value.length);
    }
    function shareScreen() {
      frame({ title: '🔗 Copy your project link', lines: ['In MakeCode, click <b>Share</b> at the top. Click <b>Share Project</b>.', 'Click <b>Copy</b>. Paste the link here.'], ready: SHARE.test(S.share || ''), need: 'Paste the link that starts with https://makecode.microbit.org/',
        body: '<input id="sl-share" class="sl-share" autocomplete="off" placeholder="https://makecode.microbit.org/_…" aria-label="MakeCode share link">', stuck: ['Click in the box, then press Ctrl + V.', 'The link comes from the Share button, not from the top of the browser.'] });
      const inp = $('sl-share'); inp.value = S.share || '';
      inp.addEventListener('input', () => { S.share = inp.value.trim(); ready(SHARE.test(S.share) || ML.teacher); });
    }
    function sendScreen() {
      frame({ title: '🚀 Send it to your teacher', wide: true, body: '<div id="ship-partner" class="ship-partner"></div><p class="sl-lead">Your teacher will try your project and write back.</p>', next: null, stuck: ['Answer the partner question first. Then press Send it.'] });
      stage.querySelector('.sl-nav > span').remove();
      h.drawShipPartner();
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn go big'; b.id = 'sl-send'; b.textContent = 'Send it 🚀';
      stage.querySelector('.sl-nav').appendChild(b);
      b.addEventListener('click', async () => {
        if (h.partnerUnanswered()) { say('First answer: did you work with a partner?'); $('ship-partner').classList.add('sp-need'); C.nope(b, $('sl-msg')); return; }
        if (h.reviewStatus() === 'returned' && S.share === sentLink && !oldLink) {      // a share link never changes: the teacher would see the old code
          oldLink = true; say('That is your old link. Go Back, Share again in MakeCode, and paste the new one.'); C.nope(b, $('sl-msg')); return;
        }
        b.disabled = true; b.textContent = 'Sending…';
        const r = await api('ship', Object.assign(shipBody(), { submit: true })).catch(() => ({ error: 'That didn\'t send. Press the button again.' }));
        b.disabled = false; b.textContent = 'Send it 🚀';
        if (r.teacher) { say('This is a preview, so nothing was sent.'); return; }
        if (r.locked) { ML.reload(); return; }
        if (r.missing && r.missing.length && !r.shipped) { say('Not yet: ' + r.missing.join(' ')); C.nope(b, $('sl-msg')); return; }
        if (!r.ok) { say(r.error || 'That didn\'t send. Press the button again.'); return; }
        h.shipped(); C.confetti(); C.sound('pass'); go(find('status'));
      });
    }
    function statusScreen() {
      const st = h.reviewStatus();
      frame({ title: { approved: '✅ Lesson complete!', returned: '🔧 One more fix', submitted: '📨 Sent!' }[st] || 'Finish your project', wide: true, noBack: true, next: null, body: `<div class="sl-status">${h.reviewBanner(st)}${h.nextFor(st)}</div>`, stuck: ['Read what your teacher wrote.', 'Fix that one thing, then send it again.'] });
      const gap = stage.querySelector('.sl-nav > span');
      if (st === 'approved') return;
      const b = document.createElement('button'); b.type = 'button'; b.id = 'sl-fix'; b.className = 'btn' + (st === 'submitted' ? ' ghost' : ' go big'); b.textContent = st === 'returned' ? 'I fixed it ▶' : st === 'submitted' ? 'Change what I sent' : 'Keep going ▶';
      gap.replaceWith(b); b.addEventListener('click', () => go(find(st === 'returned' ? 'share' : 'pick')));
    }

    // ------------------------------------------------------------ ✋ I'm stuck: things to try, then a partner, then the teacher
    function over(html) {
      closeOver();
      const o = document.createElement('div'); o.className = 'sl-over'; o.id = 'sl-over'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
      o.innerHTML = `<div class="sl-pop">${html}</div>`;
      stage.appendChild(o);
      const f = o.querySelector('button'); if (f) f.focus({ preventScroll: true });
      return o;
    }
    function closeOver() { const o = $('sl-over'); if (o) o.remove(); }
    const on = (id, fn) => $(id).addEventListener('click', fn);
    function stuck(lines, video) {
      if (helpOn) { helpScreen(); return; }
      over(`<h2>Try this first</h2><ol>${lines.map((x) => `<li>${x}</li>`).join('')}</ol><div class="sl-row">${video ? '<button type="button" class="btn ghost" id="sl-watch">🎬 Watch how</button>' : ''}` +
        `<button type="button" class="btn ghost" id="sl-still">Still stuck</button><button type="button" class="btn go" id="sl-fixed">That fixed it 👍</button></div>`);
      on('sl-fixed', closeOver); on('sl-still', askPartner);
      if (video) on('sl-watch', () => watch({ kind: 'iframe', src: video[0].src, title: video[0].title, url: video[0].open }));
    }
    function askPartner() {
      over('<h2>👥 Ask your partner</h2><p>Show them this screen. Read it out loud together.</p><p>Working alone? Ask someone at your table.</p>' +
        '<div class="sl-row"><button type="button" class="btn ghost" id="sl-call">✋ Call my teacher</button><button type="button" class="btn go" id="sl-fixed">That fixed it 👍</button></div>');
      on('sl-fixed', closeOver);
      on('sl-call', async () => {
        const s = list[at], b = $('sl-call'); b.disabled = true;
        const r = await ML.api('/api/help', { action: 'ask', lesson: L.id, stage: s.stage, step: s.step || 0, note: flat(($('sl-h') || {}).textContent).slice(0, 140) }).catch(() => null);
        if (r && r.ok) { helpOn = true; C.sound('ready'); watchHelp(); helpScreen(r.teacher); }
        else { b.disabled = false; b.textContent = 'Try again'; }
      });
    }
    function helpScreen(preview) {
      over(`<h2>✋ Your teacher knows</h2><p>${preview ? 'In a real class, the class display shows who needs help and on which step.' : 'You are on the list. Keep trying while you wait.'}</p>` +
        '<div class="sl-row"><button type="button" class="btn ghost" id="sl-wait">Back to my screen</button><button type="button" class="btn go" id="sl-fixed">I figured it out 👍</button></div>');
      drawHelp();
      on('sl-wait', closeOver);
      on('sl-fixed', async () => { helpOn = false; drawHelp(); closeOver(); await ML.api('/api/help', { action: 'cancel' }).catch(() => {}); });
    }
    function drawHelp() { const b = $('help-ask'); if (b) { b.classList.toggle('on', helpOn); b.textContent = helpOn ? '✋ Help is coming' : "✋ I'm stuck"; } }
    function watchHelp() {
      clearInterval(helpTimer);
      if (ML.teacher) return;
      helpTimer = setInterval(async () => {                 // the teacher pressed ✓ Helped on the display
        if (!helpOn) { clearInterval(helpTimer); return; }
        if (document.hidden) return;
        const r = await ML.api('/api/help', { action: 'status' }).catch(() => null);
        if (r && r.ok && !r.help) { helpOn = false; clearInterval(helpTimer); drawHelp(); }
      }, 30000);
    }
    function videoButton(title, v) {
      const li = document.createElement('li'), b = document.createElement('button');
      li.className = 'sl-video'; b.type = 'button'; b.className = 'btn small ghost'; b.textContent = '🎬 ' + title;
      b.addEventListener('click', () => watch(v)); li.appendChild(b);
      return li;
    }
    function watch(v) {
      over('<div class="sl-player" id="sl-player"></div><div class="sl-row"><span id="sl-link"></span><button type="button" class="btn go" id="sl-fixed">Done watching</button></div>');
      h.drawVideo($('sl-player'), v); h.openLink($('sl-link'), v.url);
      on('sl-fixed', closeOver);
    }
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeOver(); menu(false); } });
    function menu(open) { $('sl-side').hidden = !open; $('sl-more').setAttribute('aria-expanded', open); }
    on('sl-more', () => menu($('sl-side').hidden));
    on('sl-close', () => menu(false));
    if (ML.teacher || ML.preview) {                          // the teacher can jump to any screen
      const j = $('sl-jump'); j.hidden = false;
      list.forEach((s) => { const o = document.createElement('option'); o.value = s.id; o.textContent = `${label(s)}: ${s.card ? flat(s.card.title) : s.q != null ? 'question' : s.id}`; j.appendChild(o); });
      j.addEventListener('change', () => go(find(j.value), 0));
    }
    if (helpOn) watchHelp();
    go(firstScreen());
    return { refresh() { if (['status', 'send'].includes(list[at].id)) go(at); } };
  }

  /** The page frame: a thin bar, the screen, and a More menu with everything that used to sit beside the lesson. */
  function html(d, side, E) {
    const L = d.lesson;
    return `<div class="sl-top"><b>${E(L.icon)} ${E(L.title)}</b><div class="sl-bar" id="sl-bar" role="progressbar" aria-label="Lesson progress" aria-valuemin="0" aria-valuemax="100"><i id="sl-fill"></i></div>` +
      `<span id="sl-where"></span><select id="sl-jump" aria-label="Jump to a screen" hidden></select><a class="btn small go" href="${E(d.makecode)}" target="_blank" rel="noopener">🧰 MakeCode ↗</a>` +
      `<button type="button" class="btn small ghost" id="sl-more" aria-expanded="false">☰ More</button></div><div id="stage-view"></div>` +
      `<div class="sl-side" id="sl-side" hidden><button type="button" class="btn small ghost" id="sl-close">✕ Close</button><aside class="lesson-side">${side}</aside></div>`;
  }
  window.SimpleLesson = { start, html };
})();
