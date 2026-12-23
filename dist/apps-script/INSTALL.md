# Installing Maker Lab in Google Apps Script

These files are **generated** by `python tools/build.py`. Don't edit them here: change the lessons
(`course/lessons/`) or the code in the repository and build again.

## 1. Make the project (your teacher account)

1. Go to <https://script.google.com/home/projects/create> in Chrome, signed in to your school account.
2. Rename it **micro:bit Maker Lab** (click "Untitled project").
3. Add one **Script** file for each row below. Click **+** next to "Files", choose **Script**, and type the name
   exactly (Apps Script adds `.gs`). Open the file from this folder, select all, copy, and paste it in.
   `Code.gs` already exists: replace what's in it.

| File | Add it as | Size |
|---|---|---|
| `Assets.gs` | Script (+ → Script), name it `Assets` | 815 KB |
| `Code.gs` | Script (+ → Script), name it `Code` | 282 KB |
| `Data.gs` | Script (+ → Script), name it `Data` | 734 KB |
| `Screens.gs` | Script (+ → Script), name it `Screens` | 259 KB |

   **Updating from a version before the no-scroll lessons?** `Screens.gs` is new: add it as a Script file named `Screens`.

   **Updating from the earlier version?** Delete the old `Pages1` file (and any `Styles`, `App` or `Editor` HTML files).

4. Press **Ctrl+S**.

## 2. Settings (one time)

1. Click the **gear (Project Settings)**, tick **Show "appsscript.json" manifest file in editor**, then
   open `appsscript.json` and replace it with:

```json
{
  "timeZone": "America/New_York",
  "runtimeVersion": "V8",
  "exceptionLogging": "STACKDRIVER",
  "webapp": { "executeAs": "USER_DEPLOYING", "access": "DOMAIN" },
  "dependencies": {
    "enabledAdvancedServices": [{ "userSymbol": "Classroom", "serviceId": "classroom", "version": "v1" }]
  },
  "oauthScopes": [
    "https://www.googleapis.com/auth/drive",
    "https://www.googleapis.com/auth/script.external_request",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/classroom.courses.readonly",
    "https://www.googleapis.com/auth/classroom.rosters.readonly",
    "https://www.googleapis.com/auth/classroom.profile.emails",
    "https://www.googleapis.com/auth/classroom.coursework.students",
    "https://www.googleapis.com/auth/classroom.topics"
  ]
}
```

2. Open `Code.gs`, choose **setup** in the function menu at the top, and press **Run**. Allow access when Google
   asks ("Advanced → Go to micro:bit Maker Lab" if it warns you). It makes the **Maker Lab data** folder in your Drive.

## 3. Deploy

1. **Deploy → New deployment**. Gear → **Web app**.
2. **Execute as: Me**. **Who has access: Anyone within** your school.
3. **Deploy**, then copy the **Web app URL** (it ends in `/exec`).

Open it yourself first: you're the teacher, so you'll see **My classes**. Make a class (or import from Google
Classroom), assign lessons, then share the address and the class's join code. Students code in **MakeCode**
(makecode.microbit.org) in a second tab and turn in their MakeCode **share link** at the end of each lesson.

## Updating later

Paste the new files over the old ones, save, then **Deploy → Manage deployments → ✏️ → Version: New version →
Deploy**. The web address stays the same and student work is kept (it lives in your Drive, not in the code).

## If something "isn't allowed"

Maker Lab says this when Google has not given the script a permission it needs (for example, making a topic in
Google Classroom). In the Apps Script editor:

1. Open `appsscript.json` and check it matches the one in section 2, including the last line of `oauthScopes`. Press **Ctrl+S**.
2. Open `Code.gs`, choose **resetPermissions** in the function menu, and press **Run**. This only makes Google forget
   what the script was allowed to do. No data, classes or student work change.
3. Choose **checkInstall** and press **Run**. Google asks you to allow access again. Allow **everything** it lists.
   If it shows a list with boxes, tick every box (or **Select all**).
4. Look at the log under the code: every line should start with ✅. A line with ❌ says what Google answered.
5. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy.** Not "New deployment": that makes a second
   web address, and the old address keeps the old permissions.

## Where the data lives

* **My Drive → Maker Lab data → students**: one small file per student (their work, XP, robot).
* **Maker Lab data → config.json**: your classes, assignments, videos, feedback and bonus XP.
* **Maker Lab data → summary.json**: the gradebook's quick copy, rebuilt as students work.
