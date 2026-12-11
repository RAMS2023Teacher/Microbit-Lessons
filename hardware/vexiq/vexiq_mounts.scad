// VEX IQ mounts for the Maker Lab robot parts: every piece is a small plate with VEX IQ pin holes, so the micro:bit,
// the motors, the boards and the battery pin onto a VEX IQ robot instead of needing their own chassis.
//
//   fit_test         PRINT THIS FIRST: a 1 x 4 strip with four hole sizes, to find the one your VEX pins click into
//   gear_mount       a yellow geared ("TT") motor                      (print 2)
//   servo_mount      a micro servo (SG90 / FS90R)                      (print 2)
//   rs_servo_mount   a standard-size servo: RadioShack 2730766
//   s3003_servo_mount  a standard-size servo: Futaba S3003
//   dc_mount         a small DC motor with no gearbox (130 size)       (print 2)
//   microbit_mount   a micro:bit on its own: tuck the gold edge in, push the top down, click
//   board_mount      any circuit board (set board_w and board_l): a tray with corner fences and posts for a rubber band
//   breadboard_mount a half-size breadboard
//   battery_mount    a flat 4xAA battery pack
//   eyes_mount       the ultrasonic sensor, on a foot that pins down
//
// Make an STL:  openscad -o vexiq_gear_mount.stl -D 'part="gear_mount"' vexiq_mounts.scad
//
// VEX IQ sizes are from VEX's own "3D Print Dimensions" sheet: holes 12.70 mm apart, 4.20 mm across, with 4.57 mm of
// plastic for a pin to snap through and a wider (5.0 mm) recess each side.

part = "gear_mount";       // see the list above, or: all (a picture of everything, not for printing)
mirror_part = false;       // true makes the mirror image (a left-hand and a right-hand motor mount)

/* [VEX IQ] */
pitch = 12.70;             // hole spacing
pin_hole = 4.4;            // hole size. Printed holes come out small: use the fit test to pick this (VEX's own size is 4.2)
web_t = 4.57;              // thickness a pin snaps through
plate_t = 6.3;             // thickness of every plate (a VEX IQ beam is 6.35)
cbore_d = 5.2;             // the recess around each hole, both sides (VEX: 5.0)
edge_gap = 0.15;           // plates are this much smaller all round, so two fit side by side

/* [Your printer] */
fit = 0.30;                // extra room around every part, in mm

/* [Geared motor: yellow "TT" gearbox motor] */
gear_t = 18.8;             // thickness of the gearbox, the way the shaft points
gear_h = 22.5;             // height of the gearbox
gear_shaft_d = 5.4;        // the output shaft
gear_lift = 1.6;           // a rail holds the gearbox this far off the plate
gear_hook_t = 2.0;         // the four fingers: thickness
gear_hook_w = 4.5;         // ...width
gear_barb = 1.5;           // ...how far each catch reaches over the gearbox
gear_gap = 0.1;            // ...room between a finger and the side of the gearbox, at the bottom
gear_grip = 0.25;          // a bump near the top of each finger and post reaches this far INTO the gearbox's space,
                           // so the springy fingers squeeze the gearbox and it cannot rattle. 0 = no squeeze
gear_top = 0.15;           // room between the top of the gearbox and the catches

/* [Servo: SG90 / FS90R] */
servo_len = 22.8;          // the long side of the case
servo_thick = 12.4;        // the thin side of the case
servo_below_ears = 15.9;   // from the bottom of the case to the underside of the mounting ears
ear_t = 2.5;               // thickness of the ears
ear_len = 4.8;             // how far each ear sticks out past the case

/* [Standard-size servos: RadioShack 2730766 and Futaba S3003] */
// The servo drops through a window in the plate, shaft up, and hangs by its two mounting ears. Only the length and the
// thickness of the case matter, not its height or where the ears are.
rs_len = 38.6;             // RadioShack 2730766: the long side of the case   (38.6 x 18.8 are the sizes on its box,
rs_thick = 18.8;           // ...and the thin side                               not measured from a servo: measure yours)
s3003_len = 40.4;          // Futaba S3003: the long side of the case         (sellers list it between 39.9 and 40.5 long
s3003_thick = 20.0;        // ...and the thin side                               and 19.7 to 20.1 thick: measure yours)
big_fit = 0.3;             // room each side between the case and the window
big_ear = 7.6;             // how far each ear reaches past the end of the case (a guess: no pin holes are put under the ears)
big_screw_span = 49;       // between the screw holes at one end and the other, centre to centre (a usual size, not
big_screw_across = 10;     // measured), and between the two holes in one ear. The plate has short slots, not round holes,
big_screw_slack = 3;       // so any span from big_screw_span - slack to + slack lines up
big_screw_w = 1.8;         // width of the screw slots: 1.8 for the small screws that come with a servo (they cut their
                           // own thread). Use 3.4 for M3 bolts with nuts
tie_w = 2.0;               // the four slots for two small zip ties (one over each ear), if you have no screws
tie_len = 3.6;

/* [DC motor: 130 size] */
motor_w = 20.1;            // across the two ROUND sides of the motor   (these three are Mabuchi's sizes for the
motor_flat = 15.1;         // across the two FLAT sides                    FA-130: 20.1 x 15.1 x 25.0. Measure yours)
motor_len = 25.0;          // the metal can plus the plastic end cap (not the shaft, the bumps or the solder tags)
motor_end_gap = 0.2;       // room between the end cap and the stop behind it
boss_d = 6.2;              // the round bump the shaft comes out of
clip_t = 1.6;              // thickness of the two springy clip arms
clip_len = 12;             // their length along the motor
clip_wrap = 22;            // degrees they reach over the motor's widest point
clip_gap = 0.10;           // room between the clip arms and the motor, down at the floor
clip_grip = 0.25;          // the arms lean in this far past the motor's side at their tips, so they squeeze it. 0 = no squeeze

/* [micro:bit] */
mb_w = 51.6;               // across the micro:bit
mb_h = 42.0;               // top to bottom
mb_t = 1.6;                // thickness of the board itself
mb_up = 10;                // how far the board sits above the plate (room for the battery plug, and for clips on the pins)

/* [Any circuit board] */
board_w = 70;              // long way   (70 x 58 is the size Keyestudio gives for the KS4033 motor driver board:
board_l = 58;              // short way   measure yours)
board_t = 1.6;             // thickness of the board itself
board_up = 4;              // how far the board sits above the plate (room for the solder points underneath)
board_plug = true;         // true: a micro:bit plugs into the board's left end and lies flat (the KS4033). That end
                           // gets low fences, and the rubber band posts go on the two long sides. false: a plain tray
board_key = 1.6;           // with board_plug: the KS4033 is not a full rectangle. One corner at the far end (the screw
                           // terminal end) is cut back about 2.6 mm. The fence at that corner steps in this far, so the
                           // board only goes in the right way round. 0 = a plain corner there
board_key_len = 7;         // how far along the end the step runs (the cut is about 9.6 mm long before it slopes back out)
board_post_in = 6;         // with board_plug: how far each pair of rubber band posts sits in from the board's end, towards
                           // the middle. 0 = right at the ends, beside the corner fences. Up to 13 costs no pin holes
board_lip = 2.2;           // with board_plug: how far a post's lip sticks out to catch the rubber band (other trays: 1.3)
board_post_w = 6;          // with board_plug: how wide those posts and lips are (other trays: 5)

/* [Breadboard: half size] */
bb_w = 82.5;               // the SMALLEST breadboard the tray should hold tightly. Breadboards differ by a millimetre
bb_l = 55.0;               // or two, and some have little tabs on two sides, so two sides of the tray are springy
bb_h = 9.5;
bb_grow = 2.2;             // the tray takes a breadboard up to this much longer and wider than bb_w x bb_l
bb_press = 0.8;            // how far the two springy arms reach inside a breadboard of exactly bb_w x bb_l
bb_arm_t = 2.2;            // the springy arms: thickness
bb_arm_len = 34;           // ...and length

/* [Battery pack: 4xAA, flat] */
bat_l = 62.5;
bat_w = 58.0;
bat_h = 15.5;

/* [Ultrasonic sensor HC-SR04] */
eye_d = 16.2;              // the two round "eyes"
eye_gap = 26;              // between their centres

/* [Snap hooks] */
hook_t = 1.6;
hook_w = 8;
hook_barb = 0.9;

$fn = 48;
wall = 2.0;
sink = 0.4;                // parts that stand on a plate start this far inside it

// ------------------------------------------------------------------ helpers
module rounded_plate(w, l, t, r) {
  hull() for (x = [r, w - r], y = [r, l - r]) translate([x, y, 0]) cylinder(r = r, h = t);
}

// A springy arm with a catch at the top. It stands at the origin, is `w` wide in y, and the catch points to +x.
module hook(h, w = hook_w, t = hook_t, barb = hook_barb) {
  translate([0, -w / 2, 0]) {
    translate([0, 0, -sink]) cube([t, w, h + 2.4 + sink]);
    translate([t, 0, h]) hull() {
      cube([0.01, w, 2.4]);
      translate([0, 0, 0.3]) cube([barb, w, 0.5]);
    }
  }
}

// One VEX IQ pin hole through a plate lying on z = 0: the hole, and a shallow recess on each face.
function cb() = (plate_t - web_t) / 2;
module vex_hole(d = pin_hole) {
  translate([0, 0, -1]) cylinder(d = d, h = plate_t + 2);
  translate([0, 0, -1]) cylinder(d = cbore_d + (d - pin_hole), h = cb() + 1);
  translate([0, 0, plate_t - cb()]) cylinder(d = cbore_d + (d - pin_hole), h = cb() + 1);
}

// keep: rectangles [x0, x1, y0, y1] where something stands on the plate. A hole too close to one is left out.
function hit(x, y, r) = x > r[0] - 3 && x < r[1] + 3 && y > r[2] - 3 && y < r[3] + 3;
function blocked(x, y, rs, i = 0) = i >= len(rs) ? false : hit(x, y, rs[i]) || blocked(x, y, rs, i + 1);
module vex_plate(nx, ny, keep = []) {
  difference() {
    translate([edge_gap, edge_gap, 0]) rounded_plate(nx * pitch - 2 * edge_gap, ny * pitch - 2 * edge_gap, plate_t, 3);
    for (i = [0 : nx - 1], j = [0 : ny - 1]) {
      x = (i + 0.5) * pitch; y = (j + 0.5) * pitch;
      if (!blocked(x, y, keep)) translate([x, y, 0]) vex_hole();
    }
  }
}
module on_plate() { translate([0, 0, plate_t]) children(); }      // things that stand on a plate

// ------------------------------------------------------------------ the fit test
module fit_test() {
  sizes = [4.2, 4.3, 4.4, 4.5];
  difference() {
    translate([edge_gap, edge_gap, 0]) rounded_plate(4 * pitch - 2 * edge_gap, pitch - 2 * edge_gap, plate_t, 3);
    for (i = [0 : 3]) {
      translate([(i + 0.5) * pitch, pitch / 2, 0]) vex_hole(sizes[i]);
      for (k = [0 : i]) translate([(i + 0.5) * pitch - i * 1.1 + k * 2.2 - 0.5, -1, -1]) cube([1, 2, plate_t + 2]);   // 1 to 4 notches
    }
  }
}

// ------------------------------------------------------------------ geared motor (3 x 3 holes)
// The gearbox lies on a rail with its shaft over the edge of the plate. Two springy fingers each side of the shaft hold
// the shaft front-to-back and click over the gearbox; two low posts steady the back. The column of holes beside the
// motor stays free for pins; the ones under the motor work too (pin the plate on before the motor goes in).
function g_W() = 3 * pitch;
function g_ay() = pitch;                                             // the axle, from the plate's front edge
function g_xo() = g_W() - 1.2 - gear_hook_t - gear_gap;         // 1.2 from the edge keeps the fingers clear of the middle holes
function g_xi() = g_xo() - gear_t;
function g_fy() = gear_shaft_d / 2 + 0.3 + gear_hook_w / 2;
// A low bump on the face of a finger (the face is at x = 0 and the bump points to +x), sloped above and below so the
// gearbox slides past it. It is what squeezes the gearbox.
module grip_bump(z0, z1, w, r) {
  if (r > 0) translate([0, -w / 2, 0]) hull() {
    translate([-0.01, 0, z0 - 1.5 * r]) cube([0.01, w, z1 - z0 + 3 * r]);
    translate([0, 0, z0]) cube([r, w, z1 - z0]);
  }
}
// A thin springy post with a bump near its top and a sloped top edge. It stands like a hook: the gearbox is at +x.
module grip_post(h, w, t) {
  translate([0, -w / 2, 0]) hull() {
    translate([0, 0, -sink]) cube([t, w, h - 1 + sink]);
    translate([0, 0, h - 0.5]) cube([t - 0.8, w, 0.5]);
  }
  translate([t, 0, 0]) grip_bump(gear_lift + 8, gear_lift + 11, w, gear_gap + gear_grip);
}
module gear_mount() {
  xo = g_xo(); xi = g_xi(); xc = (xo + xi) / 2; ay = g_ay(); fy = g_fy(); top = gear_lift + gear_h + gear_top;
  pt = 1.4; ph = gear_lift + 14;                                    // the two posts: thin, so they spring like the fingers
  keep = concat([[xc - 2, xc + 2, ay - 8, ay + 17]],
    [for (sy = [-1, 1]) [xi - gear_gap - gear_hook_t, xi - gear_gap, ay + sy * fy - gear_hook_w / 2, ay + sy * fy + gear_hook_w / 2]],
    [for (sy = [-1, 1]) [xo + gear_gap, xo + gear_gap + gear_hook_t, ay + sy * fy - gear_hook_w / 2, ay + sy * fy + gear_hook_w / 2]],
    [[xi - gear_gap - pt, xi - gear_gap, ay + 15, ay + 19], [xo + gear_gap, xo + gear_gap + pt, ay + 15, ay + 19]]);
  vex_plate(3, 3, keep);
  on_plate() {
    translate([xc - 2, ay - 8, -sink]) cube([4, 25, gear_lift + sink]);                                             // the rail
    for (sy = [-1, 1]) {
      translate([xi - gear_gap - gear_hook_t, ay + sy * fy, 0]) {
        hook(top, gear_hook_w, gear_hook_t, gear_barb + gear_gap);
        translate([gear_hook_t, 0, 0]) grip_bump(gear_lift + 13, gear_lift + 18, gear_hook_w, gear_gap + gear_grip);
      }
      translate([xo + gear_gap + gear_hook_t, ay + sy * fy, 0]) mirror([1, 0, 0]) {
        hook(top, gear_hook_w, gear_hook_t, gear_barb + gear_gap);
        translate([gear_hook_t, 0, 0]) grip_bump(gear_lift + 13, gear_lift + 18, gear_hook_w, gear_gap + gear_grip);
      }
    }
    translate([xi - gear_gap - pt, ay + 17, 0]) grip_post(ph, 4, pt);                                               // the posts
    translate([xo + gear_gap + pt, ay + 17, 0]) mirror([1, 0, 0]) grip_post(ph, 4, pt);
  }
}
module gear_ghost() {
  translate([g_xi(), g_ay(), plate_t + gear_lift]) {
    color("gold", 0.85) translate([0, -11.2, 0]) cube([gear_t, 37, gear_h]);
    color("silver", 0.85) translate([gear_t / 2, 25.8, gear_h / 2]) rotate([-90, 0, 0]) cylinder(d = 20, h = 27);
    color("white") translate([-8.9, 0, gear_h / 2]) rotate([0, 90, 0]) cylinder(d = gear_shaft_d, h = gear_t + 17.8);
  }
}

// ------------------------------------------------------------------ servo (3 x 4 holes)
// The servo lies on its side with its shaft pointing out over the edge. Its two ears drop into the grooves of two
// blocks; a hook at the inner end clicks over the case.
function s_W() = 3 * pitch;
function s_y() = 2 * pitch;
function s_gx1() = s_W() - 2.0;
function s_gx0() = s_gx1() - (ear_t + fit + 0.1);
function s_end() = s_gx0() - servo_below_ears - fit;
module servo_mount() {
  half = servo_len / 2 + fit / 2; bx0 = s_gx0() - wall; bl = ear_len + fit + wall; sy = s_y();
  keep = [[bx0, s_W(), sy + half, sy + half + bl], [bx0, s_W(), sy - half - bl, sy - half],
          [s_end() - hook_t, s_end(), sy - hook_w / 2, sy + hook_w / 2],
          [s_end() + 2, s_end() + 10, sy - half - 1.6, sy - half], [s_end() + 2, s_end() + 10, sy + half, sy + half + 1.6]];
  vex_plate(3, 4, keep);
  on_plate() {
    for (dir = [-1, 1]) {
      by = dir > 0 ? sy + half : sy - half - bl;
      difference() {
        translate([bx0, by, -sink]) cube([s_W() - edge_gap - bx0, bl, servo_thick + fit + sink]);
        translate([s_gx0(), dir > 0 ? by - 0.01 : by + wall, -0.01]) cube([ear_t + fit + 0.1, ear_len + fit + 0.01, servo_thick + fit + 1]);
      }
    }
    translate([s_end() - hook_t, sy, 0]) hook(servo_thick + fit);
    for (dy = [-half - 1.6, half]) translate([s_end() + 2, sy + dy, -sink]) cube([8, 1.6, 4 + sink]);
  }
}
module servo_ghost() {
  color("dodgerblue", 0.6) translate([0, s_y() - servo_len / 2, plate_t + fit / 2]) {
    translate([s_end() + fit, 0, 0]) cube([servo_below_ears + ear_t + 4.2, servo_len, servo_thick]);
    translate([s_gx0() + 0.2, -ear_len, 0]) cube([ear_t, servo_len + 2 * ear_len, servo_thick]);
    translate([s_gx1() + 4, servo_len - 6, servo_thick / 2]) rotate([0, 90, 0]) cylinder(d = 5, h = 8);
  }
}

// ------------------------------------------------------------------ standard-size servo (6 x 4 holes)
// A plate with a window. The servo drops in from above, shaft up, until its two ears rest on the plate. Hold it with
// the servo's own four screws (the short slots), or with one small zip tie over each ear (the slots beside the ears).
// The body hangs below the plate, so pin the plate across two beams with a gap between them.
function b_W() = 6 * pitch;
function b_L() = 4 * pitch;
module big_servo_mount(len, thick) {
  cx = b_W() / 2; cy = b_L() / 2; hl = len / 2 + big_fit; ht = thick / 2 + big_fit;
  sx = big_screw_span / 2; tx = hl + big_ear / 2;
  difference() {
    vex_plate(6, 4, [[cx - hl - big_ear, cx + hl + big_ear, cy - ht, cy + ht]]);
    translate([cx - hl, cy - ht, -1]) cube([2 * hl, 2 * ht, plate_t + 2]);                                      // the window
    for (dx = [-1, 1], dy = [-1, 1]) {
      translate([cx + dx * sx, cy + dy * big_screw_across / 2, -1]) hull()                                     // the screw slots
        for (k = [-1, 1]) translate([k * big_screw_slack / 2, 0, 0]) cylinder(d = big_screw_w, h = plate_t + 2, $fn = 20);
      translate([cx + dx * tx - tie_len / 2, cy + dy * (ht + 0.5 + tie_w / 2) - tie_w / 2, -1]) cube([tie_len, tie_w, plate_t + 2]);   // the zip tie slots
    }
  }
}
module rs_servo_mount() { big_servo_mount(rs_len, rs_thick); }
module s3003_servo_mount() { big_servo_mount(s3003_len, s3003_thick); }
module big_servo_ghost(len, thick) {      // the height, the ears and the shaft are by eye
  cx = b_W() / 2; cy = b_L() / 2;
  color("dimgray", 0.75) {
    translate([cx - len / 2, cy - thick / 2, plate_t - 26]) cube([len, thick, 36]);
    translate([cx - len / 2 - big_ear, cy - thick / 2, plate_t + 0.05]) cube([len + 2 * big_ear, thick, 2.5]);
  }
  color("white") translate([cx + len / 2 - 10, cy, plate_t + 10]) cylinder(d = 6, h = 5);
}

// ------------------------------------------------------------------ small DC motor, no gearbox (5 x 2 holes)
// The motor lies flat-side down with its shaft over the edge. The front of the can rests against a notched wall, a low
// stop sits behind the end cap, and two springy arms click round the motor's sides.
function d_W() = 5 * pitch;
function d_y() = pitch;
function d_hf() = motor_flat / 2 + 0.1;
function d_rc() = motor_w / 2 + clip_gap;
function d_back() = motor_len + motor_end_gap + 2.5;
module clip_arm_2d() {
  r0 = d_rc(); ta = -asin(d_hf() / r0); t0 = ta - 6; t1 = clip_wrap; n = 24;
  // The arm starts clip_gap clear of the motor at the floor and leans in to clip_grip past its side at the tip.
  function rc(t) = r0 - (clip_gap + clip_grip) * max(0, min(1, (t - ta) / (t1 - ta)));
  polygon(concat([for (i = [0 : n]) let (t = t0 + (t1 - t0) * i / n) rc(t) * [cos(t), sin(t)]],
                 [for (i = [n : -1 : 0]) let (t = t0 + (t1 - t0) * i / n) (rc(t) + clip_t) * [cos(t), sin(t)]]));
  hull() {
    rotate(t1) translate([rc(t1) + clip_t / 2, 0]) circle(d = clip_t, $fn = 20);
    rotate(t1 + 13) translate([rc(t1) + clip_t / 2 + 1.4, 0]) circle(d = clip_t, $fn = 20);
  }
}
module dc_mount() {
  ox = d_W() - edge_gap - 2.0; hw = d_rc() + clip_t; hf = d_hf(); back = d_back(); base = 0.8;
  vex_plate(5, 2, [[ox - back, d_W(), d_y() - hw, d_y() + hw]]);
  on_plate() translate([ox, d_y(), base + hf]) {
    translate([-back, -hw, -hf - base - sink]) cube([back + 2, 2 * hw, base + sink]);                         // the floor
    difference() {                                                                                             // the front wall and its notch
      translate([0, -hw, -hf - 0.01]) cube([2, 2 * hw, hf + boss_d / 2 + 1.5]);
      hull() for (z = [0, 20]) translate([-1, 0, z]) rotate([0, 90, 0]) cylinder(d = boss_d + 0.3, h = 4);
    }
    translate([-back, -5, -hf - 0.01]) cube([2.5, 10, 3.2]);                                                   // the stop
    for (s = [0, 1]) mirror([0, s, 0]) translate([-motor_len / 2 - clip_len / 2 + 1, 0, 0]) intersection() {
      rotate([90, 0, 90]) linear_extrude(clip_len) clip_arm_2d();
      translate([-1, 0, -hf - 0.5]) cube([clip_len + 2, 40, 40]);
    }
  }
}
module dc_ghost() {
  translate([d_W() - edge_gap - 2.0, d_y(), plate_t + 0.8 + d_hf()]) {
    color("silver", 0.8) intersection() {
      translate([-motor_len, 0, 0]) rotate([0, 90, 0]) cylinder(d = motor_w, h = motor_len);
      translate([-motor_len, -motor_w, -motor_flat / 2]) cube([motor_len, 2 * motor_w, motor_flat]);
    }
    color("silver") rotate([0, 90, 0]) cylinder(d = 2, h = 10);
  }
}

// ------------------------------------------------------------------ micro:bit (5 x 4 holes)
// The micro:bit lies face up. Tuck its gold edge under the two lips at the front corners, then push the top edge down
// until the hook clicks over it. Pull the hook back to lift it out. The top edge is left open for the USB and battery
// plugs, and the gold edge is open between the corners for alligator clips (an edge connector does not fit).
function mb_bx() = (5 * pitch - mb_w) / 2;
function mb_by() = 3;
mb_c = 0.25;                 // room around the micro:bit
mb_hook_x = mb_w - 11;       // the hook, measured from the micro:bit's left edge (clear of the plugs)
module mb_corner() {         // the front left corner: the board's corner is at the origin and the board lies to +x, +y
  c = mb_c; top = mb_up + mb_t;
  translate([-c - 2, -c - 2, -sink]) cube([2 + c + 4.5, 2, top + 2.5 + sink]);          // the wall in front of the gold edge
  hull() {                                                                               // the lip over the corner
    translate([-c, -c - 0.01, top + 0.3]) cube([c + 4.5, 0.01, 2.2]);
    translate([-c, -c + 1.4, top + 1.7]) cube([c + 4.5, 0.01, 0.8]);
  }
  translate([-c - 2, -c - 2, -sink]) cube([2, 2 + c + 24, top + 1 + sink]);              // the side wall
  translate([-c - 0.01, -c - 0.01, -sink]) cube([c + 1.5, c + 24, mb_up + sink]);        // the ledge the board rests on
}
module microbit_mount() {
  bx = mb_bx(); by = mb_by(); c = mb_c; top = mb_up + mb_t; x1 = bx + mb_w; y1 = by + mb_h; hx = bx + mb_hook_x;
  vex_plate(5, 4, [[bx - c - 2, bx + 1.5, by - c - 2, by + 24], [x1 - 1.5, x1 + c + 2, by - c - 2, by + 24],
                   [bx - c - 2, bx + 4.5, by - c - 2, by - c], [x1 - 4.5, x1 + c + 2, by - c - 2, by - c],
                   [bx - c - 2, bx - c, y1 - 8, y1], [x1 - 6, x1 + c + 2, y1 - 8, y1 + c],
                   [hx - 3, hx + 3, y1 + c, y1 + c + 1.3]]);
  on_plate() {
    translate([bx, by, 0]) mb_corner();
    translate([x1, by, 0]) mirror([1, 0, 0]) mb_corner();
    translate([bx - c - 2, y1 - 8, -sink]) cube([2, 8, top + 1 + sink]);                 // top left: a side wall only (the battery plug is here)
    translate([x1 + c, y1 - 8, -sink]) cube([2, 8 + c, top + 1 + sink]);                 // top right: a side wall...
    translate([x1 - 6, y1 - 6, -sink]) cube([6 + c + 0.01, 6, mb_up + sink]);            // ...and a post under the corner
    translate([hx, y1 + c + 1.3, 0]) rotate([0, 0, -90]) hook(top + 0.2, 6, 1.3, 0.8);
  }
}
module microbit_ghost() {
  color("teal", 0.7) translate([mb_bx(), mb_by(), plate_t + mb_up + 0.1]) cube([mb_w, mb_h, mb_t]);
}

// ------------------------------------------------------------------ a tray for any board, or a breadboard
// Four corner fences keep the board from sliding. Nothing clips onto the board itself (boards differ too much): four
// posts with a lip take a rubber band across the top, and a zip tie fits through any free hole.
// plug = true is for a board with a micro:bit socket across its left end (x = 0), where the micro:bit sticks straight
// out. The two fences at that end stop level with the top of the board, so they cannot touch the socket or the
// micro:bit, and the posts move to the long sides: one band goes over the socket and one over the far end.
module band_post(ch, lip = 1.3, w = 5) {       // a post with a lip that points to -x. The lip's underside slopes at about 45 degrees: no supports
  translate([0, -w / 2, -sink]) cube([3.2, w, ch + sink]);
  hull() { translate([0, -w / 2, ch - lip - 1.3]) cube([0.01, w, lip + 1.3]); translate([-lip, -w / 2, ch - 1.2]) cube([0.01, w, 1.2]); }
}
module tray(bw, bl, bt, up, plug = false) {
  nx = ceil((bw + 13) / pitch); ny = ceil((bl + 13) / pitch);
  W = nx * pitch; L = ny * pitch; x0 = (W - bw) / 2 - fit; x1 = (W + bw) / 2 + fit; y0 = (L - bl) / 2 - fit; y1 = (L + bl) / 2 + fit;
  leg = 8; h = up + min(bt, 6) + 2; ch = up + bt + 3;
  cy = [for (j = [1 : ny - 1]) if (j == 1 || j == ny - 1) j * pitch];           // band posts sit between two rows of holes
  px = [pitch + board_post_in, (nx - 1) * pitch - board_post_in];              // with a plug: the posts on the long sides, in from each end
  lip = plug ? board_lip : 1.3; pw = plug ? board_post_w : 5;
  py = 1.6 + lip - 1.3;                                                        // a bigger lip moves its post in, so the lip stays over the plate
  pch = ch + lip - 1.3;                                                        // and makes the post taller: the same room under the lip for the band
  key = plug && board_key > 0;                                                 // the far right corner follows the board's cut corner
  keep = concat(
    [for (cx = [0, 1], cyy = [0, 1]) [cx ? x1 - leg : x0 - wall, cx ? x1 + wall : x0 + leg, cyy ? y1 - leg : y0 - wall, cyy ? y1 + wall : y0 + leg]],
    key ? [[x1 - 2 * leg, x1 - leg, y1, y1 + wall]] : [],
    plug ? [for (x = px, sy = [0, 1]) [x - pw / 2, x + pw / 2, sy ? L - py - 3.2 : py, sy ? L - py : py + 3.2]]
         : [for (y = cy, sx = [0, 1]) [sx ? W - 4.8 : 1.6, sx ? W - 1.6 : 4.8, y - 2.5, y + 2.5]]);
  vex_plate(nx, ny, keep);
  on_plate() {
    for (cx = [0, 1], cyy = [0, 1]) {
      fh = plug && cx == 0 ? up + bt : h;                                                                           // low at the micro:bit end
      kc = key && cx == 1 && cyy == 1;
      sl = kc ? 2 * leg : leg;                                                                                      // the side fence is longer at the cut corner: the board's edge stops short there
      translate([cx ? x1 - sl : x0 - wall, cyy ? y1 : y0 - wall, -sink]) cube([sl + wall, wall, fh + sink]);
      translate([cx ? x1 : x0 - wall, cyy ? y1 - leg : y0 - wall, -sink]) cube([wall, leg + wall, fh + sink]);
      if (kc) translate([x1 - board_key, y1 - board_key_len, -sink]) cube([board_key + 0.01, board_key_len + 0.01, fh + sink]);   // the step that fills the cut
      if (up > 0) translate(kc ? [x1 - 8, y1 - 5, -sink] : [cx ? x1 - 5 : x0, cyy ? y1 - 5 : y0, -sink]) cube([kc ? 6 : 5, 5, up + sink]);   // the board's corner rests here
    }
    if (plug) for (x = px, sy = [0, 1]) translate([x, sy ? L - py : py, 0]) mirror([0, sy, 0]) rotate([0, 0, 90]) band_post(pch, lip, pw);
    else for (y = cy, sx = [0, 1]) translate([sx ? W - 1.6 : 1.6, y, 0]) mirror([sx, 0, 0]) band_post(ch);          // the lips point outwards
  }
}
module board_mount() { tray(board_w, board_l, board_t, board_up, board_plug); }
// The breadboard tray: fixed fences on two sides (left and front) and a springy arm on each of the other two. An arm
// is a strip of the plate itself, cut free by slots, with a tooth at its tip that pushes the breadboard into the fixed
// corner. So the tray holds any breadboard from bb_w x bb_l up to bb_grow bigger each way. A rubber band holds it down.
function bb_arm_in() = bb_grow + 0.2;                                // from the breadboard's edge to the arm
function bb_travel() = bb_grow + bb_press;                           // how far a tooth can be pushed back
// One arm, drawn with the breadboard's edge along the x axis and the breadboard at -y. The arm runs from its root at
// x = len back to its tip at x = 0. what = "slot": the holes to cut in the plate. what = "arm": the arm and its tooth.
module bb_arm(what, len, tooth_h) {
  a = bb_arm_in(); t = bb_arm_t; tw = 6; gap = 1.2;
  if (what == "slot") translate([0, 0, -1]) linear_extrude(plate_t + 2) {
    translate([-gap, a - gap]) square([len + gap, gap]);                         // between the arm and the plate
    translate([-gap, a + t]) square([len + gap, bb_travel() + 0.2]);             // room for the arm to spring back
    translate([-gap, -bb_press - 0.8]) square([gap, a + t + bb_press + 0.8]);     // past the tip
    translate([-gap, -bb_press - 0.8]) square([tw + 2 * gap, a + bb_press + 0.8]); // around the tooth
  } else {
    translate([0, a, 0]) cube([len + 0.01, t, plate_t - 0.4]);                   // the arm, a little lower than the plate
    hull() {                                                                     // the tooth, with a sloped top for the breadboard to slide down
      translate([0, -bb_press, 0]) cube([tw, a + t + bb_press, plate_t + tooth_h - 2]);
      translate([0, 1.2, 0]) cube([tw, a + t - 1.2, plate_t + tooth_h]);
    }
  }
}
module breadboard_mount() {
  bw = bb_w; bl = bb_l; nx = ceil((bw + 13) / pitch); ny = ceil((bl + 13) / pitch);
  W = nx * pitch; L = ny * pitch; x0 = (W - bw) / 2 - fit; x1 = (W + bw) / 2; y0 = (L - bl) / 2 - fit; y1 = (L + bl) / 2;
  leg = 8; h = min(bb_h, 6) + 2; ch = bb_h + 3; len = bb_arm_len;
  cy = [pitch, (ny - 1) * pitch];                                                // the rubber band posts, on the two short sides
  ay0 = L / 2 - len / 2 - 3;                                                     // the right-hand arm: its tip end
  ax0 = W / 2 - 10;                                                              // the back arm: its tip end
  reach = bb_arm_in() + bb_arm_t + bb_travel() + 0.2;
  keep = concat(
    [[x0 - wall, x0 + leg, y0 - wall, y0], [x0 - wall, x0, y0 - wall, y0 + leg],                    // the fixed corner
     [x0 - wall, x0, y1 - leg, y1 + bb_grow], [x1 - leg, x1 + bb_grow, y0 - wall, y0]],              // one fence at each of the next two corners
    [for (y = cy, sx = [0, 1]) [sx ? W - 4.8 : 1.6, sx ? W - 1.6 : 4.8, y - 2.5, y + 2.5]],
    [[x1 - bb_press - 0.8, x1 + reach, ay0 - 1.2, ay0 + len + 3], [ax0 - 1.2, ax0 + len + 3, y1 - bb_press - 0.8, y1 + reach]]);   // + 3: solid plate at each arm's root
  difference() {
    vex_plate(nx, ny, keep);
    translate([x1, ay0, 0]) rotate([0, 0, 90]) mirror([0, 1, 0]) bb_arm("slot", len, 0);
    translate([ax0, y1, 0]) bb_arm("slot", len, 0);
  }
  translate([x1, ay0, 0]) rotate([0, 0, 90]) mirror([0, 1, 0]) bb_arm("arm", len, 6.5);
  translate([ax0, y1, 0]) bb_arm("arm", len, 6.5);
  on_plate() {
    translate([x0 - wall, y0 - wall, -sink]) cube([leg + wall, wall, h + sink]);                    // the fixed corner: front
    translate([x0 - wall, y0 - wall, -sink]) cube([wall, leg + wall, h + sink]);                    // ...and left
    translate([x0 - wall, y1 - leg, -sink]) cube([wall, leg + bb_grow, h + sink]);                  // left side, far end
    translate([x1 - leg, y0 - wall, -sink]) cube([leg + bb_grow, wall, h + sink]);                  // front, far end
    for (y = cy, sx = [0, 1]) translate([sx ? W - 1.6 : 1.6, y, 0]) mirror([sx, 0, 0]) band_post(ch);
  }
}

// ------------------------------------------------------------------ battery pack (6 x 5 holes)
module battery_mount() {
  W = 6 * pitch; L = 5 * pitch; c = 12;
  x0 = (W - bat_l) / 2 - fit; x1 = (W + bat_l) / 2 + fit; y0 = (L - bat_w) / 2 - fit; y1 = (L + bat_w) / 2 + fit;
  keep = concat(
    [for (cx = [0, 1], cy = [0, 1]) [cx ? x1 - c + wall : x0 - wall, cx ? x1 + wall : x0 + c - wall, cy ? y1 : y0 - wall, cy ? y1 + wall : y0]],
    [for (cx = [0, 1], cy = [0, 1]) [cx ? x1 : x0 - wall, cx ? x1 + wall : x0, cy ? y1 - c + wall : y0 - wall, cy ? y1 + wall : y0 + c - wall]],
    [[x0 - hook_t, x0, L / 2 - hook_w / 2, L / 2 + hook_w / 2], [x1, x1 + hook_t, L / 2 - hook_w / 2, L / 2 + hook_w / 2]]);
  vex_plate(6, 5, keep);
  on_plate() {
    for (cx = [0, 1], cy = [0, 1]) {
      translate([cx ? x1 - c + wall : x0 - wall, cy ? y1 : y0 - wall, -sink]) cube([c, wall, bat_h * 0.6 + sink]);
      translate([cx ? x1 : x0 - wall, cy ? y1 - c + wall : y0 - wall, -sink]) cube([wall, c, bat_h * 0.6 + sink]);
    }
    translate([x0 - hook_t, L / 2, 0]) hook(bat_h + fit);
    translate([x1 + hook_t, L / 2, 0]) mirror([1, 0, 0]) hook(bat_h + fit);
  }
}

// ------------------------------------------------------------------ ultrasonic sensor (a face on a 1 x 4 foot)
// Printed with the face flat on the bed and the foot standing up. In use the foot lies on a VEX beam and the face
// stands up; the sensor's two round eyes push through the face.
module eyes_mount() {
  W = 4 * pitch; fh = eye_d + 9; t = 2.4;
  difference() {
    translate([edge_gap, 0, 0]) rounded_plate(W - 2 * edge_gap, fh + plate_t, t, 2);
    for (s = [-1, 1]) translate([W / 2 + s * eye_gap / 2, plate_t + fh / 2 + 1, -1]) cylinder(d = eye_d + fit / 2, h = t + 2);
  }
  // the foot: a 1 x 4 beam standing on its long edge
  translate([0, plate_t, 0]) rotate([90, 0, 0]) difference() {
    translate([edge_gap, 0, 0]) rounded_plate(W - 2 * edge_gap, pitch + t, plate_t, 2);
    for (i = [0 : 3]) translate([(i + 0.5) * pitch, t + pitch / 2, 0]) vex_hole();
  }
}

// ------------------------------------------------------------------ what to make
module one(p) {
  if (p == "fit_test") fit_test();
  else if (p == "gear_mount") gear_mount();
  else if (p == "servo_mount") servo_mount();
  else if (p == "rs_servo_mount") rs_servo_mount();
  else if (p == "s3003_servo_mount") s3003_servo_mount();
  else if (p == "dc_mount") dc_mount();
  else if (p == "microbit_mount") microbit_mount();
  else if (p == "board_mount") board_mount();
  else if (p == "breadboard_mount") breadboard_mount();
  else if (p == "battery_mount") battery_mount();
  else if (p == "eyes_mount") eyes_mount();
  else assert(false, str("no part called ", p));
}
// Pretend parts for the pictures (never printed).
module tray_ghost(bw, bl, bt, up, c) {
  nx = ceil((bw + 13) / pitch); ny = ceil((bl + 13) / pitch);
  color(c, 0.8) translate([(nx * pitch - bw) / 2, (ny * pitch - bl) / 2, plate_t + up + 0.1]) cube([bw, bl, bt]);
}
module driver_ghost() {      // the KS4033 with a micro:bit plugged into its end (sizes of the socket and blocks are by eye)
  nx = ceil((board_w + 13) / pitch); ny = ceil((board_l + 13) / pitch);
  bx = (nx * pitch - board_w) / 2; by = (ny * pitch - board_l) / 2; z = plate_t + board_up + 0.1;
  color("firebrick", 0.85) translate([bx, by, z]) linear_extrude(board_t)            // the outline, with its cut corner
    polygon([[0, 0], [board_w, 0], [board_w, board_l - 11.9], [board_w - 2.6, board_l - 9.6], [board_w - 2.6, board_l - 2.9], [board_w - 5.4, board_l], [0, board_l]]);
  color("dimgray", 0.9) translate([bx, by, z + board_t]) difference() { cube([14, board_l, 9.2]); translate([-1, 2, 4.2]) cube([11, board_l - 4, 1.8]); }
  color("dodgerblue", 0.9) translate([bx + board_w - 8, by + (board_l - 30.5) / 2, z + board_t]) cube([8, 30.5, 10]);
  color("teal", 0.8) translate([bx - 36, by + (board_l - mb_w) / 2, z + board_t + 4.3]) cube([43, mb_w, mb_t]);
}
module battery_ghost() {
  color("dimgray", 0.8) translate([(6 * pitch - bat_l) / 2, (5 * pitch - bat_w) / 2, plate_t + 0.1]) cube([bat_l, bat_w, bat_h]);
}
module eyes_ghost() {        // the sensor, behind the face (above it, the way the bracket prints)
  w = 4 * pitch; cy = plate_t + (eye_d + 9) / 2 + 1;
  color("dodgerblue", 0.8) translate([w / 2 - 22.5, cy - 10, 2.4 + 3.5]) cube([45, 20, 1.6]);
  color("silver", 0.9) for (s = [-1, 1]) translate([w / 2 + s * eye_gap / 2, cy, 2.4 + 3.5 - 12]) cylinder(d = 16, h = 12);
}
module ghost(p) {
  if (p == "gear_mount") gear_ghost();
  else if (p == "servo_mount") servo_ghost();
  else if (p == "rs_servo_mount") big_servo_ghost(rs_len, rs_thick);
  else if (p == "s3003_servo_mount") big_servo_ghost(s3003_len, s3003_thick);
  else if (p == "dc_mount") dc_ghost();
  else if (p == "microbit_mount") microbit_ghost();
  else if (p == "board_mount") { if (board_plug) driver_ghost(); else tray_ghost(board_w, board_l, board_t, board_up, "firebrick"); }
  else if (p == "breadboard_mount") color("white", 0.8) translate([(8 * pitch - bb_w) / 2, (6 * pitch - bb_l) / 2, plate_t + 0.1]) cube([bb_w, bb_l, bb_h]);
  else if (p == "battery_mount") battery_ghost();
  else if (p == "eyes_mount") eyes_ghost();
}
show = "";                   // for pictures only: one part, with a pretend motor, board or micro:bit in it
if (show == "eyes_mount") rotate([90, 0, 0]) { color("gold") one(show); ghost(show); }      // stood up, the way it is used
else if (show != "") { color("gold") one(show); ghost(show); }
else if (part == "all") {    // a picture of everything, with pretend parts
  color("gold") gear_mount(); gear_ghost();
  translate([50, 0, 0]) { color("gold") servo_mount(); servo_ghost(); }
  translate([100, 0, 0]) { color("gold") dc_mount(); dc_ghost(); }
  translate([100, 35, 0]) color("gold") fit_test();
  translate([175, 0, 0]) color("gold") eyes_mount();
  translate([0, 75, 0]) { color("gold") microbit_mount(); microbit_ghost(); }
  translate([75, 75, 0]) color("gold") battery_mount();
  translate([165, 75, 0]) color("gold") board_mount();
  translate([75, 150, 0]) color("gold") breadboard_mount();
}
else if (mirror_part) mirror([1, 0, 0]) one(part);
else one(part);
