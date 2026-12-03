# SnapBot: a snap-together robot chassis

A simpler robot for the Maker Lab robot build. One flat plate, **no screws**: the servos and the battery pack click
in underneath, and the top is a flat pegboard deck for the breadboard and sensors.

There are two versions: one for **micro servos** with wheels, and one for **small DC motors** (further down).

**This design has not been test-printed yet.** Print the small fit test first (about 15 minutes) and adjust before
printing a class set.

| File | What it is |
|---|---|
| `snapbot_fit_test.stl` | **Print this first.** One servo cradle, three peg holes and one slot (6 g) |
| `snapbot_chassis.stl` | The servo robot (100 × 132 mm, about 44 g of PLA if printed solid; less with infill) |
| `snapbot_dc_fit_test.stl` | **Print this first for DC motors.** One motor cradle on a small plate |
| `snapbot_dc_chassis.stl` | The DC motor robot (same deck, about 60 g if printed solid; less with infill) |
| `snapbot_eyes.stl` | A bracket for the ultrasonic sensor (3 g) |
| `snapbot.scad` | The design, in OpenSCAD. Every size is a number at the top of the file |
| `pictures/` | What it looks like |

## What you need for each robot

* 2 micro servos, continuous rotation (SG90 / FS90R size), with their wheels
* A flat 4×AA battery pack (about 62 × 58 × 15 mm)
* A half-size breadboard with the micro:bit breakout (it sticks to the deck with its own adhesive back)
* Optional: an HC-SR04 ultrasonic sensor for the eyes bracket

## Printing

* Print the chassis **as it is in the file: the flat deck on the bed, the clips pointing up.** No supports.
* PLA or PETG, 0.2 mm layers (0.28 is fine), 3 walls, 15-20% infill. PETG's clips are tougher than PLA's.
* Roughly 1.5 to 2 hours per chassis on a typical printer. The slicer's estimate is the number to trust.
* The eyes bracket prints lying flat.

## Check the fit first

Print `snapbot_fit_test.stl` and push a servo in: the two ears drop into the grooves and the hook clicks over
the end of the case.

| If | Change in `snapbot.scad` |
|---|---|
| The servo won't go in | make `fit` bigger (try 0.4) |
| The servo rattles | make `fit` smaller (try 0.2) |
| The hook doesn't catch | make `hook_barb` bigger (try 1.2) |
| The hook snaps off | make `hook_t` smaller (1.4), or print in PETG |
| Your servo is a different size | measure it and change `servo_len`, `servo_thick`, `servo_below_ears`, `ear_len` |
| A LEGO Technic pin is too tight or loose | change `peg_d` (4.9) |

Then make new files: `openscad -o snapbot_chassis.stl -D 'part="chassis"' snapbot.scad`
(or open the file in OpenSCAD, set `part`, press F6, then export).

Other numbers you might change: `wheel_d` (sets the skid's height so the deck sits level), `bat_l` / `bat_w` /
`bat_h` for a different battery pack, `deck_w` / `deck_l`.

## Putting it together (students can do this)

1. Turn the chassis upside down.
2. **Servos:** lay each servo on its side with the shaft pointing out over the edge. Slide its two ears into the
   grooves and push down until the hook clicks. Put both servos in the same way round, so the wheels line up.
3. Feed each servo cable up through the slot beside it.
4. **Battery:** push the battery pack between the corner pieces until both hooks click.
5. Turn it over. Push the wheels onto the servo shafts.
6. Stick the breadboard to the deck. Wire it the same way as in the Build a Robot lesson.
7. **Eyes (optional):** push the ultrasonic sensor's two round eyes through the bracket, then press the bracket's
   two tabs into the slots at the front of the deck.

The deck's holes are LEGO Technic size (4.9 mm on an 8 mm grid), so other sensors can be held with Technic pins,
zip ties or rubber bands.

## The DC motor version

For small DC motors with no gearbox: the common "130" size, about 20 × 15 mm across, 25 mm of metal can, 27 mm with
the plastic end cap, and a 2 mm shaft that sticks out 10 mm. Each motor clicks into a cradle with two springy arms.

**Why there are no wheels.** A bare motor like this spins thousands of times a minute with very little turning
force. Put a big wheel straight on its shaft and it can't get the robot moving. So the motors are tilted 45° and the
robot **drives on the tips of the two motor shafts**. A 2 mm shaft is a tiny wheel, which is what a fast, weak motor
needs. It is the trick small "mouse" robots use.

**Each shaft needs a rubbery sleeve for grip** (bare steel slips on a floor): about 6 mm of heat-shrink tube, or the
plastic insulation stripped from a thick wire, pushed over the end of the shaft. The file expects the sleeve to be
about 4 mm across (`dc_wheel_d`).

Putting it together:

1. Turn the chassis upside down.
2. Hold a motor with a **flat side down** and the shaft pointing out and up through the U-shaped notch. Push it down
   between the two arms until it clicks. The front of the can rests against the notched wall.
3. Feed the two motor wires up through the slot beside it.
4. Battery, eyes bracket and skid are the same as the servo version. The motor driver board goes on the deck
   (rubber bands, zip ties or Technic pins through the peg holes).
5. Push a sleeve onto each shaft.

It will be quick. Start with low speeds in the code and work up.

| If | Change in `snapbot.scad` |
|---|---|
| The motor won't click in, or an arm cracks | make `clip_wrap` smaller (try 16), or print in PETG |
| The motor falls out or rattles | make `clip_wrap` bigger (try 28), or `clip_gap` 0 |
| The motor is loose side to side | make `motor_w` smaller |
| Your motor is a different size | measure it: `motor_w`, `motor_flat`, `motor_len`, `shaft_out`, `boss_d` |
| The motor's corner scrapes the floor | make `motor_tilt` bigger (50) or the sleeve thicker (`dc_wheel_d`) |
| You have wheels with a 2 mm hole and want to try them | `motor_tilt = 0` and `dc_wheel_d` = the wheel's diameter (30 or more) |

Make new files: `openscad -o snapbot_dc_chassis.stl -D 'drive="dc"' -D 'part="chassis"' snapbot.scad`
(and `part="fit_test"` for the fit test). The skid's height follows the tilt and the sleeve, so the deck stays level.

Printing is the same as the servo version (deck on the bed, no supports). The cradles are solid wedges, so
15% infill keeps them light. The clip arms lean at 45°; if they come out rough, slow the printer down for them.

Not checked without printing and without the motors in hand:

* The motor sizes are the usual ones for a 130 motor, matched to the listing's numbers, not measured.
* Whether the arms click firmly without cracking. That is what the fit test is for.
* How well it drives: grip, speed, and whether the motor driver is happy with these motors.

## Things I could not check without printing it

* The servo sizes are the usual SG90 / FS90R numbers, not measured from your servos.
* The battery cradle assumes a flat four-in-a-row pack. A 2 × 2 pack is too thick to fit under the deck; it would go
  on top instead.
* The springy hooks are sized for PLA from the usual rule of thumb. The fit test is how to find out.
* The wheels in the pictures are 60 mm. If yours differ, set `wheel_d` so the skid is the right height.
  (The first version of this file made the skid about 13 mm too short, so the robot would have sat nose-down.
  Fixed 3 Dec: `snapbot_chassis.stl` now has the taller skid.)
* With a breadboard and micro:bit on the front and the wheels at the back, it should balance on the front skid, but
  that is untested.
