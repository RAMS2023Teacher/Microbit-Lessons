# Robot course hardware: facts for lesson writers

The 7th grade course builds a robot one ability at a time (`ROBOT` in `course/rules.py`). These are the hardware
facts the new lessons rely on. Everything here comes from Keyestudio's own pages (read 2 Dec 2026) unless it is
marked **(course decision)** or **(not confirmed)**. Don't state anything about a part that isn't here: have students
measure it instead.

Sources: [KS4009/KS4010 45-in-1 kit tutorial](https://docs.keyestudio.com/projects/KS4009-KS4010/en/latest/KS4009-KS4010.html),
[KS4033 motor driver](https://docs.keyestudio.com/projects/KS4033/en/latest/docs/KS4033.html),
[KS0049 soil humidity sensor](https://wiki.keyestudio.com/Ks0049_keyestudio_Soil_Humidity_Sensor),
[KS0414 turbidity sensor](https://wiki.keyestudio.com/KS0414_Keyestudio_Turbidity_Sensor_V1.0).

## How the class wires things (course decision)

The rest of the course uses the micro:bit in a **SparkFun breakout board on a breadboard** (or alligator clips), and
every wiring step has a picture (`breadboard:`). Keyestudio sensor modules have **three pins: G, V and S**
(ground, power, signal). With the breakout: **G → GND, V → 3V, S → the pin the code reads**. The micro:bit's pins are
3 V only, so modules are powered from **3V**, never 5 V.

**The robot lessons are the exception (December 2026).** Servo Motors, DC Motors, Robot with Eyes and Final
Assembly put the micro:bit in the **KS4033 motor driver board** and wire nothing to a breadboard: servos plug onto
the board's 5 V pins, DC motors and the battery go in its screw terminals, and sensors reach its 3 V pins with
jumper wires that have a socket on each end. Their pictures use `board: driver` (see `docs/LESSONS.md`).

| Part | Where it goes on the driver board | In code |
|---|---|---|
| Left servo (Servo Motors) | 3-wire plug on column **2** of the 5 V block (S, 5V, G) | `left = servos.P2` (the servo extension) |
| Right servo | 3-wire plug on column **8** of the 5 V block | `right = servos.PinServo(MicrobitPin(DigitalPin.P8))` |
| Left DC motor (DC Motors) | screw terminals **A1, A2** | P13 + P12 |
| Right DC motor | screw terminals **B1, B2** | P15 + P16 |
| Battery pack | screw terminals **VM** (red) and **G** (black) | **No batteries in the pack until everything is connected. Red and black must never touch. Batteries out at the end of class.** (the teacher's rules, December 2026) |
| Ultrasonic sensor on a servo robot | VCC → a 3V pin, Trig → S of **15**, Echo → S of **14**, GND → a G pin | `DigitalPin.P15`, `P14` |
| Ultrasonic sensor on a DC robot | Trig → S of **14**, Echo → S of **2** (S pin only) | `DigitalPin.P14`, `P2` |

Servos use 2 and 8 because, of the pins in the 5 V block (2-10), those are the only two free on every micro:bit:
3, 4, 6, 7, 9 and 10 are shared with the LED display (9 only on a V1) and 5 is button A.

## KS4033 motor driver board (DC Motors)

* A DRV8833 board the micro:bit **plugs straight into**. Motor supply VM: DC 5-10.8 V. Up to 700 mA per motor.
  It has its own 3.3 V and 5 V regulators.
* Keyestudio: "The motor pin A1, A2, B2 and B1 of the expansion board are controlled by **P13, P12, P15 and P16**."
  So motor A is P13 + P12 and motor B is P15 + P16.
* Four modes: clockwise, anticlockwise, brake, stop. Keyestudio's test spins both motors one way for 2 s, then the other.
* **(not confirmed)** Which way each motor turns for which pin, and the exact code: Keyestudio shows its code only as
  a picture. The standard DRV8833 rule **(course decision)**: write a speed (0-1023) to one pin of the pair with
  `pins.analog_write_pin` and 0 to the other to spin one way; swap them to reverse; 0 on both to stop. Lessons must
  have students **test which way their wheel turns** and fix it in code (or by swapping the motor's two wires),
  never assume it.
* It is a separate board from the breakout: a robot's micro:bit sits in the KS4033, not on the breadboard.
* **3-pin headers.** Keyestudio: "This board also has 3-pin interfaces which can be connected to other sensors."
  **(read from Keyestudio's drawing of the board, which is low resolution; not checked on a real board)**
  * A **5 V block**: nine columns labelled **2, 3, 4, 5, 6, 7, 8, 9, 10**, each with three pins in rows **S, 5V, G**.
    G is the row nearest the board's edge.
  * A **3 V block** on the opposite edge: eight columns labelled **20, 19, 16, 15, 14, 13, 12, 11**, rows **G, 3V,
    S**, again with G nearest the edge.
  * A single row of pins along each long edge: 0 to 10 on the 5 V side, and GND, 3V, 20 ... 11 on the 3 V side.
    **Pins 0 and 1 have no 3-pin column**, only their place in that single row.
  * A 4-pin serial header: G, 3V, TX1, RX0.
  * `course/circuits.py` (`DRIVER_5V`, `DRIVER_3V`) and `apps_script/client/lib/driverboard.js` hold this layout.
    If a real board differs, change it in those two places and in the table above.
* **(not confirmed) How much current the 5 V pins give.** Keyestudio publishes no number for the board's 5 V
  regulator. Servo Motors powers two continuous servos from it. Test that on one robot before a class does it: a
  micro:bit that restarts when both wheels start means the regulator is not enough.
* **Never join a 5V pin to a micro:bit pin**, and never power a sensor from the 5V row: its signal would be 5 V.
  The build stops if a wiring picture does either.
* **Shape.** Keyestudio: "Size: 70mm*58mm". The micro:bit socket runs across one 58 mm end, and the micro:bit plugs
  in **flat**, face up, sticking straight out of that end. It does not stand up. The blue screw terminals are across
  the other end, in the order **G, VM, A1, A2, B1, B2**.
* **(from Keyestudio's drawing, not measured)** The corner beside B2 is cut back about 2.6 mm for about 12 mm. There
  are four mounting holes, one near each corner of the part of the board behind the socket. The micro:bit sticks out
  about 36 mm. The drawing is not to scale, so do not print or write anything that depends on these being exact.

## Soil humidity sensor (kit item 27, also sold as KS0049)

* **Analog output.** Supply 3.3 V or 5 V. Output 0-2.3 V (2.3 V when fully under water), so it is safe for a
  micro:bit pin. **Wetter = higher reading.**
* Keyestudio's kit example shows one icon when the reading is **above 500** and another below. Its Arduino page
  says roughly 0-300 dry soil, 300-700 humid soil, 700-950 in water (on a 5 V Arduino; a micro:bit's numbers will
  differ, so students measure their own dry and wet readings).
* Read with `pins.analog_read_pin(AnalogPin.P1)` (0-1023).

## Turbidity sensor (KS0414): not used in a lesson yet

* **5 V only** ("The voltage can only be DC5V"). Analog or digital output (a slide switch picks). Clearer water =
  higher voltage; Keyestudio maps 0-1023 to 0-5 V.
* Its output can go above 3.3 V, which is more than a micro:bit pin is rated for. It needs a 5 V supply and a
  voltage divider on the signal before it can be used safely. Until the teacher decides how to wire it, lessons
  don't use it.

## The 45-in-1 kit (KS4009): what's in it and how each part is read

The kit's own tutorial has 57 projects. Projects 1-13 use only the micro:bit. The modules:

| Module | Read / driven as | What Keyestudio says about the value |
|---|---|---|
| Digital push button | digital read | (value when pressed not stated) |
| Digital tilt sensor | digital read | tilts one way or the other |
| Photo interrupter | digital read | blocked = 1, open = 0 |
| Capacitive touch | digital read | needs about 0.5 s to settle |
| Hall magnetic sensor | digital read | detects a magnet up to about 3 cm (0 or 1 not stated) |
| Line tracking sensor | digital read | 1 over a black line or with nothing below; 0 over white; works 0-3 cm away |
| IR obstacle sensor | digital read | **0 = something in front**, 1 = clear; 2-40 cm; 3.3-5 V |
| PIR motion sensor | digital read | **1 = someone moved**; up to 3 m |
| Flame sensor | digital read | 0 = flame, 1 = none |
| Crash (bump) sensor | digital read | **0 = pressed** |
| Reed switch | digital read | 0 = magnet near, 1 = none |
| Vibration sensor | digital read | changes when shaken (0 or 1 not stated) |
| Knock sensor | digital read | detects a knock |
| Photocell (light) | analog read | brighter = higher |
| TEMT6000 ambient light | analog read | brighter = higher |
| Analog sound sensor | analog read | louder = higher (example turns an LED on above 100) |
| Analog rotation sensor (knob) | analog read | turn it and the number changes |
| Soil humidity | analog read | wetter = higher (example: above 500) |
| Water sensor | analog read | deeper = higher (example alarm above 400) |
| Steam sensor | analog read | more vapor = higher |
| Thin-film pressure | analog read | more pressure = higher |
| GUVA-S12SD UV sensor | analog read | more UV = higher |
| LM35 temperature | analog read | 10 mV per °C |
| Analog temperature (thermistor) | analog read | (formula not stated) |
| Analog gas sensor (MQ-2) | analog read | example alarm above 600; has a heater, "external power" |
| Analog alcohol sensor (MQ-3) | analog read | has a heater, "external power" |
| Joystick | 2 analog reads + a button | |
| HC-SR04 ultrasonic | trigger + echo timing | 2-450 cm (the course's Distance Detector lesson) |
| White LED, red LED, 3 W LED, traffic light module | digital write | |
| RGB LED | 3 pins | common pin at 5 V in Keyestudio's example |
| Active buzzer | digital write | on / off |
| Passive buzzer | tones | |
| Micro servo | servo pulse | |
| Single relay | digital write | a 5 V relay |
| L9110 fan | two pins | direction and speed |
| 1602 LCD, 0.96" OLED | I2C | need a MakeCode extension |
| DHT11 temperature + humidity | special protocol | needs a MakeCode extension |
| IR receiver + remote | special protocol | needs a MakeCode extension |
| Magic light cups (×2), DS18B20 | special | |

**For Pick a Sensor (course decision):** offer only modules that are a plain digital read or a plain analog read,
run at 3.3 V and need no extension: button, tilt, photo interrupter, touch, hall, line tracking, IR obstacle, PIR
motion, crash, reed switch, vibration, knock; photocell, TEMT6000, sound, rotation knob, water, steam, pressure,
UV, LM35. Leave out the flame sensor (needs a flame), the gas and alcohol sensors (heaters, 5 V), the relay, and
everything that needs an extension.

## The challenge courses (course decision, not run with a class yet)

Step 2 of the robot build shows each challenge as a brief with a floor map (`ROBOT["challenges"]` in
`course/rules.py`). Every course is **walls** and masking tape on the floor plus things already in a classroom. The
sizes say "about" on purpose: nobody has driven a class robot over them, so change a size that turns out too long or
too tight.

**The walls.** Each map draws its walls as dark bars and gives lengths in meters: a room with a door (Night guard),
a canyon (Environment robot), two rubble walls to zigzag round (Rescue bot), an L-shaped street (Delivery bot), a
pen (Robot pet), and a wall behind the goal (your own). The maps do not say how many wall pieces to use, because
the length and shape of the school's wall pieces is not recorded here. Anything a robot cannot push over works:
wall pieces, books on edge, boxes. A map item is `["wall", x, y, width, height, label]` on the 320 × 200 grid.

**Rescue bot needs a second micro:bit.** The course ends with the robot sending a radio signal to a "base robot",
which shows or sounds that help is needed. The base can be another team's robot or a spare micro:bit on a battery
pack; both must use the same radio group. So the challenge needs the Radio Messenger lesson as well as a sensor
(`"must": ["remote"]` in `course/rules.py`). A whole class choosing Rescue bot needs a radio group for each team,
or the bases answer each other's robots. This has not been tried with a class.

**Environment robot: which sensors are offered, and why the others are not.** The team picks one sensor with the
challenge. Offered: soil humidity (taught by Plant Doctor), and water, steam, LM35, analog temperature and Hall
magnetic (taught by Pick a Sensor). All are plain analog or digital reads at 3 V. Not offered:

* **Gas (MQ-2):** it has a heater and Keyestudio lists "external power". Until someone works out how to power it
  safely beside a micro:bit, it stays off the list, the same as in Pick a Sensor.
* **DHT11 temperature and humidity, DS18B20:** each needs a MakeCode extension or a special protocol, which no
  lesson teaches.
* **Analog temperature (thermistor) is offered but less known:** Keyestudio gives no formula and does not say which
  way the number moves. The brief tells students to test whether warmer is higher or lower. It is not on Pick a
  Sensor's menu, so try it with that lesson's test program before a team chooses it.
* **Steam sensor:** Keyestudio says more vapor gives a higher number. Whether a damp sponge is enough to set it off
  is **not confirmed**: try it first.

**The probe arm (a level-up, not built or tested).** The idea: a third servo holds the soil sensor and lowers it
into the pot, so the robot takes the reading by itself. What is known and what is not:

* The kit has a micro servo. Whether it is a 180° servo and what angles suit an arm are **not confirmed**: students
  find the "up" and "down" angles by testing `set_angle` from the servo extension (or `pins.servo_write_pin`).
* **Which pin.** A servo needs a column of the driver board's 5 V block. On a **DC motor robot**, column 8 is free
  (column 2 too, unless the ultrasonic sensor's Echo is on it). On a **servo robot**, 2 and 8 drive the wheels. The
  other columns are shared with the LED display or button A, except that column 9 is free on a micro:bit V2. So
  the arm fits a DC motor robot most easily. None of this has been tried on a real board.
* **Power.** Three servos on the board's 5 V regulator is more than the two that Servo Motors uses, and the
  regulator's limit is not published. A micro:bit that restarts when the arm moves means it is too much.
* **Holding the sensor.** There is no printed part for this yet. A mount needs the soil sensor's size and the
  servo horn's shape, measured from the real parts.

## Build help: the starter code and the room (`course/robot_help.py`)

The Build help page gives every challenge a whole starter program for each kind of motor. Nothing in them is new
hardware knowledge: the pins, the move functions and the sensor code are copied from the lessons, so the notes above
apply to them as well.

| | Servo robot | DC motor robot |
|---|---|---|
| Motors | left servo on 2, right servo on 8 | KS4033: left motor A (P13, P12), right motor B (P15, P16) |
| Ultrasonic sensor | Trig 15, Echo 14 | Trig 14, Echo 2 |
| Soil sensor (Plant helper) | S on 1 | S on 1 |
| Radio (Rescue bot) | group 7 in both programs | group 7 in both programs |

**What has not been checked:**

* **The programs have not been compiled in MakeCode or run on a robot.** The build checks that each one is valid
  Python, and each was run once in a plain-Python stand-in of the micro:bit (lap, stop for an object, radio message,
  tricks). That shows the logic, not that a real robot does it.
* **Every number is a guess** (`turn_time`, the leg and side times, `stop_at`, `too_close`, `dry_below`, `power`). The page
  tells teams to tune them. If a guess is far off for the class robots, change it in `GUIDES`.
* **The video links** were found by a web search from a network that could not open YouTube or VEX's sites. Nobody
  has watched them for this course. The cards say "YouTube" where the channel is not confirmed as VEX's own.
* **The shelf descriptions were read from five photos** of the room. A bin that has moved, or a label read wrongly,
  is fixed in `SHELVES`. "The printed mounts live at this station too" and "VEX Brains, motors, sensors and cables
  stay on the shelf" are course decisions written into the page: change them if the room works differently.

## Code cards (`course/code_cards.py`)

Each 7th grade lesson gives a card of code when it is turned in (the page `/code-cards`). A card is a few lines from
the lesson's own programs, and `tools/build.py` fails if a card uses a command the lesson (or a basics lesson) never
shows. Two things on the cards are robot facts, and both come from the tables above:

* **Measure distance** and **Dodge obstacles** are built once for each kind of motor. The ultrasonic sensor's pins
  are Trig 15, Echo 14 on a servo robot and Trig 14, Echo 2 on a DC motor robot, and a DC robot's moves take a speed
  (`forward(power)`), exactly as in the Build help starter programs.
* **Servo moves** and **DC motor moves** are taken from `BASES` in `course/robot_help.py`, so a card and a starter
  program cannot disagree.

The other cards keep the lesson's bench pins (LED on P0, wired button on P1, pulse sensor on P0, soil sensor and
"my own sensor" on P1). Their tips tell the team to change the pin to match its robot, and Final Assembly's pin map
is where a team finds a clash. **The cards have not been compiled in MakeCode or run on a robot.**

## The robot's body (VEX IQ + printed mounts)

The chassis is built from VEX IQ. 3D-printed plates with VEX IQ pin holes hold each micro:bit part; the files, the
print settings and what is still unchecked are in `hardware/vexiq/README.md`. The student page `/robot-body` shows
them (`ROBOT_BODY` in `course/rules.py`).

* **What is known:** each mount's size in VEX holes (it is the size of the plate in the design file), and that the
  teacher printed the mounts and reports they work (December 2026).
* **The starter robot (told by the teacher, December 2026):** for Servo Motors and DC Motors, students pin a
  printed motor mount on each end of a VEX IQ 4x12 plate with 2x1 pins (the teacher's two photos, which show servo
  mounts), and take pins out with a pin remover. No book and no tape. On 21 December 2026 the teacher asked for the
  printed **board mount**, the **battery mount** and "a couple other pieces" to go on too, so that it is a simple
  robot, and said a video of the build is coming. **Not known:** where the board mount and battery mount go and
  which extra pieces are used, so the lessons leave that to the teacher's video and example robot. The board mount
  is 7 x 6 holes and the battery mount 6 x 5; the plate is 4 x 12 with a motor mount over each end, so both cannot
  lie flat side by side on it (worked out from the sizes, not tried). **Not checked:** the build with the geared
  motor mounts (3 x 3 holes, so the pins may go in other holes), whether the robot drives on the floor without
  tipping, and whether the micro:bit stays on from the battery pack with the USB unplugged.
* **Servo code (December 2026):** the servo lessons use MakeCode's own **servo** extension (`servos`), because the
  teacher reported the `pins.servo_write_pin` code was not working and asked for the extension. `left.run(speed)`
  takes -100 to 100 and `left.stop()` switches the signal off. The extension names only pins 0, 1 and 2, so the
  right servo on pin 8 is made with `servos.PinServo(MicrobitPin(DigitalPin.P8))`. **Checked:** every servo program
  in the lessons compiles with MakeCode's compiler (the `pxt-microbit` 9.1.3 package, run from the command line).
  **Not checked:** a real servo on a real board. The extension sends the same kind of signal as
  `pins.servo_write_pin`, so it does not fix a wiring or power fault.
* **The student page is a design mission, not a lesson.** It has five steps with a box to tick on each. The ticks
  are kept in the student's browser. Nothing is handed in, and it gives no XP: the last step is "show your teacher".
* **The starter robot in CAD Studio is a picture of an idea, not a tested build.** Nobody has built that exact
  robot. The motors, wheels, battery pack, driver board and sensor in it are simple stand-in shapes. The wheel is
  drawn at 65 mm, the usual size sold with yellow geared motors; the school's wheels were not measured.
* **Do not write lesson steps that depend on a hole count or a position from the starter model** (for example
  "pin the motor mount to the third hole") until someone has built it.

