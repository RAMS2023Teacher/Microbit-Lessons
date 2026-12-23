# micro:bit Maker Lab

A project-based micro:bit course for middle school: **13 projects**, each teaching a little **Python** and a little
**circuitry**. Students code in **MakeCode Python** (makecode.microbit.org) in a second tab; Maker Lab guides them
step by step, checks their progress, and collects their finished projects. It runs as a **Google Apps Script web app**
in the teacher's school Google account, and student work stays in the teacher's Drive.

**To install or update it, follow [dist/apps-script/INSTALL.md](dist/apps-script/INSTALL.md)** (paste 4 Script files).

## How a lesson works (like the App Inventor curriculum)

| Stage | What students do |
|---|---|
| 🎯 **Mission** | See what they'll build and what they need, and talk a question over with their partner |
| 🛠️ **Build** | One step per screen, like the build-guide slideshows: code with the **new lines highlighted**, *What it does*, a green **Test it** box to tick, and one question. **Got it! Next ▶** unlocks when the step is done |
| 🧠 **Quiz** | 3-6 questions as colored answer tiles, graded on the server (pass at 75%) |
| 🚀 **Ship it** | Pick at least one extension, answer the reflection questions, paste the **MakeCode share link**, and ship it to the teacher |
| 📨 **Review** | The teacher opens the project in MakeCode beside a rubric and approves it or sends it back. The lesson is complete (100%, XP, play time, the next lesson) only once it is approved |

**Less reading, more help** (December 2026, after a unit with lots of confused questions):

* **📖 Clickable words and word cards.** The first mention of a course word (circuit, resistor, loop, sensor…) is
  underlined with dots; a tap opens a small card with its meaning and a 🔊 button. Each lesson also has 4 to 8
  **Word cards** at the side that turn over. The words and meanings are in `course/vocab.py`.
* **💬 Short questions with a sentence starter.** Every build question is one short question, with a *Start with:*
  button that begins the answer ("The LED ...").
* **🎬 Watch first.** A lesson's videos sit at the top of its Mission. On **More ▾ → Videos** paste your own link for
  any lesson (Google Drive, Vimeo, YouTube, .mp4), and tick the **starter videos** you like. Starter videos are YouTube videos
  picked by their titles; nobody watched them for this course, so each one stays hidden from students until you tick
  it. Nothing loads from the video site until a student presses play. **If your school blocks YouTube,** leave the
  starter videos unticked and paste Google Drive links of your own. Under a playing video there is a "Video not
  playing? Open it in a new tab" link.
* **🎬 The intro video.** The teacher's own "Welcome to Maker Lab" video sits at the top of the **Build your robot**
  card on the home page, before the four steps (`ROBOT_INTRO` in `course/videos.py`).
* **🎬 How-to videos on a step.** The teacher's own videos play right above the wiring list on the steps they show:
  the motor driver board and battery (Servo Motors, DC Motors, Robot with Eyes, Build help), adding a DC motor (DC Motors, Build help),
  building the starter robot (Servo Motors, DC Motors),
  the heartbeat sensor (Heartbeat Monitor) and the distance detector circuit (Distance Detector). They are listed in
  `HOW_TO` in `course/videos.py`. The intro and how-to videos are in **Google Drive**, because the school blocks YouTube
  and Vimeo: a link is `https://drive.google.com/file/d/<file id>/view`, and the file must be shared with everyone at
  the school who has the link.
* **🧯 "Not working?"** starts closed, so a step is the instruction, the code, the test and the question.
* **🌿 A calmer look.** Flat pale background, thin light outlines and soft shadows in place of thick navy borders, and
  one colored edge on each box so the eye has one place to start.

* **📱 No-scroll lessons.** Every 7th grade lesson also comes one small action at a time, with nothing to scroll and
  answers to tap. It is off until you turn it on on a class page, for one lesson or all of them, one class at a time. See "No-scroll lessons" in docs/LESSONS.md.

### Teacher review (like Pixel Trail)

- **📨 Review** in the teacher's top bar lists shipped projects, oldest first (a project from a pair or a group of three shows once).
  The gradebook marks them 📨 and links each one; the home page shows how many are waiting.
- **One class at a time.** The review page has a tab for each class with its count. Start from a class's tab (or from
  that class's gradebook, class bar or card on My classes) and "next" stays inside that class until it is done; then
  the page offers the other classes. "All classes" works through everything, oldest first.
- The review page shows the student's **shared MakeCode project embedded in the page** (Code + simulator, or the
  simulator alone, plus *Open in MakeCode ↗*), what Maker Lab checked (build steps, quiz, extensions they ticked),
  their reflection, the lesson's standards, and earlier reviews.
- The **rubric** has three rows scored 1-4: *It works*, *Uses* the lesson's big idea, and *Made it their own*. A lesson
  can set its own rows with `rubric:` (see docs/LESSONS.md). XP never comes from rubric scores.
- **Approve** needs every row scored. **Send back for changes** needs feedback. Both partners get the same review.
- Reviewing is quick: the page stays put, the next project is ready when you click, and **quick comment buttons**
  add common feedback with a tap (you can save your own).
- The student sees a **pop-up** the next time they open Maker Lab: sent back shows your feedback and *Fix it now*
  (they fix it in MakeCode, Share again for a new link, and ship again: round 2); approved shows the score, feedback
  and the XP and badges they earned. While they wait they can start the next lesson. Approved work is locked.
- **Partners on one Chromebook share one link.** Ship it asks every student "Did you work with a partner on this
  project?" and won't send until they answer "No, just me" or pick their partner. Whichever partner ships, the other
  gets the same project, share link, review and grade without shipping anything. If a pair forgot, **👥 add a partner**
  on the review page links them afterwards.
- Work shipped before reviews existed stays complete. The code: `apps_script/server/62_review.js`, `lib/review.js`.

**Getting around as a teacher.** The top bar has My classes, Review and Lessons; everything else is under **More**.
Each class card on My classes has shortcuts to that class's Review, Class display, Unit check and Student view. Every
page about a class starts with a **class bar**: a class switcher (it keeps you on the same kind of page) and one
click to the gradebook, review, unit check, Google Classroom, display and student view. A student's page has ◀ ▶ to
the students before and after. Tab icon, backups and "Getting started" are folded under "Settings and data".

Around that: XP, levels, badges and a robot avatar; a skill tree; partners on one Chromebook (work saves to both);
a teacher gradebook with each student's stage, quiz score and project link; a projector **Class display**;
Google Classroom roster import, and posting assignments and draft grades to Classroom (docs/GOOGLE_CLASSROOM.md).
The robot build goes to Classroom as "Ability 1, 2, 3" and "Final Assembly" under one topic, each with its own grade.
You name the topic (the unit) and the prefix in front of each title when you post, and can rename both later.

## The courses

Each class is set to a course on its class page (or when you create it). Students see only their course's lessons,
skill tree and badges; XP, levels, robots, the shop and Robot Rush are shared.

### 6th grade: Games, Programming & AI (MakeCode Blocks)

| # | Project | Coding idea | Hardware |
|---|---|---|---|
| 1 | Hello, micro:bit! | events: on start, on button pressed | just the micro:bit |
| 2 | Animate It | forever loops and pause | just the micro:bit |
| 3 | Rock, Paper, Scissors | variables, pick random, if / else | just the micro:bit |
| 4 | Step Counter | counting with a variable · shake | micro:bit + battery pack |
| 5 | Coin Catcher | sprites, score and game over | just the micro:bit |
| 6 | Radio Hot Potato | radio: send and receive | two micro:bits |
| 7 | How Machines Learn | AI learns from examples (data) | micro:bit + CreateAI |
| 8 | AI Gesture Remote | using a machine learning model | micro:bit V2 + CreateAI |
| 9 | AI Fitness Coach | testing AI: accuracy and fairness | micro:bit V2 + CreateAI |
| 10 | Game Jam | put it all together | your choice |

Lessons 7-9 use micro:bit CreateAI (createai.microbit.org). Any micro:bit can collect data and train a model;
running the model in MakeCode needs a micro:bit V2.

### 7th grade: Python & Circuits (MakeCode Python): build a robot, one ability at a time

**The basics, in order** (everyone):

| # | Project | Python idea | Hardware |
|---|---|---|---|
| 1 | Name Badge | code runs in order · button events | just the micro:bit |
| 2 | Blink an LED | `while True` loops | LED + resistor |
| 3 | Traffic Light | functions with `def` | 3 LEDs |
| 4 | Reaction Game | variables, `if`/`else`, random | a push button |

**Then the robot build.** It works like one long lesson with four steps. The home page shows the steps under
"🤖 Build your robot", with the step the student is on marked "You are here", and one button for what to do now.
Each step is done on the page `/robot`:

1. **Choose your team.** A partner, a group of three, or on their own. There is no accept step: the teammate is
   sitting right there. A team builds one robot, so it shares one challenge and one set of lessons, and every robot
   lesson saves for the whole team (the basics stay each student's own). On the same step the team **names its
   robot and its team** (up to 24 characters each, shared by the whole team, changeable any time). Until a
   team has a name, the naming box also sits at the top of steps 2 to 4, so a team that has moved on still sees it;
   after that a line shows the names with **change**. Names show on the class display, so rude words are refused,
   and the teacher's page for a student has **Remove these names**.
2. **Pick your challenge.** The job the robot will do: Night guard, Environment robot, Rescue bot, Delivery bot,
   Robot pet, or their own. Each challenge opens as a brief: a story, a map of the course seen from above, what the
   robot does step by step, three "you pass when" checks, harder extras, and what to put on the floor. The
   Environment robot is picked together with one sensor from the kit (soil humidity, water level, steam, two kinds
   of temperature, Hall magnetic); the sensor decides which lesson the team needs. **The pick can change until the
   robot is assembled:** the home page and step 2 both have **Change challenge**, any other brief has **Switch to
   this challenge**, and lessons already turned in stay turned in. If the new challenge needs a part the team has
   not chosen, the page sends them back to step 3 to add it. It is not graded. The **Rescue bot** needs two things:
   a sensor (pulse or ultrasonic) **and** the radio, because it ends by radioing a second robot at the base.
3. **Learn your parts.** Every other lesson teaches one part of the robot. The student ticks the lessons they will
   do: Make it move, at least two more parts, and one part the challenge can't be done without. ⭐ marks the parts
   that fit the challenge. Under Make it move, a **Servo Motors or DC Motors?** box compares the two lessons side by
   side (how they connect, how they are coded, how long they take), so the choice is not a guess. After that the page shows **one** lesson in a big "Do this lesson now" box (one they have
   started, else the motors, else the next on the list) with the rest as a checklist under it. These are **bench
   lessons**: the parts are wired and tested on a test stand, and no lesson builds the robot.
4. **Assemble your robot.** Opens when every chosen lesson is turned in. One lesson, Final Assembly: build the body,
   put every part on it, tune the driving on the floor, and code the challenge.

Students always have one next thing to do: the home page and `/robot` show it in a yellow box, the Lessons page
groups lessons into "Your robot lessons", "Then: assemble your robot" and folded lists for the rest, and the screen
after a lesson is turned in has one button to the next lesson (`lessonNext_` in `32_robot.js`).

The team, the challenge and the chosen lessons show on the teacher's page for that student. A teacher who opens
`/robot` sees a preview with every step open; nothing is saved.

The challenges, their courses and the sensor list are `ROBOT["challenges"]` in `course/rules.py`. The courses are a
first design and have not been run with a class: see "The challenge courses" in `docs/ROBOT_HARDWARE.md`.

| Robot ability | Lesson (finish any one) | Python idea | Hardware |
|---|---|---|---|
| 🦿 Make it move *(every robot needs this)* | 10 Servo Motors **or** 13 DC Motors | functions for moves · functions with a speed input | 2 servos · 2 DC motors, both on the KS4033 driver board |
| 👀 Make it see | 8 Distance Detector | functions that return a value | ultrasonic sensor |
| 🌙 See in the dark | 7 Night Light | sensor readings, thresholds | light sensor + LED |
| ❤️ Sense people (medical robot) | 9 Heartbeat Monitor | signals, thresholds, counting | pulse sensor |
| 🌱 Sense the environment | 14 Plant Doctor | analog readings, calibration | soil moisture sensor |
| 🧰 Your own sensor | 15 Pick a Sensor | digital or analog? reading a new part | any sensor from the 45-in-1 kit |
| 🎵 Give it a voice | 5 Making Music | `for` loops · frequency | headphones or buzzer |
| ⚖️ Sense tilt | 6 Dodge the Drop | `while` loops · tilt · sprites | just the micro:bit |
| 📡 Remote control | 12 Radio Messenger | events: on radio received | two micro:bits |
| 🚧 Dodge obstacles *(needs Move and See)* | 11 Robot with Eyes | sense → decide → act | robot + ultrasonic sensor |

**16 Final Assembly** opens when the robot can **move** and has **two more abilities** of the student's choice: one
robot, one program that senses, decides and acts. Finishing it finishes the course (the Graduate badge).

* A project that is shipped and waiting for your review counts for opening the next thing, so nobody waits on you.
* Locks are a guide: a lesson you **assign** is always open, and so is one a student already started.
* The gradebook has a **🤖 Robot** column with each student's abilities.
* **📅 Due date calendar:** *Assign lessons* on a class page has a month calendar (`client/lib/duecal.js`, like the
  ones in Pixel Trail and Scratch Quest). Press a lesson, then a day, or drag it. A lesson that is already assigned
  is saved straight away (and changed in Google Classroom if it's there); one that isn't is a plan until you press
  **Assign**. **Spread the ticked lessons** lays them out from a first date, so many school days apart (5 = once a
  week), skipping weekends.
* **Start the robot build now:** a class page has a **🤖 Start the robot build now** switch. With it on, that class
  chooses abilities straight away, without lessons 1-4 (for a class that already covered the basics).
* **📅 Due dates on the class display:** a *Due dates* box in the side column shows what is coming up for the class,
  with the day and how long is left (*Today*, *Tomorrow*, *in 5 days*), and one row for what was due in the last
  week. It reads the dates you set for lesson assignments (the due date calendar) and for the robot build posted to
  Google Classroom. No dates, no box. When it is there, fewer *Recent wins* show so the column still fits the screen.
* **🔁 Robot lab and leaderboard take turns:** ⚙ Set up → *Show progress as* → **🔁 Robot lab, then leaderboard
  (takes turns)**. The display shows the robot lab for 20 seconds, then the team leaderboard for 20 seconds, and keeps
  swapping. A small "🔁 Next: ..." note says what is coming. A class with no robot build keeps the race track.
* **🏆 Team leaderboard on the class display:** ⚙ Set up → *Show progress as* → **🏆 Team leaderboard**. One row for
  each robot team: its place, the team and robot names, its challenge, the parts it has built, and its XP. The
  board is a **race to finish three robot parts** (the drive lesson and two more). A team's XP is what it has earned
  on its three parts, out of what all three are worth, and the bar shows how far along the track it is. The XP is
  the XP every lesson gives: 10 for the mission, 10 for each build step, 30 for the quiz, 50 for turning the
  project in and 50 when you approve it. Bonus XP (a perfect quiz, extensions, badges) is left out, so three
  finished parts are exactly 100%. The team furthest along is first, and teams level with each other share a place.
  Final Assembly is not in the race: an assembled robot gets a 🚀. A team appears once one of its members has saved
  anything since this version was installed, and its chosen lessons count once a member next saves. The scoring is
  `teamBoard_` in `45_teacher.js`.
  **Every team is on the screen at once, in a row of the same size:** as the class grows the rows get smaller, then
  the list goes to two columns and to three (it reads down each column), so the teams at the bottom are seen as much
  as the ones at the top. Nothing is cut off or scrolled away (`fitTeams` in `lib/screen.js`).
* **Robot lab on the class display:** ⚙ Set up → *Show progress as* → **🤖 Robot lab** (the default once the robot
  build is open). One big robot is built part by part: a part turns from a grey outline to colour when a student
  earns that ability, and each student's character stands at the part they are working on.
* **📊 Unit check (before and after):** each class page has a **📊 Unit check** button. It is one set of 23
  multiple-choice questions for the robot unit (`course/diagnostic.yaml`), each tied to a Massachusetts DLCS standard
  and to the lessons that teach it. **An open check is required:** a student who has not done it gets the check in
  place of every page, with no menu, and the server refuses lesson work until they hand it in. A student who is
  already on a page is stopped by a box that can't be closed, at their next save or within about a minute. Handing
  it in takes them back to the page they were on. **Before the unit** starts out open for every 7th grade class, so
  there is nothing to switch on; close it on the Unit check page to let absent students carry on. Later open
  **After the unit** and the class answers the same questions again. The teacher and Student view are never held.
  Each student gets one try, "I don't know yet" is a choice on
  every question, the choices are in a different order for each student, and nothing is graded. Students see no
  score after the first check; after the second they see how many more they got right, by area. The report shows
  growth by student (with a table to paste into a spreadsheet), by standard and by question, the most common wrong
  answer for each question, what the numbers suggest for teaching, and which standards the unit teaches thinly or
  not at all. **🖨️ The questions on paper** prints a student sheet and an answer key with the standards.
* **🛠️ Design your robot's body:** step 3 on the home page and the Lessons page have a big orange button to `/robot-body`
  (each class page links to it too). It is a design mission with no code, in five steps: look at the starter robot
  (a button opens it in **VEX IQ CAD Studio**), choose your mounts (a card for each 3D-printed mount: what it holds,
  its size in VEX holes, how the part clicks in), make it yours, check your design, then save it, show the teacher
  and build. Each step has a box to tick. The ticks stay in the student's browser: nothing is handed in or graded. It is `ROBOT_BODY` in `course/rules.py`; the mounts are in `hardware/vexiq/`.
  The CAD Studio link is `CAD_STUDIO_URL` in the same file. The starter model has to be added to CAD Studio once:
  see `hardware/vexiq/cad-studio/INSTALL.md`.
* **🧭 Build help** (`/robot-help`): one place to go when a team is stuck building. The robot card (steps 3 and 4), the
  challenge's own page, the Lessons page and a button inside Final Assembly (it opens in a new tab) all link to it;
  teachers can open it too. It is written for 7th graders and **shows one small thing at a time**: it opens on a menu
  of big buttons, and each button leads to short screens.
  * **🎯 My challenge.** The team's own challenge and the motors in their plan (a menu and two buttons switch to any
    other), then **six steps, one on the screen at a time**, with Back and Next: Build, Wire, Code, Test, Fix, Finish.
    The Code step is four short actions and the **starter code** with a Copy button: a whole program made of the move
    functions from the team's motor lesson, the helpers the challenge uses (`drive`, `quarter_left`, `distance`,
    `approach`) and the challenge's own section. The Rescue bot also gets the base robot's program. Test and Finish
    are lists to tick off (the ticks stay in the browser; nothing is handed in). Fix has the numbers a team can
    change, and each problem is folded until it is tapped. The page remembers which step a team was on.
  * **📦 Find a part.** A menu of five photos of the room's VEX shelves; tap one to see that shelf alone with where it
    is and three to five short lines: Station 6, the pins (which pin joins how many pieces), the pin removers (how to
    use one, and to put it back), beams and plates, and the tiny parts drawers.
  * **✅ Lab rules.** Six short cards.
  * **🎬 Videos.** One group at a time (start here, make it strong, take it apart, a whole robot). A YouTube card plays
    on the page (nothing loads from YouTube until a student presses Play) and every card opens in a new tab; the VEX
    Library and VEX STEM Labs cards are pages on VEX's own sites. **The links were found by a web search and have not
    been watched for this course: watch each one before class, and check that the school network lets students open
    YouTube.**
* **🃏 Code cards** (`/code-cards`): every lesson a team turns in gives it **one card of code**, so by Final Assembly
  it has a stack of code it already wrote once. A card is small on purpose: what kind it is (PLAN, TOOL, SENSE, DECIDE
  or ACT, the same words Final Assembly uses for the main loop), a name, one sentence, the code with a Copy button and
  two or three tips for using it on the robot. Every team starts with one card, **The robot program** (the three
  sections the other cards go into).
  * **Earning.** A card comes when the lesson is turned in; the team does not wait for the teacher. A robot team shares
    its robot lessons, so one teammate turning a lesson in gives everyone the card. The lesson's mission page names the
    card it gives, and the "Sent to your teacher" box shows the card with a button to the stack.
  * **The page.** The team's cards as a grid, then "Cards you can earn next" (the basics and the lessons in the team's
    plan; each is a link to its lesson and shows no code), then the other lessons' cards, folded. Tap a card to turn it
    over; buttons under it flip to the next card.
  * **The code is the lesson's own.** The build refuses a card that uses a command its lesson never showed. The two
    motor cards are the same moves as the Build help starter programs. *Measure distance* and *Dodge obstacles* differ
    between a servo robot and a DC motor robot (other pins, moves that take a speed), so they open on the team's own
    motors, with two buttons to switch.
  * The robot card, the robot build page, Build help (a tile, and a button on its Code step) and the Lessons page link
    to the stack with a count. Teachers see every card open. The cards are in `course/code_cards.py`. **None of the
    code has been run on a robot:** it is the lessons' code.

  All of it is `course/robot_help.py`: `SHELVES` (the photos are in `hardware/vexiq/pictures/lab/`; replace a file with
  a new `.webp` of the same name, or add an entry), `RULES`, `VIDEOS` (add, remove or reorder; a YouTube link is
  `https://www.youtube.com/watch?v=...`), `BASES` and `HELPERS` (the shared code) and `GUIDES` (one for each challenge
  in `ROBOT`). **Keep it short when you add to it:** sentences a 7th grader reads at a glance, at most four or five
  things in a list. The build fails if a challenge has no guide, if a list or a chunk of text is too long, if a
  program does not compile as Python or if a line of code is over 100 characters. The starter programs were run in a
  plain-Python stand-in of the micro:bit, not in MakeCode and not on a robot: try each one on a real robot before a
  class relies on it.
* The plan is `ROBOT` in `course/rules.py` (basics, abilities, what the final needs). The hardware facts the new
  lessons rely on, and which ones still need checking on a real board, are in `docs/ROBOT_HARDWARE.md`.

**The robot lessons use the motor driver board, not a breadboard.** In Servo Motors, DC Motors, Robot with Eyes
and Final Assembly the micro:bit sits in the Keyestudio KS4033 board. Servos plug straight onto its pins (left servo
P2, right servo P8), DC motors and the battery pack go in its screw terminals (motors on P13 + P12 and P15 + P16),
and the ultrasonic sensor reaches its 3 V pins with four jumper wires (Trig P15, Echo P14). Each wiring step draws
the board. The layout of the board's pins was read from Keyestudio's drawing and has not been checked on a real
board: see `docs/ROBOT_HARDWARE.md`.

**The motor lessons build a simple starter robot; teams design their own body in Final Assembly.** Servo Motors, DC
Motors and Robot with Eyes are done on a **starter robot**, the way the teacher builds it: a VEX IQ 4x12 plate with a
printed motor mount pinned on each end (the two photos in the step are in `hardware/vexiq/pictures/lab/`), plus the
printed board mount and battery mount, so it carries its own board and batteries. Where those two mounts go is shown
by the teacher's video (`course/videos.py`, HOW_TO "starter-robot") and example robot, not
by the lesson. No book and no tape; pins come out with a pin remover. A partner lifts the robot for tests while the
USB cable is in. The team keeps it connected in the Team Garage.

**Servo code uses MakeCode's servo extension.** Students add the **servo** extension and write `left.run(speed)` and
`left.stop()` (speed is -100 to 100; no stop numbers to find). The right servo is on pin 8, which the extension has
no ready-made name for, so one line makes it: `right = servos.PinServo(MicrobitPin(DigitalPin.P8))`. Every servo
program in the lessons was compiled with MakeCode's compiler; none was run on a real robot.

**Less to read on a step.** A build step shows the one thing to do (the 👉 line). The idea behind it is folded under
**📖 Tell me more**, and **💡 What it does** is folded under the code. Safety boxes, wiring lists and tips stay open. Final Assembly then has a part "Build the body":
students make the design choices themselves (which end is the front, where the wheels go, what the third point is,
where the board and battery sit), pin the printed mounts (`hardware/vexiq/`) to VEX IQ, give every part a place, and
tune straight lines and turns on the floor. The chassis with **geared** motors, and lifting it to test, have not
been tried with a class yet; the teacher notes in those lessons say so.

**Parts stations and "Get these first".** Every lesson's mission page says what to fetch before anything else:
**🧺 Get these first**, straight under the goal, as a list to tick off. In 7th grade the parts are grouped by the
station they come from ("Station 2 · Wires": 1 micro:bit Kits … 7 Test Zone and Props, G Team Garage, the same
numbers as the room's signs), with the things at the student's seat last. The ticks stay in the browser and lock
nothing, and the same list sits folded beside every step. The stations are `STATIONS` in `course/rules.py`; see
"Parts stations" in `docs/LESSONS.md`.

Plant Doctor and Pick a Sensor read their sensor on P1. Final Assembly has students draw a pin map and move a part
when two would share a pin.

## Robot Rush and the shop

**Robot Rush** is a 45-second race with the student's own robot, with a class leaderboard (today and all time).
The arcade is **closed unless the teacher opens it** for a class, from the class display (🎮 Open arcade, until the bell)
or the class page. Finishing a lesson earns 5 minutes of play time; each race uses its length from that time, and only
while the arcade is open for the student's own class. The teacher can also give everyone 5 minutes.
Students spend **XP to spend** in the shop on power-ups (Turbo, Shield, Bolt magnet, Rocket dash, Overtime) and robot
looks on **My robot**: costumes (a purple-and-gold #23 hoops jersey, football, soccer and hockey players, Bat hero,
Cat Lady, astronaut, ninja, pirate, dino suit, tuxedo, chef, unicorn), pets that sit beside the robot (three dogs,
three cats and three horses), face extras (beards, goatee, handlebar mustache,
sideburns, monocle, glasses, eye patch, eye black, freckles, clown nose), hats (top hat, cowboy, fedora, beanie, party
hat, Viking helmet, sweatband) and more. A costume, a face extra and a hat can all be worn together. Levels count all XP ever earned, so spending never lowers a level. Prices, power-ups and play time are in
`course/rules.py` (`AVATAR_OPTIONS`, `POWERUPS`, `ARCADE`).

## Accessibility, translation, problem reports, student view

- **Aa display settings** (top bar, every page): font (Standard, **Lexend**, Atkinson Hyperlegible, plain), text size,
  line spacing, high contrast, less motion, and **language: English / Português (Brasil)**. Saved per student on their
  Chromebook. Portuguese uses Google's translator inside Apps Script (`server/70_translate.js`, `client/lib/translate.js`):
  each sentence is translated once and kept (cache + Drive), code, numbers and names are never translated, and
  read-aloud switches to a Brazilian Portuguese voice.
- **🐞 Report a problem** (footer, and Aa): students describe the problem; the page adds where they were, the browser
  and recent errors. Page errors are reported on their own (3 per visit at most). Teacher: **Reports** page with
  "Copy for Claude" (no names).
- **👀 Student view** (class page): see Maker Lab exactly as a student in that class does. Nothing is saved.

## For developers

```
course/lessons/*.yaml   the lessons (format: docs/LESSONS.md)
course/rules.py         course plan, XP, levels, badges, avatar parts, skill tree
course/robot_help.py    the Build help page: shelf photos, lab rules, videos, walkthroughs and starter code
course/code_cards.py    the code cards: one small card of code for each 7th grade lesson
course/vocab.py         the word cards and clickable words: each word's meaning, and each lesson's 4 to 8 words
course/videos.py        starter YouTube videos for lessons (off until you tick them on the Videos page)
apps_script/server/     the Apps Script server (joined into Code.gs)
apps_script/client/     the browser code and CSS (packed into Assets.gs)
tools/build.py          checks the lessons and builds dist/apps-script/
tests/                  lesson checks, and the whole app against fake Google services (Node)
legacy/flask-site/      the earlier Flask version and its 29 MicroPython lessons (not maintained)
```

**File sizes.** Each `.gs` file has to be pasted into the Apps Script editor whole. With the Build help photos in it,
`Data.gs` reached 1.1 MB and arrived cut short (the editor reported `SyntaxError: Invalid or unexpected token` on
line 2; a copy cut at 1 MB gives the same error here). So the pictures for the robot pages are kept in `Assets.gs`
(`PICTURES`), the data holds `pic:<name>` in their place, and the server puts them back for the pages that show them
(`pictured_` in `32_robot.js`). `Data.gs` is written with one entry on each line, and the build stops if any file is
over 800 KB. Where exactly the long file was cut (the download, the clipboard or the editor) was not found out.

After changing lessons or code: `python tools/build.py`, then commit `dist/`. `pytest` fails if `dist/` is out of date.
To click through locally with fake Google: `node tests/apps_script_app/serve.js dist/apps-script 5055`, then open
http://localhost:5055/exec (you're the teacher; add `?as=sam@students.school.org` to be a student).
