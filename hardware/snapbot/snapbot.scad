// SnapBot: a snap-together micro:bit robot chassis for the Maker Lab robot build.
//
// One flat plate, printed UPSIDE DOWN (the smooth deck on the print bed), no supports, no screws:
//   - two micro servos (SG90 / FS90R size, continuous rotation) push into cradles under the deck and click in
//   - the 4xAA battery pack clicks into a cradle under the deck, between the wheels and the front skid
//   - a printed skid replaces the caster wheel
//   - the deck is a pegboard: 4.9 mm holes on an 8 mm grid (LEGO Technic size) for pins, zip ties or rubber bands
//   - the breadboard sticks to the flat deck with its own adhesive back
// Extra parts: an "eyes" bracket for the ultrasonic sensor (two tabs press into the slots at the front of the deck)
// and a small FIT TEST piece. Print the fit test first, and change the numbers below until your servo clicks in.
//
// Two versions, picked with `drive`:
//   "servo"  two micro servos with their wheels (above)
//   "dc"     two small DC motors (130 size, no gearbox) that snap into tilted cradles. A bare motor is far too fast and
//            too weak to turn a big wheel, so there are no wheels: the motors point down and out, and the robot drives
//            on the tips of the two motor shafts (with a short rubbery sleeve on each for grip).
//
//   "gear"   two yellow gearbox motors ("TT" motors) with their wheels. They drop into cradles under the deck and four
//            springy fingers click over each gearbox. The deck is 20 mm wider, so the motors clear the battery pack.
//   "dc_wheels"  the same motors lying flat, shafts straight out, for small wheels pushed onto the shafts (there is a
//            printable wheel: part = "wheel"). Looks like a normal robot, but expect it to be weak: see the README.
//
// Make an STL:  openscad -o snapbot_chassis.stl -D 'part="chassis"' snapbot.scad      (part: chassis | eyes | fit_test | wheel)
//               openscad -o snapbot_dc_chassis.stl -D 'drive="dc"' -D 'part="chassis"' snapbot.scad
//
// NOT yet test-printed. The sizes are the usual ones for these parts; measure yours and change them here.

part = "chassis";          // chassis | eyes | fit_test | all (a picture of everything, not for printing)
drive = "servo";           // servo | gear | dc | dc_wheels

/* [Your printer] */
fit = 0.30;                // extra room around every part, in mm. Too tight? make it bigger. Rattles? smaller.

/* [The deck] */
deck_w = drive == "gear" ? 120 : 100;   // across the robot (the geared motors need a wider deck to clear the battery)
deck_l = 132;              // front to back
deck_t = 2.4;              // thickness
corner_r = 8;
peg_d = 4.9;               // LEGO Technic pin hole
peg_pitch = 8;

/* [Servo: SG90 / FS90R] */
servo_len = 22.8;          // the long side of the case
servo_thick = 12.4;        // the thin side of the case
servo_below_ears = 15.9;   // from the bottom of the case to the underside of the mounting ears
ear_t = 2.5;               // thickness of the ears
ear_len = 4.8;             // how far each ear sticks out past the case
servo_y = 24;              // where the servos sit, from the back edge of the deck
edge_wall = 2.0;           // plastic between an ear and the edge of the deck

/* [Wheels] */
wheel_d = 60;              // wheel diameter: sets how tall the front skid is

/* [Geared motor: the yellow "TT" gearbox motor, for drive = "gear"] */
gear_t = 18.8;             // thickness of the gearbox, the way the shaft points
gear_h = 22.5;             // height of the gearbox
gear_shaft_d = 5.4;        // the output shaft
gear_wheel_d = 65;         // wheel diameter: sets how tall the front skid is
gear_y = 26;               // where the wheels' axle is, from the back edge of the deck
gear_lift = 1.6;           // two rails hold the gearbox this far off the deck (room for the catches of the motor's strap)
gear_hook_t = 2.0;         // the four fingers: thickness
gear_hook_w = 4.5;         // ...width
gear_barb = 1.2;           // ...how far each catch reaches over the gearbox
gear_gap = 0.5;            // ...room between a finger and the side of the gearbox

/* [DC motor: 130 size, for drive = "dc"] */
motor_w = 20.2;            // across the two ROUND sides of the motor
motor_flat = 15.2;         // across the two FLAT sides
motor_len = 27.0;          // the metal can plus the plastic end cap (not the shaft)
shaft_out = 10.0;          // how far the shaft sticks out past the front of the can
boss_d = 6.2;              // the round bump the shaft comes out of
motor_tilt = 45;           // drive = "dc": degrees the motors point down, so the shaft tips reach the floor
dc_wheel_d = 4.0;          // drive = "dc": what rolls on the floor, the shaft with its sleeve
push_wheel_d = 30;         // drive = "dc_wheels": diameter of the wheel pushed onto the shaft (26 or more, to clear the battery)
push_wheel_t = 6.5;        // ...its thickness, for the printed wheel
wheel_hole = 2.1;          // ...the hole in the printed wheel, for a 2 mm shaft. Too tight? bigger. Slips? smaller.
motor_y = 24;              // where the motors sit, from the back edge of the deck
clip_t = 1.6;              // thickness of the two springy clip arms
clip_len = 12;             // their length along the motor
clip_wrap = 22;            // degrees they reach over the motor's widest point. More = tighter click
clip_gap = 0.10;           // room between the clip arms and the motor

/* [Battery pack: 4xAA, flat] */
bat_l = 62.5;              // across the robot
bat_w = 58.0;              // front to back
bat_h = 15.5;              // thickness
bat_y = 46;                // where it starts, from the back edge of the deck

/* [Ultrasonic sensor HC-SR04] */
eye_d = 16.2;              // the two round "eyes"
eye_gap = 26;              // between their centres
tab_w = 10;                // the bracket's two tabs
tab_gap = 34;              // between the tabs' centres

/* [Snap hooks] */
hook_t = 1.6;              // thickness of the springy arm
hook_w = 8;                // its width
hook_barb = 0.9;           // how far the catch sticks out

$fn = 48;
wall = 2.0;
sink = 0.4;                // parts that stand on the deck start this far inside it

// ------------------------------------------------------------------ helpers
module rounded_plate(w, l, t, r) {
  hull() for (x = [r, w - r], y = [r, l - r]) translate([x, y, 0]) cylinder(r = r, h = t);
}

// A springy arm with a catch at the top. It stands at the origin, is `w` wide in y, and the catch points to +x.
module hook(h, w = hook_w, t = hook_t, barb = hook_barb) {
  translate([0, -w / 2, 0]) {
    translate([0, 0, -sink]) cube([t, w, h + 2.4 + sink]);                // sunk a little into the deck: one solid piece
    translate([t, 0, h]) hull() {                           // the catch: a ramp, so the part pushes it aside going in
      cube([0.01, w, 2.4]);
      translate([0, 0, 0.3]) cube([barb, w, 0.5]);
    }
  }
}

// ------------------------------------------------------------------ the servo cradle (drawn for the right-hand side)
// The servo lies on its side with its shaft pointing out over the edge of the deck. Its two ears drop into the
// grooves of two blocks, so it cannot slide; a hook at the inner end clicks over the case and holds it down.
function groove_x1() = deck_w - edge_wall;                 // outer face of the ear groove
function groove_x0() = groove_x1() - (ear_t + fit + 0.1);  // inner face
function body_end_x() = groove_x0() - servo_below_ears - fit;

module ear_block(dir) {      // dir = +1: the block in front of the servo, -1: the block behind it
  half = servo_len / 2 + fit / 2;
  bx0 = groove_x0() - wall; bw = (groove_x1() + edge_wall) - bx0;
  by = dir > 0 ? servo_y + half : servo_y - half - (ear_len + fit + wall);
  difference() {
    translate([bx0, by, deck_t - sink]) cube([bw, ear_len + fit + wall, servo_thick + fit + sink]);
    translate([groove_x0(), dir > 0 ? by - 0.01 : by + wall, deck_t - 0.01]) cube([ear_t + fit + 0.1, ear_len + fit + 0.01, servo_thick + fit + 1]);
  }
}

module servo_cradle() {
  ear_block(1);
  ear_block(-1);
  translate([body_end_x() - hook_t, servo_y, deck_t]) hook(servo_thick + fit);
  // two low ribs keep the case square against the deck
  for (dy = [-servo_len / 2 - fit / 2 - 1.6, servo_len / 2 + fit / 2]) translate([body_end_x() + 2, servo_y + dy, deck_t - sink]) cube([8, 1.6, 4 + sink]);
}

module servo_ghost() {       // the servo, for pictures only
  color("dodgerblue", 0.6) translate([0, servo_y - servo_len / 2, deck_t + fit / 2]) {
    translate([body_end_x() + fit, 0, 0]) cube([servo_below_ears + ear_t + 4.2, servo_len, servo_thick]);
    translate([groove_x0() + 0.2, -ear_len, 0]) cube([ear_t, servo_len + 2 * ear_len, servo_thick]);
    translate([groove_x1() + 4, servo_len - 6, servo_thick / 2]) rotate([0, 90, 0]) cylinder(d = 5, h = 8);
  }
}

// ------------------------------------------------------------------ the geared motor cradle (drawn for the right-hand side)
// The gearbox lies along the robot with its shaft pointing out over the edge of the deck, and drops straight in.
// On each side of the gearbox two springy fingers stand either side of the shaft: they hold the shaft front-to-back and
// their catches click over the gearbox. Two low rails carry the weight (the catches of the motor's plastic strap, further
// back, stay clear of the deck) and two short posts keep the back of the gearbox from swinging sideways. The posts are
// low and the fingers stay near the shaft, to miss the small bump on the side of the gearbox.
function is_gear() = drive == "gear";
function g_xo() = deck_w - 0.5 - gear_hook_t - gear_gap;             // the outer side of the gearbox
function g_xi() = g_xo() - gear_t;                                   // the inner side
function g_axle_z() = deck_t + gear_lift + gear_h / 2;               // the shaft's height above the bed
function gear_ground_drop() = gear_lift + gear_h / 2 + gear_wheel_d / 2;

module gear_cradle() {
  top = gear_lift + gear_h + fit; xc = (g_xo() + g_xi()) / 2;
  for (dx = [-5.5, 3.5]) translate([xc + dx, gear_y - 8, deck_t - sink]) cube([2, 25, gear_lift + sink]);          // the rails
  for (sy = [-1, 1]) {
    y = gear_y + sy * (gear_shaft_d / 2 + 0.3 + gear_hook_w / 2);
    translate([g_xi() - gear_gap - gear_hook_t, y, deck_t]) hook(top, gear_hook_w, gear_hook_t, gear_barb + gear_gap);
    translate([g_xo() + gear_gap + gear_hook_t, y, deck_t]) mirror([1, 0, 0]) hook(top, gear_hook_w, gear_hook_t, gear_barb + gear_gap);
  }
  for (x = [g_xi() - fit / 2 - 2, g_xo() + fit / 2]) translate([x, gear_y + 15, deck_t - sink]) cube([2, 4, gear_lift + 8 + sink]);   // the posts
}

module gear_ghost() {        // the motor and its wheel, for pictures only (sizes from memory of the usual part)
  translate([g_xi(), gear_y, deck_t + gear_lift + fit / 2]) {
    color("gold", 0.85) translate([0, -11.2, 0]) cube([gear_t, 37, gear_h]);
    color("silver", 0.85) translate([gear_t / 2, 25.8, gear_h / 2]) rotate([-90, 0, 0]) cylinder(d = 20, h = 27);
    color("white") translate([-8.9, 0, gear_h / 2]) rotate([0, 90, 0]) cylinder(d = gear_shaft_d, h = gear_t + 17.8);
    color("dimgray", 0.8) translate([gear_t + 3.5, 0, gear_h / 2]) rotate([0, 90, 0]) cylinder(d = gear_wheel_d, h = 7, $fn = 64);
  }
}

// ------------------------------------------------------------------ the DC motor cradle (drawn for the right-hand side)
// The motor lies with one flat side on a sloping floor and its shaft pointing down and out. The front of the can rests
// against a wall with a U-shaped notch for the shaft; a low stop sits behind the end cap, under the two terminals.
// Two springy arms follow the motor's round sides and reach a little over its widest point: push the motor in and
// they click. The floor and the stop take the robot's weight; the arms only keep the motor from falling out.
function is_dc() = drive == "dc" || drive == "dc_wheels";
function tilt() = drive == "dc_wheels" ? 0 : motor_tilt;
function roll_d() = drive == "dc_wheels" ? push_wheel_d : dc_wheel_d;
front_t = 2.0;             // the wall in front of the can
stop_t = 2.5;              // the stop behind the end cap
stop_h = 3.2;              // ...kept low, so it stays under the terminals and the back bearing
stop_w = 10;
back_gap = 0.5;            // spare room behind the end cap
function m_hf() = motor_flat / 2 + 0.1;                              // the shaft's height above the cradle floor
function m_rc() = motor_w / 2 + clip_gap;                            // inside radius of the clip arms
function m_hw() = m_rc() + clip_t;                                   // half the cradle's width
function m_back() = motor_len + back_gap + stop_t;                   // from the front of the can to the back of the cradle
// O: the middle of the front of the can. The back of the floor sits 0.8 mm above the deck; the front reaches the deck's edge.
function m_oz() = deck_t + 0.8 + m_back() * sin(tilt()) + m_hf() * cos(tilt());
function m_ox() = deck_w - (tilt() > 0 ? 1 : 0) - front_t * cos(tilt()) - m_hf() * sin(tilt());   // lying flat: the wall is flush with the deck's edge
function m_x0() = m_ox() - m_back() * cos(tilt()) + m_hf() * sin(tilt());   // where the cradle starts on the deck
function dc_ground_drop() = m_oz() + shaft_out * sin(tilt()) + roll_d() / 2 * cos(tilt()) - deck_t;
function dc_clearance() = dc_ground_drop() + deck_t - (m_oz() + motor_flat / 2 * cos(tilt()));   // floor to the lowest corner of the motor

module motor_frame() {       // x: along the shaft, outwards. z: up from the cradle floor (away from the deck)
  translate([m_ox(), motor_y, m_oz()]) rotate([0, -tilt(), 0]) children();
}
module along_motor(len) { rotate([90, 0, 90]) linear_extrude(len) children(); }     // a flat shape, pushed along the shaft

module clip_arm_2d() {       // one arm, seen from the front of the motor (the other is its mirror image)
  rc = m_rc(); t0 = -asin(m_hf() / rc) - 6; t1 = clip_wrap; n = 24;
  polygon(concat([for (i = [0 : n]) let (t = t0 + (t1 - t0) * i / n) rc * [cos(t), sin(t)]],
                 [for (i = [n : -1 : 0]) let (t = t0 + (t1 - t0) * i / n) (rc + clip_t) * [cos(t), sin(t)]]));
  hull() {                                                   // a rounded tip that leans out: the motor pushes the arms apart going in
    rotate(t1) translate([rc + clip_t / 2, 0]) circle(d = clip_t, $fn = 20);
    rotate(t1 + 13) translate([rc + clip_t / 2 + 1.4, 0]) circle(d = clip_t, $fn = 20);
  }
}

module motor_cradle() {
  hw = m_hw(); hf = m_hf(); back = m_back();
  x1 = m_ox() + front_t * cos(tilt()) + hf * sin(tilt());
  hull() {                                                   // a solid wedge from the deck up to the sloping floor
    motor_frame() translate([-back, -hw, -hf - 0.01]) cube([back + front_t, 2 * hw, 0.01]);
    translate([m_x0(), motor_y - hw, deck_t - sink]) cube([x1 - m_x0(), 2 * hw, 0.01]);
  }
  motor_frame() {
    difference() {                                           // the front wall and its notch
      translate([0, -hw, -hf - 0.01]) cube([front_t, 2 * hw, hf + boss_d / 2 + 1.5]);
      hull() for (z = [0, 20]) translate([-1, 0, z]) rotate([0, 90, 0]) cylinder(d = boss_d + 0.6, h = front_t + 2);
    }
    translate([-back, -stop_w / 2, -hf - 0.01]) cube([stop_t, stop_w, stop_h]);
    for (s = [0, 1]) mirror([0, s, 0]) translate([-motor_len / 2 - clip_len / 2 + 1, 0, 0]) intersection() {
      along_motor(clip_len) clip_arm_2d();
      translate([-1, 0, -hf - 0.5]) cube([clip_len + 2, 40, 40]);    // nothing below the floor's underside
    }
  }
}

module motor_ghost() {       // the motor, for pictures only
  motor_frame() {
    color("silver", 0.8) intersection() {
      translate([-25, 0, 0]) rotate([0, 90, 0]) cylinder(d = motor_w, h = 25);
      translate([-25, -motor_w, -motor_flat / 2]) cube([25, 2 * motor_w, motor_flat]);
    }
    color("white", 0.8) intersection() {
      translate([-motor_len, 0, 0]) rotate([0, 90, 0]) cylinder(d = motor_w, h = motor_len - 25);
      translate([-motor_len, -motor_w, -motor_flat / 2]) cube([motor_len, 2 * motor_w, motor_flat]);
    }
    color("silver") rotate([0, 90, 0]) cylinder(d = boss_d, h = 1.8);
    color("silver") rotate([0, 90, 0]) cylinder(d = 2, h = shaft_out);
    if (tilt() > 0) color("red") translate([shaft_out - 6, 0, 0]) rotate([0, 90, 0]) cylinder(d = roll_d(), h = 6);     // the sleeve
    else color("dimgray") translate([shaft_out - push_wheel_t, 0, 0]) rotate([0, 90, 0]) wheel();                        // or the wheel
    for (s = [-1, 1]) color("goldenrod") translate([-motor_len - 3.5, s * 7 - 1, -0.3]) cube([3.5, 2, 0.6]);   // the terminals
  }
}

// ------------------------------------------------------------------ a wheel to push onto a 2 mm shaft (print it lying flat)
// A V-shaped groove around the rim holds a rubber band as a tyre: bare plastic slips on a floor.
module wheel() {
  d = push_wheel_d; t = push_wheel_t; g = min(1.4, t / 2 - 1.2);
  difference() {
    rotate_extrude($fn = 96) polygon([[0, 0], [d / 2, 0], [d / 2, t / 2 - g], [d / 2 - g, t / 2], [d / 2, t / 2 + g], [d / 2, t], [0, t]]);
    translate([0, 0, -1]) cylinder(d = wheel_hole, h = t + 2, $fn = 32);
    translate([0, 0, t - 0.6]) cylinder(d1 = wheel_hole, d2 = wheel_hole + 1.2, h = 0.61, $fn = 32);     // a lead-in for the shaft
    if (d >= 26) for (a = [0 : 60 : 300]) rotate(a) translate([d / 4 + 1, 0, -1]) cylinder(d = d / 5.5, h = t + 2);   // lighter
  }
}

// ------------------------------------------------------------------ the battery cradle
module battery_cradle() {
  x0 = (deck_w - bat_l) / 2 - fit; x1 = (deck_w + bat_l) / 2 + fit;
  y0 = bat_y - fit; y1 = bat_y + bat_w + fit;
  c = 12;                                                    // length of each corner piece
  for (cx = [0, 1], cy = [0, 1]) {
    px = cx ? x1 : x0 - wall; py = cy ? y1 : y0 - wall;
    translate([cx ? x1 - c + wall : x0 - wall, py, deck_t - sink]) cube([c, wall, bat_h * 0.6 + sink]);
    translate([px, cy ? y1 - c + wall : y0 - wall, deck_t - sink]) cube([wall, c, bat_h * 0.6 + sink]);
  }
  translate([x0 - hook_t, (y0 + y1) / 2, deck_t]) hook(bat_h + fit);                          // one hook each side
  translate([x1 + hook_t, (y0 + y1) / 2, deck_t]) mirror([1, 0, 0]) hook(bat_h + fit);
}

// ------------------------------------------------------------------ the front skid (instead of a caster wheel)
// From the underside of the deck down to the floor: the wheel's axle is half a servo below the deck.
function ground_drop() = is_gear() ? gear_ground_drop() : is_dc() ? dc_ground_drop() : (servo_thick + fit) / 2 + wheel_d / 2;
function skid_h() = ground_drop() - 1.0;                    // the deck sits level, with 1 mm to spare
function skid_d() = skid_h() > 40 ? 16 : 13;                 // a tall skid is thicker
function skid_y() = deck_l - max(12, (skid_d() + 9) / 2 + 1);   // ...and sits a little further back, to stay on the deck
module skid() {
  translate([deck_w / 2, skid_y(), deck_t]) {
    pd = skid_d();
    translate([0, 0, -sink]) cylinder(d = pd + 7, h = sink + 0.01);
    cylinder(d1 = pd + 9, d2 = pd, h = 6);
    cylinder(d = pd, h = skid_h() - pd / 2);
    translate([0, 0, skid_h() - pd / 2]) sphere(d = pd);
  }
}

// ------------------------------------------------------------------ the deck
function in_rect(x, y, r) = x > r[0] && x < r[1] && y > r[2] && y < r[3];
// where the pegboard holes must not go: under the cradles, hooks and skid (x0, x1, y0, y1)
function drive_zone() = is_gear() ? [g_xi() - 7, deck_w + 1, gear_y - 12, gear_y + 22] : is_dc() ? [m_x0() - 3, deck_w + 1, motor_y - m_hw() - 3, motor_y + m_hw() + 3] : [deck_w - 30, deck_w + 1, servo_y - 22, servo_y + 22];
function keep_out() = [
  drive_zone(), [-1, deck_w - drive_zone()[0], drive_zone()[2], drive_zone()[3]],
  [(deck_w - bat_l) / 2 - 8, (deck_w - bat_l) / 2 + 4, bat_y - 5, bat_y + bat_w + 5],
  [(deck_w + bat_l) / 2 - 4, (deck_w + bat_l) / 2 + 8, bat_y - 5, bat_y + bat_w + 5],
  [(deck_w - bat_l) / 2 - 5, (deck_w + bat_l) / 2 + 5, bat_y - 5, bat_y + 2],
  [(deck_w - bat_l) / 2 - 5, (deck_w + bat_l) / 2 + 5, bat_y + bat_w - 2, bat_y + bat_w + 5],
  [deck_w / 2 - skid_d(), deck_w / 2 + skid_d(), skid_y() - skid_d(), deck_l + 1],
  [deck_w / 2 - tab_gap / 2 - 9, deck_w / 2 + tab_gap / 2 + 9, deck_l - 9, deck_l + 1],
];
function blocked(x, y, i = 0) = i >= len(keep_out()) ? false : in_rect(x, y, keep_out()[i]) || blocked(x, y, i + 1);

module tab_slots() {         // for the eyes bracket: two slots near the front edge
  for (s = [-1, 1]) translate([deck_w / 2 + s * tab_gap / 2 - (tab_w + fit) / 2, deck_l - 7, -1]) cube([tab_w + fit, deck_t + fit + 0.1, deck_t + 2]);
}

module deck() {
  nx = floor((deck_w - 12) / peg_pitch); ny = floor((deck_l - 12) / peg_pitch);
  ox = (deck_w - nx * peg_pitch) / 2; oy = (deck_l - ny * peg_pitch) / 2;
  difference() {
    rounded_plate(deck_w, deck_l, deck_t, corner_r);
    for (i = [0 : nx], j = [0 : ny]) {
      x = ox + i * peg_pitch; y = oy + j * peg_pitch;
      if (!blocked(x, y)) translate([x, y, -1]) cylinder(d = peg_d, h = deck_t + 2);
    }
    tab_slots();
    // slots for the servo (or motor) cables to come up to the breadboard
    // (geared motors: the wires come out of the far end of each motor, so the slots are up there)
    for (x = is_gear() ? [3, deck_w - 3 - 12] : [32, deck_w - 32 - 12]) translate([x, (is_gear() ? gear_y + 66 : is_dc() ? motor_y : servo_y) - 3.5, -1]) hull() { translate([3.5, 3.5, 0]) cylinder(d = 7, h = deck_t + 2); translate([8.5, 3.5, 0]) cylinder(d = 7, h = deck_t + 2); }
  }
}

module drive_cradle() { if (is_gear()) gear_cradle(); else if (is_dc()) motor_cradle(); else servo_cradle(); }

module chassis() {
  if (is_gear()) {
    echo(str("Geared drive: the deck rides ", gear_ground_drop(), " mm above the floor"));
    assert(g_xi() - fit > deck_w / 2 + bat_l / 2 + fit + hook_t + hook_barb + 0.5, "The motors would hit the battery cradle: make deck_w bigger.");
    assert(gear_y + gear_shaft_d < bat_y - wall - 1, "A motor with a shaft on both sides would hit the battery cradle: make gear_y smaller.");
  }
  if (is_dc()) {
    echo(str("DC drive: the deck rides ", dc_ground_drop(), " mm above the floor; the motor's lowest corner clears the floor by ", dc_clearance(), " mm"));
    assert(dc_clearance() >= 2, "The motor would drag on the floor: make motor_tilt or dc_wheel_d (or push_wheel_d) bigger.");
    assert(dc_ground_drop() >= bat_h + fit + 5, "The battery pack would drag on the floor: make motor_tilt or dc_wheel_d (or push_wheel_d) bigger.");
    assert(m_x0() > deck_w / 2 + 6, "The two motors would meet in the middle: make deck_w bigger.");
  }
  deck();
  drive_cradle();
  translate([deck_w, 0, 0]) mirror([1, 0, 0]) drive_cradle();
  battery_cradle();
  skid();
}

// ------------------------------------------------------------------ the eyes bracket (print it lying flat)
module eyes() {
  w = max(eye_gap + eye_d + 8, tab_gap + tab_w + 6); h = eye_d + 8; t = deck_t;
  difference() {
    union() {
      rounded_plate(w, h, t, 3);
      for (s = [-1, 1]) translate([w / 2 + s * tab_gap / 2 - tab_w / 2, -(deck_t + 2.6), 0]) {
        cube([tab_w, deck_t + 2.6 + 3, t]);
        translate([-0.35, 0, 0]) cube([tab_w + 0.7, 1.2, t]);          // a small bump: the tab clicks past the deck
      }
    }
    for (s = [-1, 1]) translate([w / 2 + s * eye_gap / 2, h / 2 + 1, -1]) cylinder(d = eye_d + fit / 2, h = t + 2);
  }
}

// ------------------------------------------------------------------ the fit test: one servo cradle, one slot, pegs
module fit_test() { if (is_gear()) gear_fit_test(); else if (is_dc()) motor_fit_test(); else servo_fit_test(); }

module gear_fit_test() {     // one geared motor cradle on a small plate
  x0 = g_xi() - 9; y0 = gear_y - 13; w = deck_w - x0; l = 36;
  translate([-x0, -y0, 0]) {
    difference() {
      translate([x0, y0, 0]) rounded_plate(w, l, deck_t, 3);
      for (j = [0 : 2]) translate([x0 + 3.6, y0 + 6 + j * peg_pitch * 1.5, -1]) cylinder(d = peg_d, h = deck_t + 2);
    }
    gear_cradle();
  }
}

module motor_fit_test() {    // one motor cradle on a small plate, with three peg holes
  x0 = m_x0() - 12; y0 = motor_y - m_hw() - 3; w = deck_w - x0; l = 2 * m_hw() + 6;
  translate([-x0, -y0, 0]) {
    difference() {
      translate([x0, y0, 0]) rounded_plate(w, l, deck_t, 3);
      for (j = [-1 : 1]) translate([x0 + 5.5, motor_y + j * peg_pitch, -1]) cylinder(d = peg_d, h = deck_t + 2);
    }
    motor_cradle();
  }
}

module servo_fit_test() {
  x0 = deck_w - 34; y0 = servo_y - 22; w = 34; l = 52;
  translate([-x0, -y0, 0]) {
    difference() {
      translate([x0, y0, 0]) rounded_plate(w, l, deck_t, 4);
      for (j = [0 : 2]) translate([x0 + 6, y0 + 6 + j * peg_pitch, -1]) cylinder(d = peg_d, h = deck_t + 2);
      translate([x0 + 3, y0 + l - 7, -1]) cube([tab_w + fit, deck_t + fit + 0.1, deck_t + 2]);
    }
    servo_cradle();
  }
}

// ------------------------------------------------------------------ what to make
if (part == "chassis") chassis();
else if (part == "wheel") wheel();
else if (part == "eyes") eyes();
else if (part == "fit_test") fit_test();
else assembled(part);

// Pictures of the robot the right way up, with pretend parts (not for printing).
//   all | show_chassis | show_servos | show_battery | show_wheels | show_eyes
module assembled(which) {
  translate([0, 0, ground_drop() + deck_t]) mirror([0, 0, 1]) {
    if (which == "all" || which == "show_chassis") color("gold") chassis();
    if (is_gear()) { if (which == "all" || which == "show_servos") { gear_ghost(); translate([deck_w, 0, 0]) mirror([1, 0, 0]) gear_ghost(); } }
    else if (is_dc()) { if (which == "all" || which == "show_servos") { motor_ghost(); translate([deck_w, 0, 0]) mirror([1, 0, 0]) motor_ghost(); } }
    else if (which == "all" || which == "show_servos") { servo_ghost(); translate([deck_w, 0, 0]) mirror([1, 0, 0]) servo_ghost(); }
    if (which == "all" || which == "show_battery") color("dimgray", 0.7) translate([(deck_w - bat_l) / 2, bat_y, deck_t + 0.2]) cube([bat_l, bat_w, bat_h]);
    if (!is_dc() && !is_gear() && (which == "all" || which == "show_wheels")) for (x = [-9, deck_w + 9]) color("black", 0.7)
      translate([x - 3.5, servo_y + servo_len / 2 - 6, deck_t + (servo_thick + fit) / 2]) rotate([0, 90, 0]) cylinder(d = wheel_d, h = 7, $fn = 64);
    if (which == "all" || which == "show_eyes") color("orangered")                       // the eyes bracket standing in its slots
      translate([deck_w / 2 - max(eye_gap + eye_d + 8, tab_gap + tab_w + 6) / 2, deck_l - 7 + deck_t + fit / 2, -0.01]) rotate([90, 0, 0]) mirror([0, 1, 0]) eyes();
  }
}
