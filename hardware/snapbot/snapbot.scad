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
// Make an STL:  openscad -o snapbot_chassis.stl -D 'part="chassis"' snapbot.scad      (part: chassis | eyes | fit_test)
//
// NOT yet test-printed. The sizes are the usual ones for these parts; measure yours and change them here.

part = "chassis";          // chassis | eyes | fit_test | all (a picture of everything, not for printing)

/* [Your printer] */
fit = 0.30;                // extra room around every part, in mm. Too tight? make it bigger. Rattles? smaller.

/* [The deck] */
deck_w = 100;              // across the robot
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
module hook(h) {
  translate([0, -hook_w / 2, 0]) {
    translate([0, 0, -sink]) cube([hook_t, hook_w, h + 2.4 + sink]);      // sunk a little into the deck: one solid piece
    translate([hook_t, 0, h]) hull() {                      // the catch: a ramp, so the part pushes it aside going in
      cube([0.01, hook_w, 2.4]);
      translate([0, 0, 0.3]) cube([hook_barb, hook_w, 0.5]);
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
function skid_h() = wheel_d / 2 - (servo_thick + fit) / 2 - 1.0;   // the deck sits level with 1 mm to spare
module skid() {
  translate([deck_w / 2, deck_l - 12, deck_t]) {
    translate([0, 0, -sink]) cylinder(d = 20, h = sink + 0.01);
    cylinder(d1 = 20, d2 = 13, h = 5);
    cylinder(d = 13, h = skid_h() - 6.5);
    translate([0, 0, skid_h() - 6.5]) scale([1, 1, 1]) sphere(d = 13);
  }
}

// ------------------------------------------------------------------ the deck
function in_rect(x, y, r) = x > r[0] && x < r[1] && y > r[2] && y < r[3];
// where the pegboard holes must not go: under the cradles, hooks and skid (x0, x1, y0, y1)
function keep_out() = [
  [deck_w - 30, deck_w + 1, servo_y - 22, servo_y + 22], [-1, 30, servo_y - 22, servo_y + 22],
  [(deck_w - bat_l) / 2 - 8, (deck_w - bat_l) / 2 + 4, bat_y - 5, bat_y + bat_w + 5],
  [(deck_w + bat_l) / 2 - 4, (deck_w + bat_l) / 2 + 8, bat_y - 5, bat_y + bat_w + 5],
  [(deck_w - bat_l) / 2 - 5, (deck_w + bat_l) / 2 + 5, bat_y - 5, bat_y + 2],
  [(deck_w - bat_l) / 2 - 5, (deck_w + bat_l) / 2 + 5, bat_y + bat_w - 2, bat_y + bat_w + 5],
  [deck_w / 2 - 13, deck_w / 2 + 13, deck_l - 25, deck_l + 1],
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
    // slots for the servo cables to come up to the breadboard
    for (x = [32, deck_w - 32 - 12]) translate([x, servo_y - 3.5, -1]) hull() { translate([3.5, 3.5, 0]) cylinder(d = 7, h = deck_t + 2); translate([8.5, 3.5, 0]) cylinder(d = 7, h = deck_t + 2); }
  }
}

module chassis() {
  deck();
  servo_cradle();
  translate([deck_w, 0, 0]) mirror([1, 0, 0]) servo_cradle();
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
module fit_test() {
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
else if (part == "eyes") eyes();
else if (part == "fit_test") fit_test();
else assembled(part);

// Pictures of the robot the right way up, with pretend parts (not for printing).
//   all | show_chassis | show_servos | show_battery | show_wheels | show_eyes
module assembled(which) {
  translate([0, 0, wheel_d / 2 + (servo_thick + fit) / 2 + deck_t]) mirror([0, 0, 1]) {
    if (which == "all" || which == "show_chassis") color("gold") chassis();
    if (which == "all" || which == "show_servos") { servo_ghost(); translate([deck_w, 0, 0]) mirror([1, 0, 0]) servo_ghost(); }
    if (which == "all" || which == "show_battery") color("dimgray", 0.7) translate([(deck_w - bat_l) / 2, bat_y, deck_t + 0.2]) cube([bat_l, bat_w, bat_h]);
    if (which == "all" || which == "show_wheels") for (x = [-9, deck_w + 9]) color("black", 0.7)
      translate([x - 3.5, servo_y + servo_len / 2 - 6, deck_t + (servo_thick + fit) / 2]) rotate([0, 90, 0]) cylinder(d = wheel_d, h = 7, $fn = 64);
    if (which == "all" || which == "show_eyes") color("orangered")                       // the eyes bracket standing in its slots
      translate([deck_w / 2 - max(eye_gap + eye_d + 8, tab_gap + tab_w + 6) / 2, deck_l - 7 + deck_t + fit / 2, -0.01]) rotate([90, 0, 0]) mirror([0, 1, 0]) eyes();
  }
}
