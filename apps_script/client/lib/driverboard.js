/* Draws a wiring picture on the motor driver board (Keyestudio KS4033) instead of a breadboard: `board: driver` in a
 * lesson's `breadboard:` block. The micro:bit is plugged into the board, so nothing is wired to the micro:bit itself.
 * Wires end on the board: the screw terminals (kb.G, kb.VM, kb.A1, kb.A2, kb.B1, kb.B2) and the 3-pin headers
 * (kb.S2 / kb.V2 / kb.G2 = signal / power / ground of pin 2). course/circuits.py checks every picture at build time.
 * Where the headers sit and how they are labelled is read from Keyestudio's drawing of the board, not from a real
 * board (docs/ROBOT_HARDWARE.md), so lessons tell students to go by the labels printed on their own board.
 *   DriverBoard.render(container, { steps: [{ add: [...] }] }, stepIndex, { plain })     (Breadboard.render calls it) */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const BX = 250, BY = 112, BW = 360, BH = 300, PITCH = 22;
  const V5 = [2, 3, 4, 5, 6, 7, 8, 9, 10], V3 = [20, 19, 16, 15, 14, 13, 12, 11];        // left to right, as printed
  const X5 = (n) => BX + 76 + V5.indexOf(n) * PITCH, X3 = (n) => BX + 98 + V3.indexOf(n) * PITCH;
  const Y5 = { S: BY + 204, V: BY + 226, G: BY + 248 }, Y3 = { G: BY + 52, V: BY + 74, S: BY + 96 };   // G is the row nearest the edge
  const SCREWS = ['B2', 'B1', 'A2', 'A1', 'VM', 'G'], SX = BX + BW - 34, SY = (k) => BY + 66 + k * 36;
  const TERMS = { servo: ['gnd', 'vcc', 'sig'], dcmotor: ['a', 'b'], battery: ['plus', 'minus'] };
  const NICE = { sig: 'signal', vcc: '+', gnd: '–', plus: '+', minus: '–', a: 'wire', b: 'wire' };
  const FILL = { servo: '#1565c0', dcmotor: '#f59e0b', battery: '#424242', module: '#00796b' };
  const WIRE = { red: '#e53935', black: '#263238', blue: '#1e88e5', green: '#43a047', yellow: '#fdd835',
    orange: '#fb8c00', white: '#eceff1', purple: '#8e24aa', brown: '#795548', gray: '#90a4ae' };

  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(parent, x, y, str, attrs) {
    const t = el('text', Object.assign({ x, y }, attrs || {}), parent);
    t.textContent = str;
    return t;
  }

  // A place on the board: { x, y, side } where side says which way a wire leaves it (right, top or bottom).
  function boardXY(addr) {
    const k = SCREWS.indexOf(addr.slice(3));
    if (k >= 0) return { x: BX + BW - 6, y: SY(k), side: 'right', screw: addr.slice(3) };
    const m = /^kb\.([SVG])(\d{1,2})$/.exec(addr);
    if (!m) return null;
    const n = +m[2];
    if (V5.includes(n)) return { x: X5(n), y: Y5[m[1]], side: 'bottom', pin: n, row: m[1] };
    if (V3.includes(n)) return { x: X3(n), y: Y3[m[1]], side: 'top', pin: n, row: m[1] };
    return null;
  }
  const isSonar = (p) => p.type === 'module' && (p.terminals || []).map((t) => String(t).toLowerCase()).join() === 'vcc,trig,echo,gnd';

  function render(container, circuit, stepIndex, opts) {
    opts = opts || {};
    const steps = circuit.steps || [], all = [].concat(...steps.map((s) => s.add || []));
    const parts = {}, wires = all.filter((p) => p.type === 'wire');
    all.forEach((p) => { if (p.type !== 'wire' && p.id) parts[p.id] = { part: p, terms: (p.type === 'module' ? p.terminals || [] : TERMS[p.type] || []).slice(), to: {} }; });
    const owner = (addr) => { const i = String(addr || '').indexOf('.'), id = i > 0 ? addr.slice(0, i) : ''; return id !== 'kb' && parts[id] ? [parts[id], addr.slice(i + 1)] : null; };
    wires.forEach((w) => [[w.from, w.to], [w.to, w.from]].forEach(([a, b]) => {       // where each of a part's wires goes on the board
      const o = owner(a), at = boardXY(String(b || ''));
      if (o && at) o[0].to[o[1]] = Object.assign({ color: w.color, addr: b }, at);
    }));

    // Which side of the board each part sits on: beside the place most of its wires go.
    const sides = { right: [], top: [], bottom: [] };
    Object.keys(parts).forEach((id) => {
      const b = parts[id], ends = Object.values(b.to), count = { right: 0, top: 0, bottom: 0 };
      ends.forEach((e) => { count[e.side]++; });
      b.side = ends.length ? Object.keys(count).sort((x, y) => count[y] - count[x])[0] : 'right';
      const mine = ends.filter((e) => e.side === b.side);
      b.aim = mine.length ? mine.reduce((s, e) => s + (b.side === 'right' ? e.y : e.x), 0) / mine.length : 0;
      // a 3-wire plug: signal, power and ground all on one pin's column, the way a servo's plug fits
      const t = b.to, plug = b.part.type === 'servo' && t.sig && t.vcc && t.gnd && t.sig.pin !== undefined && t.sig.pin === t.vcc.pin && t.sig.pin === t.gnd.pin
        && t.sig.row === 'S' && t.vcc.row === 'V' && t.gnd.row === 'G';
      b.plug = plug ? t.sig.pin : null;
      if (b.side === 'right') b.terms.sort((x, y) => ((b.to[x] || {}).y || 0) - ((b.to[y] || {}).y || 0));     // keep a part's own wires from crossing
      sides[b.side].push(b);
    });
    ['right', 'top', 'bottom'].forEach((s) => sides[s].sort((a, b) => a.aim - b.aim));

    const RX = BX + BW + 84, termXY = {};
    let y = Math.max(12, BY + BH / 2 - sides.right.reduce((s, b) => s + 44 + b.terms.length * 22, -14) / 2);
    sides.right.forEach((b) => {
      b.w = 150; b.h = 30 + b.terms.length * 22; b.x = RX; b.y = y; y += b.h + 14;
      b.terms.forEach((t, i) => { termXY[b.part.id + '.' + t] = [b.x, b.y + 36 + i * 22]; });
    });
    ['top', 'bottom'].forEach((s) => {
      let left = BX - 130;
      sides[s].forEach((b) => {
        const gap = b.plug !== null ? 9 : 30;
        b.w = Math.max(isSonar(b.part) ? 200 : 124, (b.terms.length - 1) * gap + 60); b.h = 60;
        b.x = Math.max(left, b.aim - b.w / 2); left = b.x + b.w + 14;
        b.y = s === 'top' ? BY - 34 - b.h : BY + BH + 44;
        const x0 = b.x + b.w / 2 - (b.terms.length - 1) * gap / 2;
        b.terms.forEach((t, i) => { termXY[b.part.id + '.' + t] = [x0 + i * gap, s === 'top' ? b.y + b.h : b.y]; });
      });
    });

    const boxes = Object.values(parts);
    const x1 = Math.max(BX + BW + 16, ...boxes.map((b) => b.x + b.w + 12)), yTop = sides.top.length ? 8 : BY - 34, yBot = Math.max(BY + BH + 16, ...boxes.map((b) => b.y + b.h + 12));
    container.innerHTML = '';
    const svg = el('svg', { viewBox: `84 ${yTop} ${x1 - 84} ${yBot - yTop}`, class: 'bb-svg kb-svg', role: 'img' }, container);
    const defs = el('defs', {}, svg), f = el('filter', { id: 'glow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
    el('feGaussianBlur', { stdDeviation: '3', result: 'b' }, f);
    const fm = el('feMerge', {}, f);
    el('feMergeNode', { in: 'b' }, fm); el('feMergeNode', { in: 'SourceGraphic' }, fm);

    const shown = [].concat(...steps.slice(0, stepIndex + 1).map((s, si) => (s.add || []).map((p) => ({ p, isNew: si === stepIndex && !opts.plain }))));
    svg.classList.toggle('has-old', stepIndex > 0 && !opts.plain);
    const usedPins = new Set(), usedScrews = new Set(), usedAt = {};
    shown.forEach(({ p }) => { if (p.type === 'wire') [p.from, p.to].forEach((a) => { const at = boardXY(String(a || '')); if (at && at.screw) usedScrews.add(at.screw); if (at && at.pin !== undefined) { usedPins.add(at.pin); usedAt[a] = true; } }); });

    // the micro:bit, lying flat with its edge in the board's socket
    const mb = el('g', { class: 'kb-mb' }, svg);
    text(mb, BX - 66, BY + 2, 'micro:bit', { class: 'mb-name', 'text-anchor': 'middle' });
    el('rect', { x: BX - 150, y: BY + 14, width: 172, height: BH - 28, rx: 16, fill: '#1b2550' }, mb);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) el('rect', { x: BX - 96 + c * 14, y: BY + 120 + r * 13, width: 9, height: 6, rx: 2, fill: '#ff5a4f' }, mb);
    [BY + 52, BY + BH - 52].forEach((cy) => { el('circle', { cx: BX - 68, cy, r: 11, fill: '#3b4366' }, mb); el('circle', { cx: BX - 68, cy, r: 6, fill: '#11183a' }, mb); });

    // the board: socket at one end, screw terminals at the other, a block of 3-pin headers along each long edge
    const bd = el('g', { class: 'kb-board' }, svg);
    el('path', { d: `M${BX + 8},${BY} H${BX + BW - 70} l12,14 H${BX + BW - 8} q8,0 8,8 V${BY + BH - 8} q0,8 -8,8 H${BX + 8} q-8,0 -8,-8 V${BY + 8} q0,-8 8,-8 Z`, fill: '#1f2326', stroke: '#0b0d0e', 'stroke-width': 2 }, bd);
    [[BX + 44, BY + 18], [BX + 44, BY + BH - 18], [BX + BW - 96, BY + 18], [BX + BW - 78, BY + BH - 18]].forEach(([cx, cy]) => el('circle', { cx, cy, r: 6, fill: '#eef1f7', stroke: '#8d99a6', 'stroke-width': 1.5 }, bd));
    el('rect', { x: BX - 6, y: BY + 10, width: 32, height: BH - 20, rx: 4, fill: '#0b0d0e' }, bd);
    el('rect', { x: BX + 150, y: BY + 132, width: 46, height: 34, rx: 3, fill: '#33383d' }, bd);
    el('rect', { x: BX + 212, y: BY + 136, width: 24, height: 26, rx: 2, fill: '#33383d' }, bd);
    text(bd, BX + 74, BY + 154, 'motor driver', { class: 'kb-name' });
    text(bd, BX + 74, BY + 168, 'board', { class: 'kb-name' });

    function block(cols, X, Y, volts, rows, numY, edgeY, edgeCols) {
      const x0 = X(cols[0]), xN = X(cols[cols.length - 1]);
      el('rect', { x: x0 - 13, y: Y[rows[0]] - 12, width: xN - x0 + 26, height: 2 * PITCH + 24, rx: 4, fill: '#f6c915' }, bd);
      rows.forEach((r) => {
        const name = r === 'V' ? volts : r;
        text(bd, x0 - 18, Y[r] + 4, name, { class: 'kb-row', 'text-anchor': 'end' });
        cols.forEach((n) => {
          const on = usedAt['kb.' + r + n];
          el('rect', { x: X(n) - 4, y: Y[r] - 4, width: 8, height: 8, rx: 1.5, fill: on ? '#fff' : '#fff7d1', stroke: '#8a6d1f', 'stroke-width': 1 }, bd);
        });
      });
      cols.forEach((n) => {
        if (usedPins.has(n)) el('rect', { x: X(n) - 10, y: numY - 11, width: 20, height: 15, rx: 4, fill: '#facc15' }, bd);
        text(bd, X(n), numY, String(n), { class: 'kb-num' + (usedPins.has(n) ? ' on' : ''), 'text-anchor': 'middle' });
      });
      edgeCols.forEach((x) => el('circle', { cx: x, cy: edgeY, r: 3.6, fill: '#b99a2a' }, bd));    // the single row of pins along the edge
    }
    block(V3, X3, Y3, '3V', ['G', 'V', 'S'], Y3.S + 26, BY + 26, [-3, -2, -1].map((k) => X3(20) + k * PITCH).concat(V3.map(X3)));
    block(V5, X5, Y5, '5V', ['S', 'V', 'G'], Y5.S - 17, BY + BH - 26, [-2, -1].map((k) => X5(2) + k * PITCH).concat(V5.map(X5)));

    el('rect', { x: SX - 22, y: SY(0) - 22, width: 50, height: 5 * 36 + 44, rx: 4, fill: '#1e88e5', stroke: '#0d47a1', 'stroke-width': 1.5 }, bd);
    SCREWS.forEach((s, k) => {
      const on = usedScrews.has(s);
      el('circle', { cx: SX, cy: SY(k), r: 10, fill: '#cfd8dc', stroke: '#455a64', 'stroke-width': 1.5 }, bd);
      el('path', { d: `M${SX - 6},${SY(k) - 4} L${SX + 6},${SY(k) + 4}`, stroke: '#455a64', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, bd);
      if (on) el('rect', { x: SX - 62, y: SY(k) - 10, width: 34, height: 19, rx: 5, fill: '#facc15' }, bd);
      text(bd, SX - 45, SY(k) + 5, s, { class: 'kb-screw' + (on ? ' on' : ''), 'text-anchor': 'middle' });
    });

    const boxLayer = el('g', {}, svg), wireLayer = el('g', {}, svg);
    const pos = (addr) => { const at = boardXY(addr); return at ? [at.x, at.y, at] : termXY[addr] ? termXY[addr].concat([null]) : null; };
    const drawn = {};
    shown.forEach(({ p, isNew }) => {
      const cls = 'part' + (isNew ? ' new' : '');
      if (p.type !== 'wire') { if (parts[p.id]) drawBox(boxLayer, parts[p.id], cls); return; }
      const col = WIRE[p.color] || WIRE.red, o = owner(p.from) || owner(p.to), g = el('g', { class: cls }, wireLayer);
      el('title', {}, g).textContent = `${p.color || 'red'} wire: ${p.from} → ${p.to}`;
      if (o && o[0].plug !== null && o[0].to[o[1]]) {                       // one of the three wires of a servo's plug
        const b = o[0], i = ['gnd', 'vcc', 'sig'].indexOf(o[1]), px = b.to.sig.x, side = b.to.sig.side, end = side === 'top' ? Y3.G - 16 : Y5.G + 16, t = termXY[b.part.id + '.' + o[1]];
        if (!drawn[b.part.id]) {                                            // the plug's black housing, over all three pins
          drawn[b.part.id] = true;
          const y0 = Math.min(b.to.sig.y, b.to.gnd.y) - 9;
          el('rect', { x: px - 9, y: y0, width: 18, height: 2 * PITCH + 18, rx: 3, fill: '#15181b', stroke: '#000', 'stroke-width': 1 }, g);
        }
        el('rect', { x: px - 5.5, y: b.to[o[1]].y - 5.5, width: 11, height: 11, rx: 2, fill: col, stroke: '#000', 'stroke-width': 0.8 }, g);
        const sx = px + (i - 1) * 5, mid = (end + t[1]) / 2, d = `M${sx},${end} C${sx},${mid} ${t[0]},${mid} ${t[0]},${t[1]}`;
        el('path', { d, class: 'wire-shadow' }, g);
        el('path', { d, class: 'wire', stroke: col, 'stroke-width': 4 }, g);
        return;
      }
      const a = pos(String(p.from || '')), z = pos(String(p.to || ''));
      if (!a || !z) return;
      const brd = a[2] ? a : z[2] ? z : null, far = brd === a ? z : a;
      let d;
      if (brd && brd[2].side === 'right') d = `M${brd[0]},${brd[1]} C${brd[0] + 44},${brd[1]} ${far[0] - 44},${far[1]} ${far[0]},${far[1]}`;
      else if (brd) { const mid = (brd[1] + far[1]) / 2; d = `M${brd[0]},${brd[1]} C${brd[0]},${mid} ${far[0]},${mid} ${far[0]},${far[1]}`; }
      else d = `M${a[0]},${a[1]} C${a[0] - 40},${a[1]} ${z[0] - 40},${z[1]} ${z[0]},${z[1]}`;
      el('path', { d, class: 'wire-shadow' }, g);
      el('path', { d, class: 'wire', stroke: col }, g);
      [a, z].forEach((q) => {
        if (q[2] && q[2].pin !== undefined) {                               // a jumper wire's socket, pushed onto one pin
          el('rect', { x: q[0] - 6, y: q[1] - 8, width: 12, height: 16, rx: 2.5, fill: '#15181b', stroke: '#000', 'stroke-width': 0.8 }, g);
          el('rect', { x: q[0] - 3.5, y: q[1] - 3.5, width: 7, height: 7, rx: 1.5, fill: col }, g);
        } else if (q[2]) el('circle', { cx: q[0], cy: q[1], r: 3.6, class: 'wire-end' }, g);
      });
    });
    return svg;
  }

  function drawBox(layer, b, cls) {
    const p = b.part, g = el('g', { class: cls + ' offboard' }, layer), upright = b.side !== 'right';
    const title = p.label || { servo: 'Servo', dcmotor: 'DC motor', battery: 'Battery pack' }[p.type] || p.type;
    el('title', {}, g).textContent = `${title} (${p.id})`;
    el('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 8, fill: isSonar(p) ? '#1565c0' : FILL[p.type] || FILL.module, class: 'box' }, g);
    if (isSonar(p)) [b.x + 24, b.x + b.w - 24].forEach((cx) => { el('circle', { cx, cy: b.y + 22, r: 13, fill: '#cfd8dc', stroke: '#455a64', 'stroke-width': 2 }, g); el('circle', { cx, cy: b.y + 22, r: 7, fill: '#78909c' }, g); });
    const onTop = b.side === 'top';
    if (upright) text(g, b.x + b.w / 2, onTop ? b.y + (isSonar(p) ? 26 : 20) : b.y + b.h - 10, title, { class: 'box-title', 'text-anchor': 'middle' });
    else text(g, b.x + 14, b.y + 18, title, { class: 'box-title' });
    b.terms.forEach((t, i) => {
      const nice = NICE[t] || t;
      if (!upright) {
        const y = b.y + 36 + i * 22;
        el('circle', { cx: b.x, cy: y, r: 4.5, class: 'term' }, g);
        text(g, b.x + 14, y + 4, nice, { class: 'box-term' });
      } else if (b.plug === null) {
        const gap = 30, x = b.x + b.w / 2 - (b.terms.length - 1) * gap / 2 + i * gap;
        el('circle', { cx: x, cy: onTop ? b.y + b.h : b.y, r: 4.5, class: 'term' }, g);
        text(g, x, onTop ? b.y + b.h - 9 : b.y + 18, nice, { class: 'box-term', 'text-anchor': 'middle' });
      }
    });
    if (upright && b.plug !== null) text(g, b.x + b.w / 2, onTop ? b.y + 40 : b.y + 22, '3-wire plug', { class: 'box-term', 'text-anchor': 'middle' });
  }

  window.DriverBoard = { render };
})();
