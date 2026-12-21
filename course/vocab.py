"""Vocabulary: the words the course teaches, with a definition a 6th or 7th grader can read.

Two tables, both used by the lesson pages.

VOCAB maps each word (lowercase, singular, the way a student would look it up) to
  icon  one emoji for the word card
  def   one short sentence that says what the thing is or does in this course
  also  other spellings to match in running text (plurals, verb forms, the code form).
        The matcher is exact, case-insensitive and whole-word, so every form is listed.

LESSON_WORDS maps each lesson id to the 4 to 8 words that lesson teaches or leans on
most, in the order they come up. These are the word cards in the lesson's side panel.
Every word there is a key of VOCAB and appears in that lesson's text.

The definitions follow the lessons' own explanations. Change a lesson's explanation and
its definition here should change with it.
"""

VOCAB = {
    # ----- MakeCode and getting started -----
    "makecode": {"icon": "🌐", "show": "MakeCode", "def": "The website where you write programs for the micro:bit.", "also": []},
    "simulator": {"icon": "🖥️", "def": "A pretend micro:bit on the screen that runs your code.", "also": []},
    "program": {"icon": "📜", "def": "A list of instructions that the micro:bit does one at a time, from the top.", "also": ["programs"]},
    "block": {"icon": "🧩", "def": "A piece of code that snaps together with others like a puzzle piece.", "also": ["blocks"]},
    "drawer": {"icon": "🗄️", "def": "A colored menu in MakeCode that holds one kind of block.", "also": ["drawers"]},
    "download": {"icon": "⬇️", "def": "To copy your program onto the real micro:bit through the USB cable.", "also": ["downloads", "downloaded", "downloading"]},

    # ----- Events and loops -----
    "event": {"icon": "⚡", "def": "Something that happens, like a button press, that makes waiting code run.", "also": ["events"]},
    "event block": {"icon": "🔔", "def": "A block that waits for something to happen, then runs the blocks inside it.", "also": ["event blocks"]},
    "on start": {"icon": "🚦", "def": "The block whose blocks run one time, when the micro:bit turns on.", "also": []},
    "forever block": {"icon": "🔄", "def": "A block that runs the blocks inside it again and again and never stops.", "also": ["forever blocks", "forever loop"]},
    "loop": {"icon": "🔁", "def": "Code that repeats the lines or blocks inside it.", "also": ["loops"]},
    "while true loop": {"icon": "♾️", "show": "while True loop", "def": "A loop that repeats the lines inside it forever.", "also": ["while True"]},
    "while loop": {"icon": "⏳", "def": "A loop that repeats as long as its condition is True.", "also": ["while loops"]},
    "for loop": {"icon": "🔢", "def": "A loop that repeats the lines inside it a set number of times.", "also": ["for loops"]},
    "nested loop": {"icon": "🪆", "def": "A loop inside another loop.", "also": ["nested loops"]},
    "main loop": {"icon": "🎡", "def": "The loop that runs your whole program forever and calls your functions.", "also": []},
    "counter": {"icon": "🧮", "def": "A variable that counts up, like the trips through a loop or your steps.", "also": ["counters"]},
    "pause": {"icon": "⏸️", "def": "To make the program wait before the next line or block runs.", "also": ["pauses"]},
    "millisecond": {"icon": "⏱️", "def": "A thousandth of a second, so 1000 of them make 1 second.", "also": ["milliseconds", "ms"]},

    # ----- Functions -----
    "function": {"icon": "📇", "def": "A group of lines with a name that you write once and use many times.", "also": ["functions"]},
    "call": {"icon": "📣", "def": "To run a function by typing its name with brackets after it.", "also": ["calls", "calling"]},
    "return": {"icon": "↩️", "def": "To send an answer from a function back to the line that asked for it.", "also": ["returns"]},
    "parameter": {"icon": "🎁", "def": "A variable in a function's brackets that gets its value when you call the function.", "also": ["parameters"]},
    "decomposition": {"icon": "✂️", "def": "Breaking a big job into smaller steps.", "also": []},

    # ----- Values and decisions -----
    "variable": {"icon": "📦", "def": "A labeled box in your code that holds a value, like a number.", "also": ["variables"]},
    "string": {"icon": "🔤", "def": "A piece of text, like a word or a message.", "also": ["strings"]},
    "random": {"icon": "🎲", "def": "Picked by chance, so you cannot guess it ahead of time.", "also": ["randint", "pick random"]},
    "condition": {"icon": "❔", "def": "A question in your code that is either True or False.", "also": ["conditions"]},
    "boolean": {"icon": "☯️", "def": "A value that can only be True or False.", "also": ["booleans", "True or False"]},
    "if / else": {"icon": "🔀", "show": "if / else", "def": "Code that picks one of two paths, depending on whether its condition is True.", "also": ["if/else"]},
    "if block": {"icon": "❓", "def": "A block that asks a question and runs the blocks inside when the answer is true.", "also": ["if blocks"]},
    "elif": {"icon": "🪜", "show": "elif", "def": "A second question that is asked only when the first answer was False.", "also": ["else if"]},
    "threshold": {"icon": "📏", "def": "A cutoff number that your code uses to make a decision.", "also": ["thresholds"]},

    # ----- Writing and fixing code -----
    "comment": {"icon": "💬", "def": "A note for people after a # in the code, which the micro:bit skips.", "also": ["comments"]},
    "indentation": {"icon": "➡️", "def": "The spaces that push a line in, showing which lines belong together.", "also": ["indent", "indented"]},
    "bug": {"icon": "🐛", "def": "Anything that does not work the way you planned.", "also": ["bugs"]},
    "debug": {"icon": "🔍", "def": "To find a problem by guessing the cause, changing one thing and testing again.", "also": ["debugging"]},
    "pseudo-code": {"icon": "📝", "def": "A plan for a program, written in plain English but shaped like code.", "also": ["pseudocode"]},
    "documentation": {"icon": "📒", "def": "A written record of what you learned about a part, to help the next person.", "also": []},

    # ----- Circuits and parts -----
    "circuit": {"icon": "⭕", "def": "A loop that electricity flows around.", "also": ["circuits"]},
    "led": {"icon": "💡", "show": "LED", "def": "A tiny light that electricity can flow through only one way.", "also": ["LEDs"]},
    "resistor": {"icon": "🟫", "def": "A part that slows electricity down so an LED does not burn out.", "also": ["resistors"]},
    "breadboard": {"icon": "🍞", "def": "A board with rows of holes that joins parts without solder.", "also": ["breadboards"]},
    "pin": {"icon": "📍", "def": "One of the micro:bit's numbered connections, like P0, that your code can switch or read.", "also": ["pins"]},
    "gnd": {"icon": "➖", "show": "GND", "def": "The minus side of the micro:bit, where electricity flows back to finish the circuit.", "also": ["ground"]},
    "3v": {"icon": "🔌", "show": "3V", "def": "The micro:bit pin that gives power to parts like sensors.", "also": []},
    "jumper wire": {"icon": "🪢", "def": "A short wire with a pin or a socket on each end, for joining parts.", "also": ["jumper wires"]},
    "alligator clip": {"icon": "🐊", "def": "A clip on the end of a wire that grabs a pad on the micro:bit.", "also": ["alligator clips", "male-to-alligator", "alligator-to-alligator"]},
    "push button": {"icon": "🔘", "def": "A switch that connects its two sides when you press it, so electricity can flow.", "also": ["push buttons"]},
    "battery pack": {"icon": "🔋", "def": "A holder of batteries that gives power without the USB cable.", "also": ["battery packs"]},

    # ----- Signals and sensors -----
    "digital": {"icon": "🎚️", "def": "Having only two choices, on or off, 1 or 0.", "also": []},
    "analog": {"icon": "🎛️", "def": "Able to be any number in a range, here 0 to 1023, not just on or off.", "also": []},
    "input": {"icon": "📥", "def": "Information that goes in, like a button press, a sensor reading or a number given to a function.", "also": ["inputs"]},
    "output": {"icon": "📤", "def": "Something the micro:bit controls, like an LED, a sound or a motor.", "also": ["outputs"]},
    "signal": {"icon": "📶", "def": "A message on a wire, like a sensor's number or an order to a servo.", "also": ["signals"]},
    "sensor": {"icon": "📡", "def": "A part that turns something in the real world into a number.", "also": ["sensors"]},
    "accelerometer": {"icon": "📱", "def": "A sensor inside the micro:bit that feels movement, like a tilt or a shake.", "also": []},
    "bar graph": {"icon": "📊", "def": "A picture that lights more LEDs for a bigger number.", "also": ["bar graphs"]},
    "ultrasonic sensor": {"icon": "🦇", "def": "A sensor that measures distance by sending a click of sound and timing the echo.", "also": ["ultrasonic sensors"]},
    "ultrasound": {"icon": "🔊", "def": "A sound too high for people to hear.", "also": []},
    "echo": {"icon": "🗣️", "def": "A sound that bounces off an object and comes back.", "also": ["echoes"]},
    "ping": {"icon": "🔈", "def": "One click of sound that the ultrasonic sensor sends out.", "also": ["pings"]},
    "pulse sensor": {"icon": "❤️", "def": "A sensor that uses light to see blood move in your fingertip.", "also": ["pulse sensors"]},
    "beats per minute": {"icon": "💓", "def": "How many times your heart beats in one minute.", "also": ["BPM"]},
    "noise": {"icon": "〰️", "def": "Anything that messes up a sensor's signal, like moving or bright light.", "also": ["noisy"]},
    "soil moisture sensor": {"icon": "🌱", "def": "A sensor that turns how wet the soil is into a number.", "also": ["soil sensor"]},
    "calibration": {"icon": "🎯", "def": "Checking a device against your own measurements, then correcting its numbers.", "also": ["calibrate", "calibrated", "calibrating"]},
    "accuracy": {"icon": "✅", "def": "How often, or how closely, a device gets the right answer.", "also": ["accurate"]},
    "percent error": {"icon": "➗", "def": "A number that shows how far a measurement is from the true answer.", "also": []},

    # ----- Sound -----
    "frequency": {"icon": "🎵", "def": "How many vibrations happen each second, which sets how high a sound is.", "also": ["frequencies"]},
    "hertz": {"icon": "🔉", "def": "The unit for frequency, which counts vibrations each second.", "also": ["Hz"]},
    "pitch": {"icon": "🎼", "def": "How high or low a sound is.", "also": []},
    "tempo": {"icon": "🥁", "def": "How many beats of the music play each minute.", "also": []},

    # ----- Robots -----
    "servo": {"icon": "⚙️", "def": "A small motor that the micro:bit controls with a number.", "also": ["servos"]},
    "continuous servo": {"icon": "🛞", "def": "A servo that spins like a wheel, with a number that sets its speed and direction.", "also": ["continuous servos"]},
    "servo extension": {"icon": "🧩", "def": "Extra servo commands you add to MakeCode, like run and stop.", "also": ["servo extensions"]},
    "motor": {"icon": "🌀", "def": "A part that spins when it gets electricity.", "also": ["motors"]},
    "dc motor": {"icon": "🏎️", "show": "DC motor", "def": "A simple motor that spins faster with more power and backward when the electricity flips.", "also": ["DC motors"]},
    "motor driver board": {"icon": "🎮", "def": "A board that lets small pin signals switch big battery power for the motors.", "also": ["driver board", "motor driver"]},
    "screw terminal": {"icon": "🪛", "def": "A blue connector on the driver board that holds a wire under a screw.", "also": ["screw terminals"]},
    "starter robot": {"icon": "🤖", "def": "A simple first robot. One plate carries the motors, the board and the batteries.", "also": ["starter robots"]},
    "mount": {"icon": "🔩", "def": "A 3D printed plate with pin holes that holds a part on the robot.", "also": ["mounts"]},
    "tune": {"icon": "🔧", "def": "To change one number, test again, and repeat until it works well.", "also": ["tuning", "tuned"]},
    "sense, decide, act": {"icon": "🤖", "def": "The loop inside every robot, which reads a sensor, chooses with an if, then does something.", "also": ["sense → decide → act", "sense, decide and act", "senses, decides and acts"]},
    "ability": {"icon": "💪", "def": "One thing your robot can do, like sensing or moving, learned in a lesson.", "also": ["abilities"]},
    "design brief": {"icon": "📋", "def": "A short plan that says who the robot helps, what it senses and what it does.", "also": []},
    "pin map": {"icon": "🗺️", "def": "A list that shows which part gets which pin.", "also": []},

    # ----- Radio -----
    "radio": {"icon": "📻", "def": "The part of the micro:bit that sends messages to other micro:bits without wires.", "also": ["radios"]},
    "radio group": {"icon": "👥", "def": "A number from 1 to 255 that picks which micro:bits hear your messages.", "also": ["radio groups", "group number", "group numbers"]},
    "protocol": {"icon": "🤝", "def": "Rules that both sides agree on, like 1 means heart.", "also": ["protocols"]},
    "broadcast": {"icon": "📢", "def": "A message that goes to every micro:bit on your group.", "also": []},
    "encrypt": {"icon": "🔐", "def": "To scramble a message so only the right person can read it.", "also": ["encrypted", "encryption"]},

    # ----- Games and animation -----
    "animation": {"icon": "🎞️", "def": "Pictures that change fast, so they look like they move.", "also": ["animations"]},
    "frame": {"icon": "🖼️", "def": "One picture in an animation.", "also": ["frames"]},
    "sprite": {"icon": "👾", "def": "A game character, shown as one LED that the game can move and check.", "also": ["sprites"]},
    "address": {"icon": "🏠", "def": "Two numbers, x and y, that tell where one LED is on the screen.", "also": ["addresses"]},
    "game jam": {"icon": "🎉", "def": "An event where teams design and build a whole game fast.", "also": ["game jams"]},
    "version 1": {"icon": "1️⃣", "def": "The smallest game that works, before any extras.", "also": []},
    "playtesting": {"icon": "🕹️", "def": "Watching real players try your game, to find what to fix and what to keep.", "also": ["playtest", "playtests", "playtester", "playtesters"]},
    "iterate": {"icon": "🔂", "def": "To go around the build, test and improve loop again and again.", "also": ["iterating"]},

    # ----- AI -----
    "ai": {"icon": "🧠", "show": "AI", "def": "A computer system that learns from examples and then makes its own guesses.", "also": []},
    "machine learning": {"icon": "🎓", "def": "Showing a computer lots of examples so it finds the pattern by itself.", "also": ["ML"]},
    "action": {"icon": "🏃", "def": "One move for the computer to learn, like wave, shake or still.", "also": ["actions"]},
    "sample": {"icon": "⏺️", "def": "One recording of a move, used as an example for the computer.", "also": ["samples", "data sample", "data samples"]},
    "training data": {"icon": "🗂️", "def": "All the samples you record for the computer to learn from.", "also": []},
    "training": {"icon": "🏋️", "def": "When the computer studies your examples to find the pattern in each move.", "also": ["train", "trained", "trains"]},
    "model": {"icon": "🔮", "def": "What the computer builds from your examples, and then uses to make guesses.", "also": ["models"]},
    "confidence": {"icon": "💯", "def": "How sure the model is about its guess, from 0% to 100%.", "also": []},
    "gesture": {"icon": "👋", "def": "A move you make with the micro:bit, like a wave or a shake.", "also": ["gestures"]},
    "v2": {"icon": "🆕", "show": "V2 micro:bit", "def": "The kind of micro:bit that has a speaker and can run ML blocks.", "also": ["micro:bit V2"]},
    "bias": {"icon": "⚖️", "def": "When an AI works better for some people than for others.", "also": []},
}

LESSON_WORDS = {
    # ----- Grade 7 -----
    "name-badge": ["makecode", "program", "simulator", "led", "event", "download"],
    "blink-an-led": ["circuit", "led", "breadboard", "while true loop", "resistor", "pin", "millisecond", "digital"],
    "traffic-light": ["led", "function", "main loop", "pin", "resistor", "gnd", "call"],
    "reaction-game": ["push button", "random", "millisecond", "if / else", "condition", "variable", "threshold"],
    "making-music": ["for loop", "frequency", "hertz", "pitch", "tempo", "counter", "nested loop"],
    "dodge-the-drop": ["while loop", "condition", "accelerometer", "sensor", "threshold", "address", "sprite", "random"],
    "night-light": ["led", "threshold", "sensor", "bar graph", "resistor", "variable"],
    "distance-detector": ["ultrasonic sensor", "echo", "ultrasound", "ping", "breadboard", "calibration", "function", "return"],
    "heartbeat-monitor": ["pulse sensor", "beats per minute", "accuracy", "signal", "analog", "noise", "threshold", "percent error"],
    "servo-robot": ["continuous servo", "servo", "motor driver board", "starter robot", "servo extension", "variable", "function", "decomposition"],
    "robot-eyes": ["ultrasonic sensor", "sense, decide, act", "echo", "pin", "motor driver board", "function", "tune"],
    "radio-messenger": ["radio", "radio group", "event", "string", "protocol", "broadcast", "encrypt"],
    "dc-robot": ["dc motor", "motor driver board", "starter robot", "input", "battery pack", "screw terminal", "function", "parameter"],
    "environment-sensor": ["soil moisture sensor", "signal", "digital", "analog", "calibration", "threshold", "bar graph", "return"],
    "pick-a-sensor": ["sensor", "digital", "analog", "signal", "threshold", "return", "documentation"],
    "invent-it": ["ability", "sense, decide, act", "design brief", "pseudo-code", "pin map", "mount", "calibration", "debug"],
    # ----- Grade 6 -----
    "hello-microbit": ["makecode", "block", "simulator", "drawer", "on start", "string", "event", "download"],
    "animate-it": ["animation", "forever block", "loop", "pause", "millisecond", "frame"],
    "rock-paper-scissors": ["random", "variable", "if block", "elif", "if / else"],
    "step-counter": ["counter", "variable", "accelerometer", "sensor", "battery pack", "event"],
    "coin-catcher": ["address", "sprite", "variable", "random", "if block", "elif"],
    "radio-hot-potato": ["radio", "radio group", "event", "variable", "random", "string"],
    "how-machines-learn": ["machine learning", "training", "model", "accelerometer", "action", "sample", "training data", "confidence"],
    "ai-gesture-remote": ["model", "gesture", "machine learning", "event block", "v2", "random", "variable"],
    "ai-fitness-coach": ["training", "action", "model", "training data", "sample", "variable", "accuracy", "bias"],
    "game-jam": ["game jam", "version 1", "bug", "playtesting", "iterate"],
}

# Some words have a second, everyday meaning ("call it row A", "a small frame", "hit the ground").
# ONLY_OWN: marked only in the lessons that list the word above.
# NOT_IN: {word: [lesson ids]} where the word is used in its other meaning, so it is not marked there.
# "show" (optional) is how the word is written on its card when it is not plain small letters, like LED.
ONLY_OWN = {"frame", "model"}
NOT_IN = {
    "call": ["blink-an-led", "ai-fitness-coach", "game-jam"],
    "gnd": ["coin-catcher"],
    "tune": ["night-light"],
    "sample": ["environment-sensor"],
    "action": ["invent-it", "game-jam"],
    "noise": ["making-music"],
    "pin": ["servo-robot", "dc-robot", "invent-it"],   # these lessons also have VEX pins
}
