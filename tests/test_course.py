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
    assert "servos.P1" not in text and "servos.P2" in text and "MicrobitPin(DigitalPin.P8)" in text and "servo_write_pin" not in text
    # the steps changed twice (steps added, then the body moved to Final Assembly): saved answers follow their steps
    for lid, old, then in (("servo-robot", 10, 14), ("dc-robot", 13, 16), ("robot-eyes", 8, 9), ("invent-it", 12, 13)):
        moved = lessons.get(lid)["steps_moved"]
        assert len(moved) == 2 and len(moved[0]) == old and max(moved[0]) == then == len(moved[1])
        assert max(moved[1]) == len(lessons.get(lid)["build"])
    # the motor lessons build a simple starter robot; teams design their own body in Final Assembly
    for lid in ("servo-robot", "dc-robot", "robot-eyes"):
        steps = lessons.get(lid)["build"]
        assert not any((s.get("picture") or {}).get("type") == "mounts" for s in steps), lid
        assert 0 in lessons.get(lid)["steps_moved"][1], lid                    # 0 = a step that was taken out
    assert any(s["title"] == "Build your starter robot" for s in lessons.get("servo-robot")["build"])
    assert any(s["title"] == "Build your starter robot" for s in lessons.get("dc-robot")["build"])
    for lid in ("servo-robot", "dc-robot"):                                    # a VEX plate and pins, not a book and tape
        L = lessons.get(lid)
        step = next(s for s in L["build"] if s["title"] == "Build your starter robot")
        assert step["picture"]["type"] == "photo" and step["picture"]["show"] == ["chassis-pins", "chassis-servos"]
        assert step["picture"]["mounts"][-2:] == ["board-mount", "battery-mount"] and step["video"] == "starter-robot"   # it carries its board and batteries
        assert any("pin remover" in line for line in step["stuck"]) and len(step["test"]) == 3
        need = " ".join(str(x) for x in L["mission"]["you_need"])
        assert "4x12 plate, 2x1 pins and a pin remover {6}" in need and "board mount and battery mount {6}" in need and "tape" not in need and " book" not in need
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


def test_wiring_steps_use_alligator_clips_by_default():
    """The class wires with alligator clips. Every wiring step whose picture can be built with clips (off the motor
    driver board, micro:bit wires only on 0, 1, 2, 3V and GND) marks an alligator wire as the one to take, so the
    step shows all three alligator wires. The breakout board kit, when a step has it, takes a jumper wire."""
    assert rules.CLIP_WIRES == ["clip-pin", "clip-socket", "clip-clip"]
    assert [rules.WIRES[k]["name"] for k in rules.CLIP_WIRES] == ["Male-to-alligator wire", "Female-to-alligator wire", "Alligator-to-alligator wire"]
    seen = 0
    for lesson in L.all_lessons():
        for step in lesson.get("build") or []:
            bb = step.get("breadboard")
            if not bb or bb.get("board") == "driver":
                continue
            adds = list(bb.get("add") or []) + [p for st in bb.get("steps") or [] for p in st.get("add") or []]
            pins = {e[3:] for p in adds if p.get("type") == "wire" for e in (p.get("from"), p.get("to")) if str(e).startswith("mb.")}
            if not pins or not pins <= {"P0", "P1", "P2", "3V", "GND"}:
                continue
            where = f"{lesson['id']}: {step['title']}"
            take, also = L.wire_kinds(step)
            assert take and all(k in rules.CLIP_WIRES for k in take), f"{where}: 'wires.take' should be an alligator wire, not {take}"
            assert sorted(take + also) == sorted(rules.CLIP_WIRES), f"{where}: shows {take + also}, not all three alligator wires"
            other, _ = L.wire_kinds(step, "breakout")
            assert not any(k in rules.CLIP_WIRES for k in other), where
            if bb.get("board") is False:
                assert not other and "wiring_breakout" not in step, f"{where}: no breadboard, so no breakout board kit"
            else:
                assert other, f"{where}: say which jumper wire the breakout board kit takes (wires.breakout)"
            for line in step.get("wiring") or []:
                assert "breakout" not in line.lower(), f"{where}: the default wiring list is for alligator clips: {line!r}"
            seen += 1
    assert seen >= 9, seen
    # the checker knows the new keys, and catches an alligator wire given to the breakout kit
    assert L.check_wires("x", {"wiring": ["a"], "wires": {"take": "clip-pin", "breakout": "pin-pin"}}) == []
    assert any("jumper wires" in e for e in L.check_wires("x", {"wiring": ["a"], "wires": {"take": "clip-pin", "breakout": "clip-clip"}}))
    assert any("wiring_breakout" in e for e in L.check_wires("x", {"wiring_breakout": ["a"]}))


def test_questions_are_short_and_have_a_sentence_starter():
    """Students found the questions confusing: each one is now a single short question with a way to begin the answer."""
    import copy
    asked = 0
    for lesson in L.all_lessons():
        assert lesson["mission"]["talk"].count("?") == 1 and len(lesson["mission"]["talk"].split()) <= L.TALK_MAX_WORDS, lesson["_file"]
        for step in lesson.get("build") or []:
            if step.get("ask"):
                asked += 1
                assert step["ask"].count("?") == 1 and len(step["ask"].split()) <= L.ASK_MAX_WORDS, (lesson["_file"], step["ask"])
                assert step["starter"].endswith("...") and len(step["starter"].split()) <= L.STARTER_MAX_WORDS, (lesson["_file"], step["starter"])
        for q in lesson["quiz"]:
            assert len(str(q["question"]).split()) <= L.QUIZ_Q_MAX_WORDS, (lesson["_file"], q["question"])
            assert all(len(str(c).split()) <= L.QUIZ_CHOICE_MAX_WORDS for c in q["choices"]), (lesson["_file"], q["question"])
    assert asked > 150
    base = L.get("blink-an-led")
    n = next(i for i, s in enumerate(base["build"]) if s.get("ask"))

    def with_step(**change):
        bad = copy.deepcopy(base)
        for k, v in change.items():
            if v is None:
                bad["build"][n].pop(k, None)
            else:
                bad["build"][n][k] = v
        return L.validate(bad)

    assert any("starter" in e for e in with_step(starter=None))
    assert with_step(ask="What does the LED do? Why does it do that?")              # two questions in one
    assert with_step(ask="When you change the number in the brackets from one to zero and download it again, what happens to the LED?")
    assert with_step(starter="The LED turns off because the pin is no longer sending any electricity ...")


def test_word_cards_and_starter_videos():
    """course/vocab.py: every lesson has a handful of word cards, and each word is really used in that lesson.
    course/videos.py: starter videos are plain YouTube links for lessons that exist."""
    import re
    import pytest
    import yaml
    from course import videos, vocab
    ids = {lesson["id"]: lesson for lesson in L.all_lessons()}
    assert set(vocab.LESSON_WORDS) == set(ids)
    forms = {}
    for word, v in vocab.VOCAB.items():
        assert word == word.lower() and len(v["def"].split()) <= 20 and v["def"].endswith("."), word
        for f in [word] + list(v["also"]):
            assert forms.setdefault(f.lower(), word) == word, f
    for lid, words in vocab.LESSON_WORDS.items():
        assert 4 <= len(words) <= 8 and len(set(words)) == len(words), lid
        text = re.sub(r"[*`]", "", yaml.safe_dump(ids[lid], allow_unicode=True, width=100000)).lower()
        text = re.sub(r"\s+", " ", text)
        for w in words:
            assert any(re.search(r"(?<![a-z0-9_])" + re.escape(f.lower()) + r"(?![a-z0-9_])", text) for f in [w] + list(vocab.VOCAB[w]["also"])), (lid, w)
        assert not set(words) & {w for w, lids in vocab.NOT_IN.items() if lid in lids}, lid
    assert vocab.ONLY_OWN <= set(vocab.VOCAB) and set(vocab.NOT_IN) <= set(vocab.VOCAB)
    for lid, vids in videos.SUGGESTED.items():
        assert lid in ids and 1 <= len(vids) <= 3, lid
        for v in vids:
            assert re.fullmatch(r"https://www\.youtube\.com/(watch\?v=|shorts/)[\w-]{11}", v["url"]), v["url"]
            assert v["title"] and v["about"], v["url"]
    # the teacher's own videos are in Google Drive (the school blocks YouTube and Vimeo): plain /view links
    drive = lambda fid: "https://drive.google.com/file/d/" + fid + "/view"
    assert videos.ROBOT_INTRO["url"] == drive("1A5ApLP6W4-o_pG2XkSpgfz7LIDdlZgqJ") and videos.ROBOT_INTRO["title"]
    assert {n: v["url"] for n, v in videos.HOW_TO.items()} == {
        "driver-board": drive("1HuO3UGS6HNZ9Bp2jVL5uKZvW3JKtCTRa"), "dc-motor": drive("1JDyMZrNffXmWifKKLwLBEkK0w1y5jSbc"),
        "pulse-sensor": drive("1I_rsZwo90GtnRHC1yjCOBqhmuGFDpYVM"), "distance-circuit": drive("1XCll6Gr3bFgPJ6mU5pwy6VJw2iXSVvbv"),
        "starter-robot": drive("1aYaYkEtRrdjblf7bukowIUL7Q3_O0Cqe")}
    # the teacher's own how-to videos are on the wiring steps they show
    for v in videos.HOW_TO.values():
        assert v["title"] and v["about"]
    # the build makes the player address: Drive's preview page, Vimeo's player, YouTube without cookies; else it stops
    import importlib.util
    spec = importlib.util.spec_from_file_location("ml_build", "tools/build.py"); B = importlib.util.module_from_spec(spec); spec.loader.exec_module(B)
    assert B.video_embed(drive("1A5ApLP6W4-o_pG2XkSpgfz7LIDdlZgqJ")) == "https://drive.google.com/file/d/1A5ApLP6W4-o_pG2XkSpgfz7LIDdlZgqJ/preview"
    assert B.video_embed("https://vimeo.com/1256563842") == "https://player.vimeo.com/video/1256563842?dnt=1"
    assert B.video_embed("https://www.youtube.com/watch?v=abcdefghijk") == "https://www.youtube-nocookie.com/embed/abcdefghijk"
    assert B.video_embed("https://drive.google.com/drive/folders/abcdefghijklmnopqrstuvwxyz") is None and B.video_embed("http://example.com/a.mp4") is None
    how = B.how_to(["driver-board", "dc-motor"])
    assert [v["src"] for v in how] == ["https://drive.google.com/file/d/1HuO3UGS6HNZ9Bp2jVL5uKZvW3JKtCTRa/preview", "https://drive.google.com/file/d/1JDyMZrNffXmWifKKLwLBEkK0w1y5jSbc/preview"]
    assert [v["open"] for v in how] == [drive("1HuO3UGS6HNZ9Bp2jVL5uKZvW3JKtCTRa"), drive("1JDyMZrNffXmWifKKLwLBEkK0w1y5jSbc")]
    with_video = [(lesson["id"], s["title"], s["video"]) for lesson in L.all_lessons() for s in lesson.get("build") or [] if s.get("video")]
    assert sorted(with_video, key=lambda x: x[:2]) == [
        ("dc-robot", "Build your starter robot", "starter-robot"),
        ("dc-robot", "Connect the motors and the battery", ["driver-board", "dc-motor"]),
        ("distance-detector", "Plug the sensor into the breadboard", "distance-circuit"),
        ("distance-detector", "Wire it to the micro:bit", "distance-circuit"),
        ("heartbeat-monitor", "Wire it to the micro:bit", "pulse-sensor"),
        ("robot-eyes", "Wire the sensor", "driver-board"),
        ("servo-robot", "Build your starter robot", "starter-robot"),
        ("servo-robot", "Plug in the servos", "driver-board")]
    assert [v["src"] for v in B.how_to("starter-robot")] == ["https://drive.google.com/file/d/1aYaYkEtRrdjblf7bukowIUL7Q3_O0Cqe/preview"]
    with pytest.MonkeyPatch.context() as mp:
        mp.setitem(videos.HOW_TO, "starter-robot", dict(videos.HOW_TO["starter-robot"], url=""))
        assert B.how_to("starter-robot") == [], "a video with no link yet is left out, not shown broken"
    used = {n for _, _, v in with_video for n in (v if isinstance(v, list) else [v])}
    assert used == set(videos.HOW_TO), "a how-to video nobody sees"
    bad = dict(L.get("dc-robot"), build=[dict(s, video="no-such-video") if s.get("video") else s for s in L.get("dc-robot")["build"]])
    assert any("how-to video" in e for e in L.validate(bad))


def test_battery_safety_box_where_the_battery_is_connected():
    """The teacher's rules: no batteries in the pack until everything is connected, red and black never touch, and the
    batteries come out at the end. The two steps that connect the battery pack open with all three in the big red
    `danger` box, and the last step of every robot lesson says to take the batteries out before packing up."""
    with_danger = {(lesson["id"], s["title"]): s["danger"] for lesson in L.all_lessons() for s in lesson.get("build") or [] if s.get("danger")}
    connect = {("servo-robot", "Plug in the servos"), ("dc-robot", "Connect the motors and the battery")}
    robot_lessons = ["servo-robot", "dc-robot", "robot-eyes", "invent-it"]
    last = {(lid, L.get(lid)["build"][-1]["title"]) for lid in robot_lessons}
    assert set(with_danger) == connect | last
    for key in connect:
        text = " ".join(with_danger[key])
        assert "No batteries in the pack" in text and "Never let the red and black wires touch" in text and "Take the batteries out at the end" in text
        step = next(s for s in L.get(key[0])["build"] if s["title"] == key[1])
        first, final = step["wiring"][0], step["wiring"][-1]
        assert "Take the batteries out" in (first if isinstance(first, str) else first["text"])
        assert "Keep the batteries out" in (final if isinstance(final, str) else final["text"])     # they go in once the robot is built
    for key in last:
        assert "Take the batteries out of the pack" in with_danger[key][0], key
    for lid in robot_lessons[:3]:                           # the pack-up checkbox says batteries out, not just switched off
        assert any("batteries out" in t for t in L.get(lid)["build"][-1]["test"]), lid
    bad = dict(L.get("dc-robot"), build=[dict(s, danger=["x " * 30]) if s.get("danger") else s for s in L.get("dc-robot")["build"]])
    assert any("danger" in e for e in L.validate(bad))
