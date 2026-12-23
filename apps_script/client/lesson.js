/* The lesson page: Mission → Build (one step per screen) → Quiz → Ship it, like the App Inventor curriculum.
 * Students code in MakeCode (a second tab); this page guides them, saves their checks and answers, grades the quiz
 * on the server, and collects their MakeCode share link. Everything typed by students is shown with textContent
 * or escaped; lesson text is HTML made by the build from the teacher's Markdown. */
(function () {
  'use strict';

  // 🐊 The kit a student wires with, remembered on their device. The class uses alligator clips unless a student picks
  // the breakout board. (The key is new: the old one, 'ml-kit', defaulted to the breakout board, and a student who had
  // only looked at the other view would be stuck on it.)
  const KIT_KEY = 'ml-kit-2';
  const clipName = (wire, fallback) => (wire && /alligator/i.test(wire.name) ? wire.name.replace(/ wire$/, '').toLowerCase() : fallback);

  window.__lessonPage = function () {
    const ML = window.ML, d = ML.data, L = d.lesson, S = d.state, E = ML.esc;
    const main = document.getElementById('main'), base = '/api/lessons/' + L.id;
    const STAGES = [['mission', 'Mission', '🎯'], ['build', 'Build', '🛠️'], ['quiz', 'Quiz', '🧠'], ['ship', 'Ship it', '🚀']];
    let review = d.review || null;          // the teacher's review of what they shipped (server: 62_review.js)
    let shippedBy = d.shipped_by || null;   // the partner who shipped it for both of them
    let partnerNow = null;                  // the partner panel's last state: {status: 'paired', name} or {status: 'none', classmates}
    let stagesDone = d.stages, view = d.stage === 'done' ? 'ship' : d.stage, stepAt = Math.min(S.step_at || 0, L.build.length - 1);
    S.steps = S.steps || {};
    const $ = (id) => document.getElementById(id);
    const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

    // ------------------------------------------------------------ talking to the server
    let arcadeOpen = null;
    async function api(action, body) {
      const r = await ML.api(base + '/' + action, body);
      if (r.rewards && window.showRewards) window.showRewards(r.rewards);
      if (r.level) ML.updateLevel(r.level);
      if (r.stages) { stagesDone = r.stages; drawStages(); }
      if (typeof r.lesson_xp === 'number') drawXp(r.lesson_xp, r.stars);
      if (r.arcade) { ML.arcadePill(r.arcade); arcadeOpen = r.arcade; }
      if (r.review && r.review.status && r.review.status !== (review || {}).status) review = Object.assign({}, review || {}, { status: r.review.status });
      if (r.partner && partnerNow && partnerNow.status !== 'paired') partner();     // a robot team was linked by this save: show it
      return r;
    }
    const put = (id, t) => { const e = $(id); if (e) e.textContent = t; };   // a save can finish after the student moved on
    const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
    // A button that isn't ready yet is grey (class "locked"), not disabled, so a click can explain what's missing.
    const C = window.Celebrate || { nope() {}, sound() {}, confetti() {} };
    function setLocked(btn, locked) {
      const was = btn.classList.contains('locked');
      btn.classList.toggle('locked', !!locked);
      btn.setAttribute('aria-disabled', locked ? 'true' : 'false');
      if (was && !locked) { C.sound('ready'); btn.classList.remove('unlocked-now'); void btn.offsetWidth; btn.classList.add('unlocked-now'); }
    }
    // ------------------------------------------------------------ 🤔 feedback: "this was confusing" and the lesson rating
    const myFb = d.my_fb || { flags: [], rating: 0 }, flagged = new Set(myFb.flags || []);
    const REASONS = [['unclear', '😵 Instructions unclear'], ['broken', "🐞 Code didn't work"], ['hard', '🧗 Too hard'], ['easy', '😴 Too easy'], ['other', '💬 Other']];
    function flagWidget(kind, i) {
      const key = kind + ':' + i, wrap = el('div', 'flag-wrap');
      const draw = () => {
        wrap.innerHTML = '';
        if (flagged.has(key)) { wrap.appendChild(el('span', 'flag-done', '🤔 Thanks! Your teacher will see this.')); return; }
        const b = wrap.appendChild(el('button', 'flag-btn', kind === 'step' ? '🤔 Confusing?' : '🤔 This question was confusing'));
        b.type = 'button';
        b.addEventListener('click', () => {
          wrap.innerHTML = '';
          const pop = wrap.appendChild(el('div', 'flag-pop'));
          pop.appendChild(el('b', '', 'What was confusing?'));
          const row = pop.appendChild(el('div', 'flag-reasons'));
          let reason = '';
          REASONS.forEach(([id, label]) => {
            const r = row.appendChild(el('button', 'flag-reason', label));
            r.type = 'button';
            r.addEventListener('click', () => { reason = id; row.querySelectorAll('.flag-reason').forEach((x) => x.classList.toggle('on', x === r)); });
          });
          const note = pop.appendChild(document.createElement('input'));
          note.placeholder = 'Tell us more (optional)'; note.maxLength = 200;
          const btns = pop.appendChild(el('div', 'row'));
          const go = btns.appendChild(el('button', 'btn small go', 'Send'));
          go.type = 'button';
          const no = btns.appendChild(el('button', 'btn small ghost', 'Cancel'));
          no.type = 'button';
          no.addEventListener('click', draw);
          go.addEventListener('click', async () => {
            if (!reason) { C.nope(go, row); return; }
            go.disabled = true;
            const r = await ML.api(base + '/feedback', { kind, i, reason, note: note.value });
            if (r && (r.ok || r.teacher)) { flagged.add(key); C.sound('tick'); }
            draw();
          });
        });
      };
      draw();
      return wrap;
    }
    function ratingCard() {
      const card = el('div', 'panel-soft rate-card');
      const FACES = ['😣', '😕', '😐', '🙂', '🤩'];
      let pick = myFb.rating || 0;
      card.innerHTML = `<h3>⭐ Rate this lesson ${myFb.rating ? '<small class="muted">(you can change it)</small>' : '<small class="muted">+10 XP</small>'}</h3>` +
        `<div class="rate-faces">${FACES.map((f, k) => `<button type="button" class="rate-face${pick === k + 1 ? ' on' : ''}" data-r="${k + 1}" aria-label="${k + 1} out of 5">${f}</button>`).join('')}</div>` +
        `<label class="ask-box"><b>What was the hardest part?</b> <span class="muted small">(optional)</span><textarea id="rate-hard" rows="2" maxlength="400"></textarea></label>` +
        `<label class="ask-box"><b>What would make this lesson better?</b> <span class="muted small">(optional)</span><textarea id="rate-change" rows="2" maxlength="400"></textarea></label>` +
        `<div class="row"><button type="button" class="btn go" id="rate-go">Send my rating</button><span class="saved" id="rate-msg"></span></div>`;
      card.querySelector('#rate-hard').value = myFb.hardest || '';
      card.querySelector('#rate-change').value = myFb.change || '';
      card.querySelectorAll('.rate-face').forEach((b) => b.addEventListener('click', () => {
        pick = +b.dataset.r; C.sound('tick');
        card.querySelectorAll('.rate-face').forEach((x) => x.classList.toggle('on', x === b));
      }));
      card.querySelector('#rate-go').addEventListener('click', async () => {
        const msg = card.querySelector('#rate-msg');
        if (!pick) { msg.textContent = 'Tap a face first.'; C.nope(card.querySelector('#rate-go'), card.querySelector('.rate-faces')); return; }
        const r = await ML.api(base + '/feedback', { kind: 'rating', rating: pick, hardest: card.querySelector('#rate-hard').value, change: card.querySelector('#rate-change').value });
        if (r.rewards && window.showRewards) window.showRewards(r.rewards);
        if (r.level) ML.updateLevel(r.level);
        if (r.ok || r.teacher) { myFb.rating = pick; myFb.hardest = card.querySelector('#rate-hard').value; myFb.change = card.querySelector('#rate-change').value; }
        msg.textContent = r.ok ? 'Thanks! Saved ✓' : r.teacher ? '(Teacher preview: not saved)' : (r.error || 'Could not save');
      });
      return card;
    }

    function flagTodo(els) {
      els.forEach((x) => { x.classList.remove('todo'); void x.offsetWidth; x.classList.add('todo'); setTimeout(() => x.classList.remove('todo'), 2200); });
      if (els[0] && els[0].scrollIntoView) els[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
    }

    // ------------------------------------------------------------ Python code with line numbers and new lines highlighted
    const KW = /\b(while|if|elif|else|for|in|def|return|not|and|or|True|False|None|import|from|global|break|pass|lambda)\b/g;
    function highlight(line) {
      let out = '', rest = line;
      const m = /^([^"'#]*(?:(["'])(?:(?!\2).)*\2[^"'#]*)*)(#.*)?$/.exec(line);
      let comment = '';
      if (m && m[3]) { rest = line.slice(0, line.length - m[3].length); comment = m[3]; }
      rest.split(/("[^"]*"|'[^']*')/).forEach((part, i) => {
        if (i % 2) out += '<span class="py-str">' + E(part) + '</span>';
        else out += E(part).replace(KW, '<span class="py-kw">$1</span>').replace(/\b(\d+(\.\d+)?)\b/g, '<span class="py-num">$1</span>');
      });
      return out + (comment ? '<span class="py-com">' + E(comment) + '</span>' : '');
    }
    // What the code box is for, said above it, so nobody has to guess whether to type all of it or only part.
    //   new      a whole new program            add    only the yellow lines (the gray ones are already theirs)
    //   replace  a program that replaces theirs  check  a checkpoint to compare with
    //   piece    new lines with nothing around them: the step (or "Where it goes") says where they go
    // `mark` is what a new line looks like: "yellow lines" in Python, "glowing blocks" in Blocks.
    function codeNote(mode, mark, ext) {
      const M = mark[0].toUpperCase() + mark.slice(1);
      const note = {
        new: ['✏️', 'A new program.', mark === 'yellow lines' ? 'Type every line.' : 'Build every block.'],
        replace: ['🔄', 'This replaces your whole program.', `The ${mark} are the new idea.`],
        add: ['➕', `Add only the ${mark}.`, `The ${mark === 'yellow lines' ? 'gray lines' : 'other blocks'} are already in your code. They show you where the new ones go.`],
        piece: ['➕', ext ? 'New code for your program.' : `${M} to add to your program.`, ext ? '<b>Where it goes</b> tells you the place.' : 'The step tells you where they go.'],
        check: ['🔍', 'Checkpoint.', 'Compare this with your program, line by line.'],
      }[mode];
      return `<p class="code-note mode-${mode}"><span aria-hidden="true">${note[0]}</span> <b>${note[1]}</b> ${note[2]}</p>`;
    }
    function boxMode(mode, newLines, total, ext) {
      const some = (newLines || []).length;
      if (ext) return some && some < total ? 'add' : 'piece';
      if ((mode || 'add') === 'add') return some && some < total ? 'add' : some ? 'piece' : 'new';
      return mode;
    }
    function blocksBox(blocks, newLines, mode, ext) {
      if (!blocks || !window.MLBlocks) return '';
      const m = boxMode(mode, newLines, Infinity, ext);
      return codeNote(m, 'glowing blocks', ext) +
        `<div class="blocks-box"><p class="blocks-hint">🧩 Find each block in the drawer with the same color.</p>${window.MLBlocks.render(blocks, newLines)}</div>`;
    }
    function codeBox(code, newLines, blocks, mode, ext) {
      if (blocks) return blocksBox(blocks, newLines, mode, ext);
      if (!code) return '';
      const fresh = new Set(newLines || []), src = code.split('\n'), m = boxMode(mode, newLines, src.length, ext);
      // In "add" and "piece", each run of new lines gets its own Copy button: there is no button for the whole box,
      // because pasting all of it would double the lines the student already has.
      const parts = m === 'add' || m === 'piece';
      const lines = src.map((ln, i) => {
        const isNew = fresh.has(i + 1) || (m === 'piece' && !fresh.size);
        let btn = '';
        if (parts && isNew && !(fresh.has(i) || (m === 'piece' && !fresh.size && i > 0))) {
          let j = i; while (j + 1 < src.length && (fresh.has(j + 2) || (m === 'piece' && !fresh.size))) j++;
          const what = j > i ? `new lines ${i + 1} to ${j + 1}` : `new line ${i + 1}`;
          btn = `<button type="button" class="copy copy-part" data-code="${E(src.slice(i, j + 1).join('\n'))}" title="Copy only ${what}" aria-label="Copy only ${what}">📋 Copy</button>`;
        }
        const cls = isNew && m !== 'new' && m !== 'check' ? ' new' : m === 'add' ? ' old' : '';
        return `<span class="ln${cls}" data-n="${i + 1}">${btn}${cls === ' new' ? '<i class="plus" aria-hidden="true">+</i>' : ''}${highlight(ln) || ' '}</span>`;
      }).join('');
      const all = m === 'new' || m === 'replace' ? `<button type="button" class="btn small ghost copy copy-all" data-code="${E(code)}">📋 Copy all</button>` : '';
      const rescue = m === 'check' ? `<p class="code-rescue">Found a difference you can't fix? <button type="button" class="copy linkish" data-code="${E(code)}">Copy the whole program</button> and paste it over all of your code.</p>` : '';
      return codeNote(m, 'yellow lines', ext) + `<div class="code-box mode-${m}">${all}<pre>${lines}</pre></div>` + rescue;
    }
    function picture(v) { return v ? `<figure class="vz" data-visual='${E(JSON.stringify(v))}'></figure>` : ''; }
    // ------------------------------------------------------------ 📖 vocabulary: tap a word to see what it means
    // The course's words (course/vocab.py) are found in the lesson's own text and turned into small buttons. A word
    // is marked once on each screen, so the page stays calm. Tapping one opens a card with its meaning; the side
    // panel "Word cards" holds this lesson's words. Code, headings, buttons and checkbox labels are left alone.
    const VOCAB = d.vocab || {}, FORMS = {};
    Object.keys(VOCAB).forEach((k) => [k].concat(VOCAB[k].also || []).forEach((f) => { FORMS[String(f).toLowerCase()] = k; }));
    const formList = Object.keys(FORMS).sort((a, b) => b.length - a.length).map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const WORD_RE = formList.length ? new RegExp('(^|[^A-Za-z0-9_])(' + formList.join('|') + ')(?![A-Za-z0-9_])', 'i') : null;
    const WORD_AREAS = '.goal, .big-q, .learn-list, .box-new, .box-what, .box-tip, .box-stuck, .do-list, .talk-text';
    const WORD_SKIP = 'code, pre, a, button, label, textarea, input, select, h1, h2, h3, h4, figure, svg, .code-box, .vz, .vocab-word, summary';
    function markWords(root) {
      if (!WORD_RE) return;
      const seen = {};
      (L.words_off || []).forEach((w) => { seen[w] = 1; });        // used in its other, everyday meaning in this lesson
      root.querySelectorAll(WORD_AREAS).forEach((area) => {
        const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest(WORD_SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
        const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
        nodes.forEach((node) => {
          let rest = node;
          for (let guard = 0; rest && guard < 12; guard++) {
            const m = WORD_RE.exec(rest.nodeValue);
            if (!m) break;
            const key = FORMS[m[2].toLowerCase()], at = m.index + m[1].length;
            const tail = rest.splitText(at + m[2].length);                  // rest = text before + the word; tail = what follows
            const kit = node.parentElement.closest('[data-kit-words]');
            const mine = kit ? (kit.__seen = kit.__seen || Object.assign({}, seen)) : seen;   // hidden kits' words don't use up the first mention
            if (!mine[key]) {
              mine[key] = 1;
              const word = rest.splitText(at), b = document.createElement('button');
              b.type = 'button'; b.className = 'vocab-word'; b.dataset.word = key; b.textContent = word.nodeValue;
              b.setAttribute('aria-label', word.nodeValue + ': tap to see what it means');
              word.replaceWith(b);
            }
            rest = tail;
          }
        });
      });
    }
    const wordName = (key) => (VOCAB[key] && VOCAB[key].show) || key.charAt(0).toUpperCase() + key.slice(1);
    function closeWord() { const p = document.getElementById('vocab-pop'); if (p) p.remove(); }
    function showWord(key, anchor) {
      const v = VOCAB[key]; closeWord();
      if (!v) return;
      const p = document.body.appendChild(el('div', 'vocab-pop'));
      p.id = 'vocab-pop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'What ' + key + ' means');
      p.innerHTML = `<div class="vocab-pop-head"><span class="vocab-pop-icon" aria-hidden="true">${E(v.icon || '📖')}</span><b translate="no">${E(wordName(key))}</b>` +
        `<button type="button" class="vocab-pop-say" title="Read it to me">🔊</button><button type="button" class="vocab-pop-x" aria-label="Close">✕</button></div><p>${E(v.def)}</p>`;
      const r = anchor.getBoundingClientRect(), w = Math.min(340, window.innerWidth - 24);
      p.style.width = w + 'px';
      p.style.left = Math.max(12, Math.min(window.innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + window.scrollX + 'px';
      const below = r.bottom + 8 + p.offsetHeight < window.innerHeight || r.top < p.offsetHeight + 16;
      p.style.top = (below ? r.bottom + 8 : r.top - p.offsetHeight - 8) + window.scrollY + 'px';
      p.querySelector('.vocab-pop-x').addEventListener('click', closeWord);
      p.querySelector('.vocab-pop-say').addEventListener('click', () => {
        const voice = window.speechSynthesis; if (!voice) return;
        voice.cancel(); const u = new SpeechSynthesisUtterance(wordName(key) + '. ' + v.def); u.rate = 0.95; voice.speak(u);
      });
      p.querySelector('.vocab-pop-x').focus({ preventScroll: true });
    }
    main.addEventListener('click', (e) => {
      const b = e.target.closest('.vocab-word, .word-card');
      if (b && b.classList.contains('word-card')) { b.classList.toggle('open'); b.setAttribute('aria-expanded', b.classList.contains('open')); return; }
      if (b) { e.preventDefault(); showWord(b.dataset.word, b); }
    });
    if (!window.__vocabClose) {                             // one pair of listeners for the whole visit: outside click and Escape close the card
      window.__vocabClose = true;
      document.addEventListener('click', (e) => { if (!e.target.closest('.vocab-word, #vocab-pop')) closeWord(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeWord(); });
    }
    function wordsSide() {
      const words = (L.words || []).filter((w) => VOCAB[w]);
      if (!words.length) return '';
      return `<div class="side-panel words-panel" id="words-panel"><h3>📖 Word cards</h3><p class="words-hint">Tap a card to turn it over.</p><div class="word-cards">` +
        words.map((w) => `<button type="button" class="word-card" data-word="${E(w)}" aria-expanded="false"><span class="word-front"><span aria-hidden="true">${E(VOCAB[w].icon || '📖')}</span> <b translate="no">${E(wordName(w))}</b></span>` +
          `<span class="word-back">${E(VOCAB[w].def)}</span></button>`).join('') + `</div></div>`;
    }

    function afterDraw(root) {
      closeWord();
      markWords(root);
      if (window.Visuals) window.Visuals.renderAll(root);
      root.querySelectorAll('.copy').forEach((b) => b.addEventListener('click', () => copy(b)));
      root.querySelectorAll('[data-read]').forEach((b) => b.addEventListener('click', () => readAloud(b)));
    }
    function copy(b) {
      const text = b.dataset.code, label = b.dataset.label || (b.dataset.label = b.textContent);
      const done = () => { b.textContent = '✓ Copied'; setTimeout(() => { b.textContent = label; }, 1500); };
      const fallback = () => {
        const t = document.body.appendChild(document.createElement('textarea'));
        t.value = text; t.select();
        try { document.execCommand('copy'); done(); } catch (e) { /* select it for Ctrl+C */ }
        t.remove();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    }
    let reading = null;
    function readAloud(btn) {
      const voice = window.speechSynthesis;
      if (!voice) return;
      voice.cancel();
      if (reading === btn) { reading = null; btn.textContent = '🔊'; return; }
      const box = btn.closest('[data-readable]');
      const copyEl = box.cloneNode(true);
      copyEl.querySelectorAll('button, .code-box, input, textarea, figure').forEach((x) => x.remove());
      copyEl.querySelectorAll('details:not([open]) > :not(summary)').forEach((x) => x.remove());     // folded text is not read out
      const u = new SpeechSynthesisUtterance(copyEl.textContent.replace(/\s+/g, ' ').trim());
      u.rate = 0.95; if (document.documentElement.lang === 'pt-BR') u.lang = 'pt-BR';
      u.onend = () => { reading = null; btn.textContent = '🔊'; };
      reading = btn; btn.textContent = '⏹'; voice.speak(u);
    }

    // ------------------------------------------------------------ page frame
    const xpPossible = d.xp_possible;
    const side = needSide(L.mission) + wordsSide() +
      (ML.teacher || d.simple ? '' : `<div class="side-panel help-panel" id="help-box"></div>`) +
      (d.feedback ? `<div class="side-panel"><h3>💬 From your teacher</h3><div id="fb"></div></div>` : '') +
      `<div class="side-panel" id="partner-panel" ${ML.teacher ? 'hidden' : ''}><h3>👥 Partner or group</h3><div id="partner-box"></div></div>` +
      `<div class="side-panel"><h3>🎁 Rewards</h3><div class="side-row">⭐ This lesson <b id="xp-side">${d.lesson_xp} XP</b></div>` +
      `<div class="side-row">🏅 Stars <span id="stars">${'★'.repeat(d.stars)}${'☆'.repeat(3 - d.stars)}</span></div>` +
      `<p class="muted small">Stars: perfect quiz · an extension · shipped.</p></div>` +
      `<a class="small" href="/help">❓ How do I use MakeCode?</a>` + (d.key ? teacherKey() : '');
    if (d.simple) { document.body.classList.add('simple-lesson'); main.innerHTML = window.SimpleLesson.html(d, side, E); }
    else main.innerHTML =
      (d.has_simple ? `<p class="small simple-link">📱 This lesson has a no-scroll version. <a href="/lessons/${E(L.id)}/simple">Try it →</a> Turn it on for students on a class page.</p>` : '') +
      `<section class="banner ${E(L.color)}"><div class="banner-icon">${E(L.icon)}</div><div>` +
      `<h1>${E(L.title)}</h1><p>${E(L.tagline)}</p><div class="pills"><span class="pill">Lesson ${E(L.number)}</span>` +
      (d.ability ? `<span class="pill ability-pill">${E(d.ability.icon)} Robot ability: ${E(d.ability.name)}</span>` : '') +
      `<span class="pill">${L.editor === 'blocks' ? '🧩' : '🐍'} ${E(L.python)}</span><span class="pill">🔌 ${E(L.hardware)}</span>` +
      `<span class="pill" id="xp-chip">⭐ ${d.lesson_xp} / ${xpPossible} XP</span></div></div></section>` +
      `<nav class="stages" id="stages" aria-label="Lesson stages"></nav>` +
      `<div class="lesson-grid"><div id="stage-view"></div><aside class="lesson-side">` +
      `<a class="btn go makecode-btn" href="${E(d.makecode)}" target="_blank" rel="noopener">🧰 Open MakeCode ↗</a>` +
      (d.build_help ? `<a class="btn ghost build-help-btn" href="/robot-help" target="_blank">🧭 Build help: parts, your walkthrough, videos ↗</a>` : '') +
      side + `</aside></div>`;
    if (d.feedback) $('fb').textContent = d.feedback;

    function teacherKey() {
      const k = d.key;
      return `<details class="side-panel" open><summary><b>🍎 Answer key (teacher only)</b></summary><ol>` +
        k.quiz.map((a) => `<li>${a}</li>`).join('') + `</ol>${k.notes || ''}<h3>Standards</h3><ul>` +
        k.standards.map((s) => `<li><b>${E(s.code)}</b> ${E(s.how)}</li>`).join('') + '</ul></details>';
    }
    function drawXp(xp, stars) {
      if ($('xp-chip')) $('xp-chip').textContent = `⭐ ${xp} / ${xpPossible} XP`;
      $('xp-side').textContent = xp + ' XP';
      if (typeof stars === 'number') $('stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    }
    const shipTag = () => { const t = (review || {}).status; return t === 'submitted' ? ' <small>⏳ with teacher</small>' : t === 'returned' ? ' <small>🔧 fix it</small>' : ''; };
    function drawStages() {
      const nav = $('stages');
      if (!nav) return;                              // the no-scroll version has its own progress bar
      nav.innerHTML = STAGES.map((st, i) => {
        const done = stagesDone[st[0]], here = view === st[0];
        return (i ? `<span class="stage-bar${stagesDone[STAGES[i - 1][0]] ? ' done' : ''}"></span>` : '') +
          `<button type="button" class="stage${done ? ' done' : ''}${here ? ' here' : ''}" data-stage="${st[0]}" aria-current="${here ? 'step' : 'false'}">` +
          `<span class="stage-dot">${done && !here ? '✔' : st[2]}</span><span class="stage-name">${st[1]}${st[0] === 'ship' && !done ? shipTag() : ''}</span></button>`;
      }).join('');
      nav.querySelectorAll('.stage').forEach((b) => b.addEventListener('click', () => show(b.dataset.stage)));
    }
    const tellCtx = () => { ML.ctx = { lesson: L.id, stage: view, step: view === 'build' ? stepAt : null }; };   // for problem reports
    function show(stage) {
      view = stage;
      drawStages();
      ({ mission: drawMission, build: drawBuild, quiz: drawQuiz, ship: drawShip })[stage]();
      tellCtx();
      const top = $('stages').getBoundingClientRect().top + window.scrollY - 10;
      if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
    }

    // ------------------------------------------------------------ Mission
    // 🧺 What to get before starting. It sits right under the goal as a list to tick off, one group for each parts
    // station in the room (rules.STATIONS) so a student knows where to walk: "Station 2 · Wires". Things with no
    // station (a partner, a Chromebook) come last. The ticks stay in this browser; nothing is handed in and nothing
    // is locked. A course with no stations (6th grade) gets one plain list to tick.
    const needKey = 'ml:need:' + L.id;
    const needTicks = () => { try { return JSON.parse(localStorage.getItem(needKey) || '[]') || []; } catch (e) { return []; } };
    function needGroups(m) {
      const groups = [], by = {};
      m.you_need.forEach((x, i) => {
        const st = (m.stations && m.stations[i]) || [], key = st.join('+');
        if (!by[key]) { by[key] = { stations: st, items: [] }; groups.push(by[key]); }
        by[key].items.push({ i, html: x });
      });
      // in station order, so it is one walk around the room; the things at their seat come last
      return groups.filter((g) => g.stations.length).sort((x, y) => Number(x.stations[0]) - Number(y.stations[0])).concat(groups.filter((g) => !g.stations.length));
    }
    function needHead(g, m) {
      if (!m.stations) return '';
      if (!g.stations.length) return `<div class="need-stn seat"><span class="stn big" aria-hidden="true">🪑</span><b>At your seat</b></div>`;
      const names = g.stations.map((s) => m.station_names[s]).filter(Boolean).join(' and ');
      return `<div class="need-stn">${g.stations.map((s) => `<span class="stn big" aria-hidden="true">${E(s)}</span>`).join('')}` +
        `<b>Station${g.stations.length > 1 ? 's' : ''} ${E(g.stations.join(' and '))}</b>${names ? `<span class="need-stn-name">${E(names)}</span>` : ''}</div>`;
    }
    function needList(m) {
      const got = needTicks();
      return `<div class="panel-soft need-box" id="need-box"><h3>🧺 Get these first <span class="need-count" id="need-count"></span></h3>` +
        `<p class="need-how">${m.stations ? 'Go to each station. ' : ''}Tick each thing when you have it.</p>` +
        needGroups(m).map((g) => `<div class="need-group">${needHead(g, m)}<ul class="need-list">` +
          g.items.map((it) => `<li><label><input type="checkbox" data-need="${it.i}"${got.indexOf(it.i) >= 0 ? ' checked' : ''}><span>${it.html}</span></label></li>`).join('') +
          `</ul></div>`).join('') +
        (m.stations ? `<p class="need-key">↩️ When you finish, put each part back at its station.</p>` : '') + `</div>`;
    }
    function needWatch(m) {
      const box = $('need-box'); if (!box) return;
      const count = () => {
        const n = box.querySelectorAll('input:checked').length, all = m.you_need.length;
        const c = $('need-count'); c.textContent = n === all ? '✅ You have everything' : `${n} of ${all}`; c.classList.toggle('all', n === all);
      };
      box.addEventListener('change', () => {
        try { localStorage.setItem(needKey, JSON.stringify([...box.querySelectorAll('input:checked')].map((x) => Number(x.getAttribute('data-need'))))); } catch (e) { /* the ticks still show */ }
        count();
      });
      count();
    }
    // the same list, small, beside every step: "what did we need again?" without going back to the mission
    function needSide(m) {
      if (!m.you_need || !m.you_need.length) return '';
      return `<details class="side-panel need-side" id="need-side"><summary>🧺 What you need (${m.you_need.length})</summary>` +
        needGroups(m).map((g) => `<div class="need-group">${needHead(g, m)}<ul class="need-list plain">${g.items.map((it) => `<li>${it.html}</li>`).join('')}</ul></div>`).join('') + `</details>`;
    }
    function drawMission() {
      const m = L.mission, box = $('stage-view');
      const watch = ((d.videos || []).length ? `<div class="panel-soft watch-first"><h3>🎬 Watch first</h3><div class="watch-list">${d.videos.map((v, k) =>
          `<div class="watch-card" data-watch="${k}"><button type="button" class="watch-play" data-watch-play="${k}"><span class="watch-icon" aria-hidden="true">▶</span><span><b>${E(v.title || (d.videos.length > 1 && v.mine ? 'Video from your teacher ' + (k + 1) : 'Video from your teacher'))}</b>${v.about ? `<small>${E(v.about)}</small>` : ''}</span></button><div class="video-slot"></div></div>`).join('')}</div></div>` : '');
      box.innerHTML = `<section class="panel" data-readable><div class="step-head"><h2>🎯 Your mission</h2><button type="button" class="read-aloud" data-read title="Read to me">🔊</button></div>` +
        (m.big_question ? `<p class="big-q">❓ <b>Big question:</b> ${E(m.big_question)}</p>` : '') + `<div class="goal">${m.goal}</div>${watch}${picture(m.picture)}${needList(m)}` +
        (m.learn.length ? `<div class="panel-soft box-new"><h3>✨ You'll learn</h3><ul class="learn-list">${m.learn.map((x) => `<li>${x}</li>`).join('')}</ul></div>` : '') +
        (d.card ? `<p class="card-prize" id="card-prize">🃏 ${d.card.earned ? 'You have this lesson\'s code card:' : 'Finish this lesson to earn a code card:'} <b>${E(d.card.icon)} ${E(d.card.name)}</b>` +
          (d.card.earned ? ` <a href="/code-cards/${E(d.card.id)}">Open it</a>` : '') + `</p>` : '') +
        `<div class="panel-soft box-ask"><h3>💬 Talk it over with your partner</h3><p class="talk-text">${m.talk}</p>` +
        `<label class="ask-box"><span class="muted small">Write what you decided:</span><textarea id="talk" rows="3"></textarea></label></div>` +
        `<div class="step-nav"><span class="saved" id="talk-saved"></span><button type="button" class="btn go big" id="mission-go">Mission accepted! Start building ▶</button></div></section>`;
      $('talk').value = S.talk || '';
      // nothing loads from outside until a student presses play; one video plays at a time
      box.querySelectorAll('[data-watch-play]').forEach((b) => b.addEventListener('click', () => {
        const v = d.videos[+b.dataset.watchPlay], card = b.closest('.watch-card'), open = card.classList.contains('playing');
        box.querySelectorAll('.watch-card').forEach((c) => { c.classList.remove('playing'); c.querySelector('.video-slot').textContent = ''; });
        if (open) return;
        card.classList.add('playing');
        const slot = card.querySelector('.video-slot'), frame = slot.appendChild(document.createElement('div'));
        frame.className = 'video-box';
        drawVideo(frame, v);
        if (v.kind === 'iframe') openLink(slot, v.url);
      }));
      afterDraw(box);
      needWatch(m);
      const save = debounce(async () => { const r = await api('mission', { talk: S.talk || '' }); put('talk-saved', r.ok ? 'Saved ✓' : (r.error || '')); }, 700);
      $('talk').addEventListener('input', () => { S.talk = $('talk').value; $('talk-saved').textContent = 'Saving…'; save(); });
      const talkReady = () => setLocked($('mission-go'), (S.talk || '').trim().length < 3 && !ML.teacher);
      $('talk').addEventListener('input', talkReady);
      talkReady();
      $('mission-go').addEventListener('click', async () => {
        if ((S.talk || '').trim().length < 3 && !ML.teacher) {
          $('talk-saved').textContent = 'Write a few words with your partner first.';
          C.nope($('mission-go'), $('talk-saved')); flagTodo([$('talk').closest('.ask-box')]); $('talk').focus(); return;
        }
        await api('mission', { talk: S.talk });
        show('build');
      });
    }
    // under a playing video: a way out when the player will not start inside the page (a school filter, a cookie setting)
    function openLink(slot, href) {
      if (!/^https:\/\//.test(href || '')) return;
      const pr = slot.appendChild(document.createElement('p')), a = document.createElement('a'); pr.className = 'video-open';
      pr.appendChild(document.createTextNode('Video not playing? ')); a.href = href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open it in a new tab ↗'; pr.appendChild(a);
    }
    function drawVideo(box, v) {
      if (v.kind === 'iframe') { const f = box.appendChild(document.createElement('iframe')); f.src = v.src; f.title = v.title || 'Lesson video'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; }
      else if (v.kind === 'video') { const vid = box.appendChild(document.createElement('video')); vid.src = v.src; vid.controls = true; }
      else { const a = box.appendChild(document.createElement('a')); a.href = v.src; a.target = '_blank'; a.rel = 'noopener'; a.textContent = '▶ Watch the lesson video'; }
    }

    // ------------------------------------------------------------ Build: one step per screen
    const stepRow = (i) => S.steps[i] || (S.steps[i] = { tests: [], answer: '', fields: [], done: false });
    function stepReady(i) {
      const St = L.build[i], row = stepRow(i);
      const missing = [];
      if ((row.tests || []).length < St.test.length) missing.push('tick every Test it box');
      if (St.ask && String(row.answer || '').trim().length < 2) missing.push('answer the question');
      if (St.fields.some((f, k) => !String((row.fields || [])[k] || '').trim())) missing.push('fill in the blanks');
      return missing;
    }
    // The blanks a step asks students to fill in. With a `fields_prompt` they sit right under the picture they're about.
    function fieldsHtml(St, underPicture) {
      const row = `<div class="fields-row">${St.fields.map((f, k) => `<label>${E(f)}<input data-field="${k}"></label>`).join('')}</div>`;
      return underPicture ? `<div class="panel-soft box-ask fields-box"><h3>✏️ ${St.fields_prompt}</h3>${row}</div>` : row;
    }
    // Less to read (December 2026): a step shows the one thing to do, with its 👉. The idea behind it is one tap away,
    // folded under "Tell me more". The last paragraph of a step's `say` is the thing to do (tools/build.py say_html).
    function sayBox(html) {
      if (!html) return '';
      const t = document.createElement('div'); t.innerHTML = html;
      const now = t.querySelector('p.do-now');
      if (!now) return `<div class="panel-soft box-new">${html}</div>`;
      now.remove();
      const more = t.innerHTML.trim();
      return `<div class="panel-soft box-new">${now.outerHTML}` +
        (more ? `<details class="tell-more"><summary>📖 Tell me more</summary><div class="tell-more-text">${more}</div></details>` : '') + `</div>`;
    }
    function drawBuild() {
      ML.ctx = { lesson: L.id, stage: 'build', step: stepAt };
      const i = stepAt, St = L.build[i], row = stepRow(i), box = $('stage-view'), last = i === L.build.length - 1;
      const dots = L.build.map((s, k) => {
        const reachable = ML.teacher || k <= stepAt || stepRow(k).done || (k > 0 && stepRow(k - 1).done);
        return (k && L.build[k - 1].part !== s.part ? '<li class="sep" aria-hidden="true">|</li>' : '') +
          `<li><button type="button" class="${stepRow(k).done ? 'done' : ''}${k === i ? ' here' : ''}" data-step="${k}" ${reachable ? '' : 'disabled'} title="${E(s.title)}">${k + 1}</button></li>`;
      }).join('');
      box.innerHTML = `<section class="panel" data-readable><ol class="step-dots">${dots}</ol>` +
        `<div class="step-head"><div><div class="step-part">${E(St.part || 'Build')}</div><h2 class="step-title">${E(St.title)}</h2></div>` +
        `<div><span class="step-count">Step ${i + 1} of ${L.build.length}</span> <button type="button" class="read-aloud" data-read title="Read to me">🔊</button></div></div>` +
        ((St.danger || []).length ? `<div class="danger-box" role="note"><h3><span aria-hidden="true">⚠️</span> Stop! Safety first</h3><ul>${St.danger.map((x) => `<li>${x}</li>`).join('')}</ul></div>` : '') +
        sayBox(St.say) + picture(St.picture) +
        (St.fields_prompt ? fieldsHtml(St, true) : '') +
        (St.video || []).map((v, k) => `<div class="watch-card step-video"><button type="button" class="watch-play" data-step-video="${k}" aria-expanded="false"><span class="watch-icon" aria-hidden="true">▶</span>` +
          `<span><b>🎬 Watch how: ${E(v.title)}</b>${v.about ? `<small>${E(v.about)}</small>` : ''}</span></button><div class="video-slot"></div></div>`).join('') +
        (St.wiring.length ? `<div class="panel-soft box-what"><h3>🔌 Wire it</h3>${St.wires ? `<div class="which-wire"><h4>Which wire?</h4><div data-kit-words="clips">${picture(St.wires)}</div>${St.wires_breakout ? `<div data-kit-words="breakout" hidden>${picture(St.wires_breakout)}</div>` : ''}</div>` : ''}` +
          `<ol class="do-list" data-kit-words="clips">${St.wiring.map((w) => `<li>${w.text || w}</li>`).join('')}</ol>` +
          ((St.wiring_breakout || []).length ? `<ol class="do-list" data-kit-words="breakout" hidden>${St.wiring_breakout.map((w) => `<li>${w}</li>`).join('')}</ol>` : '') +
          (St.breadboard ? `<figure class="wire-pic"><div class="kit-pick" id="kit-pick" hidden><span>My kit:</span><button type="button" data-kit="clips">🐊 Alligator clips</button><button type="button" data-kit="breakout">🟥 Breakout board</button><button type="button" data-kit="diagram">📐 Circuit diagram</button></div>` +
            `<div class="bb" id="wire-bb" translate="no"></div><p class="kit-note" id="kit-note"></p><figcaption>${St.breadboard.caption || ''}</figcaption></figure>` : '') + `</div>` : '') +
        codeBox(St.code, St.new, St.blocks, St.code_is) +
        (St.tip ? `<div class="panel-soft box-tip">${St.tip}</div>` : '') +
        (St.what ? `<details class="panel-soft box-what fold-box"${St.what_open ? ' open' : ''}><summary><b>💡 What it does</b> <span class="fold-open">Tap to read</span></summary>${St.what}</details>` : '') +
        (St.stuck.length ? `<details class="panel-soft box-stuck"><summary><b>🧯 Not working?</b> <span class="stuck-open">Tap to see ${St.stuck.length} thing${St.stuck.length === 1 ? '' : 's'} to check</span></summary><ul>${St.stuck.map((x) => `<li>${x}</li>`).join('')}</ul></details>` : '') +
        `<div class="panel-soft box-test"><h3>✅ Test it</h3><div class="tests">${St.test.map((t, k) =>
          `<label><input type="checkbox" data-test="${k}" ${(row.tests || []).includes(k) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></div>` +
        (St.fields.length && !St.fields_prompt ? fieldsHtml(St, false) : '') +
        (St.ask ? `<div class="panel-soft box-ask ask-box"><h3>✏️ ${E(St.ask)}</h3>${St.starter ? `<button type="button" class="ask-starter" id="ask-starter" title="Start my answer with these words">💬 Start with: <b>${E(St.starter)}</b></button>` : ''}<textarea id="step-ask" rows="3"${St.starter ? ` placeholder="${E(St.starter)}"` : ''}></textarea></div>` : '') +
        `<div class="step-nav"><button type="button" class="btn ghost" id="step-back" ${i ? '' : 'disabled'}>◀ Back</button>` +
        `<span class="need" id="step-need"></span><span class="saved" id="step-saved"></span>` +
        `<button type="button" class="btn go big" id="step-next">${last ? 'Got it! On to the quiz ▶' : 'Got it! Next ▶'}</button></div></section>`;
      box.querySelector('.step-head').after(flagWidget('step', i));
      if (St.breadboard && $('wire-bb') && window.Breadboard) {       // the wiring picture: this step's parts glow, earlier ones are dimmed
        const bb = St.breadboard, pins = new Set();
        bb.steps.forEach((x) => (x.add || []).forEach((q) => { if (q.type === 'wire') [q.from, q.to].forEach((e) => { if (/^mb\./.test(e || '')) pins.add(e.slice(3)); }); }));
        // Two kits: alligator clips on the big pins (0, 1, 2, 3V, GND only), which the class uses unless a student
        // picks the other, or the breakout board plugged into the breadboard.
        const clipsOk = [...pins].every((x) => ['P0', 'P1', 'P2', '3V', 'GND'].includes(x)), both = bb.board !== false && clipsOk && pins.size > 0;
        const onDriver = bb.board === 'driver';             // the micro:bit is in the motor driver board: one view, no kits to pick
        // nothing of this circuit sits in the breadboard (a sensor box wired straight to the pins): with clips, leave it out
        const offBoard = bb.steps.every((x) => (x.add || []).every((q) => (q.type === 'wire' ? [q.from, q.to].every((e) => /\./.test(e || '')) : ['module', 'servo', 'dcmotor', 'battery'].includes(q.type))));
        const take = ((St.wires || {}).wires || []).filter((w) => w.take)[0];        // the wire this step uses with clips
        let kit = 'clips', words = 'clips';
        try { kit = localStorage.getItem(KIT_KEY) || 'clips'; } catch (e) { /* default */ }
        const can = { breakout: bb.board !== false, clips: clipsOk && (pins.size > 0 || bb.board === false), diagram: pins.size > 0 && !!window.Schematic };
        const drawWire = () => {
          if (onDriver) {
            window.Breadboard.render($('wire-bb'), bb, bb.steps.length - 1, { plain: bb.steps.length < 2 });
            $('wire-bb').classList.remove('is-diagram');
            $('wire-bb').querySelector('svg').setAttribute('aria-label', 'Wiring picture: ' + St.wiring.map((w) => String(w.text || w).replace(/<[^>]+>/g, '')).join(' '));
            $('kit-note').textContent = '🔌 The micro:bit is plugged into the motor driver board, so its pins need no wires. Your board may look a little different. Go by the labels printed on it.';
            return;
          }
          const mode = can[kit] ? kit : can.clips ? 'clips' : 'breakout';
          if (mode === 'diagram') window.Schematic.render($('wire-bb'), bb);
          else window.Breadboard.render($('wire-bb'), Object.assign({}, bb, { mb: mode }, mode === 'clips' && offBoard ? { board: false } : {}), bb.steps.length - 1, { crop: true, plain: bb.steps.length < 2 });
          if (mode !== 'diagram') words = mode;                        // the wiring list and "Which wire?" are worded for the kit in the picture
          box.querySelectorAll('.box-what [data-kit-words]').forEach((x) => {
            const other = box.querySelector('.box-what ' + (x.tagName === 'OL' ? 'ol' : 'div') + '[data-kit-words="breakout"]');
            x.hidden = other ? x.dataset.kitWords !== words : false;
          });
          $('wire-bb').classList.toggle('is-diagram', mode === 'diagram');
          $('wire-bb').querySelector('svg').setAttribute('aria-label', 'Wiring picture: ' + St.wiring.map((w) => String(w.text || w).replace(/<[^>]+>/g, '')).join(' '));
          $('kit-note').textContent = !pins.size ? '' : mode === 'diagram'
            ? '📐 A circuit diagram shows what is joined to what, not where things sit. Every line is a wire or a breadboard row. Follow a line from a pin, through the parts, and back to GND.'
            : mode === 'clips'
            ? (bb.board === false ? '🐊 Clip one end of each wire onto the big pin on the micro:bit. No two clips may touch.'
              : offBoard ? '🐊 Use ' + clipName(take, 'female-to-alligator') + ' wires. Clip one end onto the big pin on the micro:bit. Push the socket end onto the sensor\'s pin. No two clips may touch.'
              : '🐊 Use ' + clipName(take, 'male-to-alligator') + ' wires. Clip one end onto the big pin on the micro:bit. Push the pin end into the hole shown. No two clips may touch.')
            : "🟥 The breakout board's pins are plugged into the breadboard. Every hole in a pin's row is joined to that pin, so wires start in the same row. Use jumper wires, not alligator clips." +
              (clipsOk ? '' : ' (This step uses pins that alligator clips can\'t reach.)');
          $('kit-pick').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.kit === mode));
        };
        $('kit-pick').hidden = onDriver || Object.keys(can).filter((k) => can[k]).length < 2;
        $('kit-pick').querySelectorAll('button').forEach((x) => { x.hidden = !can[x.dataset.kit]; });
        $('kit-pick').querySelectorAll('button').forEach((x) => x.addEventListener('click', () => { kit = x.dataset.kit; try { localStorage.setItem(KIT_KEY, kit); } catch (e) { /* fine */ } drawWire(); }));
        drawWire();
      }
      if (St.ask) $('step-ask').value = row.answer || '';
      box.querySelectorAll('[data-field]').forEach((inp) => { inp.value = (row.fields || [])[+inp.dataset.field] || ''; });
      // 🎬 the teacher's how-to videos: one loads only when a student presses play; a second press closes it; one plays at a time
      box.querySelectorAll('[data-step-video]').forEach((b) => b.addEventListener('click', () => {
        const v = St.video[+b.dataset.stepVideo], card = b.closest('.watch-card'), open = !card.classList.contains('playing');
        box.querySelectorAll('.step-video').forEach((c) => { c.classList.remove('playing'); c.querySelector('.video-slot').textContent = ''; c.querySelector('.watch-play').setAttribute('aria-expanded', 'false'); });
        if (!open) return;
        card.classList.add('playing'); b.setAttribute('aria-expanded', 'true');
        const frame = card.querySelector('.video-slot').appendChild(document.createElement('div')); frame.className = 'video-box';
        drawVideo(frame, { kind: 'iframe', src: v.src, title: v.title });
        openLink(card.querySelector('.video-slot'), v.open);
      }));
      afterDraw(box);
      box.querySelectorAll('.step-dots button').forEach((b) => b.addEventListener('click', () => { stepAt = +b.dataset.step; drawBuild(); }));
      const sync = () => {
        const need = stepReady(i);
        setLocked($('step-next'), need.length && !ML.teacher);
        $('step-need').textContent = need.length ? 'To go on: ' + need.join(', ') + '.' : '';
      };
      const save = debounce(async () => {
        const r = await api('step', { i, tests: row.tests, answer: row.answer, fields: row.fields });
        if (r.ok) row.done = r.step_done;
        put('step-saved', r.ok ? 'Saved ✓' : (r.error || 'Could not save'));
      }, 600);
      const changed = () => { $('step-saved').textContent = 'Saving…'; sync(); save(); };
      box.querySelectorAll('[data-test]').forEach((c) => c.addEventListener('change', () => {
        if (c.checked) C.sound('tick');
        row.tests = [...box.querySelectorAll('[data-test]:checked')].map((x) => +x.dataset.test);
        changed();
      }));
      box.querySelectorAll('[data-field]').forEach((inp) => inp.addEventListener('input', () => {
        row.fields = [...box.querySelectorAll('[data-field]')].map((x) => x.value);
        changed();
      }));
      if (St.ask) $('step-ask').addEventListener('input', () => { row.answer = $('step-ask').value; changed(); });
      if (St.ask && $('ask-starter')) $('ask-starter').addEventListener('click', () => {     // put the sentence starter in the box, ready to finish
        const t = $('step-ask'), start = St.starter.replace(/\s*(\.\.\.|…)\s*$/, '') + ' ';
        if (!t.value.trim()) { t.value = start; row.answer = t.value; changed(); }
        t.focus(); t.setSelectionRange(t.value.length, t.value.length);
      });
      $('step-back').addEventListener('click', () => { stepAt = Math.max(0, i - 1); drawBuild(); });
      $('step-next').addEventListener('click', async () => {
        if ($('step-next').classList.contains('locked')) {
          C.nope($('step-next'), $('step-need'));
          flagTodo([...box.querySelectorAll('[data-test]:not(:checked)')].map((x) => x.closest('label'))
            .concat(St.ask && !(row.answer || '').trim() ? [$('step-ask').closest('.ask-box')] : [])
            .concat([...box.querySelectorAll('[data-field]')].some((x) => !x.value.trim()) ? [box.querySelector('.fields-row')] : []));
          return;
        }
        $('step-next').disabled = true;
        const r = await api('step', { i, tests: row.tests, answer: row.answer, fields: row.fields });
        row.done = !!r.step_done || !!r.teacher;
        if (!row.done && !r.teacher) { sync(); return; }
        if (last) show('quiz'); else { stepAt = i + 1; drawBuild(); }
      });
      sync();
    }

    // ------------------------------------------------------------ Quiz
    function drawQuiz() {
      const box = $('stage-view'), picks = (S.quiz_answers || []).slice();
      const results = S.quiz_results;
      box.innerHTML = `<section class="panel"><div class="step-head"><h2>🧠 Quiz</h2>` +
        `<span class="step-count">Get ${Math.ceil(L.quiz.length * 0.75)} of ${L.quiz.length} right to pass</span></div><div id="quiz-qs"></div>` +
        `<div class="step-nav"><span id="quiz-score" class="quiz-score"></span><span class="need" id="quiz-need"></span>` +
        `<button type="button" class="btn go big" id="quiz-go">Check my answers ▶</button></div></section>`;
      const qs = $('quiz-qs');
      L.quiz.forEach((q, qi) => {
        const card = qs.appendChild(el('div', 'quiz-q'));
        card.appendChild(el('h3', '', `${qi + 1}. ${q.question}`));
        const grid = card.appendChild(el('div', 'quiz-choices'));
        q.choices.forEach((c, ci) => {
          const b = grid.appendChild(el('button', 'quiz-choice', `<span class="letter">${'ABCD'[ci]}</span><span>${c}</span>`));
          b.type = 'button';
          b.addEventListener('click', () => { if (box.dataset.graded) return; picks[qi] = ci; C.sound('tick'); mark(); });
        });
        card.appendChild(el('p', 'quiz-why'));
        card.appendChild(flagWidget('quiz', qi));
      });
      function mark(res) {
        qs.querySelectorAll('.quiz-q').forEach((card, qi) => {
          card.querySelectorAll('.quiz-choice').forEach((b, ci) => {
            b.classList.toggle('picked', picks[qi] === ci);
            b.classList.toggle('right', !!res && res.results[qi].answer === ci);
            b.classList.toggle('wrong', !!res && picks[qi] === ci && !res.results[qi].correct);
          });
          const why = card.querySelector('.quiz-why');
          why.className = 'quiz-why' + (res ? (res.results[qi].correct ? ' good' : ' bad') : '');
          why.innerHTML = res ? (res.results[qi].correct ? '✓ ' : '✗ ') + res.results[qi].why : '';
        });
        const left = L.quiz.length - picks.filter((p) => p != null).length;
        $('quiz-need').textContent = !res && left ? `${left} to go` : '';
        setLocked($('quiz-go'), !res && left > 0);
      }
      function graded(res) {
        box.dataset.graded = '1';
        mark(res);
        $('quiz-score').textContent = `${res.score} / ${res.total} ${res.passed ? '🎉 Passed!' : ''}`;
        const go = $('quiz-go');
        go.disabled = false;
        go.textContent = res.passed ? 'Next: Ship it ▶' : 'Try again ↻';
        go.onclick = () => {
          if (res.passed) { show('ship'); return; }
          delete box.dataset.graded; picks.length = 0; S.quiz_results = null; drawQuiz();
        };
      }
      $('quiz-go').onclick = async () => {
        if ($('quiz-go').classList.contains('locked')) {
          C.nope($('quiz-go'), $('quiz-need'));
          flagTodo([...qs.querySelectorAll('.quiz-q')].filter((_, qi) => picks[qi] == null));
          return;
        }
        $('quiz-go').disabled = true;
        const r = await api('quiz', { answers: picks });
        if (!r.quiz) { $('quiz-need').textContent = r.error || 'Could not check that.'; $('quiz-go').disabled = false; return; }
        S.quiz_answers = picks.slice(); S.quiz_results = r.quiz;
        if (!r.quiz.passed) C.nope($('quiz-go'), $('quiz-score'));
        else if (!(r.rewards && r.rewards.xp_gained)) C.sound('pass');
        graded(r.quiz);
      };
      if (results) graded(results); else mark();
    }

    // ------------------------------------------------------------ Ship it
    function drawShip() {
      const ship = L.ship, box = $('stage-view'), ext = S.ext || {}, reflect = (S.reflect || []).slice();
      const st = review ? review.status : (S.shipped_at ? 'submitted' : ''), locked = st === 'approved';
      box.innerHTML = `<section class="panel${locked ? ' ship-locked' : ''}"><div class="step-head"><h2>🚀 Ship it</h2></div>` + reviewBanner(st) +
        `<div id="ship-partner" class="ship-partner"${ML.teacher ? ' hidden' : ''}></div>` +
        (ship.extensions.length ? `<h3>🧩 Make it yours: add at least one extension</h3><div class="ext-grid">${ship.extensions.map((e, k) =>
          `<details class="ext"${ext[k] ? ' open' : ''}><summary><input type="checkbox" data-ext="${k}" ${ext[k] ? 'checked' : ''} aria-label="I added ${E(e.title)}">` +
          `<span>${'ABCDEFG'[k]}. ${E(e.title)}</span><span class="ext-level ${E(e.level)}">${E(e.level)}</span></summary><div class="ext-body">` +
          `<p><b>Goal:</b> ${e.goal}</p>${e.where ? `<p class="code-where"><span aria-hidden="true">📍</span> <b>Where it goes:</b> ${e.where}</p>` : ''}${codeBox(e.code, e.new, e.blocks, '', true)}` +
          (e.hints.length ? `<div class="panel-soft box-tip"><h3>💡 Hints</h3><ul>${e.hints.map((h) => `<li>${h}</li>`).join('')}</ul></div>` : '') +
          `<p class="muted small">Tick the box when you've added it and tested it three times.</p></div></details>`).join('')}</div>` : '') +
        `<h3>✏️ Reflect</h3>${ship.reflect.map((q, k) => `<label class="ask-box"><b>${E(q)}</b><textarea data-reflect="${k}" rows="3"></textarea></label>`).join('')}` +
        `<div class="panel-soft box-what"><h3>🔗 Your MakeCode share link</h3><ol class="do-list"><li>In MakeCode, click <b>Share</b> (top of the screen).</li>` +
        `<li>Click <b>Share Project</b>, then <b>Copy</b>.</li><li>Paste the link here.</li></ol>` +
        `<div class="share-row"><input id="share" placeholder="https://makecode.microbit.org/_…" aria-label="MakeCode share link"></div></div>` +
        `<div class="step-nav"><span class="saved" id="ship-saved"></span><span class="missing" id="ship-missing"></span>` +
        (locked ? '' : `<button type="button" class="btn go big" id="ship-go">${st === 'returned' ? 'Ship it again 🚀' : st === 'submitted' ? 'Update what I sent 🚀' : 'Ship it to my teacher 🚀'}</button>`) + `</div></section>`;
      box.querySelector('.panel').appendChild(ratingCard());
      drawShipPartner();
      $('share').value = S.share || '';
      box.querySelectorAll('[data-reflect]').forEach((t) => { t.value = reflect[+t.dataset.reflect] || ''; });
      afterDraw(box);
      if (locked) {                          // approved: the work is finished, so it can't be changed
        box.querySelectorAll('[data-ext], [data-reflect], #share').forEach((x) => { x.disabled = true; });
        return;
      }
      const sentLink = S.share || '';
      const body = () => ({
        share: $('share').value.trim(),
        ext: [...box.querySelectorAll('[data-ext]:checked')].map((c) => +c.dataset.ext),
        reflect: [...box.querySelectorAll('[data-reflect]')].map((t) => t.value),
      });
      let latest = null;                     // read when they type, so a save after they've left the page still has it
      const save = debounce(async () => {
        const r = await api('ship', latest);
        put('ship-saved', r.ok !== false ? 'Saved ✓' : '');
      }, 800);
      box.querySelectorAll('[data-ext]').forEach((c) => {
        c.addEventListener('click', (e) => e.stopPropagation());
        c.addEventListener('change', () => { latest = body(); $('ship-saved').textContent = 'Saving…'; save(); });
      });
      box.querySelectorAll('textarea, #share').forEach((t) => t.addEventListener('input', () => { latest = body(); $('ship-saved').textContent = 'Saving…'; save(); }));
      $('ship-go').addEventListener('click', async () => {
        const b = body(); b.submit = true;
        // MakeCode share links are snapshots: after fixing, Share again for a new link, or the teacher sees the old code
        if (st === 'returned' && b.share && b.share === sentLink &&
            !confirm('This is the same share link you sent before. MakeCode links don\'t change when you edit, so your teacher would see your old code.\n\nIn MakeCode, click Share again and paste the new link.\n\nShip it with the old link anyway?')) return;
        // not linked to a partner yet: they say "just me" or pick their partner first
        if (partnerUnanswered()) {
          $('ship-missing').textContent = $('sp-check').checked ? 'Pick your partner at the top and press "Link us as partners" first.'
            : 'First answer the question at the top: did you work with a partner?';
          $('ship-partner').scrollIntoView({ block: 'center' });
          $('ship-partner').classList.add('sp-need');
          C.nope($('ship-go'), $('ship-missing')); return;
        }
        $('ship-go').disabled = true;
        const r = await api('ship', b);
        $('ship-go').disabled = false;
        if (r.teacher) { $('ship-missing').textContent = '(Teacher preview: nothing is saved.)'; return; }
        if (r.missing && r.missing.length && !r.shipped) {
          $('ship-missing').textContent = 'Not yet: ' + r.missing.join(' ') + (partnerNow && partnerNow.status !== 'paired' && !b.share ? ' (Did your partner ship it from their Chromebook? Choose "Yes, with a partner" at the top.)' : '');
          C.nope($('ship-go'), $('ship-missing')); return;
        }
        shippedBy = null;
        if (r.locked) { ML.reload(); return; }          // the teacher approved it in the meantime: show that
        Object.assign(S, b, { shipped_at: new Date().toISOString() });
        S.ext = {}; b.ext.forEach((k) => { S.ext[k] = true; });
        review = Object.assign({}, review || {}, { status: 'submitted' });
        drawShip();
        C.sound('pass');
        if (r.stage === 'done') celebrate();
        else sent();
      });
    }
    // What the teacher said: waiting, sent back (fix it and ship again), or approved (the lesson is done)
    function reviewRows(rv) {
      return (rv.rows || []).filter((x) => x.score).map((x) => `<li><span class="rb-dots" aria-label="${x.score} of 4">${'●'.repeat(x.score)}${'○'.repeat(4 - x.score)}</span> <b>${E(x.label)}</b>: ${E(x.level)}</li>`).join('');
    }
    function teacherSays(rv) {
      const fb = rv.feedback ? `<blockquote class="teacher-fb">${E(rv.feedback).replace(/\n/g, '<br>')}</blockquote>` : '';
      const rows = reviewRows(rv);
      return fb + (rows ? `<ul class="plain rb-rows">${rows}</ul>` : '');
    }
    // 👉 where to go when this lesson is turned in (server: lessonNext_), so nobody has to hunt for the next thing
    function nextButton() {
      const n = d.next;
      return !n ? '' : `<p class="next-step"><a class="btn go" href="${E(n.href)}"><small>${E(n.small || 'Next')}</small><b>${E(n.icon || '')} ${E(n.label)} ▶</b></a></p>`;
    }
    // 🃏 turning the lesson in gives the team its code card (server: codeCardOf_, the page /code-cards)
    function cardNote() {
      const c = d.card;
      return !c ? '' : `<a class="card-earned" id="card-earned" href="/code-cards/${E(c.id)}"><span class="card-earned-icon" aria-hidden="true">🃏</span>` +
        `<span class="grow"><small>You earned a code card</small><b>${E(c.icon)} ${E(c.name)}</b></span><span class="btn small">See my cards ▶</span></a>`;
    }
    function reviewBanner(st) {
      const rv = review || {};
      if (st === 'approved' && rv.legacy) return `<div class="shipped" id="shipped">📦 <b>Shipped!</b> This lesson is complete.</div>`;
      if (st === 'approved') return `<div class="review-note approved" id="shipped"><h3>✅ Approved! This lesson is complete.</h3>` +
        (rv.max ? `<p class="rb-score">Score <b>${rv.total} of ${rv.max}</b></p>` : '') + teacherSays(rv) +
        cardNote() + nextButton() + `<p class="small"><a href="/map">See what you unlocked on the skill tree →</a></p></div>`;
      if (st === 'returned') return `<div class="review-note returned" id="shipped"><h3>🔧 Your teacher asked for changes</h3>` + teacherSays(rv) +
        `<ol class="do-list small"><li>Fix it in MakeCode.</li><li>Click <b>Share</b> again and copy the <b>new</b> link (the old link still shows your old code).</li>` +
        `<li>Paste it below and press <b>Ship it again</b>.</li></ol></div>`;
      if (st === 'submitted') return `<div class="review-note submitted" id="shipped"><h3>📨 Sent to your teacher</h3>` +
        `<p>Waiting for review. You'll get a pop-up when your teacher has looked at it. You can start your next lesson while you wait.</p>` + cardNote() + nextButton() +
        `<p class="small muted">Changed something? Share again in MakeCode, paste the new link and press <b>Update what I sent</b>.</p></div>`;
      if (st === 'draft') return `<div class="review-note draft" id="shipped">✏️ You changed something, so it isn't with your teacher right now. Fix what's missing and ship it again.</div>`;
      return `<p class="muted">When you ship it, your teacher reviews your project. The lesson is complete once they approve it.</p>`;
    }
    function sent() {
      const go = $('stage-view').querySelector('.review-note');
      if (go && !go.querySelector('.next-step')) go.insertAdjacentHTML('beforeend', nextButton() || `<p><a class="btn small" href="/">Back to Home ▶</a></p>`);
      const n = $('shipped');
      if (n && n.scrollIntoView) n.scrollIntoView({ block: 'center', behavior: window.MLPrefs && window.MLPrefs.reducedMotion() ? 'auto' : 'smooth' });
    }
    function celebrate() {
      C.confetti();
      const box = $('stage-view').querySelector('.panel');
      box.insertAdjacentHTML('afterbegin', `<div class="shipped" style="margin-bottom:14px">🏁 <b>Lesson complete!</b> ` +
        `<a href="/map">See what you unlocked on the skill tree →</a></div>` +
        (arcadeOpen ? (arcadeOpen.can_play
          ? `<a class="arcade-banner" href="/arcade">🎮 <b>You earned ${arcadeOpen.minutes} minutes of Robot Rush!</b> The arcade is open: race your robot ▶</a>`
          : `<div class="arcade-banner">🎮 <b>You earned ${arcadeOpen.minutes} minutes of Robot Rush play time!</b> Use it when your teacher opens the arcade.</div>`) : ''));
    }

    // ------------------------------------------------------------ partners (two classmates, one Chromebook)
    // On Ship it: one share link counts for both partners. The one who didn't ship links up with the one who did, and
    // gets the same project, link and review (server: mergeProgress_ prefers a project that was turned in).
    /** "Just me" is remembered on this Chromebook, so shipping again doesn't ask again. */
    function soloSaid(set) {
      try {
        if (set === true) localStorage.setItem('ml-solo:' + L.id, '1');
        else if (set === false) localStorage.removeItem('ml-solo:' + L.id);
        return localStorage.getItem('ml-solo:' + L.id) === '1';
      } catch (e) { return !!(document.getElementById('sp-solo') || {}).checked; }
    }
    const partnerUnanswered = () => !ML.teacher && !!partnerNow && partnerNow.status !== 'paired' && !!$('sp-solo') && !$('sp-solo').checked;
    function drawShipPartner() {
      const box = $('ship-partner');
      if (!box || ML.teacher || !partnerNow) return;
      box.textContent = '';
      if (partnerNow.status === 'paired') {
        const p = box.appendChild(el('p', ''));
        const nb = el('b', ''); nb.textContent = partnerNow.name; nb.setAttribute('translate', 'no');
        const trio = / and /.test(partnerNow.name);
        if (shippedBy) { const sb = el('b', ''); sb.textContent = shippedBy; sb.setAttribute('translate', 'no'); p.append('👥 '); p.appendChild(sb); p.append(` shipped it for ${trio ? 'all three of you' : 'both of you'}. You don\'t need your own link: it counts for you too.`); }
        else { p.append('👥 You worked with '); p.appendChild(nb); p.append(`. One share link counts for ${trio ? 'all three of you' : 'both of you'}, so only one of you needs to ship it.`); }
        box.className = 'ship-partner paired';
        return;
      }
      const mates = partnerNow.classmates || [];
      if (!mates.length) { box.hidden = true; return; }
      box.className = 'ship-partner';
      // Everyone answers this once before shipping, so a partner on a shared Chromebook is never left without the project
      const ask = box.appendChild(el('fieldset', 'sp-ask'));
      ask.appendChild(el('legend', '', '👥 Did you work with a partner or a group on this project?'));
      const choice = (id, words) => {
        const lab = ask.appendChild(el('label', 'check'));
        const rb = lab.appendChild(el('input')); rb.type = 'radio'; rb.name = 'sp-who'; rb.id = id;
        lab.append(' ' + words);
        return rb;
      };
      const solo = choice('sp-solo', 'No, just me'), cb = choice('sp-check', 'Yes, with a partner or a group of 3 (we shared a Chromebook)');
      solo.checked = soloSaid();
      solo.addEventListener('change', () => { more.hidden = true; soloSaid(true); box.classList.remove('sp-need'); put('ship-missing', ''); });
      const more = box.appendChild(el('div', 'sp-more')); more.hidden = true;
      more.appendChild(el('p', 'small', 'Pick your partner. Your project, its share link and your teacher\'s review will count for both of you. ' +
        'If your partner already shipped it from their Chromebook, that\'s all you need to do. In a group of 3? Link one partner here, then add the third person in the Partner or group box.'));
      const row = more.appendChild(el('div', 'inline-form'));
      const pick = row.appendChild(el('select')); pick.id = 'sp-pick';
      pick.appendChild(el('option', '', 'Pick your partner…')).value = '';
      mates.forEach((m) => { const o = pick.appendChild(el('option')); o.value = m.id; o.textContent = m.name + (m.shipped ? ' (shipped ✓)' : ''); });
      const go = row.appendChild(el('button', 'btn small', 'Link us as partners')); go.type = 'button'; go.id = 'sp-go';
      const msg = more.appendChild(el('p', 'missing small')); msg.setAttribute('role', 'status');
      cb.addEventListener('change', () => { more.hidden = !cb.checked; soloSaid(false); if (cb.checked) pick.focus(); });
      go.addEventListener('click', async () => {
        if (!pick.value) { msg.textContent = 'Pick your partner first.'; C.nope(go, msg); return; }
        const name = mates.find((m) => m.id === pick.value).name;
        go.disabled = true; go.textContent = 'Linking…';
        const r = await window.fetch(base + '/partner', { method: 'POST', body: JSON.stringify({ action: 'pair', partner_id: pick.value }) }).then((x) => x.json()).catch(() => ({ error: 'Could not reach Maker Lab. Try again.' }));
        if (r.status === 'paired') { drawPartner(r); ML.reload(`You and ${name} are linked. Your project and share link count for both of you. Tap Continue.`); return; }
        go.disabled = false; go.textContent = 'Link us as partners';
        msg.textContent = r.error || 'Could not link you. Try again.';
      });
    }
    async function partner(body) {
      const r = await window.fetch(base + '/partner', { method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined }).then((x) => x.json());
      drawPartner(r);
    }
    let partnerToasted = false;
    function drawPartner(p) {
      partnerNow = p;
      drawShipPartner();
      const box = $('partner-box');
      box.textContent = '';
      if (p.status === 'paired') {
        const t = box.appendChild(el('p', p.by_me ? '' : 'partner-note'));
        const nb = el('b', ''); nb.textContent = p.name; nb.setAttribute('translate', 'no');
        const trio = / and /.test(p.name);          // two names: a group of three
        if (p.team) { t.append('🤖 Your robot team: you and '); t.appendChild(nb); if (!/\.$/.test(p.name)) t.append('.'); }
        else if (trio) { t.append(p.by_me ? 'Your group: you, ' : '👋 You are in a group with '); t.appendChild(nb); if (!/\.$/.test(p.name)) t.append('.'); }
        else if (p.by_me) { t.append('You picked '); t.appendChild(nb); t.append(' as your partner.'); }
        else { t.append('👋 '); t.appendChild(nb); t.append(' picked you as their partner for this lesson.'); }
        box.appendChild(el('p', 'small', trio ? 'Everything in this lesson saves for all three of you.' : 'Everything in this lesson saves for both of you.'));
        if (p.can_add && (p.classmates || []).length) {       // a pair can grow into a group of three
          const add = box.appendChild(el('div', 'partner-third'));
          const pick3 = add.appendChild(el('select')); pick3.id = 'partner-third-pick'; pick3.setAttribute('aria-label', 'Add a third person');
          pick3.appendChild(el('option', '', 'Group of 3? Add a third person…')).value = '';
          p.classmates.forEach((m) => { const o = pick3.appendChild(el('option')); o.value = m.id; o.textContent = m.name; });
          const go3 = add.appendChild(el('button', 'btn small', 'Add to our group'));
          go3.type = 'button'; go3.id = 'partner-third-go';
          go3.addEventListener('click', async () => {
            if (!pick3.value) return;
            const name = pick3.options[pick3.selectedIndex].textContent;
            if (!confirm(`Add ${name} to your group? Your work on this lesson will save for all three of you.`)) return;
            const r = await window.fetch(base + '/partner', { method: 'POST', body: JSON.stringify({ action: 'pair', partner_id: pick3.value }) }).then((x) => x.json());
            if (r.status === 'paired') { drawPartner(r); ML.reload(`You, ${r.name} are a group now! Tap Continue to load your shared work.`); return; }
            drawPartner(Object.assign({}, p, { error: r.error || 'Could not add them. Try again.' }));
          });
        }
        const stop = box.appendChild(el('button', 'btn small ghost', p.team ? 'Do this lesson on my own' : trio ? 'Leave this group' : p.by_me ? 'Remove partner' : "Not my partner: remove"));
        stop.type = 'button';
        stop.id = 'partner-remove';
        stop.addEventListener('click', () => { if (confirm(`Stop working with ${p.name}? Work you already did stays with all of you.`)) partner({ action: 'leave' }); });
        if (!p.by_me && !p.team && !partnerToasted) { partnerToasted = true; $('partner-panel').classList.add('partner-new'); }
      } else if (p.team_wait) {                               // on a robot team: the lesson is theirs together from the first save
        const t = box.appendChild(el('p', ''));
        const nb = el('b', ''); nb.textContent = p.team_wait; nb.setAttribute('translate', 'no');
        t.append('🤖 Your robot team: you and '); t.appendChild(nb); if (!/\.$/.test(p.team_wait)) t.append('.');
        box.appendChild(el('p', 'small', 'When you start this lesson, it saves for your whole team.'));
        const solo = box.appendChild(el('button', 'btn small ghost', 'Do this lesson on my own'));
        solo.type = 'button'; solo.id = 'partner-remove';
        solo.addEventListener('click', () => { if (confirm('Do this lesson without your team? It will save for you only.')) partner({ action: 'leave' }); });
      } else if ((p.classmates || []).length) {
        box.appendChild(el('p', 'small', 'Sharing this Chromebook? Pick your partner so you both get the work and the XP. A group can have 3 people: add the third after the first.'));
        const pick = box.appendChild(el('select'));
        pick.appendChild(el('option', '', 'Pick your partner…')).value = '';
        p.classmates.forEach((m) => { const o = pick.appendChild(el('option')); o.value = m.id; o.textContent = m.name; });
        const go = box.appendChild(el('button', 'btn small', 'Add partner'));
        go.type = 'button';
        go.addEventListener('click', async () => {
          if (!pick.value) return;
          const name = pick.options[pick.selectedIndex].textContent;
          if (!confirm(`Work with ${name}? Your work on this lesson will save for both of you.`)) return;
          const r = await window.fetch(base + '/partner', { method: 'POST', body: JSON.stringify({ action: 'pair', partner_id: pick.value }) }).then((x) => x.json());
          drawPartner(r.status ? r : Object.assign({}, p, { error: r.error || 'Could not link you. Try again.' }));     // "their group is full": keep the list
          if (r.status === 'paired') ML.reload(`You and ${r.name} are partners now! Tap Continue to load your shared work.`);   // both students' work, merged
        });
      } else box.appendChild(el('p', 'muted small', 'No classmates to pick yet.'));
      if (p.error) box.appendChild(el('p', 'missing small')).textContent = p.error;
    }

    drawStages();
    if (d.simple) {
      const nextLink = (st) => ((st === 'submitted' || st === 'approved') && !d.next ? '<p><a class="btn small" href="/">Back to Home ▶</a></p>' : '');
      window.SimpleLesson.start({ d, L, S, E, C, $, ML, api, put, setLocked, highlight, picture, needGroups, needHead, needTicks, drawVideo, openLink, drawShipPartner, nextFor: nextLink,
        wire: (root) => { root.querySelectorAll('.copy').forEach((b) => b.addEventListener('click', () => copy(b))); root.querySelectorAll('[data-read]').forEach((b) => b.addEventListener('click', () => readAloud(b))); },
        saveNeed: (list) => { try { localStorage.setItem(needKey, JSON.stringify(list)); } catch (e) { /* the ticks still show */ } },
        stages: () => stagesDone, reviewStatus: () => (review ? review.status : (S.shipped_at ? 'submitted' : '')),
        reviewBanner: (st) => (st ? reviewBanner(st).replace(/Paste it below and press <b>Ship it again<\/b>/, 'Press <b>I fixed it</b>, paste it, and send it again').replace(/<p class="small muted">Changed something\?.*?<\/p>/, '') : ''),
        partnerUnanswered, partnered: () => !!partnerNow && (partnerNow.status === 'paired' || !!partnerNow.team_wait), shipped: () => { shippedBy = null; S.shipped_at = new Date().toISOString(); review = Object.assign({}, review || {}, { status: 'submitted' }); } });
    } else show(view);
    if (!ML.teacher) { if (d.partner) drawPartner(d.partner); else partner(); }      // it usually comes with the page (50_pages.js)

    // ------------------------------------------------------------ ✋ I'm stuck: rings on the teacher's class display
    let helpOn = !!d.help, helpTimer = null;
    function drawHelp(open) {
      const box = $('help-box');
      if (!box) return;
      if (helpOn) {
        box.className = 'side-panel help-panel waiting';
        box.innerHTML = `<h3>✋ Help is on the way!</h3><p class="small">Your teacher can see you need help. Keep trying while you wait, ` +
          `or ask your partner.</p><button type="button" class="btn small ghost" id="help-cancel">I figured it out 👍</button>`;
        $('help-cancel').addEventListener('click', async () => { await ML.api('/api/help', { action: 'cancel' }); helpOn = false; drawHelp(); });
        clearInterval(helpTimer);
        helpTimer = setInterval(async () => {        // the teacher pressed ✓ Helped on the display
          if (document.hidden) return;
          const r = await ML.api('/api/help', { action: 'status' }).catch(() => null);
          if (r && r.ok && !r.help) { helpOn = false; clearInterval(helpTimer); drawHelp(); }
        }, 30000);
        return;
      }
      box.className = 'side-panel help-panel';
      box.innerHTML = open
        ? `<h3>✋ What are you stuck on?</h3><textarea id="help-note" rows="2" maxlength="140" placeholder="Optional, e.g. my code shows an error"></textarea>` +
          `<div class="row"><button type="button" class="btn small go" id="help-send">Ask for help</button><button type="button" class="btn small ghost" id="help-no">Never mind</button></div>`
        : `<button type="button" class="btn help-btn" id="help-ask">✋ I'm stuck: ask for help</button>`;
      if (!open) { $('help-ask').addEventListener('click', () => drawHelp(true)); return; }
      $('help-note').focus();
      $('help-no').addEventListener('click', () => drawHelp(false));
      $('help-send').addEventListener('click', async () => {
        $('help-send').disabled = true;
        const r = await ML.api('/api/help', { action: 'ask', lesson: L.id, stage: view, step: stepAt, note: $('help-note').value });
        if (r && r.ok) { helpOn = true; C.sound('ready'); }
        drawHelp();
      });
    }
    drawHelp();
  };
})();
