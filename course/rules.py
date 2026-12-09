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
# Lessons 1-4 are the basics, in order. Then the robot build, in four steps: team, challenge, lessons, design and build
# (apps_script/server/32_robot.js). Every other lesson gives the robot an ability (ROBOT below); the student chooses
# which ones to do. The final assembly opens once the robot can move and has two more abilities.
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
    ("servo-robot",        10, "Build a Robot",       "🤖", "green",  "Functions for moves",                  "2 servos + the motor driver board", (1, 4)),
    ("robot-eyes",         11, "Robot with Eyes",     "👀", "teal",   "Sense → decide → act",                 "Robot + ultrasonic sensor",        (0, 5)),
    ("radio-messenger",    12, "Radio Messenger",     "📡", "pink",   "Events: on radio received",            "Two micro:bits",                   (3, 6)),
    ("dc-robot",           13, "DC Motor Robot",      "🏎️", "orange", "Functions with a speed input",         "2 DC motors + the motor driver board", (3, 4)),
    ("environment-sensor", 14, "Plant Doctor",        "🌱", "green",  "Analog readings and calibration",      "Soil moisture sensor",             (3, 5)),
    ("pick-a-sensor",      15, "Pick a Sensor",       "🧰", "gold",   "Digital or analog? Reading a new part", "Your choice from the sensor kit",  (4, 5)),
    ("invent-it",          16, "Final Assembly",      "🚀", "purple", "Put it all together",                  "Your robot + every part you chose", (2, 7)),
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
         "lessons": ["servo-robot", "dc-robot"], "needs": []},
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
    "challenges": [
        {"id": "night-guard", "icon": "🌙", "name": "Night guard",
         "task": "Patrol a room. Sound an alarm when something comes close or the lights go out.",
         "core": ["see", "night"], "also": ["voice", "avoid"]},
        {"id": "plant-helper", "icon": "🌱", "name": "Plant helper",
         "task": "Drive to a plant and test its soil. Call for help when the plant is dry.",
         "core": ["environment"], "also": ["voice", "remote", "see"]},
        {"id": "rescue-bot", "icon": "🚑", "name": "Rescue bot",
         "task": "Drive to a person who needs help. Check their pulse, or signal for help.",
         "core": ["medic", "see"], "also": ["remote", "voice"]},
        {"id": "delivery-bot", "icon": "📦", "name": "Delivery bot",
         "task": "Carry something across the room. Stop before you hit anything, and say when it arrives.",
         "core": ["see"], "also": ["avoid", "voice", "balance"]},
        {"id": "robot-pet", "icon": "🐾", "name": "Robot pet",
         "task": "Act like a pet. React when someone tilts it, comes close or calls it.",
         "core": ["balance", "see", "remote"], "also": ["voice", "night"]},
        {"id": "own", "icon": "💡", "name": "Your own challenge",
         "task": "Invent a job that your robot's abilities can do. Tell your teacher your idea first.",
         "core": [], "also": []},
    ],
}

# The robot's body: a VEX IQ robot with 3D-printed mounts that hold the micro:bit parts (hardware/vexiq/). The page
# /robot-body shows a starter model and every mount. Its button opens that model in the teacher's VEX IQ CAD Studio, a
# separate Apps Script project (RAMS2023Teacher/cpp-platform, vex-cad-studio/). "" hides the button.
CAD_STUDIO_URL = "https://script.google.com/a/macros/holliston.k12.ma.us/s/AKfycbwBgf4p4ZOCFAMai8HSgooMJF6lEl5Q1HkMNtp7_zfF8ZxqQruKpXK23X_z-u8CeOeo/exec"
#   id: the picture hardware/vexiq/pictures/web/<id>.webp     size: the plate, in VEX IQ holes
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
# The five kinds of wire in the kit, named by what is on each end. Lessons use exactly these names, and a wiring step
# can show them (`wires: {take: clip-clip, also: [clip-pin]}`, drawn by client/lib/visuals.js). The Help page shows all.
#   ends: "clip" an alligator clip, "pin" a metal pin (a male end), "socket" a hole a pin pushes into (a female end)
WIRES = {
    "clip-clip": {"name": "Alligator clip wire", "ends": ["clip", "clip"], "color": "#d64545",
                  "what": "An alligator clip on both ends.",
                  "use": "Joins two things a clip can grab, like a micro:bit pad and a headphone plug."},
    "clip-pin": {"name": "Alligator-clip-to-pin wire", "ends": ["clip", "pin"], "color": "#e0a500",
                 "what": "An alligator clip on one end and a pin on the other.",
                 "use": "Joins a micro:bit pad to a hole in a breadboard."},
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
    ("robot-builder", "🤖", "Robot Builder", "Make your robot move: complete Build a Robot or DC Motor Robot.", ["any_lesson", ["servo-robot", "dc-robot"]]),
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
