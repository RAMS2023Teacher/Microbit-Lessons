/* 🤖 Robot lab: the class display's view for the robot course (instead of the race). One big robot stands in the
 * middle. Each ability is a part of it: the part is a grey outline until a student has earned that ability, then it
 * is built in colour. Every student's character stands in the box beside the part they are working on right now.
 * Under the robot: the basics bench, students between lessons, Final Assembly, and the finished robots.
 *   RobotLab.render(box, data, { helpWho })   data: screenPayload_ (lab, students[].zone) from the server */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // where each ability's part is on the robot (viewBox 400 x 560) and which side its box is on, top to bottom
  const LEFT = ['remote', 'see', 'medic', 'environment', 'move'], RIGHT = ['night', 'voice', 'balance', 'custom', 'avoid'];
  const ANCHOR = { remote: [118, 44], see: [150, 140], medic: [150, 285], environment: [58, 335], move: [96, 452],
                   night: [222, 52], voice: [240, 180], balance: [262, 285], custom: [344, 335], avoid: [282, 412] };
  const ROW_Y = [56, 168, 280, 392, 504];
  const INK = '#1b2350';

  /** The robot. built: {abilityId: true}; active: {abilityId: true} (someone is working on it now); powered: a robot is finished.
   *  label: what a screen reader says the picture is. */
  function robotSvg(built, active, powered, label) {
    const cls = (id) => `class="part ${built[id] ? 'built' : 'ghost'}${active[id] ? ' active' : ''}" data-part="${id}"`;
    const lines = LEFT.concat(RIGHT).map((id) => {
      const side = LEFT.indexOf(id) >= 0, row = (side ? LEFT : RIGHT).indexOf(id), a = ANCHOR[id];
      return `<path class="lab-lead${built[id] ? ' built' : ''}" d="M${a[0]} ${a[1]} L${side ? 0 : 400} ${ROW_Y[row]}"/>`;
    }).join('');
    return `<svg class="lab-robot${powered ? ' powered' : ''}" viewBox="0 0 400 560" role="img" aria-label="${esc(label || 'The class robot')}">` +
      lines +
      // move: the two wheels
      `<g ${cls('move')}><circle cx="96" cy="452" r="46" fill="#334155" stroke="${INK}" stroke-width="5"/><circle cx="96" cy="452" r="18" fill="#cbd5e1" stroke="${INK}" stroke-width="4"/>` +
      `<circle cx="304" cy="452" r="46" fill="#334155" stroke="${INK}" stroke-width="5"/><circle cx="304" cy="452" r="18" fill="#cbd5e1" stroke="${INK}" stroke-width="4"/></g>` +
      // environment: the left arm with a sprout
      `<g ${cls('environment')}><path d="M104 262 L62 318" stroke="${INK}" stroke-width="14" stroke-linecap="round" fill="none"/><path d="M104 262 L62 318" stroke="#94a3b8" stroke-width="7" stroke-linecap="round" fill="none"/>` +
      `<path d="M40 330 h44 l-6 30 h-32 z" fill="#b45309" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M62 330 v-18 M62 316 q-14 -2 -16 -16 q14 0 16 14 M62 312 q12 -4 14 -18 q-13 2 -14 16" fill="#4ade80" stroke="#15803d" stroke-width="3" stroke-linejoin="round"/></g>` +
      // custom: the right arm with a wrench
      `<g ${cls('custom')}><path d="M296 262 L338 318" stroke="${INK}" stroke-width="14" stroke-linecap="round" fill="none"/><path d="M296 262 L338 318" stroke="#94a3b8" stroke-width="7" stroke-linecap="round" fill="none"/>` +
      `<path d="M330 322 l30 30 M352 318 a12 12 0 1 0 12 20" stroke="${INK}" stroke-width="13" stroke-linecap="round" fill="none"/><path d="M330 322 l30 30" stroke="#facc15" stroke-width="6" stroke-linecap="round" fill="none"/></g>` +
      // the body and the head are always there: the chassis everyone starts from
      `<rect x="186" y="198" width="28" height="24" fill="#94a3b8" stroke="${INK}" stroke-width="4"/>` +
      `<rect x="100" y="218" width="200" height="186" rx="26" fill="#14b8a6" stroke="${INK}" stroke-width="5"/>` +
      `<rect x="118" y="88" width="164" height="112" rx="22" fill="#14b8a6" stroke="${INK}" stroke-width="5"/><rect x="132" y="102" width="136" height="84" rx="14" fill="#eaf4ff"/>` +
      // remote: the antenna
      `<g ${cls('remote')}><path d="M150 88 L118 44" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="118" cy="44" r="9" fill="#f43f5e" stroke="${INK}" stroke-width="4"/>` +
      `<path d="M98 30 a26 26 0 0 0 -6 30 M84 20 a44 44 0 0 0 -10 50" fill="none" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/></g>` +
      // night: the lamp on top
      `<g ${cls('night')}><rect x="210" y="74" width="24" height="16" fill="#94a3b8" stroke="${INK}" stroke-width="4"/><circle cx="222" cy="52" r="22" fill="#fde047" stroke="${INK}" stroke-width="4"/>` +
      `<path d="M222 18 v-12 M252 30 l9 -9 M192 30 l-9 -9 M262 54 h12" stroke="#facc15" stroke-width="4" stroke-linecap="round" class="rays"/></g>` +
      // see: the eyes
      `<g ${cls('see')}><circle cx="166" cy="140" r="22" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="234" cy="140" r="22" fill="#fff" stroke="${INK}" stroke-width="5"/>` +
      `<circle cx="170" cy="142" r="10" fill="${INK}" class="pupil"/><circle cx="238" cy="142" r="10" fill="${INK}" class="pupil"/></g>` +
      // voice: the speaker mouth
      `<g ${cls('voice')}><rect x="160" y="170" width="80" height="20" rx="10" fill="${INK}"/><path d="M176 174 v12 M192 174 v12 M208 174 v12 M224 174 v12" stroke="#94a3b8" stroke-width="3"/></g>` +
      // medic: the heart
      `<g ${cls('medic')}><path d="M150 312 l-26 -26 a15 15 0 0 1 26 -18 a15 15 0 0 1 26 18 z" fill="#ef4444" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></g>` +
      // balance: the tilt gauge
      `<g ${cls('balance')}><circle cx="252" cy="285" r="27" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M252 285 L268 268" stroke="#ef4444" stroke-width="5" stroke-linecap="round"/><circle cx="252" cy="285" r="4" fill="${INK}"/>` +
      `<path d="M233 285 h5 M266 285 h5 M252 266 v5" stroke="${INK}" stroke-width="3"/></g>` +
      // avoid: the front bumper
      `<g ${cls('avoid')}><rect x="118" y="398" width="164" height="28" rx="12" fill="#facc15" stroke="${INK}" stroke-width="5"/>` +
      `<path d="M140 400 l-12 24 M170 400 l-12 24 M200 400 l-12 24 M230 400 l-12 24 M260 400 l-12 24" stroke="${INK}" stroke-width="6"/></g>` +
      // the power core lights up when a robot is finished
      `<g class="core"><circle cx="200" cy="352" r="24" fill="#0f172a" stroke="${INK}" stroke-width="4"/><path d="M204 334 l-14 20 h11 l-5 16 l16 -22 h-11 z" fill="#64748b" class="bolt"/></g>` +
      `</svg>`;
  }

  function bot(s, helpWho) {
    const d = document.createElement('div');
    d.className = 'lab-bot' + (s.idle ? ' zzz' : '') + (helpWho && helpWho.has(s.who) ? ' needs-help' : '');
    d.dataset.who = s.who || '';
    d.innerHTML = window.RobotAvatar.svg(s.avatar, 54);                    // drawn from known parts, not typed text
    const b = d.appendChild(document.createElement('b'));
    b.textContent = s.name;                                                // a name is text, never HTML
    b.setAttribute('translate', 'no');
    d.title = `${s.name}: ${s.where}` + (s.idle ? ` · no clicks or typing for ${s.idle} min` : '');
    return d;
  }

  function zone(cls, icon, name, note, students, helpWho) {
    const z = document.createElement('section');
    z.className = 'lab-zone ' + cls + (students.length ? ' busy' : '');
    z.innerHTML = `<header><span class="lab-zone-icon">${esc(icon)}</span><b>${esc(name)}</b>${note ? `<small>${esc(note)}</small>` : ''}</header><div class="lab-bots"></div>`;
    const box = z.querySelector('.lab-bots');
    students.forEach((s) => box.appendChild(bot(s, helpWho)));
    return z;
  }

  function render(box, data, opts) {
    const lab = data.lab, helpWho = (opts || {}).helpWho, by = {};
    data.students.forEach((s) => { (by[s.zone || 'bench'] = by[s.zone || 'bench'] || []).push(s); });
    const info = {}, built = {}, active = {};
    lab.abilities.forEach((a) => { info[a.id] = a; built[a.id] = a.built > 0; active[a.id] = !!(by[a.id] || []).length; });
    const side = (ids, cls) => {
      const col = document.createElement('div');
      col.className = 'lab-col ' + cls;
      ids.forEach((id) => {
        const a = info[id];
        if (!a) { col.appendChild(document.createElement('div')); return; }
        col.appendChild(zone('part-zone' + (built[id] ? ' built' : ''), a.icon, a.name, a.built ? `${a.built} of ${lab.total} built` : 'not built yet', by[id] || [], helpWho));
      });
      return col;
    };
    box.textContent = '';
    const top = box.appendChild(document.createElement('div'));
    top.className = 'lab-top';
    top.appendChild(side(LEFT, 'left'));
    const mid = top.appendChild(document.createElement('div'));
    mid.className = 'lab-mid';
    mid.innerHTML = robotSvg(built, active, lab.final.done > 0);
    top.appendChild(side(RIGHT, 'right'));
    const floor = box.appendChild(document.createElement('div'));
    floor.className = 'lab-floor';
    floor.appendChild(zone('floor-zone', '🧱', 'Basics bench', '', by.basics || [], helpWho));
    floor.appendChild(zone('floor-zone', '🤔', 'Choosing what\'s next', '', by.bench || [], helpWho));
    floor.appendChild(zone('floor-zone final', lab.final.icon, lab.final.title, '', by.final || [], helpWho));
    floor.appendChild(zone('floor-zone done', '🏁', 'Robot assembled!', lab.final.done ? `${lab.final.done} of ${lab.total}` : '', by.done || [], helpWho));
    return { parts: lab.abilities.filter((a) => a.built > 0).length, of: lab.abilities.length };
  }

  window.RobotLab = { render, robotSvg, LEFT, RIGHT };
})();
