"""The lessons in course/lessons/ and the rules in course/rules.py."""
from course import lessons as L
from course import rules


def test_every_lesson_is_valid():
    lessons = L.all_lessons()
    assert lessons
    for lesson in lessons:
        assert L.validate(lesson) == [], lesson["_file"]


def test_course_plan_is_consistent():
    all_ids = []
    for cid, (rows, requires) in rules.PLANS.items():
        assert cid in rules.COURSES
        ids = [c[0] for c in rows]
        all_ids += ids
        assert [c[1] for c in rows] == list(range(1, len(ids) + 1)), cid
        for lid, reqs in requires.items():
            assert lid in ids and all(r in ids for r in reqs), lid
    assert len(all_ids) == len(set(all_ids)), "a lesson id is in two courses"
    badge_ids = {b[0] for b in rules.BADGES}
    for b in rules.BADGES:
        if b[4][0] == "lesson":
            assert b[4][1] in all_ids, b[0]
    for opts in rules.AVATAR_OPTIONS.values():
        for _, _, unlock in opts:
            assert unlock is None or unlock[0] in ("level", "cost") or unlock[0] in {g["id"] for g in rules.GAMES} or unlock[1] in badge_ids, unlock


def test_every_course_has_its_lessons():
    by_course = {}
    for lesson in L.all_lessons():
        by_course.setdefault(lesson["course"], []).append(lesson["id"])
    for cid, (rows, _) in rules.PLANS.items():
        assert by_course.get(cid) == [c[0] for c in rows], cid


def test_blocks_checker():
    assert L.check_blocks("on start:\n  show icon [heart]\nforever:\n  if (button [A] is pressed) then:\n    show number (score)\n  else:\n    clear screen") == []
    assert L.check_blocks("show icon [heart]\n  pause (ms) [100]")                   # indented under a line without ':'
    assert L.check_blocks("on start:\n   show icon [heart")                          # 3 spaces, unbalanced [


def test_validator_catches_mistakes():
    good = L.get("dodge-the-drop")
    bad = {**good, "build": [{**good["build"][1], "test": [], "new": "40-50"}] * 3, "quiz": good["quiz"][:2]}
    errs = " ".join(L.validate(bad))
    assert "Test it" in errs or "test" in errs
    assert "'new' must be line numbers" in errs
    assert "3-6 questions" in errs


def test_every_wiring_step_has_a_checked_picture():
    """Any build step with wiring shows a breadboard picture, and the picture is a real, checked circuit."""
    from course import lessons
    for lesson in lessons.all_lessons():
        for i, step in enumerate(lesson.get("build") or [], 1):
            if step.get("wiring"):
                assert step.get("breadboard"), f"{lesson['_file']} step {i} has wiring but no breadboard picture"
                assert lessons.check_breadboard(step["breadboard"]) == []
                if any(p.get("type") == "wire" for p in step["breadboard"]["add"]):
                    assert step["breadboard"].get("check"), f"{lesson['_file']} step {i}: add a 'check' list"
    bad = {"add": [{"type": "led", "id": "x", "color": "red", "anode": "a5", "cathode": "b5"}], "check": [["mb.P0", "x.anode"]]}
    assert len(lessons.check_breadboard(bad)) == 2          # shorted LED, and not connected to P0

    # the breakout board's pins use holes f-j of rows 1-22
    clash = {"add": [{"type": "wire", "color": "red", "from": "mb.P0", "to": "f5"}], "check": []}
    assert any("breakout" in e for e in lessons.check_breadboard(clash))


def test_motor_driver_board_pictures_are_checked():
    """`board: driver`: wires end on the board's screw terminals and 3-pin headers, and unsafe wiring stops the build."""
    from course import lessons
    servo = {"board": "driver", "add": [
        {"type": "servo", "id": "left"}, {"type": "battery", "id": "batt"},
        {"type": "wire", "color": "orange", "from": "left.sig", "to": "kb.S2"},
        {"type": "wire", "color": "red", "from": "left.vcc", "to": "kb.V2"},
        {"type": "wire", "color": "brown", "from": "left.gnd", "to": "kb.G2"},
        {"type": "wire", "color": "red", "from": "batt.plus", "to": "kb.VM"},
        {"type": "wire", "color": "black", "from": "batt.minus", "to": "kb.G"}],
        "check": [["left.sig", "mb.P2"], ["left.vcc", "kb.5V"], ["left.gnd", "batt.minus", "mb.GND"], ["batt.plus", "kb.VM"]]}
    assert lessons.check_breadboard(servo) == []
    wrong = dict(servo, check=[["left.sig", "mb.P8"]])
    assert any("expected" in e for e in lessons.check_breadboard(wrong))

    def with_wire(frm, to):
        return lessons.check_breadboard({"board": "driver", "add": [
            {"type": "module", "id": "m", "label": "Sensor", "terminals": ["S", "V"]},
            {"type": "wire", "color": "red", "from": frm, "to": to}]})
    assert with_wire("m.S", "kb.S14") == []
    assert any("not a place on the motor driver board" in e for e in with_wire("m.S", "kb.S1"))     # pins 0 and 1 have no header
    assert any("not a place on the motor driver board" in e for e in with_wire("m.S", "mb.P2"))     # no wires to the micro:bit itself
    assert any("not a place on the motor driver board" in e for e in with_wire("m.S", "a5"))        # and no breadboard
    five = lessons.check_breadboard({"board": "driver", "add": [
        {"type": "module", "id": "m", "label": "Sensor", "terminals": ["S", "V"]},
        {"type": "wire", "color": "red", "from": "m.V", "to": "kb.V8"}, {"type": "wire", "color": "blue", "from": "m.V", "to": "kb.S14"}]})
    assert any("3 V at most" in e for e in five)                                                    # 5 V into a micro:bit pin
    twice = lessons.check_breadboard({"board": "driver", "add": [
        {"type": "module", "id": "m", "label": "Sensor", "terminals": ["S", "V"]},
        {"type": "wire", "color": "red", "from": "m.V", "to": "kb.S14"}, {"type": "wire", "color": "blue", "from": "m.S", "to": "kb.S14"}]})
    assert any("already has" in e for e in twice)
    assert any("board:" in e for e in lessons.check_breadboard({"board": "drivr", "add": servo["add"]}))


def test_robot_lessons_use_the_driver_board():
    """Servo Motors, DC Motors and Robot with Eyes wire to the motor driver board, with no breadboard picture."""
    from course import lessons
    for lid in ("servo-robot", "dc-robot", "robot-eyes"):
        boards = [s["breadboard"].get("board") for s in lessons.get(lid)["build"] if s.get("breadboard")]
        assert boards == ["driver"], (lid, boards)
    text = str(lessons.get("servo-robot")["build"])
    assert "AnalogPin.P1," not in text and "AnalogPin.P2" in text and "AnalogPin.P8" in text
    # the steps changed twice (steps added, then the body moved to Final Assembly): saved answers follow their steps
    for lid, old, then in (("servo-robot", 10, 14), ("dc-robot", 13, 16), ("robot-eyes", 8, 9), ("invent-it", 12, 13)):
        moved = lessons.get(lid)["steps_moved"]
        assert len(moved) == 2 and len(moved[0]) == old and max(moved[0]) == then == len(moved[1])
        assert max(moved[1]) == len(lessons.get(lid)["build"])
    # the motor lessons teach the part on a small test chassis; only Final Assembly builds the body
    for lid in ("servo-robot", "dc-robot", "robot-eyes"):
        steps = lessons.get(lid)["build"]
        assert not any((s.get("picture") or {}).get("type") == "mounts" for s in steps), lid
        assert 0 in lessons.get(lid)["steps_moved"][1], lid                    # 0 = a step that was taken out
    assert any(s["title"] == "Build a test chassis" for s in lessons.get("servo-robot")["build"])
    assert any(s["title"] == "Build a test chassis" for s in lessons.get("dc-robot")["build"])
    for lid in ("servo-robot", "dc-robot"):                                    # a VEX plate and pins, not a book and tape
        L = lessons.get(lid)
        step = next(s for s in L["build"] if s["title"] == "Build a test chassis")
        assert step["picture"]["type"] == "photo" and step["picture"]["show"] == ["chassis-pins", "chassis-servos"]
        assert any("pin remover" in line for line in step["stuck"]) and len(step["test"]) == 3
        need = " ".join(str(x) for x in L["mission"]["you_need"])
        assert "4x12 plate, four 2x1 pins and a pin remover {6}" in need and "tape" not in need and " book" not in need
    body = [s["title"] for s in lessons.get("invent-it")["build"] if "Build the body" in s.get("part", "")]
    assert body[0] == "Make your design choices" and "Pin on the motor mounts" in body and body[-1] == "First drive: tune it on the floor"
    bad = dict(lessons.get("servo-robot"), steps_moved=[[1, 1, 2]])
    assert any("steps_moved" in e for e in lessons.validate(bad))


def test_led_calls_use_the_led_drawer():
    """basic.plot_bar_graph isn't MakeCode Python (it's led.plot_bar_graph): the lesson checker catches it."""
    assert L.check_calls("s", "basic.plot_bar_graph(input.light_level(), 255)")
    assert L.check_calls("s", "basic.unplot(2, 2)")
    assert not L.check_calls("s", "led.plot_bar_graph(input.light_level(), 255)\nled.plot(2, 2)\nbasic.show_number(3)")


def test_step_instructions_explain_themselves():
    """docs/LESSONS.md "Writing step instructions": whole sentences, 2-3 paragraphs, the action last, ≤75 words, ≤26 per sentence."""
    good = ("A **sprite** is a game character: one LED that the game can move and check. Our game needs two of them.\n\n"
            "Type these two lines, then run it and watch where the drop starts.")
    assert L.check_say("s", good) == []
    assert L.check_say("s", "x is horizontal. y counts down.")                       # one fragment paragraph, no action
    assert L.check_say("s", "")                                                       # nothing to read
    assert any("list" in e for e in L.check_say("s", "The idea.\n\n- Type it\n- Run it"))
    long = " ".join(["word"] * 30) + ".\n\nRun it."
    assert any("sentence is 30 words" in e for e in L.check_say("s", long))
    assert any("76 words" in e for e in L.check_say("s", ("Word " * 37 + "end.\n\n") + ("Word " * 37 + "end.")))
    assert L.check_say("s", "Press `basic.pause` once. It waits.\n\nRun it.") == []   # a dot inside code isn't a sentence end


def test_robot_plan_covers_the_course():
    """rules.ROBOT: every 7th grade lesson is a basic, belongs to exactly one ability, or is the final assembly."""
    R = rules.ROBOT
    ids = [c[0] for c in rules.PLANS[R["course"]][0]]
    used = [l for a in R["abilities"] for l in a["lessons"]]
    assert sorted(R["basics"] + used + [R["final"]["lesson"]]) == sorted(ids)
    abilities = {a["id"] for a in R["abilities"]}
    assert set(R["final"]["needs"]) <= abilities and all(set(a["needs"]) <= abilities for a in R["abilities"])
    free = [a for a in R["abilities"] if not a["needs"] and a["id"] not in R["final"]["needs"]]
    assert len(free) >= R["final"]["more"], "not enough abilities to choose from"
    for i, b in enumerate(R["basics"][1:], 1):             # the basics are a chain
        assert rules.REQUIRES[b] == [R["basics"][i - 1]]


def test_parts_stations_on_the_you_need_list():
    assert L.need_item("2 male-to-male jumper wires (a pin on both ends) {2}") == ("2 male-to-male jumper wires (a pin on both ends)", ["2"])
    assert L.need_item("The parts for your robot {2, 4} ") == ("The parts for your robot", ["2", "4"])
    assert L.need_item("A partner") == ("A partner", [])
    g7 = [s["id"] for s in rules.STATIONS["g7"]]
    assert g7 == ["1", "2", "3", "4", "5", "6", "7", "G"]
    for lesson in L.all_lessons():
        tags = [L.need_item(x)[1] for x in lesson["mission"]["you_need"]]
        if lesson["course"] == "g7":
            assert any(tags), lesson["_file"]                      # every 7th grade lesson sends students to a station
            assert all(set(t) <= set(g7) for t in tags), lesson["_file"]
        else:
            assert not any(tags), lesson["_file"]
    bad = dict(L.get("blink-an-led"), mission=dict(L.get("blink-an-led")["mission"], you_need=["A micro:bit {9}"]))
    assert any("station" in e for e in L.validate(bad))
    none = dict(L.get("blink-an-led"), mission=dict(L.get("blink-an-led")["mission"], you_need=["A micro:bit"]))
    assert any("parts station" in e for e in L.validate(none))
