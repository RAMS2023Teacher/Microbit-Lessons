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

## Turning it on (one time)

Posting needs one more permission than importing rosters did (`classroom.coursework.students`):

1. In the Apps Script editor, replace `appsscript.json` with the one in `INSTALL.md` and save.
2. Run **checkInstall** and allow access when Google asks. It should say
   `✅ Google Classroom assignments and grades: allowed`.
3. **Deploy → Manage deployments → Edit → New version → Deploy.**

If your school's Google admin blocks this permission, the page says so, and the old way still works.

## The old way

The **🎓 Google Classroom** page still has *Copy grades for the separate sender script*
(`maker-lab-classroom.gs`), for classes that use it.
