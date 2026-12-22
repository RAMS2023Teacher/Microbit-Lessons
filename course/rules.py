"""Course plan, XP, levels, badges and avatar parts. Everything a teacher might want to tune lives here.

The build (tools/build.py) copies these into Data.gs for the Apps Script app.
"""

# ---------------------------------------------------------------- the courses
# Each class is set to one course (grade). Students see only their course's lessons, skill tree and badges;
# XP, levels, robots, the shop and Robot Rush are shared. Lesson files: course/lessons/ (7th) and course/lessons/g6/.
COURSES = {
    "g7": {"name": "7th grade: Python & Circuits", "short": "7th grade", "editor": "python", "idea_label": "Python idea",
           "dir": "lessons"},
    "g6": {"name": "6th grade: Games, Programming & AI", "short": "6th grade", "editor": "blocks", "idea_label": "Coding idea",
           "dir": "lessons/g6"},
}
DEFAULT_COURSE = "g7"

# ---------------------------------------------------------------- 7th grade: build a robot, one ability at a time
# Lessons 1-4 are the basics, in order. Then the robot build, in four steps: team, challenge, learn the parts, assemble
# (apps_script/server/32_robot.js). Every other lesson teaches one part on a test stand and gives the robot an ability
# (ROBOT below); the student chooses which ones to do. No lesson builds the robot: its body is built once, in the
# final assembly, which opens once the team's motors work and it has two more abilities.
# id, number, title, icon, banner color, Python idea, hardware, skill-tree position (column, row)
COURSE = [
    ("name-badge",          1, "Name Badge",          "📛", "blue",   "Code runs in order · button events",   "Just the micro:bit",               (2, 0)),
    ("blink-an-led",        2, "Blink an LED",        "💡", "gold",   "while True loops",                     "LED + resistor on a breadboard",   (2, 1)),
    ("traffic-light",       3, "Traffic Light",       "🚦", "green",  "Functions with def",                   "3 LEDs",                           (2, 2)),
    ("reaction-game",       4, "Reaction Game",       "⏱️", "red",    "Variables, if / else, random",         "A push button",                    (2, 3)),
    ("making-music",        5, "Making Music",        "🎵", "purple", "for loops · frequency",                "Headphones or a buzzer",           (0, 6)),
    ("dodge-the-drop",      6, "Dodge the Drop",      "🌧️", "blue",   "while loops · tilt · sprites",         "Just the micro:bit",               (1, 6)),
    ("night-light",         7, "Night Light",         "🌙", "teal",   "Sensor readings and thresholds",       "Light sensor + LED",               (4, 4)),
    ("distance-detector",   8, "Distance Detector",   "🦇", "orange", "Functions that return a value",        "Ultrasonic sensor",                (0, 4)),
    ("heartbeat-monitor",   9, "Heartbeat Monitor",   "❤️", "red",    "Signals, thresholds and counting",     "Pulse sensor",                     (1, 5)),
    ("servo-robot",        10, "Servo Motors",       "🤖", "green",  "Functions for moves",                  "2 servos + the motor driver board", (1, 4)),
    ("robot-eyes",         11, "Robot with Eyes",     "👀", "teal",   "Sense → decide → act",                 "Your motors + ultrasonic sensor",  (0, 5)),
    ("radio-messenger",    12, "Radio Messenger",     "📡", "pink",   "Events: on radio received",            "Two micro:bits",                   (3, 6)),
    ("dc-robot",           13, "DC Motors",           "🏎️", "orange", "Functions with a speed input",         "2 DC motors + the motor driver board", (3, 4)),
    ("environment-sensor", 14, "Plant Doctor",        "🌱", "green",  "Analog readings and calibration",      "Soil moisture sensor",             (3, 5)),
    ("pick-a-sensor",      15, "Pick a Sensor",       "🧰", "gold",   "Digital or analog? Reading a new part", "Your choice from the sensor kit",  (4, 5)),
    ("invent-it",          16, "Final Assembly",      "🚀", "purple", "Put it all together",                  "The robot body + every part you chose", (2, 7)),
]
# The lines drawn on the skill tree (and, for the basics, what must be finished first). After the basics, what opens
# a lesson is ROBOT below; these only say where its path starts.
REQUIRES = {
    "blink-an-led": ["name-badge"], "traffic-light": ["blink-an-led"], "reaction-game": ["traffic-light"],
    "making-music": ["reaction-game"], "dodge-the-drop": ["reaction-game"], "night-light": ["reaction-game"],
    "distance-detector": ["reaction-game"], "heartbeat-monitor": ["reaction-game"], "servo-robot": ["reaction-game"],
    "dc-robot": ["reaction-game"], "environment-sensor": ["reaction-game"], "pick-a-sensor": ["reaction-game"],
    "radio-messenger": ["reaction-game"], "robot-eyes": ["distance-detector"], "invent-it": ["reaction-game"],
}

# The robot the 7th grade course builds. An ability is earned by finishing any ONE of its lessons.
#   needs: abilities the robot must already have before this one opens (all of them)
#   final: the last lesson opens with every ability in "needs", plus "more" other abilities of the student's choice
ROBOT = {
    "course": "g7",
    "basics": ["name-badge", "blink-an-led", "traffic-light", "reaction-game"],
    "abilities": [
        {"id": "move", "icon": "🦿", "name": "Make it move", "blurb": "Wheels! Drive with servo motors or with DC motors. Every robot needs this one.",
         "lessons": ["servo-robot", "dc-robot"], "needs": [],
         # Two lessons build this part. "choose" tells a team how they differ, where it ticks one (step 3 of the robot
         # build). Every line is something the lesson itself teaches; nothing here says which motor is faster.
         "choose": {"title": "Servo Motors or DC Motors?",
                    "intro": "Both make your robot drive, and you need only one. They differ in how you connect them and how you code them.",
                    "options": [
                        {"lesson": "servo-robot", "icon": "🤖", "best": "The simpler start",
                         "points": ["One plug for each servo. It pushes straight onto the board's pins.",
                                    "One number sets the speed and the direction. You find the number that makes each wheel stop.",
                                    "You write moves like forward() and turn_left().", "About 90 minutes."]},
                        {"lesson": "dc-robot", "icon": "🏎️", "best": "More control over speed",
                         "points": ["Two wires for each motor. You screw them into the board's terminals.",
                                    "Your moves take a speed, like forward(600). One function can drive slow or fast.",
                                    "The two motors never match exactly. You tune them to drive straight.", "About 110 minutes."]}],
                    "note": "Your whole team uses the same motors. Not sure? Ask your teacher which motors your class has enough of."}},
        {"id": "see", "icon": "👀", "name": "Make it see", "blurb": "Measure how far away things are with ultrasound, like a bat.",
         "lessons": ["distance-detector"], "needs": []},
        {"id": "night", "icon": "🌙", "name": "See in the dark", "blurb": "Sense light, so your robot turns its lights on at night by itself.",
         "lessons": ["night-light"], "needs": []},
        {"id": "medic", "icon": "❤️", "name": "Sense people (medical robot)", "blurb": "Read a heartbeat, like the sensors in a hospital.",
         "lessons": ["heartbeat-monitor"], "needs": []},
        {"id": "environment", "icon": "🌱", "name": "Sense the environment", "blurb": "Test soil to find out if a plant needs water.",
         "lessons": ["environment-sensor"], "needs": []},
        {"id": "custom", "icon": "🧰", "name": "Your own sensor", "blurb": "Pick any sensor from the big kit and teach your robot to use it.",
         "lessons": ["pick-a-sensor"], "needs": []},
        {"id": "voice", "icon": "🎵", "name": "Give it a voice", "blurb": "Beeps, alarms and songs, so your robot can talk to you.",
         "lessons": ["making-music"], "needs": []},
        {"id": "balance", "icon": "⚖️", "name": "Sense tilt", "blurb": "Feel which way it's leaning, and build a tilt game on the way.",
         "lessons": ["dodge-the-drop"], "needs": []},
        {"id": "remote", "icon": "📡", "name": "Remote control", "blurb": "Send messages by radio from one micro:bit to another.",
         "lessons": ["radio-messenger"], "needs": []},
        {"id": "avoid", "icon": "🚧", "name": "Dodge obstacles", "blurb": "Put the eyes on the wheels: drive, spot a wall, turn away.",
         "lessons": ["robot-eyes"], "needs": ["move", "see"]},
    ],
    "final": {"lesson": "invent-it", "needs": ["move"], "more": 2},
    # The challenges a student (or team) picks from in step 2 of the robot build, before they choose their lessons.
    # The pick is the robot's job in Final Assembly, and it guides step 3: the lessons they choose must give the robot
    # at least one of the challenge's "core" abilities. Neither list = any abilities will do.
    #   core: the challenge can't be done without one of these     also: other abilities that fit it (marked with a star)
    # Every challenge has a brief, so a team knows what its robot has to do before it chooses lessons:
    #   story    why the robot is needed, in a sentence or two
    #   course   a floor map: {"caption", "items"}. Items, on a 320 x 200 grid seen from above:
    #              ["start", x, y]  ["zone", x, y, w, h, label]  ["wall", x, y, w, h, label]
    #              ["path", [[x, y], ...]] (the way the robot drives)  ["tape", [[x, y], ...]] (tape on the floor)
    #              ["thing", x, y, icon, label]  ["dim", x1, y1, x2, y2, label]  ["ring", x, y, radius] (a circle of tape)
    #   steps    what the robot does on the course, in order      pass_when  the three checks for "it works"
    #   level_up harder extras                                     setup      what to put on the floor
    #   must     (optional) abilities the challenge needs every one of, on top of one from "core"
    #   options  (optional) the team picks one, with the challenge: {"id", "icon", "name", "job", "station", "ability"}.
    #            "ability" is the one part that option can't be done without (it replaces "core" for that team).
    # The courses are a course decision, not tested with a class yet: sizes say "about" on purpose.
    # The courses are laid out with WALLS (December 2026): any straight wall pieces the room has, or boxes and books.
    # The maps give lengths in meters, not a count of pieces, because the length of one piece isn't recorded here.
    "challenges": [
        {"id": "night-guard", "icon": "🌙", "name": "Night guard",
         "task": "Patrol a room. Sound an alarm when something comes close or the lights go out.",
         "core": ["see", "night"], "also": ["voice", "avoid"],
         "story": "A museum closes for the night. Your robot guards the treasure until morning.",
         "course": {"caption": "The museum: a room of walls about 1.2 meters on each side, with a door and the treasure in the middle.",
                    "items": [["wall", 56, 26, 208, 7, ""], ["wall", 56, 26, 7, 150, ""], ["wall", 257, 26, 7, 150, ""], ["wall", 112, 169, 152, 7, ""],
                              ["tape", [[130, 80], [190, 80], [190, 122], [130, 122], [130, 80]]],
                              ["path", [[112, 152], [236, 152], [236, 54], [88, 54], [88, 130]]],
                              ["start", 88, 152], ["thing", 160, 86, "💎", "the treasure"],
                              ["thing", 224, 92, "🧍", "an intruder"], ["thing", 292, 84, "💡", "lights out"],
                              ["dim", 56, 191, 264, 191, "about 1.2 m"]]},
         "steps": ["Start in the start box, just inside the door.", "Drive one lap around the treasure, between it and the walls.",
                   "A person steps onto the route, or the lights go out. Your robot notices by itself.",
                   "It stops and sets off its alarm.", "It finishes the lap and stops near the start box."],
         "pass_when": ["It drives a whole lap and never touches a wall or crosses the tape.",
                       "It notices the intruder or the dark with a sensor. Nobody presses a button.",
                       "Its alarm can be seen or heard from across the room."],
         "level_up": ["Notice both: an intruder and the dark.", "Go back on patrol when the intruder leaves.", "Send the alarm by radio to a second micro:bit."],
         "setup": ["Walls for a square room about 1.2 m on each side. Leave a gap for a door",
                   "Masking tape for the start box and a square around the treasure", "Something small for the treasure",
                   "A person or a box for the intruder", "The room lights, or a box to cover the robot, for the dark"]},
        {"id": "plant-helper", "icon": "🌱", "name": "Environment robot",
         "task": "Drive to a test station. Measure something there with a sensor you choose, and report what you found.",
         "core": ["environment", "custom"], "also": ["voice", "remote", "see"],
         "story": "Scientists send robots to places that are hard to reach. Your robot drives to a test station, takes a reading and reports back.",
         "course": {"caption": "The canyon: a straight lane between two walls, about 1 meter long, to the test station.",
                    "items": [["wall", 72, 64, 146, 7, ""], ["wall", 72, 129, 146, 7, ""], ["wall", 300, 56, 7, 88, ""],
                              ["start", 44, 100], ["path", [[70, 100], [212, 100]]],
                              ["zone", 222, 62, 74, 76, "test station"], ["thing", 258, 100, "🧪", "the sample"],
                              ["thing", 142, 22, "📡", "report to base"], ["dim", 44, 160, 258, 160, "about 1 m"]]},
         "steps": ["Start in the start box.", "Drive down the canyon to the test station and stop inside it.",
                   "Take a reading. A teammate may put the sensor on the sample by hand.",
                   "Decide what the reading means, for example dry or wet.", "Report it with a picture, a sound or a radio message."],
         "pass_when": ["It drives down the canyon without pushing a wall, and stops inside the test station by itself.",
                       "It gives the right answer for two different samples, such as a dry pot and a wet pot.",
                       "Someone at the start box can tell what it found."],
         "level_up": ["Probe arm: a third servo lowers the sensor onto the sample, so nobody touches the robot. Ask your teacher which pin the servo uses.",
                      "Drive back to the start box before it reports.", "Test two stations on one trip."],
         "setup": ["Walls for a lane about 1 m long and about two robots wide, and one wall behind the test station",
                   "Masking tape for a start box and a test station", "Two samples for the team's sensor, one of each kind (see the sensor list)"],
         "options": [
             {"id": "soil", "icon": "🌱", "name": "Soil humidity sensor", "job": "Is the plant dry or wet?",
              "station": "Two pots of soil: one dry, one watered.", "ability": "environment"},
             {"id": "water", "icon": "💧", "name": "Water level sensor", "job": "Is the river flooding?",
              "station": "Two cups: one with a little water, one nearly full. Only the sensor touches the water.", "ability": "custom"},
             {"id": "steam", "icon": "☁️", "name": "Steam sensor", "job": "Is it raining at the station?",
              "station": "A dry sponge and a damp sponge. Test first what sets your sensor off.", "ability": "custom"},
             {"id": "heat", "icon": "🌡️", "name": "Linear temperature sensor (LM35)", "job": "Is the sample warm or cool?",
              "station": "A cup of warm tap water and a cup of cold water. The sensor touches the outside of the cup. Its number changes only a little, so wait.", "ability": "custom"},
             {"id": "thermistor", "icon": "🌡️", "name": "Analog temperature sensor", "job": "Is the sample warm or cool?",
              "station": "A cup of warm tap water and a cup of cold water. The sensor touches the outside of the cup. Test whether warmer makes its number go up or down.", "ability": "custom"},
             {"id": "magnet", "icon": "🧲", "name": "Hall magnetic sensor", "job": "Is there metal ore hidden here?",
              "station": "Two paper cards: one with a magnet hidden under it, one with nothing. The sensor must pass within about 3 cm.", "ability": "custom"},
         ]},
        {"id": "rescue-bot", "icon": "🚑", "name": "Rescue bot",
         "task": "Drive to a person who needs help. Check on them, then radio a second robot at the base.",
         "core": ["medic", "see"], "must": ["remote"], "also": ["voice"],
         "story": "Someone is hurt and the path is blocked for people. Your robot goes in first, then calls the base robot by radio.",
         "course": {"caption": "The rescue: two walls of rubble block the way. Zigzag around them to the patient, about 1.5 meters away.",
                    "items": [["wall", 110, 14, 8, 112, ""], ["wall", 190, 76, 8, 110, ""],
                              ["start", 44, 164], ["path", [[70, 164], [154, 164], [154, 46], [258, 46], [258, 82]]],
                              ["zone", 216, 98, 84, 74, "patient zone"], ["thing", 258, 128, "🧸", "the patient"],
                              ["thing", 44, 92, "🤖", "base robot"], ["thing", 44, 36, "📡", "radio signal"],
                              ["dim", 44, 193, 258, 193, "about 1.5 m"]]},
         "steps": ["Start at the base, next to the base robot.", "Drive around both walls of rubble. Do not touch them.",
                   "Stop inside the patient zone, without bumping the patient.",
                   "Check the patient. A teammate plays the patient for the pulse sensor.",
                   "Send a radio signal back to the base robot. It shows or sounds that help is needed."],
         "pass_when": ["It reaches the patient zone and never touches the rubble or the patient.",
                       "It uses a sensor at the patient: it stops by itself, or it reads a pulse.",
                       "The base robot gets the radio signal and reacts. Nobody touches it."],
         "level_up": ["Do both: stop by itself and read a pulse.", "Send a different signal for each thing it finds, such as pulse found or no pulse.",
                      "The base robot drives out to help when the signal arrives.", "Drive back to the base after the check."],
         "setup": ["Two walls for the rubble, each about 60 cm long, set so the robot has to zigzag",
                   "Masking tape for a start box and a patient zone, about 1.5 m apart", "A stuffed animal or a teammate for the patient",
                   "A second micro:bit for the base robot: another team's robot, or a spare micro:bit with a battery pack. Both use the same radio group."]},
        {"id": "delivery-bot", "icon": "📦", "name": "Delivery bot",
         "task": "Carry something across the room. Stop before you hit anything, and say when it arrives.",
         "core": ["see"], "also": ["avoid", "voice", "balance"],
         "story": "A package has to get from the warehouse to a house. Your robot carries it there and drops nothing on the way.",
         "course": {"caption": "The delivery route: a street between walls with one corner, and a house with a wall behind it. Each street is about 1 meter long.",
                    "items": [["wall", 20, 184, 257, 7, ""], ["wall", 270, 18, 7, 173, ""], ["wall", 20, 130, 192, 7, ""], ["wall", 205, 18, 7, 119, ""],
                              ["wall", 205, 18, 72, 7, ""],
                              ["start", 46, 160], ["path", [[72, 160], [241, 160], [241, 78]]],
                              ["zone", 216, 44, 50, 40, "the house"],
                              ["thing", 60, 84, "📦", "the package"], ["thing", 300, 84, "🧱", "walls"]]},
         "steps": ["Put the package on the robot in the start box.", "Drive down the first street.", "Turn the corner toward the house.",
                   "Stop inside the house, before the wall.", "Tell everyone the package has arrived."],
         "pass_when": ["The package stays on the robot the whole way.", "It stops inside the house by itself and does not touch the wall behind it.",
                       "It shows or plays an arrival signal."],
         "level_up": ["Go around a surprise box on the route.", "Sound an alarm if the robot tips and the package may fall.", "Drive back to the warehouse."],
         "setup": ["Walls for two streets about 1 m long that meet at a corner. Make the streets about two robots wide",
                   "One wall behind the house", "Masking tape for a start box and a house box",
                   "A small package, such as an eraser"]},
        {"id": "robot-pet", "icon": "🐾", "name": "Robot pet",
         "task": "Act like a pet. React when someone tilts it, comes close or calls it.",
         "core": ["balance", "see", "remote"], "also": ["voice", "night"],
         "story": "Your robot is entered in the class pet show. It has one minute to show its tricks.",
         "course": {"caption": "The pet show: a pen of four walls about 1 meter across. The pet stays inside it.",
                    "items": [["wall", 84, 22, 152, 7, ""], ["wall", 84, 167, 152, 7, ""], ["wall", 84, 22, 7, 152, ""], ["wall", 229, 22, 7, 152, ""],
                              ["start", 160, 98],
                              ["thing", 40, 44, "✋", "come close"], ["thing", 280, 44, "🙃", "tilt it"],
                              ["thing", 40, 140, "📡", "call it"], ["thing", 280, 140, "🌙", "make it dark"],
                              ["dim", 84, 190, 236, 190, "about 1 m"]]},
         "steps": ["Start in the middle of the pen.", "Trick 1: someone does something to the pet, and it reacts.",
                   "Trick 2: a different sensor, a different reaction.", "Trick 3: one more.", "Take a bow: a face, a sound or a spin."],
         "pass_when": ["It does three different tricks, and each one starts from a sensor.", "It stays inside the pen and never pushes a wall.",
                       "The audience can tell its mood from a face or a sound."],
         "level_up": ["Add a fourth trick.", "One trick that needs two sensors together.", "Give the pet a name tag that scrolls at the start."],
         "setup": ["Walls for a square pen about 1 m across", "Masking tape for a start box in the middle", "Whatever sets off the pet's sensors: a hand, a second micro:bit, a box for the dark"]},
        {"id": "own", "icon": "💡", "name": "Your own challenge",
         "task": "Invent a job that your robot's abilities can do. Tell your teacher your idea first.",
         "core": [], "also": [],
         "story": "You are the engineer and the customer. Design the job and the course your robot has to pass.",
         "course": {"caption": "Your own course needs a start, somewhere to go and something to sense. Draw it with walls and tape.",
                    "items": [["start", 44, 100], ["path", [[70, 100], [150, 100]]], ["thing", 172, 100, "❓", "something to sense"],
                              ["path", [[194, 100], [236, 100]]], ["zone", 240, 66, 60, 68, "the goal"], ["wall", 304, 60, 7, 80, ""]]},
         "steps": ["Write your robot's job in one sentence.", "Draw your course: a start, somewhere to go and something to sense.",
                   "Write three checks that start with \"It...\". They say when the job is done.", "Show your teacher before you choose your lessons."],
         "pass_when": ["Your teacher agreed to your job and your three checks.", "Your robot passes your own three checks.",
                       "It uses at least one sensor to decide what to do."],
         "level_up": ["Trade courses with another team and try theirs."],
         "setup": ["Walls and masking tape, and whatever your course needs"]},
    ],
}

# The robot's body: a VEX IQ robot with 3D-printed mounts that hold the micro:bit parts (hardware/vexiq/). The page
# /robot-body shows a starter model and every mount. Its button opens that model in the teacher's VEX IQ CAD Studio, a
# separate Apps Script project (RAMS2023Teacher/cpp-platform, vex-cad-studio/). "" hides the button.
CAD_STUDIO_URL = "https://script.google.com/a/macros/holliston.k12.ma.us/s/AKfycbwBgf4p4ZOCFAMai8HSgooMJF6lEl5Q1HkMNtp7_zfF8ZxqQruKpXK23X_z-u8CeOeo/exec"
#   id: the picture hardware/vexiq/pictures/web/<id>.webp     size: the plate, in VEX IQ holes
# 📷 Photos a lesson step can show: `picture: {type: photo, show: [chassis-pins, chassis-servos]}` (docs/LESSONS.md).
# The files are hardware/vexiq/pictures/lab/<id>.webp. Keep each under about 30 KB: they are packed into Assets.gs,
# which has to stay small enough to paste into the Apps Script editor. The two chassis ones are photos of the first two stages of the
# starter robot (the plate with a motor mount on each end) as it is built at RAMS (December 2026): a VEX IQ 4x12 plate, four 2x1 pins and two printed servo mounts.
LESSON_PHOTOS = {
    "chassis-pins": {"title": "1. Four pins in the plate", "text": "One near each corner.",
                     "alt": "A dark gray VEX plate, 4 holes wide and 12 long, with four blue pins standing in it, one near each corner."},
    "chassis-servos": {"title": "2. A mount on each end", "text": "This one holds servos. The wheels point out.",
                       "alt": "The plate with a green printed mount pinned on each end. A small blue servo sits in each mount, with a black wheel on the outside."},
    # Screenshots of the MakeCode editor in Python (December 2026), with an orange ring around what to click.
    "makecode-extensions": {"title": "1. Click Extensions", "text": "It is under Math in the list.",
                            "alt": "The list of drawers in MakeCode, from Music down to Math. An orange ring marks Extensions, under Math."},
    "makecode-servo-search": {"title": "2. Search servo, then click it", "text": "Pick the red card named servo.",
                              "alt": "The Extensions page in MakeCode with servo typed in the search box. An orange ring marks the first result, a red card named servo."},
    "makecode-servo-added": {"title": "3. Look for Servos", "text": "A new Servos drawer means it worked.",
                             "alt": "The list of drawers in MakeCode again. An orange ring marks the new Servos drawer, between Radio and Loops."},
}

ROBOT_BODY = {
    "course": "g7",
    "cad_url": CAD_STUDIO_URL, "cad_example": "microbit-robot", "picture": "starter-robot",
    "mounts": [
        {"id": "gear-mount", "name": "Geared motor mount", "holds": "A yellow geared motor", "size": "3 × 3",
         "how": "Push the motor straight down. Four fingers click over it. The wheel shaft sticks out past the edge."},
        {"id": "servo-mount", "name": "Servo mount", "holds": "A micro servo", "size": "3 × 4",
         "how": "The servo lies on its side. Its two ears drop into the grooves and a hook clicks over the end."},
        {"id": "board-mount", "name": "Motor driver board mount", "holds": "The motor driver board. The micro:bit plugs into its end and lies flat", "size": "7 × 6",
         "how": "The board's cut corner goes in the stepped corner. Stretch a rubber band over each end, from post to post."},
        {"id": "breadboard-mount", "name": "Breadboard mount", "holds": "A breadboard, with the breakout board and micro:bit", "size": "8 × 6",
         "how": "The breadboard sits between four corner fences. A rubber band over the posts keeps it in."},
        {"id": "battery-mount", "name": "Battery pack mount", "holds": "The 4×AA battery pack", "size": "6 × 5",
         "how": "Push the pack down between the corners until both hooks click."},
        {"id": "eyes-mount", "name": "Ultrasonic sensor mount", "holds": "The ultrasonic sensor (the robot's eyes)", "size": "1 × 4",
         "how": "Push the two round eyes through the holes from behind. The sensor's four pins point up."},
        {"id": "microbit-mount", "name": "micro:bit mount", "holds": "A micro:bit on its own", "size": "5 × 4",
         "how": "Tuck the gold edge under the two front lips. Push the top edge down until the hook clicks."},
        {"id": "dc-mount", "name": "Small motor mount", "holds": "A small motor with no gearbox", "size": "5 × 2",
         "how": "Push the motor down between the two curved arms. This motor is good for a fan or a spinner."},
    ],
}

# ---------------------------------------------------------------- 6th grade: 10 projects in MakeCode Blocks
COURSE_6 = [
    ("hello-microbit",      1, "Hello, micro:bit!",    "👋", "blue",   "Events: on start, on button pressed",  "Just the micro:bit",          (1, 0)),
    ("animate-it",          2, "Animate It",           "🎞️", "purple", "forever loops and pause",              "Just the micro:bit",          (1, 1)),
    ("rock-paper-scissors", 3, "Rock, Paper, Scissors", "✂️", "orange", "Variables, pick random, if / else",    "Just the micro:bit",          (1, 2)),
    ("step-counter",        4, "Step Counter",         "👟", "green",  "Counting with a variable · shake",     "micro:bit + battery pack",    (0, 3)),
    ("coin-catcher",        5, "Coin Catcher",         "🪙", "gold",   "Sprites, score and game over",         "Just the micro:bit",          (2, 3)),
    ("radio-hot-potato",    6, "Radio Hot Potato",     "📡", "pink",   "Radio: send and receive",              "Two micro:bits",              (1, 4)),
    ("how-machines-learn",  7, "How Machines Learn",   "🧠", "teal",   "AI learns from examples (data)",       "micro:bit + CreateAI",        (1, 5)),
    ("ai-gesture-remote",   8, "AI Gesture Remote",    "🪄", "purple", "Using a machine learning model",       "micro:bit V2 + CreateAI",     (1, 6)),
    ("ai-fitness-coach",    9, "AI Fitness Coach",     "🏋️", "red",    "Testing AI: accuracy and fairness",    "micro:bit V2 + CreateAI",     (1, 7)),
    ("game-jam",           10, "Game Jam",             "🕹️", "blue",   "Put it all together",                  "Your choice",                 (1, 8)),
]
REQUIRES_6 = {
    "animate-it": ["hello-microbit"], "rock-paper-scissors": ["animate-it"],
    "step-counter": ["rock-paper-scissors"], "coin-catcher": ["rock-paper-scissors"],
    "radio-hot-potato": ["step-counter", "coin-catcher"], "how-machines-learn": ["step-counter", "coin-catcher"],
    "ai-gesture-remote": ["how-machines-learn"], "ai-fitness-coach": ["ai-gesture-remote"],
    "game-jam": ["radio-hot-potato", "ai-fitness-coach"],
}
# The six kinds of wire in the kit, named by what is on each end. Lessons use exactly these names, and a wiring step
# shows them (`wires: {take: clip-pin, breakout: pin-pin}`, drawn by client/lib/visuals.js). The Help page shows all.
#   ends: "clip" an alligator clip, "pin" a metal pin (a male end), "socket" a hole a pin pushes into (a female end)
# The class wires with alligator clips by default, so the three alligator kinds come first, and a wiring step that
# uses one of them always shows all three (CLIP_WIRES), so students learn to tell them apart.
WIRES = {
    "clip-pin": {"name": "Male-to-alligator wire", "ends": ["clip", "pin"], "color": "#e0a500",
                 "what": "An alligator clip on one end and a metal pin on the other.",
                 "use": "Joins one of the micro:bit's big pins to a hole in a breadboard."},
    "clip-socket": {"name": "Female-to-alligator wire", "ends": ["clip", "socket"], "color": "#0e9aa7",
                    "what": "An alligator clip on one end and a socket on the other.",
                    "use": "Joins one of the micro:bit's big pins to a pin on a sensor."},
    "clip-clip": {"name": "Alligator-to-alligator wire", "ends": ["clip", "clip"], "color": "#d64545",
                  "what": "An alligator clip on both ends.",
                  "use": "Joins two things a clip can grab, like a big pin on the micro:bit and a headphone plug."},
    "pin-pin": {"name": "Male-to-male jumper wire", "ends": ["pin", "pin"], "color": "#2f7fd6",
                "what": "A pin on both ends.",
                "use": "Joins two holes in a breadboard."},
    "pin-socket": {"name": "Male-to-female jumper wire", "ends": ["pin", "socket"], "color": "#2e9e5b",
                   "what": "A pin on one end and a socket on the other.",
                   "use": "Joins a hole in a breadboard to a pin on a sensor."},
    "socket-socket": {"name": "Female-to-female jumper wire", "ends": ["socket", "socket"], "color": "#8a56c9",
                      "what": "A socket on both ends.",
                      "use": "Joins two pins, like a pin on a sensor and a pin on the robot's board."},
}
CLIP_WIRES = ["clip-pin", "clip-socket", "clip-clip"]

# 🧰 The numbered parts stations in the classroom, by course. The room's station signs and bin labels use the same
# numbers and names. A line of a lesson's `you_need` list ends with the station its part comes from:
#   - 2 male-to-male jumper wires (a pin on both ends) {2}
# and the lesson shows that number in front of the part. Two stations: {2, 4}. A course with no stations shows none.
STATIONS = {
    "g7": [
        {"id": "1", "name": "micro:bit Kits"},
        {"id": "2", "name": "Wires"},
        {"id": "3", "name": "Small Parts"},
        {"id": "4", "name": "Sensors and Sound"},
        {"id": "5", "name": "Motors and Power"},
        {"id": "6", "name": "Body Shop"},
        {"id": "7", "name": "Test Zone and Props"},
        {"id": "G", "name": "Team Garage"},
    ],
}

PLANS = {"g7": (COURSE, REQUIRES), "g6": (COURSE_6, REQUIRES_6)}

# ---------------------------------------------------------------- XP
XP = {
    "mission": 10,        # read the mission, answered the partner question
    "step": 10,           # every build step with all its tests checked
    "quiz": 30,           # passed the quiz (3 of 4, or better)
    "quiz_perfect": 20,   # every quiz answer right
    "quiz_first_try": 10,  # ...on the first try
    "extension": 25,      # each extension you add
    "ship": 50,           # turned in your MakeCode share link
    "rating": 10,         # rated the lesson (the feedback report)
    "complete": 50,       # whole lesson finished
    "badge": 25,          # every badge is also worth XP
}
LABELS = {"mission": "Mission accepted", "step": "Step done", "quiz": "Quiz passed", "quiz_perfect": "Perfect quiz",
          "quiz_first_try": "Perfect on the first try", "extension": "Extension added", "ship": "Project shipped",
          "complete": "Lesson complete!", "rating": "Thanks for rating the lesson"}
QUIZ_PASS = 0.75

# ---------------------------------------------------------------- levels
LEVELS = [  # (XP needed, title)
    (0, "Spark"), (100, "Blinker"), (250, "Wire Wrangler"), (450, "Code Cadet"),
    (700, "Circuit Scout"), (1000, "Bug Hunter"), (1350, "Sensor Sleuth"),
    (1750, "Motor Mechanic"), (2200, "Maker"), (2700, "Engineer"),
    (3250, "Inventor"), (3850, "Robotics Ace"),
]

# ---------------------------------------------------------------- badges
# id, icon, name, description, rule. Rules are checked by apps_script/server/30_rewards.js:
#   ["steps", n] build steps done · ["lesson", id] that lesson complete · ["lessons", n] lessons complete
#   ["any_lesson", [ids]] any one of those lessons complete
#   ["wired", n] lessons complete that have wiring · ["perfect", n] perfect quizzes · ["first_try", n]
#   ["extensions", n] · ["shipped", n] · ["partner", n] lessons complete with a partner
#   ["avatar"] customized the robot · ["early"] finished an assignment before it was due · ["teacher"] given by the teacher
#   ["course_done"] every lesson in the student's course complete (a robot course: its final assembly)
# A badge tied to one lesson only shows to students in that lesson's course.
BADGES = [
    ("first-step", "⚡", "First Step", "Finish your first build step.", ["steps", 1]),
    ("finisher", "🏁", "Finisher", "Complete a whole lesson.", ["lessons", 1]),
    ("shipper", "📦", "Shipper", "Turn in your first MakeCode project.", ["shipped", 1]),
    ("circuit-builder", "💡", "Circuit Builder", "Complete a lesson where you wire a circuit.", ["wired", 1]),
    ("wire-wizard", "🔌", "Wire Wizard", "Complete 4 lessons where you wire a circuit.", ["wired", 4]),
    ("musician", "🎵", "Musician", "Complete Making Music.", ["lesson", "making-music"]),
    ("game-maker", "🎮", "Game Maker", "Complete Dodge the Drop.", ["lesson", "dodge-the-drop"]),
    ("echo-hunter", "🦇", "Echo Hunter", "Complete Distance Detector.", ["lesson", "distance-detector"]),
    ("heart-hacker", "❤️", "Heart Hacker", "Complete Heartbeat Monitor.", ["lesson", "heartbeat-monitor"]),
    ("robot-builder", "🤖", "Robot Builder", "Make wheels move: complete Servo Motors or DC Motors.", ["any_lesson", ["servo-robot", "dc-robot"]]),
    ("quiz-whiz", "🧠", "Quiz Whiz", "Get a perfect quiz score.", ["perfect", 1]),
    ("sharpshooter", "🎯", "Sharpshooter", "Get 3 quizzes perfect on the first try.", ["first_try", 3]),
    ("remixer", "🎨", "Remixer", "Add 5 extensions to your projects.", ["extensions", 5]),
    ("teamwork", "🤝", "Teamwork", "Complete a lesson with a partner.", ["partner", 1]),
    ("halfway", "⭐", "Halfway There", "Complete 5 lessons.", ["lessons", 5]),
    ("graduate", "🎓", "Graduate", "Finish your course: every lesson, or your robot's Final Assembly.", ["course_done"]),
    ("ai-trainer", "🧠", "AI Trainer", "Complete How Machines Learn.", ["lesson", "how-machines-learn"]),
    ("ai-tester", "🔬", "AI Tester", "Complete AI Fitness Coach.", ["lesson", "ai-fitness-coach"]),
    ("game-designer", "🕹️", "Game Designer", "Complete Game Jam.", ["lesson", "game-jam"]),
    ("early-bird", "🐦", "Early Bird", "Finish an assignment before it's due.", ["early"]),
    ("robot-stylist", "🤖", "Robot Stylist", "Customize your robot.", ["avatar"]),
    ("teachers-pick", "🍎", "Teacher's Pick", "Given by your teacher for great work.", ["teacher"]),
]

# ---------------------------------------------------------------- avatar parts
# unlock: None (free), ("level", n), ("badge", id), ("cost", n): bought in the shop with XP to spend,
# or ("rush", n) / ("circuit", n): score n points in one race of that arcade game.
# Spending never lowers a level: levels count all the XP ever earned; the shop spends from "XP to spend".
AVATAR_PARTS = {"body": "Body", "color": "Color", "outfit": "Costume", "eyes": "Eyes", "mouth": "Mouth", "face": "Face",
                "antenna": "Antenna", "accessory": "Hats & gear", "pet": "Pets", "bg": "Background", "card": "Calling card"}
DEFAULT_AVATAR = {"body": "box", "color": "teal", "outfit": "none", "eyes": "round", "mouth": "smile", "face": "none",
                  "antenna": "ball", "accessory": "none", "pet": "none", "bg": "sky", "card": "none", "name": ""}
AVATAR_OPTIONS = {
    "body": [("box", "Boxy", None), ("round", "Dome", None), ("tall", "Tall", ("level", 3)),
             ("tank", "Tank treads", ("level", 6)), ("hover", "Hover jets", ("badge", "robot-builder"))],
    "color": [("teal", "Teal", None), ("red", "Red", None), ("orange", "Orange", None),
              ("yellow", "Yellow", None), ("green", "Green", None), ("blue", "Blue", None),
              ("purple", "Purple", None), ("pink", "Pink", None), ("white", "White", None),
              ("chrome", "Chrome", ("level", 8)), ("gold", "Gold", ("badge", "halfway")),
              ("lime", "Neon lime", ("cost", 100)), ("galaxy", "Galaxy", ("cost", 250)),
              ("ice", "Ice blue", ("cost", 120)), ("midnight", "Midnight", ("cost", 120)), ("sunset", "Sunset", ("cost", 300)),
              ("copper", "Copper trace", ("circuit", 1200))],
    # Costumes go over the body (some come with their own helmet or hood), so a hat or bow tie can still go on top.
    "outfit": [("none", "No costume", None),
               ("hoops23", "#23 hoops jersey", ("cost", 250)), ("football", "Football player", ("cost", 250)),
               ("soccer", "Soccer player", ("cost", 200)), ("hockey", "Hockey player", ("cost", 250)),
               ("bat", "Bat hero", ("cost", 350)), ("cat", "Cat Lady", ("cost", 300)),
               ("astronaut", "Astronaut", ("cost", 350)), ("ninja", "Ninja", ("cost", 300)),
               ("pirate", "Pirate", ("cost", 250)), ("dino", "Dino suit", ("cost", 300)),
               ("tux", "Tuxedo", ("cost", 200)), ("chef", "Chef", ("cost", 150)),
               ("unicorn", "Unicorn", ("cost", 350))],
    "eyes": [("dots", "Dots", None), ("round", "Round", None), ("visor", "Visor", ("level", 2)),
             ("cyclops", "Cyclops", ("level", 4)), ("hearts", "Hearts", ("badge", "quiz-whiz")),
             ("leds", "LED grid", ("level", 5)), ("happy", "Happy", ("badge", "finisher")),
             ("shades", "Sunglasses", ("cost", 150)), ("star", "Star eyes", ("cost", 150)),
             ("sleepy", "Sleepy", ("cost", 100)), ("angry", "Game face", ("cost", 120)), ("laser", "Laser eyes", ("rush", 2500))],
    "mouth": [("smile", "Smile", None), ("flat", "Flat", None), ("open", "Open", None),
              ("grille", "Grille", ("level", 3)), ("zigzag", "Zigzag", ("badge", "remixer")),
              ("fangs", "Fangs", ("cost", 100)), ("mustache", "Mustache", ("cost", 150)),
              ("tongue", "Tongue out", ("cost", 120)), ("braces", "Braces", ("cost", 100)), ("speaker", "Speaker", ("level", 6))],
    # Face extras: facial hair, glasses and silly bits. They go with any eyes and mouth.
    "face": [("none", "Nothing", None), ("rosy", "Rosy cheeks", None),
             ("glasses", "Round glasses", ("cost", 80)), ("monocle", "Monocle", ("cost", 150)),
             ("beard", "Beard", ("cost", 150)), ("goatee", "Goatee", ("cost", 100)),
             ("handlebar", "Handlebar mustache", ("cost", 150)), ("sideburns", "Sideburns", ("cost", 100)),
             ("wizardbeard", "Long white beard", ("cost", 200)), ("eyepatch", "Eye patch", ("cost", 120)),
             ("eyeblack", "Eye black", ("cost", 60)), ("freckles", "Freckles", ("cost", 60)),
             ("clownnose", "Clown nose", ("cost", 80))],
    "antenna": [("none", "None", None), ("ball", "Ball", None), ("double", "Double", ("level", 2)),
                ("bolt", "Lightning", ("level", 4)), ("dish", "Radar dish", ("badge", "echo-hunter")),
                ("propeller", "Propeller", ("level", 7)),
                ("flower", "Flower", ("cost", 100)), ("halo", "Halo", ("cost", 200)),
                ("wifi", "Wi-Fi", ("cost", 150)), ("led", "Blinking LED", ("level", 3)), ("flag", "Race flag", ("circuit", 2000))],
    "accessory": [("none", "None", None), ("bowtie", "Bow tie", None), ("cap", "Cap", ("level", 3)),
                  ("headphones", "Headphones", ("badge", "musician")),
                  ("goggles", "Safety goggles", ("badge", "circuit-builder")),
                  ("cape", "Cape", ("level", 9)), ("crown", "Crown", ("badge", "graduate")),
                  ("scarf", "Scarf", ("cost", 120)), ("wizard", "Wizard hat", ("cost", 250)), ("jetpack", "Jetpack", ("cost", 300)),
                  ("tie", "Necktie", ("cost", 80)), ("tophat", "Top hat", ("cost", 200)),
                  ("cowboy", "Cowboy hat", ("cost", 150)), ("fedora", "Fedora", ("cost", 150)),
                  ("beanie", "Beanie", ("cost", 100)), ("party", "Party hat", ("cost", 80)),
                  ("viking", "Viking helmet", ("cost", 200)), ("sweatband", "Sweatband", ("cost", 80)),
                  ("medal", "Gold medal", ("rush", 1800)), ("helmet", "Racing helmet", ("circuit", 800))],
    # Pets sit beside the robot. The look of each one (kind and colors) is in PETS in apps_script/client/lib/avatar.js.
    "pet": [("none", "No pet", None),
            ("dog-brown", "Brown puppy", ("cost", 200)), ("dog-golden", "Golden retriever", ("cost", 250)),
            ("dog-spots", "Dalmatian", ("cost", 300)),
            ("cat-orange", "Orange tabby", ("cost", 200)), ("cat-black", "Black cat", ("cost", 250)),
            ("cat-gray", "Gray kitten", ("cost", 200)),
            ("horse-brown", "Brown horse", ("cost", 300)), ("horse-white", "White pony", ("cost", 300)),
            ("horse-black", "Black stallion", ("cost", 350))],
    "bg": [("sky", "Sky", None), ("mint", "Mint", None), ("sun", "Sunny", None), ("lilac", "Lilac", None),
           ("night", "Night", None), ("circuit", "Circuit board", ("level", 5)),
           ("stars", "Starfield", ("level", 10)),
           ("ocean", "Ocean", ("cost", 150)), ("lava", "Volcano", ("cost", 150)), ("rainbow", "Rainbow", ("cost", 250)),
           ("dusk", "Sunset sky", ("cost", 150)), ("matrix", "Code rain", ("cost", 200)),
           ("arcade", "Arcade lights", ("rush", 3500)), ("pcb", "Race track", ("circuit", 3000))],
    # Calling cards: a title shown under the student's name (home page, My robot, arcade leaderboards, class display).
    # Earned ones are serious, bought ones are silly, and a few are won in the arcade. The look comes from CARD_STYLES.
    "card": [("none", "No card", None), ("new-maker", "🔰 New Maker", None),
             ("bug-squasher", "🐛 Bug Squasher", ("level", 2)), ("loop-master", "🔁 Loop Master", ("level", 4)),
             ("expert-coder", "💻 Expert Coder", ("level", 6)), ("python-pro", "🐍 Python Pro", ("level", 8)),
             ("lab-legend", "👑 Lab Legend", ("level", 10)),
             ("circuit-builder", "🔌 Circuit Builder", ("badge", "circuit-builder")), ("wire-wizard", "🪄 Wire Wizard", ("badge", "wire-wizard")),
             ("game-maker", "🎮 Game Maker", ("badge", "game-maker")), ("micro-maestro", "🎵 Micro Maestro", ("badge", "musician")),
             ("sensor-specialist", "📡 Sensor Specialist", ("badge", "echo-hunter")), ("robot-engineer", "🤖 Robot Engineer", ("badge", "robot-builder")),
             ("quiz-whiz", "🧠 Quiz Whiz", ("badge", "quiz-whiz")), ("sharpshooter", "🎯 Sharpshooter", ("badge", "sharpshooter")),
             ("team-player", "🤝 Team Player", ("badge", "teamwork")), ("remix-artist", "🎨 Remix Artist", ("badge", "remixer")),
             ("ai-trainer", "🧬 AI Trainer", ("badge", "ai-trainer")), ("game-designer", "🕹️ Game Designer", ("badge", "game-designer")),
             ("master-maker", "🎓 Master Maker", ("badge", "graduate")), ("teachers-pick", "🍎 Teacher's Pick", ("badge", "teachers-pick")),
             ("beep-boop", "📢 Beep Boop Beep", ("cost", 60)), ("snacks", "🍕 Powered by Snacks", ("cost", 60)),
             ("button-masher", "🔘 Button Masher", ("cost", 70)), ("low-battery", "🪫 Low Battery", ("cost", 70)),
             ("forgot-indent", "😱 Forgot the Indent", ("cost", 80)), ("napper", "😴 Professional Napper", ("cost", 80)),
             ("banana", "🍌 Certified Banana", ("cost", 90)), ("my-chromebook", "🤷 It Worked on My Chromebook", ("cost", 100)),
             ("spaghetti", "🍝 Spaghetti Wiring Expert", ("cost", 100)), ("not-found", "🔍 404: Title Not Found", ("cost", 110)),
             ("chaos", "🌪️ Agent of (Organized) Chaos", ("cost", 120)), ("duck", "🦆 Rubber Duck Debugger", ("cost", 150)),
             ("one-more-try", "🔂 Just One More Try", ("cost", 150)),
             ("bug-dodger", "🏃 Bug Dodger", ("rush", 2000)), ("arcade-champ", "🏆 Arcade Champion", ("rush", 4000)),
             ("pit-crew", "🛞 Pit Crew", ("circuit", 1500)), ("speed-demon", "🏎️ Speed Demon", ("circuit", 3000))],
}
# How a calling card looks: "earned" (navy and gold), "silly" (bright), "arcade" (neon). Free ones are "plain".
CARD_STYLES = {"level": "earned", "badge": "earned", "cost": "silly", "rush": "arcade", "circuit": "arcade"}

# ---------------------------------------------------------------- Robot Rush (the arcade game)
# Closed unless the teacher opens the arcade for a class. Finishing a lesson earns "minutes" of play time;
# each race uses "race_seconds" of it (more with the Overtime power-up).
ARCADE = {"minutes": 5, "race_seconds": 45}
# Power-ups bought with XP to spend: id, icon, name, what it does, cost of each level
POWERUPS = [
    ("turbo", "⚡", "Turbo", "Your robot runs (and drives) faster in both games.", [100, 200, 350]),
    ("shield", "🛡️", "Shield", "Start each race with a shield that blocks one hit or one short circuit. More levels, more shields.", [120, 240, 400]),
    ("magnet", "🧲", "Bolt magnet", "Pull in bolts and electrons from farther away.", [80, 160, 300]),
    ("dash", "🚀", "Rocket dash", "Press Space for a burst of speed that smashes through bugs and sparks. One per level at the start of each race.", [100, 200, 350]),
    ("time", "⏱️", "Overtime", "5 more seconds on the race clock for each level.", [150, 300]),
    ("grip", "🛞", "Grip tires", "Circuit Driver: lose less speed when you slip off the copper trace.", [90, 180, 320]),
]

# The arcade's games. unlock: None, or ("level", n). max_per_second: the most points a robot could make, for checking scores.
GAMES = [
    {"id": "rush", "icon": "🏃", "name": "Robot Rush", "unlock": None, "max_per_second": 250,
     "desc": "Three lanes, lots of bugs. Dodge them, grab bolts, beat your class!"},
    {"id": "circuit", "icon": "🏎️", "name": "Circuit Driver", "unlock": ("level", 3), "max_per_second": 300,
     "desc": "Race around a circuit board. Light the LEDs, dodge the resistors, grab batteries for a boost."},
]

MAKECODE_URL = "https://makecode.microbit.org/"
