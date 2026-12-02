/* 📅 Due date calendar for the class page's "Assign lessons" card (like the ones in Pixel Trail and Scratch Quest).
 * Every lesson of the course is a chip. Press a chip, then press a day (or drag the chip to the day).
 *   - A lesson that is already assigned (solid chip): the new date is saved straight away, and changed in Google
 *     Classroom too when the assignment is there.
 *   - A lesson that is not assigned yet (outlined chip): the date is a plan. The lesson is ticked in the list, and it
 *     gets that date when the teacher presses Assign.
 * "Spread" lays the ticked lessons out over school days from a first date, skipping weekends.
 *
 *   DueCal.mount(box, {
 *     lessons: [{ id, label, aid, due, classroom }],     in course order; aid: the assignment's id when assigned
 *     ticked(lessonId), tick(lessonId),                  the page's own tick boxes
 *     save({ assignmentId: date }) -> Promise<{ due: { assignmentId: date }, errors: [] }>,
 *     changed(),                                         a plan changed (the page updates its Assign button)
 *     say(text, kind) })
 *   returns { planned: { lessonId: date }, draw(), fill(date), drop(lessonId) } */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const iso = (d) => d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  const dayOf = (text) => { const p = String(text || '').split('-').map(Number); return p[0] && p[1] && p[2] ? new Date(p[0], p[1] - 1, p[2]) : null; };
  const weekend = (d) => d.getDay() === 0 || d.getDay() === 6;
  const nice = (text) => dayOf(text).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  /** School days from a first date, `gap` school days apart, skipping weekends. */
  function schoolDays(first, gap, count) {
    const out = [], d = new Date(first);
    for (let i = 0; i < count; i++) {
      while (weekend(d)) d.setDate(d.getDate() + 1);
      out.push(iso(d));
      for (let k = 0; k < gap; k++) { d.setDate(d.getDate() + 1); while (weekend(d)) d.setDate(d.getDate() + 1); }
    }
    return out;
  }

  function mount(box, o) {
    const today = iso(new Date()), planned = {}, saving = {};
    const S = { moving: null, month: null, start: today, gap: 5 };
    const byId = {};
    o.lessons.forEach((l) => { byId[l.id] = l; });
    const dueOf = (l) => (l.aid ? l.due || '' : planned[l.id] || '');
    const firstDue = o.lessons.map(dueOf).filter((x) => x >= today).sort()[0];
    S.month = (firstDue || today).slice(0, 7);

    const chip = (l) => `<button type="button" class="cal-chip ${l.aid ? 'made' : 'planned'}${S.moving === l.id ? ' moving' : ''}${saving[l.id] ? ' saving' : ''}" draggable="true" ` +
      `data-chip="${esc(l.id)}" aria-pressed="${S.moving === l.id}" title="${esc(l.label)}${l.classroom ? ' (in Google Classroom)' : ''}. Press, then press a day. Or drag it to a day.">` +
      `${l.classroom ? '🎓 ' : ''}${esc(l.label)}</button>`;

    function draw() {
      const ym = S.month.split('-').map(Number), year = ym[0], mon = ym[1] - 1;
      const lead = (new Date(year, mon, 1).getDay() + 6) % 7, days = new Date(year, mon + 1, 0).getDate();     // weeks start on Monday
      const byDay = {};
      o.lessons.forEach((l) => { const d = dueOf(l); if (d) (byDay[d] = byDay[d] || []).push(l); });
      const waiting = o.lessons.filter((l) => !dueOf(l)), mv = S.moving ? byId[S.moving] : null;
      const plans = Object.keys(planned).length;
      let h = '<div class="cal-plan"><b>Spread over school days</b><span class="cal-spread">' +
        `<label>First due date <input type="date" class="cal-start" value="${esc(S.start)}"></label>` +
        `<label title="5 school days apart is once a week">School days apart <input type="number" class="cal-gap" min="1" max="30" value="${S.gap}"></label>` +
        '<button type="button" class="btn small ghost" data-cal="spread">Spread the ticked lessons</button></span></div>' +
        '<div class="cal-nav"><button type="button" class="btn small ghost" data-cal="month" data-d="-1" aria-label="Earlier month">◀</button>' +
        `<b translate="no">${esc(new Date(year, mon, 1).toLocaleDateString([], { month: 'long', year: 'numeric' }))}</b>` +
        '<button type="button" class="btn small ghost" data-cal="month" data-d="1" aria-label="Later month">▶</button></div>' +
        `<p class="small cal-hint${mv ? ' on' : ' muted'}" role="status">` +
        (mv ? `Now press the day “${esc(mv.label)}” is due.`
          : 'Press a lesson, then press a day (or drag it). <span class="cal-key made">Solid</span> lessons are assigned: a new date is saved right away. ' +
            '<span class="cal-key planned">Outlined</span> lessons are a plan until you press Assign.') + '</p>' +
        `<div class="cal-wait" data-day=""><span class="small muted">No date yet:</span> ` +
        (waiting.map(chip).join('') || '<span class="small muted">every lesson has a date</span>') +
        (mv && dueOf(mv) ? ' <button type="button" class="btn small ghost cal-none" data-none="1">✖ Take its date off</button>' : '') + '</div>' +
        '<div class="cal-grid">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="cal-head">${d}</div>`).join('');
      for (let i = 0; i < lead; i++) h += '<div class="cal-day blank"></div>';
      for (let n = 1; n <= days; n++) {
        const date = new Date(year, mon, n), key = iso(date);
        h += `<div class="cal-day${weekend(date) ? ' weekend' : ''}${key === today ? ' today' : ''}${key < today ? ' past' : ''}${mv ? ' target' : ''}" data-day="${key}"` +
          (mv ? ' role="button" tabindex="0"' : '') + ` aria-label="${esc(date.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }))}">` +
          `<span class="cal-num">${n}</span>${(byDay[key] || []).map(chip).join('')}</div>`;
      }
      box.innerHTML = h + '</div>' + (plans ? `<p class="small cal-todo">📌 ${plans} planned lesson${plans === 1 ? '' : 's'} not saved yet. Press <b>Assign</b> to save ${plans === 1 ? 'it' : 'them'}.</p>` : '');
    }

    /** Saves new dates for lessons that are already assigned. list: [[lesson, date]] */
    function saveMade(list) {
      const dues = {}, was = {};
      list.forEach((x) => { dues[x[0].aid] = x[1]; was[x[0].id] = x[0].due; x[0].due = x[1]; saving[x[0].id] = 1; });
      draw();
      return o.save(dues).then((r) => {
        list.forEach((x) => { delete saving[x[0].id]; if (r.due && r.due[x[0].aid] != null) x[0].due = r.due[x[0].aid]; });
        draw();
        if ((r.errors || []).length) o.say(r.errors[0], 'error');
        else if (list.length === 1) o.say((list[0][1] ? 'Due ' + nice(list[0][1]) : 'No due date now') + (list[0][0].classroom ? ', in Google Classroom too.' : '.'));
        else o.say(list.length + ' due dates saved' + (r.classroom ? ', and ' + r.classroom + ' changed in Google Classroom.' : '.'));
      }).catch((e) => {
        list.forEach((x) => { delete saving[x[0].id]; x[0].due = was[x[0].id]; });
        draw();
        o.say((e && e.message) || 'The date was not saved. Try again.', 'error');
      });
    }

    function place(lid, date) {
      const l = byId[lid];
      S.moving = null;
      if (!l) { draw(); return; }
      if (l.aid) { if (date !== (l.due || '') && !saving[lid]) saveMade([[l, date]]); else draw(); return; }
      if (date) { planned[lid] = date; o.tick(lid); } else delete planned[lid];
      o.changed();
      draw();
    }

    function spread() {
      const first = dayOf(box.querySelector('.cal-start').value);
      if (!first) { o.say('Choose the first due date.', 'error'); return; }
      S.start = iso(first);
      S.gap = Math.max(1, Math.min(30, Math.round(Number(box.querySelector('.cal-gap').value)) || 1));
      const ticked = o.lessons.filter((l) => !l.aid && o.ticked(l.id));
      if (ticked.length) {
        const days = schoolDays(first, S.gap, ticked.length);
        ticked.forEach((l, i) => { planned[l.id] = days[i]; });
        S.month = S.start.slice(0, 7); S.moving = null;
        o.changed();
        draw();
        o.say(ticked.length + ' lesson' + (ticked.length === 1 ? '' : 's') + ' spread from ' + nice(S.start) + ', skipping weekends. Check the calendar, then press Assign.');
        return;
      }
      // nothing ticked: lay out the assigned lessons that have no date yet
      const undated = o.lessons.filter((l) => l.aid && !l.due);
      if (!undated.length) { o.say('Tick the lessons to spread first (in the list on the left).', 'error'); return; }
      if (!window.confirm('No lessons are ticked. Give the ' + undated.length + ' assigned lesson' + (undated.length === 1 ? '' : 's') + ' with no date a due date, starting ' + nice(S.start) + '?')) return;
      const dates = schoolDays(first, S.gap, undated.length);
      S.month = S.start.slice(0, 7); S.moving = null;
      saveMade(undated.map((l, i) => [l, dates[i]]));
    }

    box.addEventListener('click', (e) => {
      const c = e.target.closest('[data-chip]'), b = e.target.closest('[data-cal]'), d = e.target.closest('[data-day]');
      if (e.target.closest('[data-none]') && S.moving) { place(S.moving, ''); return; }
      if (c) { const id = c.getAttribute('data-chip'); S.moving = S.moving === id ? null : id; draw(); const again = box.querySelector('.cal-chip.moving'); if (again) again.focus(); return; }
      if (b && b.getAttribute('data-cal') === 'spread') { spread(); return; }
      if (b && b.getAttribute('data-cal') === 'month') {
        const p = S.month.split('-').map(Number);
        S.month = iso(new Date(p[0], p[1] - 1 + Number(b.getAttribute('data-d')), 1)).slice(0, 7);
        draw();
        return;
      }
      if (d && S.moving && d.classList.contains('cal-day') && !d.classList.contains('blank')) place(S.moving, d.getAttribute('data-day'));
    });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && S.moving) { S.moving = null; draw(); return; }
      const d = e.target.closest && e.target.closest('[data-day]');
      if (d && d === e.target && S.moving && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); place(S.moving, d.getAttribute('data-day')); }
    });
    box.addEventListener('change', (e) => {
      if (e.target.classList.contains('cal-start') && e.target.value) S.start = e.target.value;
      if (e.target.classList.contains('cal-gap')) S.gap = Math.max(1, Math.min(30, Math.round(Number(e.target.value)) || 1));
    });
    // dragging a chip to a day does the same as press, then press
    let dragging = null;
    box.addEventListener('dragstart', (e) => {
      const c = e.target.closest && e.target.closest('[data-chip]');
      if (!c) return;
      dragging = c.getAttribute('data-chip');
      try { e.dataTransfer.setData('text/plain', dragging); e.dataTransfer.effectAllowed = 'move'; } catch (x) { /* some browsers */ }
    });
    box.addEventListener('dragover', (e) => {
      const d = e.target.closest && e.target.closest('[data-day]');
      if (d && dragging && !d.classList.contains('blank')) { e.preventDefault(); d.classList.add('over'); }
    });
    box.addEventListener('dragleave', (e) => { const d = e.target.closest && e.target.closest('[data-day]'); if (d && !d.contains(e.relatedTarget)) d.classList.remove('over'); });
    box.addEventListener('drop', (e) => {
      const d = e.target.closest && e.target.closest('[data-day]');
      if (d && dragging && !d.classList.contains('blank')) { e.preventDefault(); const id = dragging; dragging = null; place(id, d.getAttribute('data-day')); }
    });
    box.addEventListener('dragend', () => { dragging = null; const o2 = box.querySelector('.over'); if (o2) o2.classList.remove('over'); });

    draw();
    return {
      planned: planned,
      draw: draw,
      /** One date for every ticked lesson that has no date yet. */
      fill: (date) => { o.lessons.forEach((l) => { if (!l.aid && o.ticked(l.id) && !planned[l.id] && date) planned[l.id] = date; }); if (date) S.month = date.slice(0, 7); o.changed(); draw(); },
      /** A lesson was unticked: it is not planned any more. */
      drop: (lid) => { if (planned[lid]) { delete planned[lid]; o.changed(); draw(); } },
    };
  }

  window.DueCal = { mount: mount, schoolDays: schoolDays };
})();
