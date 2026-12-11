// A small in-memory stand-in for the Google services Maker Lab uses, so the generated
// Apps Script files can run in Node (tests) and behind a local web server (browser tests).
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');

/** What real Apps Script does to <script> and <style> blocks: deletes // and /* comments, without
 *  noticing when they're inside strings. Applied to every page, so tests catch code it would break. */
function stripLikeAppsScript(html) {
  return html.replace(/(<(script|style)\b[^>]*>)([\s\S]*?)(<\/\2>)/gi, (m, open, tag, body, close) =>
    open + body.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ') + close);
}

function makeWorld(dist, opts) {
  opts = opts || {};
  const owner = opts.owner || 'teacher@school.org';
  const state = { user: owner, files: {}, folders: {}, props: {}, cache: {}, nextId: 1, clock: Date.now(), classroom: { courses: [], students: {} },
                  // reliability tests: make Drive fail on demand, and count what a request reads and writes
                  fail: { read: false, write: false, open: false }, stats: { reads: 0, writes: 0, lists: 0, creates: 0, locks: 0 } };
  const driveDown = () => new Error('Service unavailable: Drive. Please try again later.');
  const newId = (p) => p + (state.nextId++);
  const tick = () => (state.clock += 1000);

  function fileObj(id) {
    if (state.fail.open) throw driveDown();
    const f = state.files[id];
    if (!f) throw new Error('No item with the given ID could be found.');
    return {
      getId: () => id, getName: () => f.name, getUrl: () => 'https://drive.google.com/file/d/' + id,
      setContent: (t) => { if (state.fail.write) throw driveDown(); state.stats.writes++; f.content = String(t); f.modified = tick(); return fileObj(id); },
      getBlob: () => ({ getDataAsString: () => { if (state.fail.read) throw driveDown(); state.stats.reads++; return f.content; } }),
      setTrashed: (v) => { f.trashed = !!v; if (v) f.parent = 'trash'; return fileObj(id); },
      getLastUpdated: () => new Date(f.modified),
      setSharing: (access, perm) => {
        if (access === 'ANYONE_WITH_LINK' && opts.noPublicSharing) throw new Error('Sharing outside your organization is not allowed.');
        f.sharing = access + '/' + perm; return fileObj(id);
      },
    };
  }
  function folderObj(id) {
    if (state.fail.open) throw driveDown();
    if (!state.folders[id]) throw new Error('No item with the given ID could be found.');
    return {
      getId: () => id, getName: () => state.folders[id].name, getUrl: () => 'https://drive.google.com/drive/folders/' + id,
      createFolder: (name) => { state.stats.creates++; const nid = newId('fo'); state.folders[nid] = { name, parent: id }; return folderObj(nid); },
      createFile: (name, content, mime) => {
        if (state.fail.write) throw driveDown();
        state.stats.creates++;
        const nid = newId('fi');
        if (typeof name === 'object') {          // createFile(blob)
          state.files[nid] = { name: name.name, content: name.bytes.toString('base64'), mime: name.type, binary: true, parent: id, modified: tick() };
        } else {
          state.files[nid] = { name, content: String(content), mime, parent: id, modified: tick() };
        }
        return fileObj(nid);
      },
      getFilesByName: (name) => {
        const hits = Object.keys(state.files).filter((k) => state.files[k].parent === id && state.files[k].name === name);
        let i = 0;
        return { hasNext: () => i < hits.length, next: () => fileObj(hits[i++]) };
      },
      getFiles: () => {
        state.stats.lists++;
        const hits = Object.keys(state.files).filter((k) => state.files[k].parent === id);
        let i = 0;
        return { hasNext: () => i < hits.length, next: () => fileObj(hits[i++]) };
      },
      searchFiles: () => { throw new Error('Invalid argument: q'); },   // what real Drive said; the app mustn't use it
      searchFilesOld: (q) => {
        const m = /modifiedDate > '([^']+)'/.exec(q);
        const since = m ? Date.parse(m[1] + 'Z') : 0;
        const hits = Object.keys(state.files).filter((k) => state.files[k].parent === id && state.files[k].modified > since);
        let i = 0;
        return { hasNext: () => i < hits.length, next: () => fileObj(hits[i++]) };
      },
    };
  }
  // the script sees this world's clock, so tests can move time forward
  class FakeDate extends Date {
    constructor(...a) { if (a.length) super(...a); else super(state.clock); }
    static now() { return state.clock; }
  }
  const blob = (data, type) => {
    const bytes = typeof data === 'string' ? Buffer.from(data, 'utf8') : Buffer.from(data);
    return { bytes, type, getDataAsString: () => bytes.toString('utf8'), getBytes: () => Array.from(bytes) };
  };

  const g = {
    console, JSON, Math, Date: FakeDate, Object, Array, String, Number, Boolean, RegExp, Error, encodeURIComponent, decodeURIComponent,
    Session: {
      getActiveUser: () => ({ getEmail: () => state.user || '' }),
      getEffectiveUser: () => ({ getEmail: () => owner }),
      getScriptTimeZone: () => 'America/New_York',
    },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (k) => (k in state.props ? state.props[k] : null),
      setProperty: (k, v) => { state.props[k] = String(v); },
      deleteProperty: (k) => { delete state.props[k]; },
      getProperties: () => Object.assign({}, state.props),
    }) },
    CacheService: { getScriptCache: () => ({            // entries expire with the world's clock, like the real cache
      get: (k) => { const e = state.cache[k]; if (!e) return null; if (e.exp <= state.clock) { delete state.cache[k]; return null; } return e.v; },
      put: (k, v, ttl) => { if (String(v).length > 100000) throw new Error('Argument too large: value'); state.cache[k] = { v: String(v), exp: state.clock + (ttl || 600) * 1000 }; },
      remove: (k) => { delete state.cache[k]; },
      getAll: (keys) => { const o = {}; keys.forEach((k) => { const e = state.cache[k]; if (e && e.exp > state.clock) o[k] = e.v; }); return o; },
      putAll: (obj, ttl) => { Object.keys(obj).forEach((k) => { state.cache[k] = { v: String(obj[k]), exp: state.clock + (ttl || 600) * 1000 }; }); },
    }) },
    // Google Translate stand-in: puts "PT·" before every piece of text, keeps tags and translate="no" spans as they are
    LanguageApp: { translate: (text, from, to, o) => {
      state.stats.translations = (state.stats.translations || 0) + 1;
      if (state.fail.translate) throw new Error('Service invoked too many times for one day: translate.');
      const keep = [];
      const t = String(text).replace(/<span translate="no">[\s\S]*?<\/span>/g, (m) => '\u0000' + (keep.push(m) - 1) + '\u0000');
      return t.replace(/(^|>)([^<]+)/g, (m, a, x) => a + x.replace(/[A-Za-z][^\u0000]*/, (w) => 'PT·' + w)).replace(/\u0000(\d+)\u0000/g, (m, i) => keep[+i]);
    } },
    LockService: { getScriptLock: () => ({
      waitLock: () => { if (state.fail.lock) throw new Error('Lock timeout: another process was holding the lock for too long.'); state.stats.locks++; },
      tryLock: () => true, releaseLock: () => {}, hasLock: () => true,
    }) },
    DriveApp: {
      createFolder: (name) => { state.stats.creates++; const id = newId('fo'); state.folders[id] = { name, parent: 'root' }; return folderObj(id); },
      getFoldersByName: (name) => {
        const hits = Object.keys(state.folders).filter((k) => state.folders[k].name === name);
        let i = 0;
        return { hasNext: () => i < hits.length, next: () => folderObj(hits[i++]) };
      },
      getFolderById: folderObj, getFileById: fileObj,
      Access: { ANYONE_WITH_LINK: 'ANYONE_WITH_LINK', DOMAIN_WITH_LINK: 'DOMAIN_WITH_LINK' }, Permission: { VIEW: 'VIEW' },
    },
    Utilities: {
      sleep: () => {},
      formatDate: (d, tz, fmt) => {
        const iso = new Date(d).toISOString();
        if (fmt === 'yyyy-MM-dd') return iso.slice(0, 10);
        return iso.slice(0, 19);
      },
      base64Decode: (s) => Array.from(Buffer.from(s, 'base64')),
      base64DecodeWebSafe: (s) => Array.from(Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64')),
      base64EncodeWebSafe: (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      newBlob: (bytes, type, name) => Object.assign(blob(bytes, type), { name }),
      ungzip: (b) => blob(zlib.gunzipSync(b.bytes)),
    },
    UrlFetchApp: { fetch: (url) => {
      const name = /v1\.1\.1/.test(url) ? 'micropython-v1.hex' : 'micropython-v2.hex';
      const text = fs.readFileSync(path.join(__dirname, '../../app/static/vendor/microbit', name), 'utf8');
      return { getContentText: () => text };
    } },
    // opts.grantedScopes: what the account has allowed (default: everything asked for). invalidateAuth is counted.
    ScriptApp: { getService: () => ({ getUrl: () => opts.url || 'https://script.google.com/a/macros/school.org/s/TEST/exec', isEnabled: () => true }),
                 AuthMode: { FULL: 'FULL' },
                 invalidateAuth: () => { state.stats.authResets = (state.stats.authResets || 0) + 1; },
                 getAuthorizationInfo: () => (opts.oldAuthInfo ? { getAuthorizationStatus: () => 'NOT_REQUIRED' }
                   : { getAuthorizationStatus: () => 'NOT_REQUIRED', getAuthorizedScopes: () => (opts.grantedScopes || g.BUILD_SCOPES).slice() }) },
    // Google Classroom advanced service: state.classroom = { courses: [...], students: { courseId: [...] } }
    Classroom: opts.noClassroom ? undefined : {
      Courses: {
        list: (o) => {
          if (o.teacherId !== 'me') throw new Error('teacherId must be me');
          const all = (state.classroom.courses || []).filter((c) => !o.courseStates || o.courseStates.includes(c.courseState || 'ACTIVE'));
          const start = o.pageToken ? Number(o.pageToken) : 0, size = Math.min(o.pageSize || 30, 2);    // tiny pages, so paging is tested
          const page = all.slice(start, start + size);
          return start + size < all.length ? { courses: page, nextPageToken: String(start + size) } : { courses: page };
        },
        Students: {
          list: (courseId, o) => {
            const all = (state.classroom.students || {})[courseId];
            if (!all) throw new Error('Requested entity was not found.');
            const start = o && o.pageToken ? Number(o.pageToken) : 0, size = 2;
            const page = all.slice(start, start + size);
            return start + size < all.length ? { students: page, nextPageToken: String(start + size) } : { students: page };
          },
        },
        // topics: state.classroom.topics = { courseId: [{ topicId, name }] }. opts.noTopicsScope: the script isn't allowed topics yet
        Topics: opts.noTopicsTool ? undefined : {
          create: (body, courseId) => {
            if (opts.noTopicsScope) throw new Error('Request had insufficient authentication scopes.');
            const all = (state.classroom.topics = state.classroom.topics || {}), list = (all[courseId] = all[courseId] || []);
            if (list.some((t) => t.name === body.name)) throw new Error('API call to classroom.courses.topics.create failed with error: Requested entity already exists');
            const t = { courseId, topicId: 'topic' + (list.length + 1), name: body.name };
            list.push(t);
            return Object.assign({}, t);
          },
          list: (courseId) => {
            if (opts.noTopicsScope) throw new Error('Request had insufficient authentication scopes.');
            return { topic: ((state.classroom.topics || {})[courseId] || []).map((t) => Object.assign({}, t)) };
          },
          patch: (body, courseId, topicId, o) => {
            if (opts.noTopicsScope) throw new Error('Request had insufficient authentication scopes.');
            const list = (state.classroom.topics || {})[courseId] || [], t = list.find((x) => x.topicId === topicId);
            if (!t) throw new Error('Requested entity was not found.');
            if (!o || o.updateMask !== 'name' || !body.name) throw new Error('updateMask must be name');
            if (list.some((x) => x !== t && x.name === body.name)) throw new Error('API call to classroom.courses.topics.patch failed with error: Requested entity already exists');
            t.name = body.name;
            return Object.assign({}, t);
          },
        },
        // coursework and grades: state.classroom.work = { courseId: [{ id, ...body, subs: [{ id, userId, draftGrade }] }] }
        // opts.noCourseworkScope: like a script that hasn't been allowed the coursework scope yet
        CourseWork: {
          create: (body, courseId) => {
            if (opts.noCourseworkScope) throw new Error('Request had insufficient authentication scopes.');
            if (!(state.classroom.students || {})[courseId]) throw new Error('Requested entity was not found.');
            if (!body.title || body.workType !== 'ASSIGNMENT') throw new Error('Invalid coursework.');
            if (body.dueDate && !body.dueTime) throw new Error('dueTime is required with dueDate.');
            if (body.dueDate) {
              const t = Date.UTC(body.dueDate.year, body.dueDate.month - 1, body.dueDate.day, body.dueTime.hours || 0, body.dueTime.minutes || 0);
              if (t <= state.clock) throw new Error('Due date must be in the future.');
            }
            if (body.topicId && !((state.classroom.topics || {})[courseId] || []).some((t) => t.topicId === body.topicId)) throw new Error('Topic not found.');
            const all = (state.classroom.work = state.classroom.work || {}), list = (all[courseId] = all[courseId] || []);
            const w = Object.assign({}, body, { id: 'cw' + (list.length + 1), alternateLink: 'https://classroom.google.com/c/' + courseId + '/a/cw' + (list.length + 1),
              subs: state.classroom.students[courseId].map((st, i) => ({ id: 'sub' + (i + 1), userId: st.userId, state: 'CREATED' })) });
            list.push(w);
            return { id: w.id, alternateLink: w.alternateLink, title: w.title };
          },
          patch: (body, courseId, workId, o) => {
            if (opts.noCourseworkScope) throw new Error('Request had insufficient authentication scopes.');
            const w = ((state.classroom.work || {})[courseId] || []).find((x) => x.id === workId);
            if (!w || w.deleted) throw new Error('Requested entity was not found.');
            if (o && o.updateMask === 'topicId') {
              if (!((state.classroom.topics || {})[courseId] || []).some((t) => t.topicId === body.topicId)) throw new Error('Topic not found.');
              w.topicId = body.topicId;
              return { id: w.id, title: w.title };
            }
            if (o && o.updateMask === 'title') {
              if (!body.title) throw new Error('Invalid coursework.');
              w.title = body.title;
              return { id: w.id, title: w.title };
            }
            if (!o || o.updateMask !== 'dueDate,dueTime') throw new Error('updateMask must be dueDate,dueTime');
            if (body.dueDate && !body.dueTime) throw new Error('dueTime is required with dueDate.');
            if (body.dueDate) {
              const t = Date.UTC(body.dueDate.year, body.dueDate.month - 1, body.dueDate.day, body.dueTime.hours || 0, body.dueTime.minutes || 0);
              if (t <= state.clock) throw new Error('Due date must be in the future.');
              w.dueDate = body.dueDate; w.dueTime = body.dueTime;
            } else { delete w.dueDate; delete w.dueTime; }
            return { id: w.id, title: w.title };
          },
          list: (courseId) => {
            if (opts.noCourseworkScope) throw new Error('Request had insufficient authentication scopes.');
            return { courseWork: ((state.classroom.work || {})[courseId] || []).map((w) => ({ id: w.id, title: w.title })) };
          },
          StudentSubmissions: {
            list: (courseId, workId, o) => {
              const w = ((state.classroom.work || {})[courseId] || []).find((x) => x.id === workId);
              if (!w) throw new Error('Requested entity was not found.');
              const start = o && o.pageToken ? Number(o.pageToken) : 0, size = 2, page = w.subs.slice(start, start + size).map((x) => Object.assign({}, x));
              return start + size < w.subs.length ? { studentSubmissions: page, nextPageToken: String(start + size) } : { studentSubmissions: page };
            },
            patch: (body, courseId, workId, subId, o) => {
              const w = ((state.classroom.work || {})[courseId] || []).find((x) => x.id === workId), sub = w && w.subs.find((x) => x.id === subId);
              if (!sub) throw new Error('Requested entity was not found.');
              if (!o || o.updateMask !== 'draftGrade') throw new Error('updateMask must be draftGrade');
              if (body.draftGrade > w.maxPoints) throw new Error('Grade is above the maximum points.');
              sub.draftGrade = body.draftGrade; state.classroom.patches = (state.classroom.patches || 0) + 1;
              return Object.assign({}, sub);
            },
          },
        },
      },
    },
    Logger: { log: () => {} },
    HtmlService: {
      createHtmlOutputFromFile: (name) => {
        const file = path.join(dist, name + '.html');
        if (!fs.existsSync(file)) throw new Error('No HTML file named ' + name + ' was found.');
        return { getContent: () => fs.readFileSync(file, 'utf8') };
      },
      createHtmlOutput: (html) => {
        const out = { html, title: '', favicon: '', setTitle(t) { out.title = t; return out; }, addMetaTag() { return out; },
                      setFaviconUrl(u) {      // like Apps Script: only .png / .ico pictures (rejectDriveIcons: as at some schools)
                        if (!/^https:\/\/\S+\.(png|ico)$/i.test(u) || (opts.rejectDriveIcons && /googleusercontent|drive\.google/.test(u))) {
                          throw new Error('Exception: The favicon icon image type is not supported.');
                        }
                        out.favicon = u; return out;
                      },
                      getContent: () => stripLikeAppsScript(out.html) };
        return out;
      },
    },
  };
  vm.createContext(g);
  for (const f of fs.readdirSync(dist).filter((n) => n.endsWith('.gs')).sort()) {
    vm.runInContext(fs.readFileSync(path.join(dist, f), 'utf8'), g, { filename: f });
  }
  // A new class starts with its "before the unit" check open, and an open check is required: it takes over every
  // student page. Tests about other things switch that start off. opts.unitCheck keeps the real behavior.
  if (!opts.unitCheck) vm.runInContext('DIAG_AUTO_OPEN_ = false;', g);
  /** Calls a server function as a given Google account, like google.script.run does (JSON in, JSON out). */
  function call(user, fn, args) {
    state.user = user;
    g.MEMO_ = {};                              // like real Apps Script: every request starts with fresh globals
    if (typeof g[fn] !== 'function' || fn.endsWith('_')) throw new Error('Script function not found: ' + fn);
    const out = g[fn].apply(null, JSON.parse(JSON.stringify(args || [])));
    return out === undefined ? undefined : JSON.parse(JSON.stringify(out));
  }
  function page(user, p) {
    state.user = user;
    g.MEMO_ = {};
    return g.doGet({ parameter: p ? { p } : {} });
  }
  return { g, state, call, page, owner, advance: (ms) => { state.clock += ms; } };
}

module.exports = { makeWorld, stripLikeAppsScript };
