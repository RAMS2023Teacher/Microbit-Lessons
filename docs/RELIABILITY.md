# Reliability: how Maker Lab keeps data safe and copes with a busy class

Maker Lab was audited against the reliability guide written after the Scratch Quest incident (an app that
"reset" itself when Google was busy). What Maker Lab does now, and where:

## Data is never replaced or reset (`apps_script/server/10_storage.js`)

- **An error is never "missing".** Opening the data folder, a student's file or the settings file is tried 4 times;
  if it still fails the request stops with `BUSY` ("Maker Lab is very busy right now. Your work is safe."). New
  folders and files are only made when no id has *ever* been saved for them, inside a lock that re-checks first.
- **No blank records.** A student's record is `null` only when they never had one. A read error throws instead, so
  joining again, pairing with a partner or any save can't write an empty record over real work. A damaged file
  throws too (it is never treated as `{}`).
- **A failed save never makes a second file** or moves the pointer to a new one.
- **Every storage id is remembered** (`storage:history` in script properties).

## Backups and the owner's "Your data" card (`apps_script/server/65_backup.js`)

- Once a day, every student record and the settings go into one file: `Maker Lab data/backups/Maker Lab Backup
  YYYY-MM-DD.json`. It is built a few students at a time while the teacher uses Maker Lab (My classes, the class
  display), so no student ever waits for it. The last 8 are kept.
- **My classes → 🗄️ Your data** (teacher only): the data folder (link), number of students and classes, today's
  backup, links to the backups, **Back up now**, and a warning if Drive has other "Maker Lab data" folders.

## Staying under Google's limit of ~30 requests at once

- **Browser** (`apps_script/client/shim.js`): every call goes through one line, one request at a time per browser;
  identical waiting requests are shared; back-to-back saves merge; "busy" answers (Google's *too many simultaneous
  invocations*, lock timeouts, the server's `BUSY`) are tried again up to 5 times with growing, spread-out waits,
  with a "⏳ Busy… saving your work" note. A page that can't load because of `BUSY` reloads itself in 4–8 s.
- **Polling:** the class display checks for help every 10 s (not 5) and the student help status every 30 s, never
  from a background tab. The display's main refresh is 20 s and skips background tabs.
- **Server:** a student click reads only that student's file (test: 300 other students, ≤3 reads). Only one
  request rebuilds the class-wide summary at a time (see "Speed"). Teacher setting changes
  take turns in a short lock; slow work (Google Classroom, giving everyone play time, backups) never holds the lock.
  Student saves don't take the lock at all.

## Speed

- **The class-wide summary** (what My classes, a class page and the review queue are drawn from) is kept in the
  cache, split into pieces of 30,000 characters because one cache entry can't hold a whole school. A request reads
  it once and reuses it (`MEMO_`). It is brought up to date at most once a minute, from **change notes**: every save
  leaves a note `chg:<email>` in the cache, and only students whose note differs from the summary are read again.
- **The safety net:** every 15 minutes, and whenever the cache copy is gone, it also looks through the data folder
  for files changed since the last look, so a lost note can only delay a student by 15 minutes. A summary read from
  the Drive file is always checked against the folder before it is trusted.
- **The summary's Drive copy** is saved at most every 5 minutes (the cache has the newest one).
- **The daily backup** no longer runs while My classes loads. The page asks for it afterwards (`backupTick`), a few
  students at a time, in the background.
- **Moving between pages** (`shim.js`): a click on a menu item or link between the simple pages (My classes, a class,
  a student, the review queue, Lessons, Skill trees, Help and so on) asks only for that page's data (`/api/page`) and
  redraws in place, instead of loading the whole site again. Lessons, the Arcade, the class display, unit checks and
  student view always load in full. It falls back to a full load if Google's history service is missing, the
  answer is not what it expects, or a new version has been deployed since the page was opened.
- **The page's code is sent packed.** The client code and styles (about 580 KB) are gzipped when the site is built
  (`pack_text` in `tools/build.py`) and sent inside the page as text (`#ml-gz`, about 220 KB). Measured on the
  local test server, a student's home page went from about 955,000 characters to about 421,000. The
  browser unpacks it with `DecompressionStream`; a browser without it asks the server for the plain code
  (`/api/code`). This has been tested in Chromium against the local test server, not timed in a real deployment.
- **One read of the settings per request.** The settings file's text is kept for the length of a request
  (`MEMO_.configText`), so a page that asks for the settings several times parses the same text instead of reading
  the cache again.
- **A lesson opens with one request, not two.** Who the student works with comes with the lesson page
  (`data.partner`) instead of a second request as the page opens.
- **Less background asking.** A student who has handed in the "after" unit check no longer asks every 45 seconds
  whether a check has opened. "Your data" on My classes (which asks Drive for folders and backups) loads only when
  "Settings and data" is opened.

## Tests

- `tests/apps_script_app/speed_check.js` (runs with pytest): the pieced cache; warm teacher pages read no student
  files; a save shows up from its note; a lost note is caught by the 15-minute look; an emptied cache is rebuilt
  correctly; My classes does no backup work; `/api/page` gives the same data as a full load; student view only
  switches on a full load.
- `tests/browser/in_place.js` (Playwright, starts its own servers): moving between teacher pages without a reload,
  the Switch class menu, Back and Forward, lessons still loading in full, and the fallback with no history service.

- `tests/apps_script_app/reliability_check.js` (runs with pytest): Drive failing to open, read or write never
  creates storage, never changes a storage id and never overwrites a student; one click reads one student; the
  summary is rebuilt once when 20 students open the Arcade; backups (one per day, 8 kept); the data card; owner only;
  two first visitors make one data folder.
- `tests/browser/busy_retry.js` (Playwright): the server turns away 3 requests while a student ticks a box; the busy
  note shows, no error appears, and the tick is saved.

## For the teacher

- Deploying a new version never touches data.
- If students see "Busy… saving your work" for more than a few seconds at a time, check Apps Script → Executions
  for failures and slow runs, and tell Claude which actions are slow.
- If students or classes ever look missing, **don't re-create them**. Open **My classes → Your data** first: it shows
  which folder Maker Lab is using and how many students are in it. Your data is not lost; nothing new is made on errors.
- Backups are in the data folder's `backups` folder. A backup file can be opened in Drive; ask Claude to restore
  from one if you ever need it.
