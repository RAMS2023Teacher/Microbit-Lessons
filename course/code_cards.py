"""Code cards (the page /code-cards): one small card of code for each 7th grade lesson.

A team earns a lesson's card when it turns that lesson in. The cards stack up, so by Final Assembly the team has a
deck of code it already wrote once and can copy from when it programs the robot.

Rules for a card (tools/build.py checks them):

* The code comes from the card's own lesson. A card may not use a command (like `pins.pulse_in`) that the lesson, or a
  basics lesson before it, never showed. Change a lesson's code and its card together.
* Short: a name, one sentence, the code, and at most three tips. Written for 7th graders.
* "from_base" takes the code from robot_help.BASES (the same moves the Build help starter programs use), so the
  two can never disagree. "from_helper" does the same with robot_help.HELPERS.
* "per_base": the code is different on a servo robot and a DC motor robot (other pins, or moves that take a speed).
  The build makes both and the page shows the team's own.
* "free": every team has this card from the start.

None of this code has been run on a robot. It is the lessons' code, and the lessons say what was tested.
"""

JOBS = {
    "plan": {"icon": "🧩", "name": "PLAN", "about": "How the program is put together"},
    "tool": {"icon": "🧰", "name": "TOOL", "about": "Useful in any program"},
    "sense": {"icon": "👀", "name": "SENSE", "about": "The robot finds something out"},
    "decide": {"icon": "🧠", "name": "DECIDE", "about": "The robot chooses what to do"},
    "act": {"icon": "🦿", "name": "ACT", "about": "The robot does something"},
}

CARDS = [
    {"lesson": "invent-it", "free": True, "icon": "🧩", "name": "The robot program", "job": "plan",
     "does": "Every robot program has 3 sections. Your other cards go inside them.",
     "code": '''# 1. SETTINGS
too_close = 30

# 2. FUNCTIONS

# 3. MAIN LOOP: sense, decide, act
while True:
    basic.pause(50)
''',
     "use": ["Numbers you tune go in section 1.",
             "Each card's `def` goes in section 2.",
             "The loop at the bottom uses them: sense, decide, act."]},

    {"lesson": "name-badge", "icon": "🔘", "name": "Buttons and faces", "job": "tool",
     "does": "Run code when someone presses a button. Show a face or a word.",
     "code": '''def on_button_pressed_a():
    basic.show_icon(IconNames.HAPPY)
input.on_button_pressed(Button.A, on_button_pressed_a)

basic.show_string("Hi!")
''',
     "use": ["Button A can start your robot's job.",
             "A face shows what the robot is doing.",
             "Words scroll by with `basic.show_string`."]},

    {"lesson": "blink-an-led", "icon": "💡", "name": "Pin on, pin off", "job": "act",
     "does": "Turn a pin on, wait, and turn it off.",
     "code": '''pins.digital_write_pin(DigitalPin.P0, 1)
basic.pause(500)
pins.digital_write_pin(DigitalPin.P0, 0)
basic.pause(500)
''',
     "use": ["**1** is on. **0** is off.",
             "`basic.pause(500)` waits half a second.",
             "Change `P0` to the pin your light is on."]},

    {"lesson": "traffic-light", "icon": "🚦", "name": "Your own function", "job": "tool",
     "does": "Give a set of steps a name. Then run them with one line.",
     "code": '''def all_off():
    pins.digital_write_pin(DigitalPin.P0, 0)
    pins.digital_write_pin(DigitalPin.P1, 0)
    basic.clear_screen()

def red_light():
    all_off()
    pins.digital_write_pin(DigitalPin.P0, 1)

red_light()
''',
     "use": ["`def` makes a function. Its name runs every line inside.",
             "Give each robot job its own function, like `alarm()`.",
             "A function can use another function."]},

    {"lesson": "reaction-game", "icon": "🎯", "name": "Wired button, if and else", "job": "decide",
     "does": "Read a button on a pin. Do one thing or the other.",
     "code": '''pins.set_pull(DigitalPin.P1, PinPullMode.PULL_UP)

if pins.digital_read_pin(DigitalPin.P1) == 0:
    basic.show_icon(IconNames.HAPPY)
else:
    basic.show_icon(IconNames.SAD)
''',
     "use": ["A pressed button reads **0**.",
             "`if` runs when the check is true. `else` runs when it is not.",
             "`input.running_time()` is a stopwatch. It counts milliseconds."]},

    {"lesson": "making-music", "icon": "🎵", "name": "Sounds", "job": "act",
     "does": "Play a note. Play a siren with a loop.",
     "code": '''music.play_tone(262, 500)

for i in range(20):
    music.play_tone(400 + i * 30, 40)
for i in range(20):
    music.play_tone(970 - i * 30, 40)
''',
     "use": ["First number: how high the note is. Second number: how long.",
             "`for i in range(20):` repeats 20 times.",
             "Put the siren in a function. Call it when your robot finds something."]},

    {"lesson": "dodge-the-drop", "icon": "⚖️", "name": "Sense tilt", "job": "sense",
     "does": "Find out which way the micro:bit is tipped.",
     "code": '''x = input.acceleration(Dimension.X)
if x < -300:
    basic.show_arrow(ArrowNames.WEST)
elif x > 300:
    basic.show_arrow(ArrowNames.EAST)
''',
     "use": ["Flat is near 0. Tipped left is below 0. Tipped right is above 0.",
             "`elif` checks a second thing.",
             "Your robot can sound an alarm when it tips."]},

    {"lesson": "night-light", "icon": "🌙", "name": "Sense light", "job": "sense",
     "does": "Measure how bright it is. Do something when it gets dark.",
     "code": '''threshold = 90

light_level = input.light_level()
if light_level < threshold:
    pins.digital_write_pin(DigitalPin.P0, 1)
else:
    pins.digital_write_pin(DigitalPin.P0, 0)
''',
     "use": ["**0** is dark. **255** is very bright.",
             "Pick a `threshold` between your room's dark number and bright number.",
             "The light sensor is the LED display. Do not cover it."]},

    {"lesson": "distance-detector", "icon": "👀", "name": "Measure distance", "job": "sense", "per_base": True,
     "does": "Find out how far away something is, in centimeters.",
     "from_helper": "distance",
     "code": '''
cm = distance()
''',
     "use": ["**0** means a loose wire, or nothing came back.",
             "On the robot the sensor has new pins. This card has your robot's pins.",
             "Use it like this: `if cm > 0 and cm < 20:`"]},

    {"lesson": "heartbeat-monitor", "icon": "❤️", "name": "Count heartbeats", "job": "sense",
     "does": "Count beats for 15 seconds. Get beats per minute.",
     "code": '''threshold = 550

def measure():
    beats = 0
    was_above = False
    start = input.running_time()
    while input.running_time() - start < 15000:
        signal = pins.analog_read_pin(AnalogPin.P0)
        if signal > threshold and not was_above:
            led.plot(2, 2)
            beats += 1
            was_above = True
        elif signal < threshold:
            led.unplot(2, 2)
            was_above = False
        basic.pause(20)
    return beats * 4

bpm = measure()
''',
     "use": ["Put in your own `threshold` from the lesson.",
             "Keep the finger still for all 15 seconds.",
             "Have the Sense light card too? Rename one `threshold`."]},

    {"lesson": "servo-robot", "base": "servo", "icon": "🦿", "name": "Servo moves", "job": "act",
     "does": "Drive, turn and stop a robot with two servos.",
     "from_base": "servo",
     "use": ["Put in **your** numbers from the lesson.",
             "A move keeps going until you call `stop()`.",
             "Drive for a time: `forward()`, then `basic.pause(1000)`, then `stop()`."]},

    {"lesson": "dc-robot", "base": "dc", "icon": "🏎️", "name": "DC motor moves", "job": "act",
     "does": "Drive, turn and stop a robot with two DC motors.",
     "from_base": "dc",
     "use": ["Put in **your** numbers from the lesson.",
             "`forward(power)` drives. A bigger `power` is faster.",
             "A move keeps going until you call `stop()`."]},

    {"lesson": "robot-eyes", "icon": "🚧", "name": "Dodge obstacles", "job": "decide", "per_base": True,
     "does": "Drive until something is close. Then back up and turn.",
     "code": '''def avoid():
    stop()
    basic.show_icon(IconNames.SURPRISED)
    backward()
    basic.pause(400)
    turn_right()
    basic.pause(turn_time)
    stop()
    basic.show_icon(IconNames.HAPPY)

while True:
    cm = distance()
    if cm > 0 and cm < 20:
        avoid()
    else:
        forward()
    basic.pause(50)
''',
     "use": ["Needs two more cards: your moves and Measure distance.",
             "Change **20** to turn sooner or later.",
             "Change what `avoid()` does. Make it yours."]},

    {"lesson": "radio-messenger", "icon": "📡", "name": "Radio messages", "job": "tool",
     "does": "Send a message from one micro:bit to another.",
     "code": '''radio.set_group(7)

def on_button_pressed_a():
    radio.send_string("L")
input.on_button_pressed(Button.A, on_button_pressed_a)

def on_received_string(receivedString):
    if receivedString == "L":
        basic.show_arrow(ArrowNames.WEST)
    elif receivedString == "S":
        basic.show_icon(IconNames.NO)
radio.on_received_string(on_received_string)
''',
     "use": ["Both micro:bits need the same group number.",
             "Each team uses its own group number.",
             "On the robot, swap the arrow for a move, like `turn_left()`."]},

    {"lesson": "environment-sensor", "icon": "🌱", "name": "Wet or dry", "job": "sense",
     "does": "Ask the soil sensor one question: is it dry?",
     "code": '''dry_below = 400

def is_dry():
    if pins.analog_read_pin(AnalogPin.P1) < dry_below:
        return True
    else:
        return False
''',
     "use": ["Use it like this: `if is_dry():`",
             "Put in your own `dry_below` from the lesson.",
             "The sensor's S wire goes on pin 1."]},

    {"lesson": "pick-a-sensor", "icon": "🧰", "name": "My own sensor", "job": "sense",
     "does": "Ask your sensor one question: did it sense something?",
     "code": '''def sensed():
    if pins.digital_read_pin(DigitalPin.P1) == 0:
        return True
    else:
        return False
''',
     "use": ["Use it like this: `if sensed():`",
             "Some sensors give 0 when they sense. Some give 1. Use what you tested.",
             "Change `P1` to your sensor's pin."]},
]

CODE_CARDS = {"course": "g7", "jobs": JOBS, "cards": CARDS}
