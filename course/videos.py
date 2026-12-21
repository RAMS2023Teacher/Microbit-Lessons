"""🎬 Starter videos: YouTube videos a teacher can turn on for a lesson, until they have made their own.

Each one was found by a web search on its title. **Nobody has watched them for this course**, so none is shown to
students until the teacher previews it and turns it on (Teacher > Videos). A teacher's own link for a lesson always
shows, and comes first. Add, remove or reorder freely; a link is https://www.youtube.com/watch?v=... (or /shorts/...).

    title   the video's title on YouTube, as the search listed it
    about   one short line for the teacher and the student: what it is for in this lesson
"""

SUGGESTED = {
    "name-badge": [
        {"title": "MakeCode for micro:bit - Name Tag", "url": "https://www.youtube.com/watch?v=xpRI5jjQ31E",
         "about": "A walk through MakeCode's own name tag project."},
        {"title": "CREATE NAME TAG USING PYTHON - Tutorial", "url": "https://www.youtube.com/watch?v=CM1mUCjBSmg",
         "about": "A name tag written in Python."},
    ],
    "blink-an-led": [
        {"title": "How to Connect an LED to a Micro:bit with Crocodile Clips (Beginner Tutorial)", "url": "https://www.youtube.com/watch?v=YaemY4jRwDY",
         "about": "Wiring an LED to the micro:bit with clip wires."},
        {"title": "Using a breadboard with the micro:bit", "url": "https://www.youtube.com/watch?v=KQMQav--wzM",
         "about": "A breadboard with clip wires, and with a breakout board."},
        {"title": "Breadboard Basics Explained in 60 Seconds", "url": "https://www.youtube.com/shorts/DRCy2WY1DYw",
         "about": "Rows, rails and the middle gap, in one minute."},
    ],
    "traffic-light": [
        {"title": "How to create traffic lights with the micro:bit.", "url": "https://www.youtube.com/watch?v=ysS_OCXIZI8",
         "about": "Three LEDs coded as a traffic light, then wired."},
        {"title": "3 Flashing LED Lights on a Micro:bit", "url": "https://www.youtube.com/watch?v=_iMb73owhso",
         "about": "Three LEDs on three pins."},
    ],
    "reaction-game": [
        {"title": "Using external push button with micro:bit", "url": "https://www.youtube.com/watch?v=IiSqzi-v6jc",
         "about": "Wiring a push button on a breadboard."},
        {"title": "MicroBit University - Single Button", "url": "https://www.youtube.com/watch?v=sWfe8znn6C0",
         "about": "A push button that controls an LED."},
    ],
    "making-music": [
        {"title": "Connecting audio to the micro:bit", "url": "https://www.youtube.com/watch?v=Wx73kbW5s9E",
         "about": "Clipping headphones or a speaker to the micro:bit."},
        {"title": "MakeCode for micro:bit - Hack Your Headphone", "url": "https://www.youtube.com/watch?v=pC02U_YaSMw",
         "about": "MakeCode's own headphone project."},
    ],
    "dodge-the-drop": [
        {"title": "Introduction to Computing with micro:bit - Module 12: Accelerometer", "url": "https://www.youtube.com/watch?v=Dt8a1zPtqqQ",
         "about": "How the micro:bit knows it is tilted."},
        {"title": "Accelerometer in MakeCode for micro:bit", "url": "https://www.youtube.com/watch?v=_3aaZbyQCFA",
         "about": "Using tilt and shake in MakeCode."},
    ],
    "night-light": [
        {"title": "Create a night light with the micro:bit", "url": "https://www.youtube.com/watch?v=NWHFkyNrj7s",
         "about": "A night light that uses the light sensor."},
        {"title": "Microbit MakeCode: Sensing Light Level - Making a night light", "url": "https://www.youtube.com/watch?v=ftF5meLjreY",
         "about": "Reading the light level and switching on in the dark."},
    ],
    "distance-detector": [
        {"title": "Ultrasonic Sensor Animation on Arduino: Step by Step HC-SR04 Ultrasonic Sensor Tutorial", "url": "https://www.youtube.com/watch?v=YUzYOONhwvs",
         "about": "An animation of how the sensor measures distance. It uses an Arduino; the sensor is the same."},
        {"title": "Arduino Tutorials: How to Use the HC-SR04 Ultrasonic Sensor", "url": "https://www.youtube.com/watch?v=OjDFcmbhb7I",
         "about": "What VCC, Trig, Echo and GND do. It uses an Arduino; the sensor is the same."},
    ],
    "heartbeat-monitor": [
        {"title": "micro:bit and the PulseSensor!", "url": "https://www.youtube.com/watch?v=1BvzwOX4rFM",
         "about": "A live pulse on the micro:bit with a pulse sensor."},
    ],
    "servo-robot": [
        {"title": "How to Code and Setup a Servo with micro:bit and MakeCode", "url": "https://www.youtube.com/watch?v=h6McLLdBoCM",
         "about": "Connecting and turning a continuous servo."},
        {"title": "PLTW CSIM 2.2 - Using a Continuous Servo with your Micro:bit", "url": "https://www.youtube.com/watch?v=SEZffxJDn9U",
         "about": "Programming a continuous servo in MakeCode."},
    ],
    "radio-messenger": [
        {"title": "Connect Two micro:bits Wirelessly", "url": "https://www.youtube.com/watch?v=vr5EIOTQsEs",
         "about": "A first look at the radio."},
        {"title": "02. micro:bit - Radio Chat", "url": "https://www.youtube.com/watch?v=VR3L6Sijgzc",
         "about": "Sending text from one micro:bit to another."},
    ],
    "dc-robot": [
        {"title": "How to Control a DC Motor with BBC micro:bit & Motor Driver", "url": "https://www.youtube.com/watch?v=fbVacE7mD5M",
         "about": "A DC motor run from a motor driver board."},
        {"title": "Coding with micro:bit - Part 5 - Motors & Servos", "url": "https://www.youtube.com/watch?v=BDMm0C94wEw",
         "about": "Simple motors, geared motors and servos."},
    ],
    "environment-sensor": [
        {"title": "How to use a Soil Moisture Sensor with Micro:bit", "url": "https://www.youtube.com/watch?v=wYd4qOTXi6o",
         "about": "Reading a soil sensor."},
        {"title": "How to find out if your plant is happy - micro:bit project with soil moisture sensor", "url": "https://www.youtube.com/watch?v=Cti7OQImbhA",
         "about": "A soil sensor that tells you when to water."},
    ],
    "pick-a-sensor": [
        {"title": "Analog vs Digital Sensors: How They Work and When to Use Them - Another Teaching Moment", "url": "https://www.youtube.com/watch?v=i37Z1W1gopM",
         "about": "The two kinds of sensor."},
        {"title": "Analog vs Digital Signals Explained in 60 Seconds!", "url": "https://www.youtube.com/shorts/hmcNkdfeEi0",
         "about": "Analog and digital, in one minute."},
    ],
}

# 🤖 The teacher's own intro video for Maker Lab (recorded by the teacher, December 2026). It sits at the top of the
# "Build your robot" card on a 7th grader's home page, before the four steps. Always shown; nothing loads from
# the video site until a student presses play. To change it, replace the url. To take it away, set ROBOT_INTRO = None.
# The teacher's videos are in Google Drive (the school blocks YouTube and Vimeo), in the folder "Videos", shared with
# everyone at the school who has the link. A link is https://drive.google.com/file/d/<file id>/view. A Vimeo link
# (https://vimeo.com/<number>) or a YouTube link (https://www.youtube.com/watch?v=...) works too. Under a playing
# video there is always an "open it in a new tab" link, for when the player will not start inside the page.
ROBOT_INTRO = {"title": "Welcome to Maker Lab", "url": "https://drive.google.com/file/d/1A5ApLP6W4-o_pG2XkSpgfz7LIDdlZgqJ/view",
               "about": "A short video from your teacher. Watch it before you start."}

# 🎬 The teacher's own how-to videos. A build step shows them with `video: <name>` or `video: [<name>, <name>]`
# (docs/LESSONS.md), right above its wiring list. "short" is the few words on the button in Build help, whose screens
# stay under 60 words. Always shown; nothing loads from the video site until a student presses play.
#   driver-board: on every step where students connect the motor driver board and the battery pack (Servo Motors,
#   DC Motors), as a reminder on Robot with Eyes "Wire the sensor", and on Build help's "Wire it" step.
#   dc-motor: where students add a DC motor (the same DC Motors step, and Build help's "Wire it" step for a DC robot).
#   pulse-sensor: where students attach the heartbeat (pulse) sensor: Heartbeat Monitor, "Wire it to the micro:bit".
#   distance-circuit: the ultrasonic distance detector circuit: both circuit steps of Distance Detector.
#   starter-robot: building the starter robot (Servo Motors and DC Motors, "Build your starter robot"). The teacher is
#   recording it (December 2026). **Its url is empty until then, and a video with an empty url is not shown.** Paste the
#   Drive link between the quotes and rebuild, and it appears on both steps.
HOW_TO = {
    "driver-board": {"title": "How to connect the motor driver board and the battery", "short": "Board and battery",
                     "url": "https://drive.google.com/file/d/1HuO3UGS6HNZ9Bp2jVL5uKZvW3JKtCTRa/view",
                     "about": "A video from your teacher. Watch it, then follow the list."},
    "dc-motor": {"title": "How to add a DC motor", "short": "Add a DC motor",
                 "url": "https://drive.google.com/file/d/1JDyMZrNffXmWifKKLwLBEkK0w1y5jSbc/view",
                 "about": "A video from your teacher. It shows how a DC motor goes on."},
    "pulse-sensor": {"title": "How to attach the heartbeat sensor", "short": "Heartbeat sensor",
                     "url": "https://drive.google.com/file/d/1I_rsZwo90GtnRHC1yjCOBqhmuGFDpYVM/view",
                     "about": "A video from your teacher. Watch it, then follow the list."},
    "starter-robot": {"title": "How to build your starter robot", "short": "Starter robot", "url": "",
                      "about": "A video from your teacher. Watch it, then build yours."},
    "distance-circuit": {"title": "How to build the distance detector circuit", "short": "Distance detector circuit",
                         "url": "https://drive.google.com/file/d/1XCll6Gr3bFgPJ6mU5pwy6VJw2iXSVvbv/view",
                         "about": "A video from your teacher. Watch it, then follow the list."},
}
