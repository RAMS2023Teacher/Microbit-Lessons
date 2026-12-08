// A group of three on one Chromebook: Ava picks Ben, then adds Cy as the third person. All three see the group, a
// fourth can't be added, and Cy can leave. Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/group_of_three.js [screenshot.png]
const assert = require('assert');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  p.on('dialog', (d) => d.accept());
  const run = async (as, fn, args) => (await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json());
  const cls = (await run('teacher@school.org', 'createClass', ['Period 3', 'g7'])).value;
  for (const n of ['Ava', 'Ben', 'Cy', 'Dee']) await run(n.toLowerCase() + '@students.school.org', 'joinClass', [cls.code, n + ' K.']);
  await p.request.get(H + '/__advance?ms=90000');     // the class list is refreshed once a minute
  const open = async (who) => { await p.goto(`${T}?as=${who}@students.school.org&p=${encodeURIComponent('/lessons/dodge-the-drop')}`); await p.waitForTimeout(1800); };
  const go = async () => { await p.waitForTimeout(2500); if (await fr().isVisible('#go-box')) { await Promise.all([p.waitForNavigation(), fr().click('#go-box a')]); } await p.waitForTimeout(1800); };

  await open('ava');
  assert.match(await fr().textContent('#partner-panel'), /Partner or group/);
  await fr().selectOption('#partner-box select', { label: 'Ben K.' });
  await fr().click('#partner-box .btn'); await go();
  assert.match(await fr().textContent('#partner-box'), /You picked Ben K\. as your partner/);
  // a pair can add a third person; the partner is not in that list
  const third = await fr().$$eval('#partner-third-pick option', (x) => x.map((o) => o.textContent));
  assert.ok(third.includes('Cy K.') && third.includes('Dee K.') && !third.includes('Ben K.'), third.join());
  await fr().selectOption('#partner-third-pick', { label: 'Cy K.' });
  await fr().click('#partner-third-go'); await go();
  let box = await fr().textContent('#partner-box');
  assert.match(box, /Your group: you, (Ben K\. and Cy K\.|Cy K\. and Ben K\.)/);
  assert.match(box, /saves for all three of you/);
  assert.ok(!(await fr().$('#partner-third-pick')), 'a group of three is full: nobody else can be added');
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] });

  await open('cy');                                   // the third person is told
  box = await fr().textContent('#partner-box');
  assert.match(box, /You are in a group with (Ava K\. and Ben K\.|Ben K\. and Ava K\.)/);
  await open('dee');                                  // a fourth can't join
  await fr().selectOption('#partner-box select', { label: 'Ava K.' });
  await fr().click('#partner-box .btn'); await p.waitForTimeout(2500);
  assert.match(await fr().textContent('#partner-box'), /group is full/);

  await open('cy');                                   // Cy leaves: Ava and Ben are still partners
  await fr().click('#partner-remove'); await p.waitForTimeout(2500);
  assert.match(await fr().textContent('#partner-box'), /Pick your partner/);
  await open('ben');
  assert.match(await fr().textContent('#partner-box'), /Ava K\. picked you as their partner/);
  assert.deepStrictEqual(errs.filter((e) => !/permission to navigate/.test(e)), []);
  console.log('group of three checks passed');
  await b.close();
})().catch((e) => { console.error(String(e).slice(0, 600)); process.exit(1); });
