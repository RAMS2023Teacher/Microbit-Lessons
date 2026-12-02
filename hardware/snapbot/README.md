# SnapBot: a snap-together robot chassis

A simpler robot for the Maker Lab robot build. One flat plate, **no screws**: the servos and the battery pack click
in underneath, and the top is a flat pegboard deck for the breadboard and sensors.

**This design has not been test-printed yet.** Print the small fit test first (about 15 minutes) and adjust before
printing a class set.

| File | What it is |
|---|---|
| `snapbot_fit_test.stl` | **Print this first.** One servo cradle, three peg holes and one slot (6 g) |
| `snapbot_chassis.stl` | The robot (100 × 132 mm, about 42 g of PLA) |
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

## Things I could not check without printing it

* The servo sizes are the usual SG90 / FS90R numbers, not measured from your servos.
* The battery cradle assumes a flat four-in-a-row pack. A 2 × 2 pack is too thick to fit under the deck; it would go
  on top instead.
* The springy hooks are sized for PLA from the usual rule of thumb. The fit test is how to find out.
* The wheels in the pictures are 60 mm. If yours differ, set `wheel_d` so the skid is the right height.
* With a breadboard and micro:bit on the front and the wheels at the back, it should balance on the front skid, but
  that is untested.
