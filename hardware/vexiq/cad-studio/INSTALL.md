# The printed mounts in VEX IQ CAD Studio

This folder adds three things to **VEX IQ CAD Studio**:

* **The printed mounts as real parts.** A new category, *micro:bit Robot*, has the ten mounts in orange. They are the
  same shapes as the STL files, and they snap to VEX IQ holes like any other part. The parts list calls them
  "3D printed".
* **Stand-in shapes** for what the mounts hold: micro:bit, motor driver board, yellow geared motor, wheel, servo,
  small DC motor, battery pack, breadboard and ultrasonic sensor.
* **A starter model, "micro:bit Robot Starter"**, first in the Examples menu. It also opens straight from a link:
  `YOUR_CAD_STUDIO_URL?example=microbit-robot`. Maker Lab's **🛠️ Design your robot's body** page uses that link.

![The starter robot in CAD Studio](../pictures/cad-studio.png)

Until the steps below are done, Maker Lab's button still opens CAD Studio, but without the starter robot.

## Add it to your CAD Studio project (about 5 minutes)

Do this in the Apps Script project that serves your CAD Studio link (in Drive it is called **VEX IQ CAD STUDIO**).
The files to paste are in [`paste/`](paste/).

1. Open the project at <https://script.google.com>.
2. Open **Code.gs**. Select everything in it and paste in `paste/Code.gs`.
3. Click **+** next to "Files", choose **Script**, name it `CadStudio`, and paste in `paste/CadStudio.gs`.
4. Click **+**, choose **HTML**, name it `CadStudioPage`, and paste in `paste/CadStudioPage.html`. Delete the few
   lines Apps Script puts in a new file first. It is a big file (900 KB): the paste takes a few seconds.
5. Click **+**, choose **HTML**, name it `CadParts10`, and paste in `paste/CadParts10.html` the same way.
6. Leave **Parts01** to **Parts09** exactly as they are. They hold the VEX parts, and the new code still reads them.
7. Press **Ctrl+S**.
8. Click **Deploy → Manage deployments**, then the **pencil**. Under *Version* choose **New version**, then click
   **Deploy**. Editing the deployment this way keeps the same link, so nothing in Maker Lab has to change.
9. Open your CAD Studio link with `?example=microbit-robot` on the end. The orange-and-black robot should appear.

**About the `Index` file.** The new code does not use it, so you can delete it. When this was written
(3 December 2026) the `Index` file in that project held the **RoboCode Academy** page, not CAD Studio. The live link
still showed CAD Studio only because it was serving an older saved version. That is one more reason to do every step
above before step 8: a new version made from the project as it was would have shown RoboCode Academy at the CAD
Studio link.

**If something goes wrong:** *Deploy → Manage deployments → pencil*, and pick the previous version number. The old
CAD Studio comes straight back.

## What has not been checked

* **None of this has run in the real Apps Script project.** It was tested in a browser against a local copy of CAD
  Studio: the parts load and snap, the example opens from the link, and a student is asked before a saved model is
  replaced. Two things only the real project can prove: that it reads `?example=` from the link, and that it finds
  the old `Parts01`-`Parts09` files.
* **The starter robot has not been built.** It is a sensible layout, not a tested one. Check it against real parts
  before telling a class to copy it hole for hole.
* **The stand-in shapes are rough.** The wheel is drawn at 65 mm across and the battery pack at 62 × 58 × 15 mm. The
  motor driver board is 70 × 58 mm (Keyestudio's figure) with its cut corner and the micro:bit lying flat out of its
  end. The size of the cut and how far the micro:bit sticks out were read off Keyestudio's drawing, not measured.

## For whoever keeps the CAD Studio source

CAD Studio's source is in the `cpp-platform` repository, folder `vex-cad-studio/`. This change is **not in that
repository yet**: the session that wrote it could read it but was not allowed to push to it. Until it lands there,
the next build from that repository will leave these parts out.

To land it, from the root of `cpp-platform`:

```bash
git apply path/to/Microbit-Lessons/hardware/vexiq/cad-studio/source/cad-studio-source.patch
```

```bash
cd vex-cad-studio && npm install
```

```bash
node tools/add-printed-parts.js path/to/Microbit-Lessons/hardware/vexiq
```

```bash
npm run build
```

The patch was made against commit `d8a211e` and holds the source changes only. The two commands after it put the
mount shapes into `parts/library.json` and rebuild `apps-script/`. Done this way, the built `CadStudioPage.html`,
`CadParts10.html` and `CadStudio.gs` come out byte for byte the same as the files in `paste/` (checked).

Run `node tools/add-printed-parts.js` again whenever a mount's STL file changes, then build and paste again.
