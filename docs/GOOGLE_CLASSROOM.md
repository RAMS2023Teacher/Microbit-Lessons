# Google Classroom: rosters, assignments and grades

Maker Lab runs as **Google Apps Script** in the teacher's own Google account, so it talks to Google Classroom as you.
There's no Google Cloud project to manage and no secret keys.

## What it does

* **Rosters:** *Import classes* (My classes page) brings in your Classroom classes and their students. No join codes.
* **Assignments:** on a linked class, *Assign lessons* has **Also post them to Google Classroom**, and the class's
  **🎓 Google Classroom** page posts assignments you made earlier. Each one appears in Classroom as an assignment with
  a link to the lesson, your note, the due date and the points you choose. Students do the work in Maker Lab.
* **Due dates:** the class page's **📅 Due date calendar** (in *Assign lessons*) sets each lesson's due date. Moving
  a lesson that is already in Classroom changes its due date there too; taking the date off removes it there.
* **Grades:** the same page has **Send draft grades**. Pick how to score: the **rubric score from your review**
  (approved projects only), % complete, best quiz, or the average of % complete and quiz. A student with nothing to
  grade yet gets no grade, not a zero.

## Good to know

* Grades are saved as **drafts**. Students see them when you press **Return** in Classroom. Sending again updates
  the drafts; grades that haven't changed are left alone.
* Google only lets a script grade assignments that the same script posted. So Maker Lab can grade the assignments
  it posted, but not ones you made by hand in Classroom (or ones the older sender script made).
* Students are matched by the email Classroom shares. A student whose email Classroom doesn't share is counted as
  "not matched" and left for you.
* A due date in the past is left off the Classroom assignment (Classroom refuses it). Moving a posted
  assignment to a past day saves the date in Maker Lab and tells you Classroom kept its old one.
* Removing an assignment in Maker Lab doesn't delete it from Classroom.

## The robot build: one set of assignments for a build where everyone chooses

In the robot build every student picks different abilities, so one assignment per lesson would sit empty for
most of them. On the **🎓 Google Classroom** page, **2. 🤖 The robot build** posts one assignment per ability
*slot* instead, all under one Classroom topic (the unit):

* **You name the unit and the titles.** The form has **Unit name** (the Classroom topic) and **In front of each
  title** (a prefix). Both start as "🤖 Robot Build", and a line under them shows how they will look in Classroom.
  A prefix of "Robots" gives "Robots: Ability 1"; "Unit 4 -" gives "Unit 4 - Ability 1"; an empty prefix gives just
  "Ability 1". After posting, **✏️ Rename the unit or the titles** changes them in Classroom too, without touching
  grades or due dates.
* **Ability 1**, **Ability 2**, **Ability 3** (you choose how many) and **Final Assembly**. Each is its own
  assignment with its own points, due date and grade.
* **Any ability lesson earns the credit.** You review each shipped project as usual. Nothing is tied to one lesson:
  a student's **Ability 1** grade is the first ability project they shipped, **Ability 2** the second, and so on,
  whichever abilities they chose. The order is fixed by the first time each project was shipped, so shipping a
  project again after you send it back doesn't move it to another slot. Reviewing alone does not send anything to
  Classroom: press **Send draft grades** when you want the scores there.
* An ability with two lessons (Make it move: servos or DC motors) counts once, with the better score.
* A lesson that already has its own Classroom assignment in that class (for example Dodge the Drop, if you
  assigned it to everyone) doesn't fill a slot too, so nothing is graded twice. It still counts toward the
  Final Assembly in Maker Lab, so you may want one slot fewer.
* **3. Send grades** lists the slots next to the lesson assignments. A student with nothing shipped for a slot
  gets no grade (not a zero).
* Change a slot's due date on the same page; it changes in Classroom too. **＋ Add Ability 4** adds a slot later.
* Students see the list on their robot card (Home): ✅ Ability 1 📡 Remote control, ⬜ Ability 2, and the due dates.

The topic needs one more permission (`classroom.topics`). Without it the assignments are still posted, the page
says they aren't under a topic yet, and **Try the topic again** moves them once you have done the steps below.

## Turning it on (one time)

Posting needs more permission than importing rosters did (`classroom.coursework.students`, and
`classroom.topics` for the robot build's topic):

1. In the Apps Script editor, replace `appsscript.json` with the one in `INSTALL.md` and save.
2. Run **checkInstall** and allow access when Google asks. It should say
   `✅ Google Classroom assignments and grades: allowed`.
3. **Deploy → Manage deployments → Edit → New version → Deploy.**

**Still "isn't allowed"?** Google may not have asked you for the new permission, or a box was left unticked when
it did. Run **resetPermissions** (it only makes Google forget what the script was allowed; no data changes), then
run **checkInstall** again and allow everything Google lists. checkInstall has a line for topics and a line for
permissions; a ❌ line shows what Google answered. Then make a new version of the **same** deployment
(**Manage deployments → ✏️**, not **New deployment**, which makes a second web address with the old one unchanged).
The page's message also ends with Google's own words, which say what is wrong.

If your school's Google admin blocks this permission, the page says so, and the old way still works.

## The old way

The **🎓 Google Classroom** page still has *Copy grades for the separate sender script*
(`maker-lab-classroom.gs`), for classes that use it.
