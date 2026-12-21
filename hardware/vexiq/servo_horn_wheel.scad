// A wheel for a standard-size servo, bolted to a round aluminium servo horn (the "25T" disc sold for MG995 / MG996 /
// S3003-size servos). The horn pushes onto the servo's shaft; this wheel screws flat onto the horn's face.
//
//   fit_test   PRINT THIS FIRST: a small coin with the wheel's screw holes and its seat for the horn (about 5 minutes)
//   wheel      the wheel                                               (print 2)
//   all        a picture of the wheel with a pretend horn, not for printing
//
// Make an STL:  openscad -o servo_horn_wheel.stl -D 'part="wheel"' servo_horn_wheel.scad
//
// THE HORN'S SIZES BELOW WERE NOT MEASURED. They are the sizes several sellers give for this kind of horn: a disc
// 20 mm across with four M3 holes, 14 mm between opposite holes. Print the fit test, hold it against your horn, and
// change the numbers here if the holes do not line up.
//
// It prints flat with no supports: the outside face of the wheel on the bed, the seat for the horn facing up.

part = "wheel";

// ---- the horn (measure yours)
horn_d = 20.0;             // across the horn's round face
horn_holes = 4;            // screw holes in the face
horn_hole_span = 14.0;     // between two opposite holes, centre to centre
screw_d = 3.4;             // a hole an M3 screw slides through. The screw's thread bites in the horn, not in the wheel
seat_depth = 1.0;          // the horn sits this deep in the wheel, which centres it. 0 = no seat
seat_fit = 0.25;           // room each side between the horn and its seat
center_hole = 8.0;         // a screwdriver reaches the screw in the end of the servo's shaft through this

// ---- the wheel
wheel_d = 80;              // across the wheel. The standard-size servo mount is 51 mm wide, so 80 leaves 14 mm under it
wheel_w = 10;              // how wide the tread is
hub_t = 4.0;               // thickness of the middle, where the screws go. Screw length = this - seat_depth + 2 to 4 mm
hub_d = 28;                // across the solid middle
rim_t = 3.6;               // thickness of the rim
spokes = 6;
spoke_w = 8;
groove_w = 6.0;            // a groove round the tread for a wide rubber band (the tyre). 0 = a plain tread
groove_depth = 1.2;

$fn = 96;

// ------------------------------------------------------------------ helpers
module screw_holes(h) {
  for (i = [0 : horn_holes - 1]) rotate([0, 0, i * 360 / horn_holes])
    translate([horn_hole_span / 2, 0, -1]) cylinder(d = screw_d, h = h + 2, $fn = 32);
}
// what is cut from the middle: the screw holes, the screwdriver hole and the seat for the horn (on the top face)
module hub_cuts() {
  screw_holes(hub_t);
  translate([0, 0, -1]) cylinder(d = center_hole, h = hub_t + 2, $fn = 48);
  if (seat_depth > 0) translate([0, 0, hub_t - seat_depth]) cylinder(d = horn_d + 2 * seat_fit, h = seat_depth + 1);
}

// ------------------------------------------------------------------ the fit test
module fit_test() {
  difference() {
    cylinder(d = horn_d + 8, h = hub_t);
    hub_cuts();
  }
}

// ------------------------------------------------------------------ the wheel
// The rim's cross-section. The groove's sides slope at 45 degrees, so nothing hangs in the air while it prints.
module rim_profile() {
  ro = wheel_d / 2; ri = ro - rim_t; g = groove_w > 0 ? groove_depth : 0;
  z0 = (wheel_w - groove_w) / 2 - g; z1 = (wheel_w + groove_w) / 2 + g;
  polygon(g > 0
    ? [[ri, 0], [ro, 0], [ro, z0], [ro - g, z0 + g], [ro - g, z1 - g], [ro, z1], [ro, wheel_w], [ri, wheel_w]]
    : [[ri, 0], [ro, 0], [ro, wheel_w], [ri, wheel_w]]);
}
module wheel() {
  ri = wheel_d / 2 - rim_t;
  difference() {
    union() {
      rotate_extrude() rim_profile();
      cylinder(d = hub_d, h = hub_t);
      for (i = [0 : spokes - 1]) rotate([0, 0, (i + 0.5) * 360 / spokes])
        translate([hub_d / 2 - 2, -spoke_w / 2, 0]) cube([ri - hub_d / 2 + 2.5, spoke_w, hub_t]);
    }
    hub_cuts();
  }
}

// ------------------------------------------------------------------ a pretend horn, for the picture only (sizes by eye)
module horn_ghost() {
  color("silver") translate([0, 0, hub_t - seat_depth]) difference() {
    union() { cylinder(d = horn_d, h = 2); cylinder(d = 9, h = 7); }
    translate([0, 0, -1]) cylinder(d = 5.8, h = 9);
    for (i = [0 : horn_holes - 1]) rotate([0, 0, i * 360 / horn_holes]) translate([horn_hole_span / 2, 0, -1]) cylinder(d = 2.5, h = 4, $fn = 24);
  }
}

if (part == "wheel") wheel();
else if (part == "fit_test") fit_test();
else if (part == "all") { color("orange") wheel(); horn_ghost(); translate([wheel_d / 2 + 22, 0, 0]) color("orange") fit_test(); }
