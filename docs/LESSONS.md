# Writing a lesson

One YAML file per lesson in `course/lessons/`, named like `06-dodge-the-drop.yaml`. The lesson's number, icon, color,
Python idea and hardware come from its row in `course/rules.py` (`COURSE`). `python tools/build.py` checks every lesson
and refuses to build if something is missing. `course/lessons/06-dodge-the-drop.yaml` is the model to copy.

Text fields are Markdown: `**bold**`, `` `code` ``, lists.

```yaml
id: dodge-the-drop              # must match a row in rules.COURSE
title: Dodge the Drop
tagline: Tilt to dodge the falling raindrops
minutes: 90

mission:
  big_question: How do games keep running until something happens?   # ≤ 15 words: the enduring understanding, shown as the class display's question of the day
  goal: What they'll build, in 2-3 sentences (≤ 50 words)
  picture: {type: leds, frames: [...]}       # optional: any visual (leds, part, circuit, compare...)
  you_need: [A partner, "A micro:bit and USB cable {1}"]   # {1}: the parts station it comes from (see below)
  learn: ["**while loops** repeat as long as something is True"]
  talk: A question to talk over with their partner (they write what they decided)

build:                          # 3-18 steps, one per screen
  - part: "Part 1: Warm-ups"    # optional group label (shown above the title, and as a divider in the step dots)
    title: A loop that counts
    say: |                      # the instruction: 2-3 short paragraphs, the idea first, the thing to do last (see below)
      A **while loop** repeats some lines **as long as** its condition is True. Before every trip
      through the loop, it checks the condition again. When the condition turns False, the loop stops.

      Type this code, watching the indentation. Answer the question below before you run it, then run it.
    wiring: [{text: "Clip **3V** to the VCC row"}]   # optional: wiring steps (marks the lesson as a circuit lesson)
    wires: {take: clip-pin, breakout: pin-pin}       # with wiring: a "Which wire?" box (see "Which wire?")
    breadboard:                                      # optional: a wiring picture under the wiring steps (see "Wiring pictures")
      add: [...]
    code: |
      count = 0
      while count < 5:
          basic.show_number(count)
          count += 1
    new: "2-4"                  # optional: lines to highlight as new (like the yellow lines in the slides)
    code_is: add                # optional: what the code box is for (see "What the code box is for")
    what: Extra detail about the code, line by line (never the step's main idea: put that in say)
    tip: A "watch out" note
    stuck: [Things to check when it doesn't work]
    test: [It shows 0, 1, 2, 3, 4]               # 1-4 checkboxes: the step counts when all are ticked
    fields: [Tilt left, Flat, Tilt right]        # optional small blanks to fill in
    danger: [A safety rule, Another one]   # optional: 1-3 short rules in a big red box at the top of the step
    video: driver-board         # optional: the teacher's how-to video(s) for this step (course/videos.py HOW_TO), one name or a list
    ask: One short question (≤ 18 words, one "?"); they must answer it to go on
    starter: "It blinks because ..."            # with every ask: how to begin the answer (≤ 8 words, ends with ...)

quiz:                           # 3-6 questions; pass at 75%
  - question: Which way does `player.change(LedSpriteProperty.X, -1)` move?
    choices: [Left, Right, Up, Down]
    answer: 0                   # 0-based
    why: Shown after they answer

ship:
  extensions:                   # they must add at least one
    - title: Press A to start
      level: Easier             # Easier, Medium or Challenge
      goal: ...
      where: Where the code goes
      code: |
        ...
      new: "1-3"
      hints: [...]
  reflect: [1-3 questions they answer before shipping]

teacher_notes: |
  Shown only to the teacher, with the quiz answers.
standards:
  - code: 6-8.CT.b.1            # MA DLCS codes from course/standards.yaml
    how: What in the lesson meets it
rubric:                         # optional: the teacher's review rubric (default: It works / Uses <python> / Made it their own)
  - id: works
    label: It works
    levels: ["Doesn't run", "Runs, parts missing", "Does what the mission asks", "Works smoothly"]   # exactly 4, from 1 to 4
```


### Parts stations (`you_need`)

A classroom can keep its parts at numbered stations (`STATIONS` in `course/rules.py`, by course; the 7th grade room
has stations 1 to 7 and G, the Team Garage). End a `you_need` line with the station the part comes from and the
lesson shows that number in front of the part:

```yaml
you_need:
  - A partner
  - A micro:bit in its breakout board, on a breadboard {1}
  - 2 male-to-male jumper wires (a pin on both ends) {2}
  - The parts for your robot's other abilities (sensors, wires) {2, 4}
```

* The mission page shows the list as **🧺 Get these first**, straight under the goal: a list to tick off, with one
  group for each station ("Station 2 · Wires") and the untagged things last under "At your seat". The ticks stay in
  the student's browser and lock nothing. The same list sits folded beside every step ("What you need").
* One part per line where the parts come from different stations, so every number is clear.
* A line with no tag (a partner, a Chromebook, saved code) shows no number.
* The build stops if a tag names a station the course does not have, or if a lesson of a course that has stations
  tags nothing. A course with no entry in `STATIONS` (6th grade) uses plain lists.
* The room's signs and bin labels use the same numbers and names. Change a station's name in `STATIONS` and in
  the printed room setup pack together.

## What the code box is for (`code_is`)

Students used to see every code box with one **Copy** button, so they copied all of it and pasted it under the code
they already had. Now each box says what it is for, and its Copy buttons only copy what the student should add.

| `code_is` | Above the box | Copy buttons | Use it when the step says |
|---|---|---|---|
| `new` | "A new program. Type every line." | **Copy all** | "Type this code", "Delete your code and type this" |
| `add` | "Add only the yellow lines. The gray lines are already in your code." | One on each run of yellow lines. No Copy all | "Add the highlighted lines", "Change line 2 to match" |
| `replace` | "This replaces your whole program. The yellow lines are the new idea." | **Copy all** | "Replace your code with this" and `new` marks what is different |
| `check` | "Checkpoint. Compare this with your program, line by line." | None in the box. A small "copy the whole program" link under it | Checkpoint steps |

You only write `code_is` when the usual meaning is wrong:

* With `new`, the box is **`add`**. The lines that are not in `new` turn gray, so make sure the student really has
  them already. If the whole program is replaced, write `code_is: replace`.
* Without `new`, the box is **`new`**. For a checkpoint, write `code_is: check`.
* If `new` marks **every** line, the box says "Yellow lines to add to your program. The step tells you where they
  go." Say where in `say`. If it is really a whole new program, write `code_is: new`.

An extension's code (in `ship`) is always something to add: with some lines in `new` it works like `add`, and with
none (or all) it is "New code for your program", with **Where it goes** shown just above it. In 6th grade the same
sentences say "glowing blocks".

## Writing step instructions (so they explain themselves)

One-line fragments like "x is horizontal. y counts down." didn't say what a thing is or why the step is being done,
and students typed code they couldn't explain. So every step's `say` is written this way:

- **Whole sentences**, in **two or three short paragraphs** (a blank line between them).
- **Idea first**, in plain words: what this thing is and why we need it.
- **Action last**: the final paragraph is the one thing to do now. The page shows it in its own 👉 box, and folds
  the paragraphs before it under **📖 Tell me more**. So the action has to make sense without them. `what` is folded
  too, under **💡 What it does**: never put a must-do there. A step whose `what` is a reference the student needs
  (Final Assembly's stages) can say `what_open: true` to show it open.
- **At most 55 words** per step (aim for 40 to 50), and **no sentence over 18 words**.
- The other boxes are short too: `tip` at most 40 words, `what` at most 55, and each `test`, `stuck` and `wiring`
  line at most 22 (at most 4 `stuck` lines). The build checks all of these. The limits came down in December 2026,
  when the steps were still too much reading for the class: plain words, short sentences, one idea in each.
- **Questions are one short question each.** Students were getting lost in them (December 2026), so the build
  checks: `ask` at most 18 words with exactly one "?", and a `starter` with it (at most 8 words, ending in "...",
  shown as a *Start with:* button that begins the answer). `mission.talk` is one question of at most 22 words. A quiz
  `question` is at most 20 words, each choice at most 10 and `why` at most 25. Each `ship.reflect` line is at most 18
  words. Ask about one thing the student just saw or did; no "and why?" tacked on.
- **`danger` is for real safety rules only.** It is the one box that is meant to shout: big red letters above
  everything else in the step, 1 to 3 lines of at most 22 words. Today it carries the teacher's battery rules: on the two steps that
  connect the battery pack (Servo Motors, DC Motors), no batteries in until everything is connected, never let the red
  and black wires touch, and batteries out at the end; and on the last step of each robot lesson, batteries out before
  the kit goes away. Use it rarely, or students stop reading it.
- **One idea per step.** Don't pack a definition, the syntax and an exception into the same step.
- **Name a new idea in the instruction itself.** Anything left only in *What it does* (or a tip) goes unread.
- **The first time a tool or button appears** (the simulator, Download, Share, a drawer of blocks), say what it is and
  what it is for before asking the student to use it.
- **Don't go back to fragments** to save words. Split the step instead.

Steps have no `do:` list any more: the action is the last paragraph of `say`. `python tools/build.py` refuses a step
that breaks the paragraph, word and sentence limits. To rewrite many steps at once without disturbing the rest of a
file, use `python tools/set_steps.py <lesson.yaml> <changes.yaml>` (its docstring shows the format).
`course/lessons/06-dodge-the-drop.yaml` is the model.

MakeCode Python, not MicroPython: `basic.show_string`, `basic.pause`, `input.button_is_pressed(Button.A)`,
`pins.digital_write_pin(DigitalPin.P0, 1)`, `game.create_sprite`, `music.play_tone`.

## 6th grade: MakeCode Blocks

6th grade lessons live in `course/lessons/g6/` (plan: `COURSE_6` in `course/rules.py`). Students build with
**MakeCode Blocks** on the micro:bit, so steps use `blocks:` instead of `code:`. The site draws them as colored
MakeCode-style blocks. Write the block text the way it reads in the editor:

```yaml
    blocks: |
      on start:
        show icon [heart]
        set [score] to [0]
      on button [A] pressed:
        change [score] by [1]
        show number (score)
      forever:
        if (button [B] is pressed) then:
          {music} play tone [Middle C] for [1 beat]
        else:
          clear screen
        pause (ms) [100]
    new: "2-3"
```

- One block per line, **2 spaces** of indent per level. A line ending in `:` holds the indented lines below it
  (`on start:`, `forever:`, `on button [A] pressed:`, `repeat [4] times:`, `if (…) then:`, `else:`, `while (…):`).
- `[x]` is a value students type or pick from a dropdown (numbers, text, icons, notes). `(x)` is a round or
  pointy block that snaps into a slot (`(pick random [1] to [3])`, `(acceleration (mg) [x])`, `(score)`).
- The color comes from the first words (show/pause/clear → Basic, on button/on shake/acceleration → Input,
  repeat/while → Loops, if/else → Logic, set/change → Variables, play/tone → Music, plot/unplot → Led,
  radio → Radio, sprite/game over/score → Game, pick random → Math, ML → Machine learning). When it could be
  wrong, start the line with the drawer name in braces: `{game} change [player] [x] by [1]`.
  Drawers: basic, input, music, led, radio, loops, logic, variables, math, game, functions, ml, text.
- `new:` highlights lines, like the Python lessons.


## Wiring pictures (`breadboard:` on a build step)

Any step with `wiring:` can have a picture of the breadboard, drawn by `apps_script/client/lib/breadboard.js`.
Every picture is checked when the site is built (`course/circuits.py`): parts must sit in real holes, nothing may be
shorted, and each group in `check` must really be connected. A wrong picture stops the build.

```yaml
    breadboard:
      before:                      # optional: parts built in an earlier step (drawn dimmed)
        - {type: wire, color: black, from: mb.GND, to: T-1}
      add:                         # this step's parts (they glow when there is a `before`)
        - {type: wire, color: green, from: mb.P0, to: e5}
        - {type: resistor, id: r1, ohms: 220, a: c5, b: c9}
        - {type: led, id: led1, color: red, anode: a9, cathode: T-10}
      check: [[mb.P0, r1.a], [r1.b, led1.anode], [led1.cathode, mb.GND]]   # groups that must be connected
      caption: "A sentence under the picture."
      board: false                 # optional: no breadboard (clips or wires straight to the pins)
                                   #           or `driver`: the motor driver board (see below)
      mb_title: "micro:bit pins"   # optional: the label on the pin block
```

Addresses: holes `a1`..`j30` (the number is the row number printed on the breadboard; `a`-`e` in a row are joined, and
`f`-`j`), rails `T+1`, `T-1`, `B+1`, `B-1` (each rail is one long strip), micro:bit pins `mb.3V`, `mb.GND`, `mb.P0`,
`mb.P1`, `mb.P2`, `mb.P8`, `mb.P12`..`mb.P16`, `mb.P19`, `mb.P20`, and a part's legs as `id.leg`.

Parts on the board: `led` (anode, cathode, color), `resistor` (a, b, ohms), `button` (a, b), `ldr`, `diode`,
`capacitor`, `buzzer` (plus, minus), `potentiometer` (left, wiper, right), `transistor`, `hcsr04` (vcc, trig, echo,
gnd: the distance sensor). Parts beside the board: `servo` (sig, vcc, gnd), `dcmotor`, `battery` (plus, minus) and
`module` (give a `label` and a `terminals` list). Wire colors: red, black, blue, green, yellow, orange, white, purple,
brown, gray.

### The motor driver board (`board: driver`)

The robot lessons put the micro:bit in the Keyestudio KS4033 motor driver board, so their pictures show that board
instead of a breadboard (`apps_script/client/lib/driverboard.js`). Nothing is wired to the micro:bit and there are no
holes: every wire ends on the board or on a part.

```yaml
    breadboard:
      board: driver
      add:
        - {type: servo, id: left, label: "Left servo"}
        - {type: battery, id: batt, label: "Battery pack"}
        - {type: wire, color: brown, from: left.gnd, to: kb.G2}       # the three wires of one plug: drawn as a plug
        - {type: wire, color: red, from: left.vcc, to: kb.V2}
        - {type: wire, color: orange, from: left.sig, to: kb.S2}
        - {type: wire, color: red, from: batt.plus, to: kb.VM}
        - {type: wire, color: black, from: batt.minus, to: kb.G}
      check: [[left.sig, mb.P2], [left.vcc, kb.5V], [left.gnd, batt.minus, mb.GND], [batt.plus, kb.VM]]
```

Places on the board: the screw terminals `kb.G`, `kb.VM`, `kb.A1`, `kb.A2`, `kb.B1`, `kb.B2`, and the three header
pins of a pin, `kb.S8` (signal: the micro:bit pin itself), `kb.V8` (power) and `kb.G8` (ground). Pins 2-10 are in the
5 V block and pins 11-16, 19 and 20 in the 3 V block; pins 0 and 1 have no header. In `check`, write `mb.P8` for the
pin `kb.S8` joins, `kb.5V` for the 5 V row, `mb.3V` for the 3 V row and `mb.GND` for ground. Parts are `servo`,
`dcmotor`, `battery` and `module`; a part sits beside the place most of its wires go. The build stops if a picture
joins 5 V or the battery to a micro:bit pin or to 3 V, or puts two wires on one pin. The layout comes from
Keyestudio's drawing (see `docs/ROBOT_HARDWARE.md`), so every such step tells students to go by the labels printed
on their own board.

### Printed mounts (`picture: {type: mounts}`)

`picture: {type: mounts, show: [servo-mount, board-mount]}` shows the photo of each printed robot mount with what it
holds, its size and how the part goes in. The ids and the words come from `ROBOT_BODY` in `course/rules.py`; the
build stops on an id that isn't there.

### Classroom photos (`picture: {type: photo}`)

`picture: {type: photo, show: [chassis-pins, chassis-servos]}` shows photos of something built in the classroom,
side by side, each with a short title and line of words. Add `mounts: [gear-mount]` to show printed mount cards under
them. The photos are `hardware/vexiq/pictures/lab/<id>.webp` (720 pixels wide, under 40 KB) and their words are in
`LESSON_PHOTOS` in `course/rules.py`. The three `makecode-` ones are screenshots of adding the servo extension
(640 pixels wide; Servo Motors and Final Assembly). `Assets.gs` is close to its 800 KB limit. To change a photo, replace the file and rebuild; the build stops on an id that
isn't there or a file that is too big.

### When steps move (`steps_moved:`)

A student's answers are saved by step number. If you add, remove or reorder build steps in a lesson that students
have already started, add a line to `steps_moved:` at the top of the lesson. Each line lists, for every step of the
build as it was, the number that step has now:

```yaml
steps_moved:
  - [5, 6, 7, 8, 9, 10, 11, 12, 13, 14]     # the old build had 10 steps; four new ones went in front
```

Write **0** for a step that was taken out. Its saved answers are not thrown away: they are set aside in the student's
file (`steps_removed`) and no longer count toward the lesson.

Saved answers then follow their steps the next time each student's work is opened. A student who had finished every
old step keeps a finished build (the new steps count as done). Add another line for each later change; never edit an
old line.

`fields_prompt: "Look at the picture. Write…"` on a step with a `picture` and `fields` puts the blanks in a box right under the picture, with that sentence as its heading (otherwise blanks go after the tests).

Picture type `tilt` draws a micro:bit leaning left, flat and right over a number line from -1023 to 1023 (for the accelerometer). Add `threshold: 300` and `zones: [left, middle, right]` to show the zones an `if` uses.

### Which wire?

Wires are named by what is on each end. Always use these six names (they live in `WIRES` in `course/rules.py`),
and say what the ends are the first time a lesson names a wire:

| Kind | Name | Ends |
|---|---|---|
| `clip-pin` | Male-to-alligator wire | a clip on one end, a pin on the other |
| `clip-socket` | Female-to-alligator wire | a clip on one end, a socket on the other |
| `clip-clip` | Alligator-to-alligator wire | a clip on both ends |
| `pin-pin` | Male-to-male jumper wire | a pin on both ends |
| `pin-socket` | Male-to-female jumper wire | a pin on one end, a socket on the other |
| `socket-socket` | Female-to-female jumper wire | a socket on both ends |

A step with `wiring:` adds `wires: {take: clip-pin, breakout: pin-pin}`. It draws a **Which wire?** box above the
wiring list: a picture of both ends of each wire, with `take` marked "Use this one" and the look-alikes marked "Not
this one". `take` can be a list. The build stops on a kind that isn't in `WIRES`. The Help page shows all six.

- **The class wires with alligator clips, so `take` is an alligator wire on every step that can use clips.** Such a
  step always shows all three alligator wires, in the same order (male-to-alligator, female-to-alligator,
  alligator-to-alligator), so students see what each one is every time they wire. A test checks this.
- `breakout:` is the jumper wire a student with a breakout board takes instead. It is shown, with the other two
  jumper wires, when they pick **Breakout board** under *My kit*.
- A step on the motor driver board has no clips: `wires: {take: socket-socket, also: [pin-socket, pin-pin]}`, where
  `also` lists the look-alikes.
- `wiring:` is worded for alligator clips. `wiring_breakout:` is the same list worded for the breakout board
  (optional; without it, both kits read `wiring`). Both follow the same limits.

### Two kits on every wiring picture

Students pick **My kit** above a wiring picture (remembered on their device). **Alligator clips** is picked until
they choose another. The "Which wire?" box and the wiring list change with the kit:

- **Alligator clips**: clips on the micro:bit's five big pins (0, 1, 2, 3V, GND). Offered when the step only uses
  those pins. Pictures with `board: false` always use clips. When nothing in the picture sits in the breadboard (a
  sensor box wired straight to the pins), the clips view leaves the breadboard out.
- **Breakout board**: the SparkFun micro:bit Breakout (BOB-13989) plugged into the breadboard. It is one row of 22 pins
  in holes `j1`-`j22`, in this order: GND, GND, 3V3, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 19, 20
  (taken from SparkFun's board files). A wire written `from: mb.P0` is drawn starting in another hole of P0's row.
  Because of this, a picture may not put parts or wires in holes `f`-`j` of rows 1-22; the build stops if one does.

A different breakout board? Change `BREAKOUT_ORDER` in `apps_script/client/lib/breadboard.js` and `BREAKOUT_ROWS` in
`course/circuits.py`.

**Circuit diagram** is the third "My kit" view. `apps_script/client/lib/schematic.js` draws it from the same
`breadboard:` parts list: two-leg parts (resistor, LED, button) in a line from their pin and back to GND, and parts with
named pins (sensor, servo, battery, module) as boxes wired to the micro:bit pins they join. Nothing extra to write.

## 📖 Word cards and clickable words (`course/vocab.py`)

The course's words live in one file, not in the lessons:

- `VOCAB` maps a word (small letters) to `icon`, `def` (one sentence, 20 words at most, in the lesson's own plain
  words), `also` (other forms to mark, like plurals) and, when the word is not plain small letters, `show` (`LED`).
- `LESSON_WORDS` gives each lesson its 4 to 8 **word cards**, shown at the side of the lesson page. A card turns over
  to show the meaning. Every word in the list must really appear in that lesson.
- On a lesson page the **first mention** of any word in `VOCAB` is underlined with dots. A tap opens a small card with
  the meaning and a 🔊 button. Words inside code, headings, buttons and pictures are never marked.
- A word with a second, everyday meaning goes in `ONLY_OWN` (marked only where it is a word card) or `NOT_IN`
  (`{word: [lesson ids]}` where it means something else, like "**Call** it row A").

## 🎬 Starter videos (`course/videos.py`)

`SUGGESTED` lists one to three YouTube videos for a lesson (`title`, `url`, `about`). They were picked from search
results by their titles, and nobody has watched them for this course. So a starter video is **off** until the teacher
ticks *Show to students* on **More ▾ → Videos**. The teacher's own link for a lesson always comes first. Videos show
at the top of the Mission under "Watch first", and nothing loads from YouTube until a student presses play.

`ROBOT_INTRO` in the same file is the teacher's own intro video (`title`, `url`, `about`). It shows at the top of the
"Build your robot" card on a 7th grader's home page, before the four steps, and is always on. Replace the `url` to
change it, or set `ROBOT_INTRO = None` to take it away.

The teacher's videos are in Google Drive, because the school blocks YouTube and Vimeo. A link is
`https://drive.google.com/file/d/<file id>/view` (leave off anything after a `?`), and the file must be shared with
everyone at the school who has the link. A Vimeo link (`https://vimeo.com/<number>`) or a YouTube link
(`https://www.youtube.com/watch?v=...`) still works. The build stops if a link is none of these. Under a playing
video the page shows "Video not playing? Open it in a new tab", which opens the same link.

`HOW_TO` holds the teacher's own how-to videos by name. A build step shows one with `video: <name>`, or several with
`video: [<name>, <name>]`, as play cards right above its wiring list:

| Name | Video | Where it shows |
|---|---|---|
| `driver-board` | Connecting the motor driver board and the battery | Servo Motors, DC Motors and Robot with Eyes wiring steps; Build help's "Wire it" step |
| `dc-motor` | Adding a DC motor | DC Motors wiring step; Build help's "Wire it" step for a DC robot |
| `starter-robot` | Building the starter robot | Servo Motors and DC Motors, "Build your starter robot" |
| `pulse-sensor` | Attaching the heartbeat sensor | Heartbeat Monitor, "Wire it to the micro:bit" |
| `distance-circuit` | Building the distance detector circuit | Distance Detector, both circuit steps |

## No-scroll lessons (`course/simple/`)

A lesson can have a second, **no-scroll version**: one small action on each screen, answers to tap, and almost no typing.
It was made because the 7th graders got lost scrolling and in open questions (December 2026). All 16 lessons of the
7th grade course have one, in `course/simple/<lesson id>.yaml`. Copy the one that is closest to what you need.

* **Turning it on.** A class page has **📱 No-scroll lessons** with a box for each one, and a button for all of them. It is
  off until the teacher turns it on, and it is on for that class only. A teacher can try it at any time: *Try it* on the class page or on the lesson.
* **Same lesson underneath.** `steps` has one list of screens for each build step of the lesson, in the same order.
  Finished steps, XP, the quiz, the review page and the gradebook are shared, so a class can switch in the middle.
* **A screen** is one of:

  | Key | What the student does |
  |---|---|
  | `title` | one thing to do, with `lines` and one of `picture`, `wire`, `code`, `makecode: true` or `open: /robot-help` |
  | `tap` | taps the right answer: `choices`, `answer: 0` (write the right one first, the build mixes them) and a hint for every wrong one |
  | `pick` | taps a choice with no wrong answer. It is saved in the step's blank number `field` |
  | `number`, `write` | types a reading, or a few words, into blank number `field` |
  | `sensor` | says which way round the ultrasonic sensor is; the later pictures follow it |

  If a step has any of the last three, every blank of that step needs a screen.
* **Short ways to write screens many lessons share:** `start: Project Name` (new project, then Python), `download: what to
  look for`, `sim: what to look for`, `unplug: true`, `check_wires: true`, and `match: ""` (the whole program).
* **Pictures and wiring.** `picture: lesson` is the step's own picture. `wire: 3` draws the first 3 parts of the step's
  wiring picture and the last one glows, `"4-6"` makes parts 4 to 6 glow, and `all` is the finished picture.
* **Code.** `code: lesson` is the lesson's code for that step, so a change in the lesson changes both versions. `only: "1-8"`
  leaves lines out, `swap: {"== 0": "== 1"}` changes words, and `code: ["9:1-15", "10"]` joins pieces of steps 9 and 10.
  `copy_all: true` makes the button copy the whole program (over 20 lines, only the button shows). `copy: false` is for
  code to find and delete.
* **`when: [[1, 0, Servo]]`** shows a screen only to students whose pick in step 1, blank 0, starts with "Servo". The
  last screen of a step can't have one.
* **`own_code: true`** (Final Assembly) is for a lesson where every team ends with a different program.
* **Keep it short.** At most 2 lines of 17 words, 9 lines of code beside them (`show` picks which), and 1 to 3 `stuck`
  lines. The build checks this, and that the code a student ends each step with is exactly the lesson's code.
* **✋ I'm stuck** shows the screen's `stuck` lines, then says to ask a partner, and only then calls the teacher.
* `addons` are 2 or 3 of the lesson's extensions, with no blanks to fill in. `reflect` is one sentence to finish.
* The first answer a student taps is saved with the step, so the teacher sees it on the student's page.
* `tests/browser/simple_all.js` opens every screen of every lesson at 1366 x 600 and 1280 x 600, fails if one doesn't fit,
  and then finishes each lesson as a student. `simple_lesson.js` tests the details, on Distance Detector.
* The screens are in their own Script file, `Screens.gs`. The code is `client/lib/simple.js`, `client/css/simple.css` and `course/simple_lessons.py`.
