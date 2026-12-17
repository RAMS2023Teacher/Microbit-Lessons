"""Build help for the robot build (the page /robot-help): where the parts are in the room, the building rules,
a video library, and a walkthrough with starter code for every challenge.

* SHELVES: photos of the VEX shelves (hardware/vexiq/pictures/lab/<photo>.webp) with what is on each one. They are
  photos of ONE room (RAMS, December 2026). Another school replaces the photos and the words.
* VIDEOS: links only. They were found by a web search on 14 December 2026 and could NOT be opened from where this was
  written, so nobody has watched them for this course yet. Watch each one before a class uses it, and delete or swap
  any that does not fit. "from" says where the link goes, not who made the video.
* GUIDES: one for each challenge in rules.ROBOT["challenges"] (the build checks that). The starter code is put together
  by tools/build.py: a base for the team's motors (BASES), the helpers the guide lists in "uses", then the guide's
  own "code". The code is written with moves that take no input, like forward(). For a DC motor robot the build
  rewrites them to forward(power). None of the starter code has been run on a robot: the numbers are guesses that
  every team tunes on the floor, which the walkthrough tells them to do.
"""

SHELVES = [
    {"photo": "station-6", "tall": True, "short": "Station 6", "title": "Station 6: the Body Shop",
     "where": "The shelf with the sign: Parts Station 6. Start here.",
     "items": ["**Top shelf:** gears. Most robots do not need them.",
               "**Shelf 2:** pins (red-lid boxes) and pin removers (black bin).",
               "**Shelves 3 and 4:** VEX motors, sensors and cables. Leave these. Your robot uses the micro:bit.",
               "**Bottom shelf:** blocks and ramps for building a course."],
     "tip": "Can't find a printed mount? Ask your teacher."},
    {"photo": "pins", "short": "Pins", "title": "The pins",
     "where": "Station 6, shelf 2. Boxes with red lids. The size is on the box.",
     "items": ["**1x1** joins 2 pieces, like a mount on a beam. You will use this one most.",
               "**2x1** joins 3 pieces. Your test chassis uses four of these.",
               "**2x2** joins 4 pieces."],
     "tip": "Push a pin in until it clicks."},
    {"photo": "pin-removers", "short": "Pin removers", "title": "The pin removers",
     "where": "Station 6, shelf 2. The black bin on the right.",
     "items": ["Put the tip over the pin.",
               "Squeeze and pull.",
               "Put the tool back in its bin."],
     "tip": "Never use teeth, pencils or scissors."},
    {"photo": "beams-shelf", "tall": True, "short": "Beams and plates", "title": "Beams, plates and connectors",
     "where": "The shelf to the right of Station 6.",
     "items": ["**Top shelves:** corner connectors. They join pieces at a corner.",
               "**Blue bins:** standoffs. They hold two pieces apart.",
               "**Shelf 3:** big plates. A big plate makes a good robot floor.",
               "**Shelf 4:** beams. A 2x8 beam is 2 holes wide and 8 holes long.",
               "**Bottom shelf:** angle beams and rubber belts."]},
    {"photo": "small-parts", "short": "Tiny parts", "title": "The small parts drawers",
     "where": "The black cabinet of little drawers, left of the pins.",
     "items": ["Shafts, standoffs, spacers, washers and caps are here.",
               "Read the label. Open one drawer at a time.",
               "Put spare pieces back in the same drawer."]},
]

RULES = [
    {"icon": "🔋", "title": "Batteries go in last", "text": "No batteries until every wire is connected. Take them out at the end."},
    {"icon": "🧺", "title": "Take only what you need", "text": "Read the step. Get those parts. No extras."},
    {"icon": "📌", "title": "Pins click in", "text": "Push until it clicks. Use a pin remover to take one out."},
    {"icon": "🧩", "title": "Mount first, part second", "text": "Pin the mount to the robot. Then click the motor or board in."},
    {"icon": "🚫", "title": "Leave the VEX electronics", "text": "VEX Brains, motors, sensors and cables stay on the shelf."},
    {"icon": "↩️", "title": "Put everything back", "text": "Each part goes in the bin with its name on it."},
    {"icon": "🔍", "title": "Check the pin size", "text": "1x1 and 2x1 look alike. Match it to one in the box."},
]

# Found by web search, not watched (see the top of this file).
VIDEOS = [
    {"group": "Start here", "title": "How to Build with VEX IQ Beams and Pins", "from": "YouTube",
     "url": "https://www.youtube.com/watch?v=nMKz93yBLZY", "about": "How beams and pins snap together."},
    {"group": "Start here", "title": "Understanding connector pins", "from": "YouTube",
     "url": "https://www.youtube.com/watch?v=3Ulp8BWq5IM", "about": "Which pin to use."},
    {"group": "Start here", "title": "How to Read VEX IQ Build Instructions", "from": "YouTube",
     "url": "https://www.youtube.com/watch?v=k71WozhoBBg", "about": "How to read VEX building pictures."},
    {"group": "Start here", "title": "Understanding the VEX IQ Plastic Construction System", "from": "VEX Library",
     "url": "https://kb.vex.com/hc/en-us/articles/360035592872-Plastic-Construction-System-Construction-VEX-IQ",
     "about": "A VEX page about how the pieces fit."},
    {"group": "Make it strong", "title": "Using VEX IQ Connectors to Strengthen and Structure Your Builds", "from": "YouTube",
     "url": "https://www.youtube.com/watch?v=EawWn-ioV-0", "about": "Use corner connectors so your robot does not wobble."},
    {"group": "Make it strong", "title": "Applying VEX IQ Standoffs: Build Taller and Stronger", "from": "YouTube",
     "url": "https://www.youtube.com/watch?v=pl9drDjMwgE", "about": "Use standoffs to add a second level."},
    {"group": "Make it strong", "title": "Understanding VEX IQ Beams and Plates", "from": "VEX Library",
     "url": "https://kb.vex.com/hc/en-us/articles/360035955191-Beams-and-Plates-Construction-VEX-IQ",
     "about": "A VEX page that shows every beam and plate."},
    {"group": "Make it strong", "title": "Understanding VEX IQ Pins, Connectors and Standoffs", "from": "VEX Library",
     "url": "https://kb.vex.com/hc/en-us/articles/360035955131-Connectors-and-Standoffs-Construction-VEX-IQ",
     "about": "A VEX page that shows every pin, connector and standoff."},
    {"group": "Take it apart", "title": "VEX IQ Tip: How to Remove Connector Pins", "from": "YouTube",
     "url": "https://www.youtube.com/watch?v=pfYsrDT2bss", "about": "How to get a stuck pin out."},
    {"group": "Take it apart", "title": "Removing Pins from VEX IQ Beams and Plates", "from": "VEX STEM Labs",
     "url": "https://education.vex.com/stemlabs/iq/stem-labs/turning/removing-pins-from-vex-iq-beams-and-plates",
     "about": "A VEX page: push a pin out with a beam."},
    {"group": "A whole robot", "title": "VEX IQ BaseBot Assembly", "from": "YouTube",
     "url": "https://www.youtube.com/watch?v=FjkT8jdOeyA",
     "about": "Watch a VEX robot get built. Copy the frame only. Your robot uses the micro:bit."},
    {"group": "A whole robot", "title": "Building Your First Robot with VEX IQ (2nd gen)", "from": "VEX Library",
     "url": "https://kb.vex.com/hc/en-us/articles/4463836707476-Building-Your-First-Robot-with-VEX-IQ-2nd-gen",
     "about": "VEX's first robot build, with a video."},
]

# ---------------------------------------------------------------- starter code: the parts every program shares
BASES = {
    "servo": {
        "name": "Servo robot", "lesson": "servo-robot", "video": ["driver-board"],
        "wire": ["Left servo: column **2**.",
                 "Right servo: column **8**.",
                 "Battery pack: red to **VM**, black to **G**."],
        "wire_eyes": "Ultrasonic sensor: VCC to 3V, Trig to S of **15**, Echo to S of **14**, GND to G.",
        "trig": "P15", "echo": "P14",
        "code": '''# ---- 1. SETTINGS: put in YOUR numbers from Servo Motors
left_stop = 90
right_stop = 90
speed = 90
turn_time = 500          # time for a quarter turn

# ---- 2. MOVES: from Servo Motors (left servo on 2, right servo on 8)
def forward():
    pins.servo_write_pin(AnalogPin.P2, left_stop + speed)
    pins.servo_write_pin(AnalogPin.P8, right_stop - speed)

def backward():
    pins.servo_write_pin(AnalogPin.P2, left_stop - speed)
    pins.servo_write_pin(AnalogPin.P8, right_stop + speed)

def turn_left():
    pins.servo_write_pin(AnalogPin.P2, left_stop - speed)
    pins.servo_write_pin(AnalogPin.P8, right_stop - speed)

def turn_right():
    pins.servo_write_pin(AnalogPin.P2, left_stop + speed)
    pins.servo_write_pin(AnalogPin.P8, right_stop + speed)

def stop():
    pins.servo_write_pin(AnalogPin.P2, left_stop)
    pins.servo_write_pin(AnalogPin.P8, right_stop)
'''},
    "dc": {
        "name": "DC motor robot", "lesson": "dc-robot", "video": ["driver-board", "dc-motor"],
        "wire": ["Left motor: screw terminals **A1** and **A2**.",
                 "Right motor: screw terminals **B1** and **B2**.",
                 "Battery pack: red to **VM**, black to **G**."],
        "wire_eyes": "Ultrasonic sensor: VCC to 3V, Trig to S of **14**, Echo to S of **2**, GND to G.",
        "trig": "P14", "echo": "P2",
        "code": '''# ---- 1. SETTINGS: put in YOUR numbers from DC Motors
left_extra = 0
right_extra = 0
turn_time = 400          # time for a quarter turn
power = 600              # how fast it drives

# ---- 2. MOVES: from DC Motors (left motor A1 A2, right motor B1 B2)
def left_forward(speed):
    pins.digital_write_pin(DigitalPin.P12, 0)
    pins.analog_write_pin(AnalogPin.P13, speed)

def left_back(speed):
    pins.digital_write_pin(DigitalPin.P13, 0)
    pins.analog_write_pin(AnalogPin.P12, speed)

def right_forward(speed):
    pins.digital_write_pin(DigitalPin.P16, 0)
    pins.analog_write_pin(AnalogPin.P15, speed)

def right_back(speed):
    pins.digital_write_pin(DigitalPin.P15, 0)
    pins.analog_write_pin(AnalogPin.P16, speed)

def forward(speed):
    left_forward(speed + left_extra)
    right_forward(speed + right_extra)

def backward(speed):
    left_back(speed)
    right_back(speed)

def turn_left(speed):
    left_back(speed)
    right_forward(speed)

def turn_right(speed):
    left_forward(speed)
    right_back(speed)

def stop():
    pins.digital_write_pin(DigitalPin.P13, 0)
    pins.digital_write_pin(DigitalPin.P12, 0)
    pins.digital_write_pin(DigitalPin.P15, 0)
    pins.digital_write_pin(DigitalPin.P16, 0)
'''},
}

# Helpers a guide can ask for in "uses". TRIG and ECHO become the base's pins.
HELPERS = {
    "drive": '''def drive(ms):               # drive forward for a time, then stop
    forward()
    basic.pause(ms)
    stop()
    basic.pause(200)
''',
    "quarter_left": '''def quarter_left():
    turn_left()
    basic.pause(turn_time)
    stop()
    basic.pause(200)
''',
    "quarter_right": '''def quarter_right():
    turn_right()
    basic.pause(turn_time)
    stop()
    basic.pause(200)
''',
    "distance": '''def distance():              # from Distance Detector: how far away, in cm
    pins.digital_write_pin(DigitalPin.TRIG, 0)
    control.wait_micros(2)
    pins.digital_write_pin(DigitalPin.TRIG, 1)
    control.wait_micros(10)
    pins.digital_write_pin(DigitalPin.TRIG, 0)
    echo = pins.pulse_in(DigitalPin.ECHO, PulseValue.HIGH)
    return Math.round(echo / 58)
''',
    "approach": '''def approach():              # creep forward until something is close, then stop
    cm = distance()
    while cm == 0 or cm > stop_at:
        forward()
        basic.pause(50)
        cm = distance()
    stop()
''',
}

# Written for 7th graders: short sentences, plain words, at most four things in a list. "stages", "watch" and "swap"
# are pairs: a few words the student sees first, then one or two sentences. Keep it that short when you add to it.
GUIDES = {
    "night-guard": {
        "goal": "Drive one lap around the treasure. Stop and sound the alarm for an intruder or the dark.",
        "robot": ["Ultrasonic sensor on the front, pointing straight ahead.",
                  "micro:bit on top, where light can reach its screen.",
                  "Nothing sticks out past the wheels."],
        "wire": [],
        "uses": ["quarter_left", "distance"],
        "stages": [["Drive the lap", "Press A. Nothing in the way. It should end near the start box."],
                   ["Test the intruder", "Hold a box in front. It must stop and sound the alarm."],
                   ["Test the dark", "Cover the micro:bit with a box. It must stop and sound the alarm."]],
        "tune": [["turn_time", "How long it turns at a corner. Turns too far? Make it smaller."],
                 ["side_time", "How long it drives along one wall. Hits the next wall? Make it smaller."],
                 ["too_close", "How near an intruder is, in cm. Alarm at the walls? Make it smaller."]],
        "watch": [["The alarm goes off at every corner", "The sensor sees the wall. Make `too_close` or `side_time` smaller."],
                  ["The alarm never stops", "Something is too close, or the room got darker. Move things away. Then press reset and start again."],
                  ["It does not notice the dark", "Keep your hand off the micro:bit when you press A. It measures the room's light then."]],
        "swap": [["We did not choose See in the dark", "Delete the two light lines in `danger()`."],
                 ["We did not choose Make it see", "Delete the three distance lines in `danger()`."]],
        "code": '''# ---- 3. NIGHT GUARD: press A to start the patrol
side_time = 1500         # time to drive one side of the room
too_close = 12           # in cm: something nearer than this is an intruder
dark_below = 0           # set from the room's light when the patrol starts

def alarm():
    stop()
    basic.show_icon(IconNames.ANGRY)
    music.play_tone(Note.C5, 200)
    music.play_tone(Note.G, 200)
    basic.clear_screen()

def danger():                # SENSE and DECIDE: is something wrong?
    cm = distance()
    if cm > 0 and cm < too_close:
        return True
    if input.light_level() < dark_below:
        return True
    return False

def patrol(ms):              # drive one side, checking for danger all the way
    driven = 0
    while driven < ms:
        if danger():
            alarm()
        else:
            forward()
            basic.pause(50)
            driven += 50
    stop()
    basic.pause(200)

def on_button_pressed_a():
    global dark_below
    basic.pause(1000)                          # time to take your hand away
    dark_below = input.light_level() / 2       # half the room's light counts as dark
    for i in range(4):
        patrol(side_time)
        quarter_left()
    basic.show_icon(IconNames.YES)
input.on_button_pressed(Button.A, on_button_pressed_a)

stop()
input.light_level()          # the first light reading is always 0, so take it now
'''},
    "plant-helper": {
        "goal": "Drive down the canyon. Stop in the test station. Take a reading and show the answer.",
        "robot": ["Your sensor on a long wire, so it can reach the sample.",
                  "micro:bit screen where your team can see it."],
        "wire": ["Soil sensor: G to G, V to 3V, S to S of **1**."],
        "uses": ["drive"],
        "stages": [["Drive the canyon", "Press A. It should stop inside the test station and not touch a wall."],
                   ["Test the sensor", "When the target shows, you have 5 seconds. Put the sensor on the dry sample. Then try the wet one."],
                   ["Run it from the start", "A teammate at the start box reads the answer from the robot."]],
        "tune": [["lane_time", "How long it drives. Goes too far? Make it smaller."],
                 ["dry_below", "Your number from Plant Doctor. Below it means dry."],
                 ["section 1", "Curves into a wall? Fix your motor numbers at the top. They come from your motor lesson."]],
        "watch": [["It always says dry, or always says wet", "Show the reading for each sample with `basic.show_number`. Set `dry_below` between the two numbers."],
                  ["It curves into a wall", "Copy your numbers from the motor lesson into section 1."],
                  ["No sound", "A micro:bit V1 needs a buzzer on pin 0, like in Making Music."]],
        "swap": [["We used a sensor from Pick a Sensor", "Swap `is_dry()` for your own function. Change the pin to your sensor's pin."],
                 ["We want it to stop by itself", "Look at the Delivery bot guide. Copy `distance()`, `approach()` and `stop_at` from its code."]],
        "code": '''# ---- 3. ENVIRONMENT ROBOT: press A to start. The soil sensor is on pin 1
lane_time = 3000         # time to drive down the canyon
dry_below = 400          # YOUR number from Plant Doctor

def is_dry():                # SENSE and DECIDE
    if pins.analog_read_pin(AnalogPin.P1) < dry_below:
        return True
    else:
        return False

def report():                # ACT: a picture and a sound for each answer
    if is_dry():
        basic.show_icon(IconNames.SAD)
        music.play_tone(Note.C, 600)           # one low note: dry
    else:
        basic.show_icon(IconNames.HAPPY)
        music.play_tone(Note.C5, 200)          # two high notes: wet
        music.play_tone(Note.C5, 200)

def on_button_pressed_a():
    basic.clear_screen()
    drive(lane_time)                           # down the canyon, then stop
    basic.show_icon(IconNames.TARGET)          # put the sensor on the sample now
    basic.pause(5000)
    report()
input.on_button_pressed(Button.A, on_button_pressed_a)

stop()
'''},
    "rescue-bot": {
        "goal": "Zigzag around the rubble. Stop at the patient. Radio the base robot.",
        "robot": ["Ultrasonic sensor on the front, low, pointing straight ahead.",
                  "A second micro:bit for the base robot."],
        "wire": [],
        "uses": ["drive", "quarter_left", "quarter_right", "distance", "approach"],
        "stages": [["Test the radio", "Wheels in the air. Put the base program on the second micro:bit. Press A and hold your hand in front of the sensor. After about 10 seconds the wheels stop and the base shows a heart."],
                   ["Drive one leg at a time", "Get leg 1 right. Then add leg 2. Then leg 3."],
                   ["Add the patient", "On the last leg it must stop by itself, before it touches the patient."],
                   ["Run the whole rescue", "Press A. Then nobody touches either robot."]],
        "tune": [["turn_time", "Fix this first. A bad turn spoils every leg after it."],
                 ["leg1_time, leg2_time, leg3_time", "How long each leg is. Fix them one at a time."],
                 ["stop_at", "How far from the patient it stops, in cm."]],
        "watch": [["The base does nothing", "Both programs need the same number in `radio.set_group`. Each team uses its own number."],
                  ["It stops in the wrong place", "The sensor sees a wall. Point it straight ahead, or make `stop_at` smaller."],
                  ["It does not stop at the patient", "A soft toy is hard to see. Stand a book up behind the patient."]],
        "swap": [["We chose Heartbeat Monitor, not the ultrasonic sensor", "Use `drive(leg4_time)` for the last leg. Then call your `measure()` with a finger on the sensor before you send."],
                 ["We want different messages", "Send `\"PULSE\"` or `\"NO PULSE\"`. Give the base an `elif` for each one."]],
        "extra": [{"title": "The base robot's program", "note": "Put this on the second micro:bit. It needs no motors.",
                   "code": '''radio.set_group(7)       # the same number as your rescue robot

def on_received_string(receivedString):
    if receivedString == "HELP":
        basic.show_icon(IconNames.HEART)
        music.play_tone(Note.C5, 300)
        music.play_tone(Note.C5, 300)
radio.on_received_string(on_received_string)

basic.show_icon(IconNames.SMALL_SQUARE)        # ready and waiting
'''}],
        "code": '''# ---- 3. RESCUE BOT: press A to start
radio.set_group(7)       # your team's own number. The base robot uses the same one
leg1_time = 1500         # from the start box to past the first wall
leg2_time = 2000         # up, past the end of the first wall
leg3_time = 1800         # across, to above the patient
stop_at = 15             # in cm: stop this far from the patient

def on_button_pressed_a():
    drive(leg1_time)
    quarter_left()
    drive(leg2_time)
    quarter_right()
    drive(leg3_time)
    quarter_right()
    approach()                                 # into the patient zone, and stop before the patient
    basic.show_icon(IconNames.HEART)
    radio.send_string("HELP")                  # call the base robot
input.on_button_pressed(Button.A, on_button_pressed_a)

stop()
'''},
    "delivery-bot": {
        "goal": "Carry the package down the street. Turn the corner. Stop in the house and signal.",
        "robot": ["A flat spot for the package, with a low edge so it cannot slide off.",
                  "Ultrasonic sensor on the front, below the package, pointing straight ahead."],
        "wire": [],
        "uses": ["drive", "quarter_left", "distance", "approach"],
        "stages": [["Drive the street, no package", "It should stop at the corner."],
                   ["Add the turn and the house", "It must stop inside the house by itself, before the wall."],
                   ["Add the package", "Falls off? Drive slower or build a better edge."],
                   ["Do it 3 times", "It should work every time."]],
        "tune": [["street_time", "How long it drives before the corner."],
                 ["turn_time", "How long it turns at the corner."],
                 ["stop_at", "How far from the back wall it stops, in cm."],
                 ["speed or power", "Package slides? Make it smaller."]],
        "watch": [["It stops in the street", "The sensor sees a side wall. Point it straight ahead, or make `stop_at` smaller."],
                  ["It hits the back wall", "Make `stop_at` bigger, or drive slower."],
                  ["No sound when it arrives", "A micro:bit V1 needs a buzzer on pin 0, like in Making Music."]],
        "swap": [["We chose Sense tilt too", "In `approach()`, check `input.acceleration(Dimension.X)`. Sound an alarm if the robot tips."]],
        "code": '''# ---- 3. DELIVERY BOT: press A to start
street_time = 3000       # time to drive the first street
stop_at = 20             # in cm: stop this far from the wall behind the house

def arrived():               # ACT: tell everyone the package is here
    basic.show_icon(IconNames.YES)
    music.play_tone(Note.C, 150)
    music.play_tone(Note.E, 150)
    music.play_tone(Note.G, 150)
    music.play_tone(Note.C5, 300)

def on_button_pressed_a():
    basic.clear_screen()
    drive(street_time)                         # the first street
    quarter_left()                             # the corner
    approach()                                 # up to the house, and stop before the wall
    arrived()
input.on_button_pressed(Button.A, on_button_pressed_a)

stop()
'''},
    "robot-pet": {
        "goal": "Do three tricks. A different sensor starts each one. Stay in the pen.",
        "robot": ["Ultrasonic sensor on the front, like a nose.",
                  "micro:bit where people can see its face.",
                  "Pin every part on well. This robot gets picked up."],
        "wire": [],
        "uses": ["distance"],
        "stages": [["Test one trick at a time", "Hand close: it backs away. Tilt it: it spins. Cover it: it sleeps."],
                   ["Make the tricks yours", "Change the face, the sound and the move in each trick."],
                   ["Practice the show", "One minute, inside the pen. Decide who does what."]],
        "tune": [["too_close", "How near your hand must be, in cm."],
                 ["the pause in each trick", "Keep moves short, or the pet hits the pen wall."],
                 ["500 in the tilt check", "Smaller means a gentle tilt is enough."]],
        "watch": [["It keeps backing away", "The pen wall is close. Make `too_close` smaller, or start in the middle."],
                  ["It spins when nobody tilts it", "The micro:bit is not lying flat. Change the tilt check to match."],
                  ["It sleeps when the lights are on", "Your hand was over it at the start. Restart with hands away."]],
        "swap": [["We chose Radio Messenger", "Add a trick that starts in `on_received_string`, like coming when called."],
                 ["We have no ultrasonic sensor", "Delete `shy()` and its two lines in the loop. Add a different trick."]],
        "code": '''# ---- 3. ROBOT PET: it starts by itself. Keep your hands away for the first second
too_close = 15           # in cm: this near, and the pet gets shy
dark_below = 0           # set from the room's light at the start

def shy():                   # trick 1: someone comes close
    basic.show_icon(IconNames.SURPRISED)
    backward()
    basic.pause(400)
    stop()

def dizzy():                 # trick 2: someone tilts it
    basic.show_icon(IconNames.ANGRY)
    music.play_tone(Note.G, 150)
    turn_right()
    basic.pause(turn_time * 2)
    stop()

def sleepy():                # trick 3: it gets dark
    stop()
    basic.show_icon(IconNames.ASLEEP)
    music.play_tone(Note.C, 600)

stop()
input.light_level()          # the first light reading is always 0, so take it now
basic.pause(1000)
dark_below = input.light_level() / 2
while True:
    cm = distance()                            # SENSE
    tilt = input.acceleration(Dimension.X)
    if cm > 0 and cm < too_close:              # DECIDE: the most urgent check first
        shy()                                  # ACT
    elif tilt > 500 or tilt < -500:
        dizzy()
    elif input.light_level() < dark_below:
        sleepy()
    else:
        basic.show_icon(IconNames.HAPPY)
    basic.pause(100)
'''},
    "own": {
        "goal": "Your own job. The program is one loop: sense, decide, act.",
        "robot": ["Each sensor where it can sense its target.",
                  "micro:bit where you can reach buttons A and B."],
        "wire": ["Each sensor on the pin from your pin map."],
        "uses": ["drive", "quarter_left", "quarter_right"],
        "stages": [["Try the pretend sensor", "Press A to start. Hold B: the robot reacts. Let go: it carries on."],
                   ["Use your real sensor", "Change `sense()` to use your sensor. Test it."],
                   ["Make it do your job", "Change `react()` and `carry_on()`."],
                   ["Run your three checks", "The ones your teacher agreed to."]],
        "tune": [["turn_time", "How long a quarter turn takes."],
                 ["the number in your sensor's check", "Show the reading with `basic.show_number`. Pick a number between the two cases."]],
        "watch": [["A red error mark on a function", "That function is not in this project. Paste its `def` above the line that uses it."],
                  ["It always reacts, or never reacts", "Show the sensor's reading. Pick a better number."],
                  ["Two parts on the same pin", "Check your pin map. Move one part and change its code."]],
        "swap": [["We need to drive a set path", "Use `drive(1000)`, `quarter_left()` and `quarter_right()` inside `carry_on()` or `react()`."]],
        "code": '''# ---- 3. YOUR CHALLENGE: press A to start. Button B is a pretend sensor for now
def sense():                 # SENSE: swap this for YOUR sensor's function
    return input.button_is_pressed(Button.B)

def react():                 # ACT: what your robot does when it senses something
    stop()
    basic.show_icon(IconNames.SURPRISED)

def carry_on():              # ACT: what it does the rest of the time
    basic.clear_screen()
    forward()

stop()
while not input.button_is_pressed(Button.A):
    basic.pause(20)
while True:
    if sense():                                # DECIDE
        react()
    else:
        carry_on()
    basic.pause(50)
'''},
}

ROBOT_HELP = {"course": "g7", "shelves": SHELVES, "rules": RULES, "videos": VIDEOS, "bases": BASES, "helpers": HELPERS, "guides": GUIDES}
