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
    {"photo": "station-6", "tall": True, "title": "Station 6: the Body Shop",
     "where": "Start here. It is the shelf with the sign that says Parts Station 6.",
     "items": ["**Top shelf:** gears, sprockets and shock absorbers. Most robots do not need them.",
               "**Second shelf:** the pins, in small boxes with red lids. The pin removers are in the black bin on the right.",
               "**Third and fourth shelves:** VEX cables, VEX sensors and VEX motors. Leave them there. Your robot's brain is the micro:bit.",
               "**Bottom shelf:** blocks, rubber bands and ramps. Use them to build a course.",
               "The printed mounts live at this station too. Ask your teacher if you cannot find them."]},
    {"photo": "pins", "title": "The pins",
     "where": "Second shelf of Station 6, in the boxes with red lids. The size is written on each box.",
     "items": ["**1x1** is the short pin. It joins two pieces.",
               "**2x1** has one long end. It joins three pieces.",
               "**2x2** is long at both ends. It joins four pieces.",
               "A printed mount on a beam is two pieces, so it takes a **1x1** pin.",
               "Push a pin in until it clicks. Two pins hold a motor mount. Use four or more for a big tray."]},
    {"photo": "pin-removers", "title": "The pin removers",
     "where": "Second shelf of Station 6, in the black bin on the right.",
     "items": ["A pin remover pulls a pin out. Put its tip over the head of the pin, squeeze the handles and pull.",
               "No pin remover free? Press the end of a beam against the back of the pin. That pushes it part of the way out.",
               "Never use your teeth, a pencil or scissors.",
               "Put the pin remover back in its bin when you finish."]},
    {"photo": "beams-shelf", "tall": True, "title": "Beams, plates and connectors",
     "where": "The shelf to the right of Station 6.",
     "items": ["**Top two shelves:** corner connectors. They join two pieces at a right angle.",
               "**Second shelf, on the right:** standoffs, in the blue bins. A standoff holds two pieces apart.",
               "**Third shelf:** the big plates (2x20, 4x12 and 4x4) and the short beams. A big plate makes a good deck for a robot.",
               "**Fourth shelf:** the beams, from 1x6 to 2x16. The label counts the holes: a 2x8 is 2 holes wide and 8 long.",
               "**Bottom shelf:** angle beams, rubber belts and pulleys."]},
    {"photo": "small-parts", "title": "The small parts drawers",
     "where": "The black cabinet of little drawers, on the shelf to the left of the pins.",
     "items": ["Shafts, standoffs, spacers, collars, washers and caps live here. Every drawer has a label.",
               "Read the label before you open a drawer. Open one drawer at a time.",
               "Take only the pieces you need now. These parts are tiny and easy to lose.",
               "A spare piece goes back in the drawer with the same label, not in the nearest one."]},
]

RULES = [
    {"icon": "🧺", "title": "Take what today's step needs", "text": "Read the step first. Then get those parts, and no more."},
    {"icon": "📌", "title": "Pins click in, the pin remover pulls them out", "text": "Push a pin until it clicks. To take a build apart, use a pin remover from the black bin."},
    {"icon": "🧩", "title": "Pin the mount on first", "text": "Some holes hide under the part. Pin the mount to the robot, then click the motor or board into it."},
    {"icon": "🚫", "title": "VEX electronics stay on the shelf", "text": "The VEX Brains, motors, sensors and cables are not for this robot. Yours runs on the micro:bit."},
    {"icon": "↩️", "title": "Everything goes back where it came from", "text": "Each part goes in the bin with its name on it. Pins go in the box with their size on it."},
    {"icon": "🔍", "title": "Check the size before you put a pin back", "text": "A 1x1 and a 2x1 look alike. Hold the pin next to one from the box."},
]

# Found by web search, not watched (see the top of this file).
VIDEOS = [
    {"group": "Building basics", "title": "How to Build with VEX IQ Beams and Pins", "from": "YouTube",
     "url": "https://www.youtube.com/watch?v=nMKz93yBLZY", "about": "Beams and pins make the frame that everything else hangs from."},
    {"group": "Building basics", "title": "Understanding connector pins", "from": "YouTube",
     "url": "https://www.youtube.com/watch?v=3Ulp8BWq5IM", "about": "Which pin joins what."},
    {"group": "Building basics", "title": "How to Read VEX IQ Build Instructions", "from": "YouTube",
     "url": "https://www.youtube.com/watch?v=k71WozhoBBg", "about": "How VEX's step-by-step building pictures work."},
    {"group": "Building basics", "title": "Understanding the VEX IQ Plastic Construction System", "from": "VEX Library",
     "url": "https://kb.vex.com/hc/en-us/articles/360035592872-Plastic-Construction-System-Construction-VEX-IQ",
     "about": "VEX's own page on how the pieces are sized and how they snap together."},
    {"group": "Making it strong", "title": "Using VEX IQ Connectors to Strengthen and Structure Your Builds", "from": "YouTube",
     "url": "https://www.youtube.com/watch?v=EawWn-ioV-0", "about": "Corner connectors, for a body that does not wobble."},
    {"group": "Making it strong", "title": "Applying VEX IQ Standoffs: Build Taller and Stronger", "from": "YouTube",
     "url": "https://www.youtube.com/watch?v=pl9drDjMwgE", "about": "Standoffs fill gaps and hold a second layer up."},
    {"group": "Making it strong", "title": "Understanding VEX IQ Beams and Plates", "from": "VEX Library",
     "url": "https://kb.vex.com/hc/en-us/articles/360035955191-Beams-and-Plates-Construction-VEX-IQ",
     "about": "VEX's own page on every beam and plate."},
    {"group": "Making it strong", "title": "Understanding VEX IQ Pins, Connectors and Standoffs", "from": "VEX Library",
     "url": "https://kb.vex.com/hc/en-us/articles/360035955131-Connectors-and-Standoffs-Construction-VEX-IQ",
     "about": "VEX's own page on every pin, connector and standoff."},
    {"group": "Taking it apart", "title": "VEX IQ Tip: How to Remove Connector Pins", "from": "YouTube",
     "url": "https://www.youtube.com/watch?v=pfYsrDT2bss", "about": "Getting a stuck pin out."},
    {"group": "Taking it apart", "title": "Removing Pins from VEX IQ Beams and Plates", "from": "VEX STEM Labs",
     "url": "https://education.vex.com/stemlabs/iq/stem-labs/turning/removing-pins-from-vex-iq-beams-and-plates",
     "about": "VEX's own page: push a pin out with a beam."},
    {"group": "A whole robot, start to finish", "title": "VEX IQ BaseBot Assembly", "from": "YouTube",
     "url": "https://www.youtube.com/watch?v=FjkT8jdOeyA",
     "about": "A VEX robot built step by step. Copy the frame ideas only: yours uses the micro:bit, not the VEX Brain and motors."},
    {"group": "A whole robot, start to finish", "title": "Building Your First Robot with VEX IQ (2nd gen)", "from": "VEX Library",
     "url": "https://kb.vex.com/hc/en-us/articles/4463836707476-Building-Your-First-Robot-with-VEX-IQ-2nd-gen",
     "about": "VEX's own first build, with a video on the page."},
]

# ---------------------------------------------------------------- starter code: the parts every program shares
BASES = {
    "servo": {
        "name": "Servo robot", "lesson": "servo-robot",
        "wire": ["Left servo on column **2** and right servo on column **8**: the 3-wire plugs.",
                 "Battery pack in the **VM** and **G** screw terminals: red to VM, black to G."],
        "wire_eyes": "Ultrasonic sensor: VCC to a 3V pin, Trig to S of **15**, Echo to S of **14**, GND to a G pin.",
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
        "name": "DC motor robot", "lesson": "dc-robot",
        "wire": ["Left motor in screw terminals **A1** and **A2**, right motor in **B1** and **B2**.",
                 "Battery pack in the **VM** and **G** screw terminals: red to VM, black to G."],
        "wire_eyes": "Ultrasonic sensor: VCC to a 3V pin, Trig to S of **14**, Echo to S of **2**, GND to a G pin.",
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

# The same four steps end every walkthrough's "stages": they are added by the page, not written here.
GUIDES = {
    "night-guard": {
        "goal": "One lap around the treasure. Stop and sound the alarm for an intruder or for the dark.",
        "robot": ["The ultrasonic sensor at the front, looking straight ahead.",
                  "The micro:bit where the room's light can reach its screen. The screen is the light sensor.",
                  "Nothing sticking out past the wheels. The lane is narrow."],
        "wire": [],
        "uses": ["quarter_left", "distance"],
        "stages": ["**Drive the lap.** Press A with nobody in the way. Tune `side_time` and `turn_time` until it ends near the start box.",
                   "**Test the intruder.** Hold a box in front of it. It must stop and sound the alarm, then carry on when the box is gone.",
                   "**Test the dark.** Cover the micro:bit with a box, or turn the lights off. It must stop and sound the alarm."],
        "tune": [["turn_time", "Too small and it turns less than a corner. Too big and it turns too far."],
                 ["side_time", "How long it drives along one wall. Make it shorter if it reaches the next wall."],
                 ["too_close", "How near an intruder has to be, in cm. Make it smaller if a wall sets the alarm off."]],
        "watch": ["**The alarm goes off at every corner?** The sensor sees the wall ahead. Lower `too_close` or `side_time`.",
                  "**The alarm never stops?** Something is always close, or the room got darker. Show `distance()` with `basic.show_number` to check.",
                  "**It never notices the dark?** Was your hand over the micro:bit when the patrol started? It measures the room then."],
        "swap": ["**Chose only Make it see?** Delete the two light lines in `danger()`.",
                 "**Chose only See in the dark?** Delete the three distance lines in `danger()`."],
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
        "goal": "Drive down the canyon, stop in the test station, take a reading and report it.",
        "robot": ["Your sensor on a long wire, so a teammate can put it on the sample.",
                  "The micro:bit's screen where someone at the start box can see it."],
        "wire": ["Soil humidity sensor: G to a G pin, V to a 3V pin, S to S of **1**."],
        "uses": ["drive"],
        "stages": ["**Drive the canyon.** Press A. Tune `lane_time` until it stops inside the test station without touching a wall.",
                   "**Test the sensor by hand.** When the target shows, you have 5 seconds to put the sensor on the sample. Try the dry one, then the wet one.",
                   "**Run it from the start box.** A teammate at the start box says what the robot found, without walking over."],
        "tune": [["lane_time", "How long it drives. Make it shorter if it reaches the wall behind the station."],
                 ["dry_below", "Your number from Plant Doctor. A reading below it means dry."],
                 ["section 1", "Does it curve into a wall? Fix the stop numbers on a servo robot, or `left_extra` and `right_extra` on a DC motor robot. They come from your motor lesson."]],
        "watch": ["**Always says dry, or always says wet?** Show the reading with `basic.show_number` for both samples. Put `dry_below` between the two numbers.",
                  "**It curves into a wall?** Your tuning numbers from the motor lesson did not come along. Copy them into section 1.",
                  "**No sound?** A micro:bit V1 needs your buzzer or headphones on pin 0, as in Making Music."],
        "swap": ["**A sensor from Pick a Sensor?** Swap `is_dry()` for the function you wrote there, and change the pin to the one your sensor is on.",
                 "**Want it to stop by itself with the ultrasonic sensor?** Choose Delivery bot at the top of this guide. Copy `distance()`, `approach()` and `stop_at` from its code."],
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
        "goal": "Zigzag around the rubble, stop at the patient, then radio the base robot.",
        "robot": ["The ultrasonic sensor at the front, looking straight ahead and low enough to see the patient.",
                  "A second micro:bit for the base robot. It runs the short base program below."],
        "wire": [],
        "uses": ["drive", "quarter_left", "quarter_right", "distance", "approach"],
        "stages": ["**Test the radio first, with the wheels in the air.** Put the base program on the second micro:bit. Press A, wait for the wheels to stop turning, then hold your hand in front of the sensor. The base must react.",
                   "**Drive leg 1.** Tune `leg1_time` until it stops past the first wall. Then add the turn and leg 2, then leg 3. One leg at a time.",
                   "**Add the patient.** On the last leg the robot must stop by itself, before it touches the patient.",
                   "**Run the whole rescue.** Nobody touches either robot after you press A."],
        "tune": [["turn_time", "Tune this first. A bad quarter turn spoils every leg after it."],
                 ["leg1_time, leg2_time, leg3_time", "One at a time, in order. Mark where it should stop with tape."],
                 ["stop_at", "How far from the patient it stops, in cm."]],
        "watch": ["**The base never reacts?** Both programs need the same number in `radio.set_group`. Give every team its own number.",
                  "**It stops in the wrong place on the last leg?** The sensor may see a wall. Point it straight ahead, or lower `stop_at`.",
                  "**It never stops at the patient?** A soft toy is hard for the sensor to see. Stand a book up behind the patient."],
        "swap": ["**Chose Heartbeat Monitor, not the ultrasonic sensor?** Use `drive(leg4_time)` for the last leg. Then call your `measure()` with a teammate's finger on the sensor before you send.",
                 "**Different messages?** Send `\"PULSE\"` or `\"NO PULSE\"` and give the base an `elif` for each."],
        "extra": [{"title": "The base robot's program", "note": "This goes on the second micro:bit. It needs no motors.",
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
        "goal": "Carry the package down the street, turn the corner, stop in the house and signal.",
        "robot": ["A flat place for the package, with a low edge so it cannot slide off.",
                  "The ultrasonic sensor at the front, looking straight ahead, below the package."],
        "wire": [],
        "uses": ["drive", "quarter_left", "distance", "approach"],
        "stages": ["**Drive the first street with no package.** Tune `street_time` until it stops at the corner.",
                   "**Add the turn and the house.** It must stop inside the house by itself, before the wall.",
                   "**Add the package.** If it falls off, drive slower or build a better edge.",
                   "**Run the whole delivery** three times. It should work every time."],
        "tune": [["street_time", "How long it drives before the corner."],
                 ["turn_time", "A quarter turn. Too far or not far enough and it drives into a wall."],
                 ["stop_at", "How far from the wall behind the house it stops, in cm."],
                 ["speed or power", "Lower it if the package slides."]],
        "watch": ["**It stops in the street?** The sensor sees a side wall. Point it straight ahead, or lower `stop_at`.",
                  "**It hits the wall behind the house?** Raise `stop_at`, or drive slower.",
                  "**No arrival sound?** A micro:bit V1 needs your buzzer or headphones on pin 0, as in Making Music."],
        "swap": ["**Chose Sense tilt too?** In `approach()`, check `input.acceleration(Dimension.X)` and sound an alarm if the robot tips."],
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
        "goal": "Three tricks, each one started by a different sensor, without leaving the pen.",
        "robot": ["The ultrasonic sensor at the front, like a nose.",
                  "The micro:bit where the audience can see its face.",
                  "Parts pinned on well. This robot gets picked up and tilted."],
        "wire": [],
        "uses": ["distance"],
        "stages": ["**Test one trick at a time.** Hold your hand close: it backs away. Tilt it: it spins. Cover it: it sleeps.",
                   "**Make each trick your own.** Change the face, the sound and the move in each trick function.",
                   "**Practice the one-minute show** inside the pen. Decide who does what to the pet, and in what order."],
        "tune": [["too_close", "How near your hand has to come, in cm."],
                 ["the pause in each trick", "Keep the moves short, or the pet drives into the pen wall."],
                 ["500 in the tilt check", "A smaller number makes it react to a gentler tilt."]],
        "watch": ["**It keeps backing away?** The pen wall is close. Lower `too_close`, or start it in the middle.",
                  "**It spins when nobody tilts it?** The micro:bit is not lying flat on the robot. Change the tilt check to match.",
                  "**It falls asleep in the light?** It measured the room while your hand was over it. Restart it with your hands away."],
        "swap": ["**Chose Radio Messenger?** Add a trick that starts in `on_received_string`, like coming when it is called.",
                 "**No ultrasonic sensor?** Delete `shy()` and its two lines in the loop, and add a different trick."],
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
        "goal": "Your own job. The program is still one loop: sense, decide, act.",
        "robot": ["Each sensor where it can sense the thing it is for.",
                  "The micro:bit where you can reach buttons A and B."],
        "wire": ["Each sensor on the pin from your pin map."],
        "uses": ["drive", "quarter_left", "quarter_right"],
        "stages": ["**Start with the pretend sensor.** Press A to start. Hold B: the robot reacts. Let go: it carries on.",
                   "**Swap in your real sensor.** Change `sense()` to use your sensor's function. Test it.",
                   "**Make the reactions yours.** Change `react()` and `carry_on()` to do your robot's job.",
                   "**Run your own three checks**, the ones your teacher agreed to."],
        "tune": [["turn_time", "A quarter turn."],
                 ["the number in your sensor's check", "Show the reading with `basic.show_number`, then pick a number between the two cases."]],
        "watch": ["**Red error mark on a function?** It is not in this project yet. Paste its `def` above the line that calls it.",
                  "**It always reacts, or never does?** Show the sensor's reading and pick a better number.",
                  "**Two parts on the same pin?** Check your pin map. Move one and change its code."],
        "swap": ["**Need to drive a set path?** Use `drive(1000)`, `quarter_left()` and `quarter_right()` inside `carry_on()` or `react()`."],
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
