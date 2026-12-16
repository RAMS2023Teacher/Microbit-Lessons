// 🐊 Wiring steps use alligator clips unless a student picks the breakout board, and every such step shows the three
// alligator wires (male-to-alligator, female-to-alligator, alligator-to-alligator) with the one to take marked.
// Picking "Breakout board" changes the picture, the "Which wire?" box and the wiring list to jumper wires, and the
// choice is remembered. A step on the motor driver board has no kit to pick.
// Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/clip_default.js
const assert = require('assert');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1366, height: 1500 } })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const T = 'http://localhost:5055/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const open = async (id, step) => {
    await p.goto(`${T}?as=teacher@school.org&p=${encodeURIComponent('/lessons/' + id)}`); await p.waitForTimeout(1500);
    await fr().evaluate(() => { for (let i = 0; i < 20; i++) try { localStorage.setItem('ml-lesson-tour-' + i, '1'); } catch (e) { /* fine */ } });
    await fr().click('.stage[data-stage="build"]'); await p.waitForTimeout(400);
    await fr().click(`.step-dots button[data-step="${step}"]`); await p.waitForTimeout(1200);
  };
  const look = () => fr().evaluate(() => {
    const shown = (sel) => [...document.querySelectorAll(sel)].filter((x) => !x.closest('[hidden]'));
    return { kit: shown('#kit-pick button.on').map((x) => x.dataset.kit).join(), picker: !document.getElementById('kit-pick').hidden,
             kits: [...document.querySelectorAll('#kit-pick button')].filter((x) => !x.hidden).map((x) => x.dataset.kit),
             wires: shown('.which-wire .vz-wire').map((x) => x.querySelector('b').textContent + (x.classList.contains('take') ? ' ✔' : '')),
             explained: shown('.which-wire .vz-wire').every((x) => x.querySelectorAll('.vz-wire-text span').length >= 3),
             lists: shown('.box-what ol.do-list').length, steps: shown('.box-what ol.do-list li').map((x) => x.textContent).join(' | '),
             note: document.getElementById('kit-note').textContent, board: !!document.querySelector('#wire-bb svg') };
  });
  const TRIO = ['Male-to-alligator wire', 'Female-to-alligator wire', 'Alligator-to-alligator wire'];
  const trio = (v, take, what) => assert.deepStrictEqual(v.wires, TRIO.map((n) => n + (n === take ? ' ✔' : '')), what + ': ' + v.wires);

  // Blink an LED: clips first, with nothing saved on this device
  await open('blink-an-led', 4);
  let v = await look();
  assert.strictEqual(v.kit, 'clips', 'alligator clips are picked until a student picks another kit');
  assert.deepStrictEqual(v.kits, ['clips', 'breakout', 'diagram']);
  trio(v, 'Male-to-alligator wire', 'Blink an LED');
  assert.ok(v.explained, 'each wire says what its ends are and what it is for');
  assert.ok(v.lists === 1 && /male-to-alligator/.test(v.steps) && /Clip a black wire onto GND/.test(v.steps) && !/breakout/i.test(v.steps), v.steps);
  assert.ok(/male-to-alligator wires/.test(v.note) && /No two clips may touch/.test(v.note), v.note);
  // the breakout board kit: jumper wires, in the picture, the wire box and the list
  await fr().click('#kit-pick [data-kit="breakout"]'); await p.waitForTimeout(500);
  v = await look();
  assert.strictEqual(v.kit, 'breakout');
  assert.deepStrictEqual(v.wires, ['Male-to-male jumper wire ✔', 'Male-to-female jumper wire', 'Female-to-female jumper wire']);
  assert.ok(v.lists === 1 && /male-to-male/.test(v.steps) && /on the breakout board/.test(v.steps) && !/alligator/.test(v.steps), v.steps);
  assert.ok(/breakout board's pins/.test(v.note), v.note);
  // the circuit diagram keeps the wording of the kit the student was on
  await fr().click('#kit-pick [data-kit="diagram"]'); await p.waitForTimeout(500);
  v = await look();
  assert.ok(v.kit === 'diagram' && /male-to-male/.test(v.steps), 'the diagram keeps the breakout wording');
  // the choice is remembered on the next wiring step, and clips come back when picked
  await fr().click('#kit-pick [data-kit="breakout"]'); await p.waitForTimeout(300);
  await open('traffic-light', 0);
  v = await look();
  assert.ok(v.kit === 'breakout' && /on the breakout board/.test(v.steps), 'the kit is remembered: ' + v.kit);
  await fr().click('#kit-pick [data-kit="clips"]'); await p.waitForTimeout(500);
  v = await look();
  trio(v, 'Male-to-alligator wire', 'Traffic Light');
  assert.ok(/Clip a wire onto pin 0/.test(v.steps), v.steps);

  // a sensor wired straight to the pins: female-to-alligator, and no empty breadboard in the picture
  await open('environment-sensor', 1);
  v = await look();
  assert.strictEqual(v.kit, 'clips');
  trio(v, 'Female-to-alligator wire', 'Plant Doctor');
  assert.ok(/female-to-alligator/.test(v.steps) && /female-to-alligator wires/.test(v.note) && /socket end onto the sensor/.test(v.note), v.note);
  assert.strictEqual(await fr().evaluate(() => document.querySelector('#wire-bb svg .bb-board').getAttribute('display')), 'none', 'no empty breadboard in the clips view of a sensor');
  await fr().click('#kit-pick [data-kit="breakout"]'); await p.waitForTimeout(500);
  assert.notStrictEqual(await fr().evaluate(() => document.querySelector('#wire-bb svg .bb-board').getAttribute('display')), 'none', 'the breakout view of a sensor has the breadboard');
  await fr().click('#kit-pick [data-kit="clips"]'); await p.waitForTimeout(300);
  // headphones: alligator-to-alligator, and no breakout kit (nothing goes in a breadboard)
  await open('making-music', 3);
  v = await look();
  trio(v, 'Alligator-to-alligator wire', 'Making Music');
  assert.ok(v.kits.indexOf('breakout') < 0 && v.kit === 'clips', 'kits: ' + v.kits);
  // the distance sensor sits in the breadboard: male-to-alligator
  await open('distance-detector', 2);
  trio(await look(), 'Male-to-alligator wire', 'Distance Detector');
  // on the motor driver board there is no kit to pick, and the wires are the jumper wires
  await open('robot-eyes', 1);
  v = await look();
  assert.ok(!v.picker && v.wires[0] === 'Female-to-female jumper wire ✔', JSON.stringify(v.wires));

  // the Help page shows all six kinds, alligator wires first
  await p.goto(`${T}?as=teacher@school.org&p=${encodeURIComponent('/help')}`); await p.waitForTimeout(1500);
  const help = await fr().evaluate(() => [...document.querySelectorAll('#wires .vz-wire b')].map((x) => x.textContent));
  assert.deepStrictEqual(help.slice(0, 3), TRIO);
  assert.strictEqual(help.length, 6);
  assert.deepStrictEqual(errs, []);
  console.log('PASS: wiring steps use alligator clips by default and explain the three alligator wires');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
