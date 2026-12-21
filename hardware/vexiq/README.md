# VEX IQ mounts for the Maker Lab robot parts

Small printed plates with **VEX IQ pin holes**. Each one holds one Maker Lab part (a motor, the micro:bit, a circuit
board, the battery pack), so the parts pin onto a VEX IQ robot. You build the robot out of VEX IQ, and these are the
adapters.

![All the mounts](pictures/all.png)

**Printed and tried at RAMS in December 2026: the mounts print and work.** Printers differ, so on a new printer
still print the fit test first (about 10 minutes) to find the hole size your VEX pins click into, then one of each
mount you need before making a class set.

## See them on a robot

![The starter robot in CAD Studio](pictures/cad-studio.png)

The mounts are also parts in **VEX IQ CAD Studio** (category *micro:bit Robot*, in orange), with a ready-made
**micro:bit Robot Starter** model that students can open, spin and change. Maker Lab's robot build links to it from
its **🛠️ Design your robot's body** page. The files and the steps for adding them to CAD Studio are in
[`cad-studio/`](cad-studio/INSTALL.md).

| File | What it holds | Size in VEX holes | Solid PLA |
|---|---|---|---|
| `vexiq_fit_test.stl` | **Print this first.** A 1 × 4 strip with four hole sizes | 1 × 4 | 4 g |
| `vexiq_gear_mount.stl` | A yellow geared ("TT") motor. Print 1, plus 1 of the mirror file | 3 × 3 | 12 g |
| `vexiq_gear_mount_mirror.stl` | The mirror image, for the other side of the robot | 3 × 3 | 12 g |
| `vexiq_servo_mount.stl` | A micro servo (SG90 / FS90R) | 3 × 4 | 15 g |
| `vexiq_servo_mount_mirror.stl` | The mirror image, for the other side of the robot | 3 × 4 | 15 g |
| `vexiq_rs_servo_mount.stl` | A standard-size servo: RadioShack 2730766 | 6 × 4 | 21 g |
| `vexiq_s3003_servo_mount.stl` | A standard-size servo: Futaba S3003 | 6 × 4 | 21 g |
| `servo_horn_wheel.stl` | **A wheel** for a standard-size servo, bolted to a round aluminium servo horn. Print 2 | 80 mm across | 16 g |
| `servo_horn_wheel_fit_test.stl` | **Print this before the wheel.** A coin with the wheel's screw holes and seat | 28 mm across | 2 g |
| `vexiq_dc_mount.stl` | A small DC motor with no gearbox (130 size). Print 2 | 5 × 2 | 14 g |
| `vexiq_microbit_mount.stl` | A micro:bit on its own | 5 × 4 | 27 g |
| `vexiq_board_mount.stl` | The Keyestudio KS4033 motor driver board (70 × 58 mm). Any other board: see below | 7 × 6 | 52 g |
| `vexiq_breadboard_mount.stl` | A half-size breadboard (with the micro:bit breakout on it) | 8 × 6 | 58 g |
| `vexiq_battery_mount.stl` | A flat 4×AA battery pack | 6 × 5 | 37 g |
| `vexiq_eyes_mount.stl` | The ultrasonic sensor (HC-SR04) | 1 × 4 foot | 8 g |
| `vexiq_mounts.scad` | The design, in OpenSCAD. Every size is a number at the top of the file | | |
| `servo_horn_wheel.scad` | The wheel's design, in OpenSCAD, with the horn's sizes at the top | | |
| `pictures/web/` | Small pictures of each mount. Maker Lab's *Design your robot's body* page shows them | | |
| `cad-studio/` | The mounts and a starter robot for VEX IQ CAD Studio | | |

The weights are for a solid print. With 15-20% infill they are lower.

## Printing

* Print every piece **as it is in the file: the flat plate on the bed, the clips pointing up.** No supports.
* PLA or PETG, 0.2 mm layers, 3 walls, 15-20% infill. PETG's clips are tougher than PLA's.
* Do not print the VEX pins themselves. Use real VEX IQ pins: printed ones snap off inside the holes.

## Step 1: find your hole size

Print `vexiq_fit_test.stl`. It has four holes, and notches on one edge tell you which is which:

| Notches beside the hole | Hole size |
|---|---|
| 1 | 4.2 mm (VEX's own size) |
| 2 | 4.3 mm |
| 3 | 4.4 mm (what the STL files use) |
| 4 | 4.5 mm |

Push a VEX IQ pin into each hole. The right hole is the one where the pin **clicks in and stays, but you can still
pull it out with your fingers.** Printed holes come out smaller than drawn, which is why the files use 4.4 mm.

* If the 3-notch hole is right, print the STL files as they are.
* If a different hole is right, open `vexiq_mounts.scad`, change `pin_hole` to that size, and export again.
* A hole that is slightly too tight can also be cleaned out with a 4.2 mm (or 11/64 inch) drill bit, by hand.

## Step 2: pin the mount to the robot

Each plate is as thick as a VEX IQ beam (6.3 mm) and its holes are 12.7 mm apart, the same as VEX IQ. Lay it flat on a
beam or plate and push ordinary 1 × 1 pins through from the VEX side. Two pins hold a motor mount; use four or more,
spread out, for the big trays.

**The starter robot's first stage (RAMS, December 2026).** For the Servo Motors and DC Motors lessons the teacher pins a motor mount
on each end of a VEX IQ **4x12 plate** with **four 2x1 pins**, two per mount, standing up out of the plate. The mount
sits on top of the plate with the servo and wheel past the end. Photos: `pictures/lab/chassis-pins.webp` and
`pictures/lab/chassis-servos.webp`. That build was made with servo mounts; nobody has yet reported it with the
geared motor mounts. Since 21 December 2026 the lessons also put the board mount and the battery mount on it, to
make a simple robot. Where they go is the teacher's choice and has not been recorded here.

Some holes are under the part the mount holds. Pin the plate on **before** you click the part in.

## The mounts

### Geared motor (yellow "TT" motor)

![Geared motor mount](pictures/gear-mount.png)

The gearbox lies on its side with the wheel shaft sticking out over the edge of the plate. Push it straight down: four
springy fingers, two each side of the shaft, click over the top. To take it out, pull one pair of fingers back.

The fingers and the two thin posts at the back each have a small bump that **squeezes the gearbox**, so it cannot
rattle. It should take a firm push to click in. Still loose, or too tight to go in? See *Changing a size*.

The motor's metal can hangs off the back of the plate. The shaft comes out of both sides of the gearbox, so the wheel
can go on either side. Use the mirror file for the second motor if you want both motors to point the same way.

### Micro servo

![Servo mount](pictures/servo-mount.png)

The servo lies on its side. Its two mounting ears drop into the grooves of the two blocks, and the hook clicks over
the end of the case. The shaft points out over the edge of the plate.

### Standard-size servos (RadioShack 2730766 and Futaba S3003)

![Standard-size servo mount](pictures/big-servo-mount.png)

A flat plate with a window in the middle. The two files are the same except for the size of the window.

1. Feed the servo's wire down through the window, then lower the servo in, shaft up, until its two ears rest on
   the plate.
2. Hold it down one of two ways:
   * **Screws:** the four short slots beside the window take the small screws that come with a servo. They cut their
     own thread in the plastic. The slots are 3 mm long, so the holes do not have to line up exactly.
   * **Zip ties:** no screws? Each ear has a small slot on either side of it. Put one small zip tie (2.5 mm wide) up
     through one slot, over the ear and down through the other.
3. The servo's body hangs about 26 mm below the plate, so the plate cannot lie flat on a beam. Pin it **across two
   beams with a gap between them**: one beam under each long row of six holes, three holes apart. The four holes at
   the ends, beside the ears, are free too.

Both of these are sold as standard servos: the kind that turns to an angle and holds it (for an arm, a gripper or a
gate). That kind does not spin all the way round, so it cannot drive wheels the way the small FS90R servos do. This
was not checked on the school's servos: try one before planning a robot around it.

**Not printed or tried yet, and drawn without either servo in hand.** See *What has not been checked* before
printing more than one.

### A wheel for a standard-size servo

![Wheel for a round servo horn](pictures/servo-horn-wheel.png)

A standard-size servo has no wheel of its own. This one bolts to a **round aluminium servo horn**: the small metal
disc ("25T") that pushes onto the servo's shaft and has screw holes in its face. The picture shows the horn in grey.

1. **Print `servo_horn_wheel_fit_test.stl` first** (a few minutes). Hold it against the flat face of a horn. The horn
   should drop into the round seat, and you should see a horn hole through each of the four holes. If not, see
   *Changing a size* below: the horn's sizes are numbers at the top of `servo_horn_wheel.scad`.
2. Print two wheels, flat, the way the file lies. No supports.
3. Push the horn onto the servo's shaft and fasten it the way its maker says. Lay the wheel on the horn, seat side
   towards the servo, and put a screw through each of the four holes into the horn. The screws go in from the
   outside of the wheel. The hole in the middle is for a screwdriver, to reach the screw in the end of the shaft.
4. Stretch a wide rubber band into the groove round the tread. That is the tyre. The groove is 6 mm wide.

The wheel is 80 mm across, so it reaches 14 mm below the long edge of the standard-size servo mount. It only makes
sense on a servo that **spins all the way round** (see the note above about these servos).

**Not printed or tried, and drawn without the horn in hand.** See *What has not been checked*.

### Small DC motor (no gearbox)

![DC motor mount](pictures/dc-mount.png)

The motor lies with a flat side down and its shaft over the edge of the plate. Push it down between the two curved
arms until they click round it. The arms lean in a little at the top, so they squeeze the motor, and a stop sits right
behind the end cap. Remember that these motors spin very fast with very little push: on a VEX robot they
are better for a fan or a spinner than for driving wheels.

### micro:bit

![micro:bit mount](pictures/microbit-mount.png)

The micro:bit lies face up, 9 mm above the plate. Tuck the gold edge under the two small lips at the front corners,
then push the top edge down until the hook clicks over it. Pull the hook back to lift the micro:bit out.

The top edge is open, so the USB cable and the battery plug still fit. Alligator clips fit on the gold edge between
the two corners. An edge connector (the breakout board) does **not** fit this mount: use the breadboard mount for that.

### Circuit boards and the breadboard

![Board mount](pictures/board-mount.png)

A tray with a fence at each corner so the board cannot slide. Nothing clips onto the board itself, because boards put
their parts in different places. Instead, four posts have a lip: stretch a rubber band over the board from post to
post. A zip tie through any free pin hole works too.

`vexiq_board_mount.stl` is made for the **Keyestudio KS4033 motor driver board**, which Keyestudio lists as
70 × 58 mm. The picture shows the board in red, its micro:bit socket in gray and the micro:bit in green.

* **The micro:bit plugs into one end of the board and lies flat.** It sticks out about 36 mm past the board, so about
  26 mm past the mount. Leave that space free on the robot. The two fences at that end are low, level with the top
  of the board, so they cannot touch the socket or the micro:bit.
* **The board is not a full rectangle.** The corner beside the **B2** screw terminal is cut back. The fence at that
  corner steps in to fill the cut, so the board only goes in the right way round.
* **The rubber bands go across the board, one near each end.** Each pair of posts sits 6 mm in from the end of the
  board, towards the middle (`board_post_in`), and has a lip that sticks out 2.2 mm to catch the band (`board_lip`).
  Wire the screw terminals before the band goes on. On the first KS4033 version (3 December 2026) the posts were
  right at the ends and the lips were 1.3 mm: that file is replaced by this one.

The first version of this file (before 3 December 2026) was for a 68 × 56 mm board and had four full-height fences.
The KS4033 does not fit it: print this one.

For any other board, turn the KS4033 features off and give the size:

```bash
openscad -o my_board_mount.stl -D 'part="board_mount"' -D 'board_plug=false' -D 'board_w=70' -D 'board_l=50' vexiq_mounts.scad
```

`board_up` is how far the board sits above the plate (4 mm, room for the solder points underneath). `board_key` is
how far the fence steps in at the cut corner (1.6 mm; 0 makes a plain corner).

The breadboard mount is a tray that **adjusts itself**, because half-size breadboards differ by a millimetre or two
and some have little tabs on two sides. The left and front sides have fixed fences. The other two sides each have a
springy arm, cut out of the plate, with a tooth that pushes the breadboard into the fixed corner. It holds any
breadboard from 82.5 × 55 mm up to 84.7 × 57.2 mm.

To put a breadboard in: hold it tilted, push its edges against the two teeth until the arms give, then lay it flat
inside the fences. If the breadboard has tabs, turn it so the tabs face the springy sides. Then stretch a rubber band
over it between the posts. The micro:bit breakout and the micro:bit stand on the breadboard as usual.

### Battery pack

Four corner fences and two hooks. Push the flat 4×AA pack (about 62 × 58 × 15 mm) down until both hooks click.

### Ultrasonic sensor ("eyes")

A face with two round holes, on a foot with four pin holes. It prints with the face flat on the bed. On the robot the
foot lies on a beam and the face stands up. Push the sensor's two round eyes through the face from behind, **with
the sensor's four pins pointing up** (pointing down, they hit the foot).

## Changing a size

Open `vexiq_mounts.scad` in OpenSCAD (free). Every size is a named number at the top. The ones you are most likely
to change:

| Number | What it is | Now |
|---|---|---|
| `pin_hole` | The pin hole size (from the fit test) | 4.4 |
| `fit` | Extra room around every part. Raise it if parts are too tight | 0.30 |
| `gear_t`, `gear_h` | The geared motor's gearbox: thickness and height | 18.8, 22.5 |
| `gear_grip` | How hard the fingers squeeze the gearbox. Raise it if the motor is still loose, lower it if it will not go in | 0.25 |
| `gear_top` | Room between the top of the gearbox and the catches. Lower `gear_h` instead if your gearbox is shorter | 0.15 |
| `bb_w`, `bb_l` | The smallest breadboard the tray holds tightly | 82.5, 55 |
| `bb_grow` | How much bigger than that a breadboard can be | 2.2 |
| `motor_w`, `motor_flat`, `motor_len` | The small DC motor: across the round sides, across the flat sides, and its length | 20.1, 15.1, 25.0 |
| `clip_grip` | How hard the arms squeeze the small DC motor | 0.25 |
| `rs_len`, `rs_thick` | RadioShack 2730766 servo: the long and the thin side of its case | 38.6, 18.8 |
| `s3003_len`, `s3003_thick` | Futaba S3003 servo: the long and the thin side of its case | 40.4, 20.0 |
| `big_fit` | Room each side between a standard-size servo and its window | 0.3 |
| `big_screw_span`, `big_screw_across` | The servo's screw holes: end to end, and the two in one ear | 49, 10 |
| `big_screw_w` | Width of the screw slots. 3.4 for M3 bolts with nuts | 1.8 |
| `board_w`, `board_l` | The circuit board the tray holds | 70, 58 |
| `board_plug` | `true` for a board with a micro:bit socket across one end (the KS4033) | true |
| `bat_l`, `bat_w`, `bat_h` | The battery pack | 62.5, 58, 15.5 |
| `mirror_part` | `true` makes the mirror image of a part | false |

Then make a new file:

```bash
openscad -o vexiq_gear_mount.stl -D 'part="gear_mount"' vexiq_mounts.scad
```

### The wheel's sizes

The wheel has its own file, `servo_horn_wheel.scad`, with these numbers at the top:

| Number | What it is | Now |
|---|---|---|
| `horn_d` | Across the horn's round face | 20 |
| `horn_holes` | Screw holes in the horn's face | 4 |
| `horn_hole_span` | Between two opposite holes, centre to centre | 14 |
| `screw_d` | A hole the screw slides through (3.4 for M3) | 3.4 |
| `seat_depth` | How deep the horn sits in the wheel. 0 for no seat | 1 |
| `center_hole` | The hole in the middle, for a screwdriver | 8 |
| `wheel_d`, `wheel_w` | Across the wheel, and the width of its tread | 80, 10 |
| `groove_w`, `groove_depth` | The groove for a rubber band. `groove_w = 0` for a plain tread | 6, 1.2 |

```bash
openscad -o servo_horn_wheel.stl -D 'part="wheel"' -D 'horn_hole_span=16' servo_horn_wheel.scad
```

Use `part="fit_test"` to make the coin with the same numbers.

## What has not been checked

* **The servo horn wheel (21 December 2026) has not been printed, and the horn was not measured.** The teacher
  ordered round aluminium horns whose listing gives only a screw size (7 × 2.7 mm). The listing could not be opened
  when the wheel was drawn, so the horn's sizes are the ones several other sellers give for a 25T aluminium disc
  horn: 20 mm across, four M3 holes, 14 mm between opposite holes. Whether the ordered horn matches, whether its
  holes are threaded, which screws hold the wheel (the wheel's holes take M3), and whether the school's rubber bands
  fit the groove are all unknown. The fit test is there to find out before a whole wheel is printed.

* **Which pieces were printed.** The teacher reports the mounts print and work. This file does not record which of
  the pieces were tried, so treat any piece you have not printed yourself as untested.
* **The two standard-size servo mounts (11 December 2026) have not been printed, and neither servo was measured.**
  The RadioShack window uses the case size printed on the servo's box, 38.6 × 18.8 mm, as given by the teacher. The
  Futaba S3003 window uses 40.4 × 20.0 mm: sellers list the case anywhere from 39.9 to 40.5 mm long and 19.7 to
  20.1 mm thick, and Futaba's own drawing could not be opened from where this was designed. Each window is 0.3 mm
  bigger than that on every side. **The screw holes were not measured for either servo.** The slots are placed for
  holes 49 mm apart end to end and 10 mm apart across an ear, which is usual for a servo this size, and each slot
  takes anything from 46 to 52 mm. How far the ears stick out (about 7.6 mm) and how far the body hangs below them
  (about 26 mm) are also usual sizes, not measured ones. Print one, drop a servo in and check that the screws line up
  before printing more. If they do not, the zip tie slots still hold it, or change `big_screw_span`.
* **The VEX IQ sizes** (holes 12.7 mm apart and 4.2 mm across, 4.57 mm of plastic for the pin to snap through, a
  5.0 mm recess on each face) come from VEX's published "3D Print Dimensions" sheet as quoted in search results. The
  sheet itself could not be opened from where this was designed. The fit test is there to catch any error.
* **The geared motor** sizes are the usual ones for a yellow TT motor, from memory. The school's motors were not
  measured. Check `gear_t` and `gear_h` against yours with a ruler.
* **The tighter motor mounts (8 December 2026).** The first prints of the geared motor mount and the small DC motor
  mount held the motors with more than 1 mm of play every way. The geared mount had 0.5 mm of room at each finger and
  0.3 mm over the top; it now has 0.1 mm at the bottom, bumps that squeeze, and 0.15 mm over the top. The small DC
  mount was drawn for a motor 27 mm long; it now uses Mabuchi's FA-130 sizes (20.1 × 15.1 × 25.0 mm) and its arms
  squeeze. **These tighter versions have not been printed yet.** Print one of each and try a motor before making a set.
  Nothing but the squeeze and the fingers beside the shaft stops the geared motor sliding along its length.
* **The self-adjusting breadboard mount (8 December 2026).** The first print was 1 to 2 mm too small for the school's
  breadboard; which way was not measured. The springy arms are there so the size no longer has to be exact. **This
  version has not been printed yet.** A breadboard smaller than 81.7 × 54.2 mm would be loose in it: lower `bb_w` and
  `bb_l`.
* **The motor driver board (KS4033)**: 70 × 58 mm is Keyestudio's own figure. Everything else about its shape was
  read off Keyestudio's wiring drawing, which is not drawn to scale: the cut corner (about 2.6 mm deep and 12 mm
  long), how far the micro:bit sticks out (about 36 mm), and how high the micro:bit sits. The step in the fence is
  only 1.6 mm deep to leave room for error. **Print one and try the board in it before printing a class set.** If the
  board will not go in, set `board_key=0`. Its four mounting holes were not measured, which is why the tray uses
  fences and rubber bands, not screws.
* **The micro:bit mount** assumes the corners of the gold edge are free of anything you need to reach, and that
  the battery plug is at the top left. Check with a real micro:bit before printing more than one.
