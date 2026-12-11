// Moving between pages in place (client/shim.js ML.go, server pageApi_): a click on a link asks only for the next page's
// data and draws it, without loading the whole site again. Lessons still load in full, Back works, and without
// google.script.history every link loads the old way.
// Run: node tests/browser/in_place.js [screenshot folder]      (it starts its own two servers)
const assert = require('assert'), path = require('path'), { spawn } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '../..'), shots = process.argv[2];
const serve = (port, env) => new Promise((ok) => {
  const c = spawn('node', [path.join(ROOT, 'tests/apps_script_app/serve.js'), path.join(ROOT, 'dist/apps-script'), String(port)], { env: Object.assign({}, process.env, { IFRAME: '1' }, env) });
  c.stdout.on('data', () => ok(c));
});
(async () => {
  const s1 = await serve(5071, {}), s2 = await serve(5072, { NO_HISTORY: '1' });
  const b = await chromium.launch();
  try {
    const p = await (await b.newContext({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: shots ? 2 : 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => d.accept());
    const TEACH = 'teacher@school.org', SAM = 'sam@students.school.org';
    const fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
    const setup = async (H) => {
      const run = async (as, fn, args) => (await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json()).value;
      const a = await run(TEACH, 'createClass', ['Period 3', 'g7']), c = await run(TEACH, 'createClass', ['Period 5', 'g7']);
      await run(SAM, 'joinClass', [a.code, 'Sam K.']);
      await run('ava@students.school.org', 'joinClass', [c.code, 'Ava R.']);
      return { a, c, run };
    };
    // a mark on the page's window: it is still there after a move in place, and gone after a full load
    const mark = async () => { await fr().evaluate(() => { window.__mark = 1; }); };
    const marked = async () => !!(await fr().evaluate(() => window.__mark));
    const back = () => p.evaluate(() => { history.back(); });       // the browser's Back button
    const calls = [];                                  // every server call the page makes
    p.on('request', (r) => { if (r.url().includes('/__run')) { const d = JSON.parse(r.postData()); calls.push(d.fn === 'api' ? d.args[0] + (d.args[0] === '/api/run' ? ':' + JSON.parse(d.args[1]).fn : '') : d.fn); } });

    // ---------------------------------------------------------------- the teacher
    let H = 'http://localhost:5071', w = await setup(H);
    await p.goto(`${H}/exec?as=${TEACH}`); await p.waitForTimeout(1500);
    let f = fr();
    assert.match(await f.textContent('h1'), /My classes/);
    await mark();
    await f.click('a.class-card:has-text("Period 3")');
    await f.waitForSelector('#class-pick');
    assert.match(await f.textContent('.page-head h1'), /Period 3/);
    assert.ok(await marked(), 'the class page was drawn in place');
    assert.match(f.url(), /p=%2Fteacher%2Fclasses%2F/, 'the address follows the page');
    assert.ok(calls.includes('/api/page'));
    // 🔀 the "Switch class" menu: straight to another class
    assert.deepStrictEqual(await f.locator('#class-pick option').allTextContents(), ['Period 3', 'Period 5']);
    assert.strictEqual(await f.inputValue('#class-pick'), w.a.id);
    if (shots) await p.screenshot({ path: path.join(shots, 'switch-class.png') });
    await f.selectOption('#class-pick', w.c.id);
    await f.waitForFunction(() => /Period 5/.test(document.querySelector('.page-head h1').textContent));
    assert.strictEqual(await f.inputValue('#class-pick'), w.c.id);
    assert.match(await f.textContent('.join-code b'), new RegExp(w.c.code));
    assert.ok(await marked(), 'switching class did not load the whole site again');
    // an action on the page, then the page draws itself again in place
    await f.check('.as-pick[value="name-badge"]');
    await f.click('#as-go');
    await f.waitForSelector('.gradebook');
    assert.match(await f.textContent('.gradebook'), /Name Badge/);
    assert.ok(await marked(), 'after assigning, the page was drawn again in place');
    assert.strictEqual((await w.run(TEACH, 'gradebook', [w.c.id])).cols.length, 1);
    // Back: the class before, still in place
    await back();
    await f.waitForFunction(() => /Period 3/.test(document.querySelector('.page-head h1').textContent));
    assert.ok(await marked(), 'Back stayed in place');
    await back();
    await f.waitForFunction(() => /My classes/.test(document.querySelector('h1').textContent));
    assert.ok(await marked());
    // the menu: Lessons, Standards, Review are all in place
    for (const [label, want] of [['Lessons', /Lessons|7th/], ['Standards', /DLCS standards/], ['Feedback', /feedback/i], ['My classes', /My classes/]]) {
      if (await f.locator(`#nav-more-menu a:text-is("${label}")`).count()) await f.click('#nav-more');     // the less used pages are under "More"
      await f.click(`#topbar nav a:text-is("${label}")`);
      await f.waitForFunction((t) => document.querySelector('#topbar nav a.here') && document.querySelector('#topbar nav a.here').textContent === t, label);
      assert.match(await f.textContent('#main'), want);
      assert.ok(await marked(), label + ' was drawn in place');
    }
    // a student's page from the gradebook, and back
    await f.click('a.class-card:has-text("Period 3")');
    await f.waitForSelector('#class-pick');
    await f.click('a[data-path*="/students/"]');
    await f.waitForFunction(() => /Sam K\./.test(document.querySelector('#main').textContent) && !document.querySelector('#class-pick'));
    assert.ok(await marked(), 'the student page was drawn in place');
    // the class display always loads in full (it keeps timers of its own)
    await back();
    await f.waitForSelector('#class-pick');
    await Promise.all([p.waitForNavigation(), f.click('a:has-text("Class display")')]);
    await p.waitForTimeout(1200);
    assert.ok(!(await marked()), 'the class display loaded in full');

    // ---------------------------------------------------------------- a student
    calls.length = 0;
    await p.goto(`${H}/exec?as=${SAM}`); await p.waitForTimeout(1500);
    f = fr();
    assert.match(await f.textContent('h1'), /Hi Sam/);
    await mark();
    await f.click('#topbar nav a:text-is("Lessons")');
    await f.waitForSelector('.course-grid');
    assert.ok(await marked(), 'Lessons was drawn in place');
    await f.click('#topbar nav a:text-is("Skill tree")');
    await f.waitForSelector('#map .map-node, #map svg, #map a');
    assert.ok(await marked());
    await f.click('#topbar nav a:text-is("My robot")');
    await f.waitForSelector('#avatar-save');
    assert.ok(await marked());
    await f.click('#topbar nav a:text-is("Home")');
    await f.waitForFunction(() => /Hi Sam/.test(document.querySelector('h1').textContent));
    assert.ok(await marked());
    assert.strictEqual(calls.filter((x) => x === '/api/page').length, 4);
    // a lesson always loads in full, and so does leaving it
    await f.click('#topbar nav a:text-is("Lessons")');
    await f.waitForSelector('.course-grid');
    await Promise.all([p.waitForNavigation(), f.click('a.course-card[data-path="/lessons/name-badge"]')]);
    await p.waitForTimeout(1500);
    f = fr();
    assert.ok(!(await marked()), 'the lesson loaded in full');
    assert.match(await f.textContent('#main'), /Name Badge/);
    await mark();
    await Promise.all([p.waitForNavigation(), f.click('#topbar nav a:text-is("Home")')]);
    await p.waitForTimeout(1200);
    assert.ok(!(await marked()), 'leaving a lesson loads in full');

    // ---------------------------------------------------------------- no google.script.history: every link loads the old way
    H = 'http://localhost:5072'; w = await setup(H);
    await p.goto(`${H}/exec?as=${TEACH}`); await p.waitForTimeout(1500);
    f = fr();
    await mark();
    calls.length = 0;
    await Promise.all([p.waitForNavigation(), f.click('a.class-card:has-text("Period 3")')]);
    await p.waitForTimeout(1200);
    f = fr();
    assert.match(await f.textContent('.page-head h1'), /Period 3/);
    assert.ok(!(await marked()) && !calls.includes('/api/page'), 'a full load, as before');
    await Promise.all([p.waitForNavigation(), f.selectOption('#class-pick', w.c.id)]);
    await p.waitForTimeout(1200);
    assert.match(await fr().textContent('.page-head h1'), /Period 5/);

    assert.deepStrictEqual(errs, []);
    console.log('in-place navigation: ok');
  } finally { await b.close(); s1.kill(); s2.kill(); }
})().catch((e) => { console.error(e); process.exit(1); });
