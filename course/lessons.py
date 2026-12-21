"""Load and check the lessons: course/lessons/*.yaml (7th grade) and course/lessons/g6/*.yaml (6th grade).

A lesson has four stages, like the App Inventor curriculum:
  mission  what you'll make, what you need, a partner question
  build    one step per screen, like the slideshows: say / do / code (new lines highlighted) / what it does /
           Test it checkboxes / one question
  quiz     3-6 multiple-choice questions (graded on the server)
  ship     extensions to pick from, reflection questions, and the MakeCode share link
"""
from __future__ import annotations

import re
from functools import lru_cache
from pathlib import Path

import yaml

from . import rules

HERE = Path(__file__).resolve().parent
LEVELS = ("Easier", "Medium", "Challenge")
STEP_KEYS = {"what_open", "part", "title", "say", "code", "blocks", "new", "what", "tip", "stuck", "test", "ask", "fields", "picture", "wiring", "breadboard", "fields_prompt", "code_is", "wires", "wiring_breakout", "starter", "video", "danger"}
# What a step's code box is for. The lesson page says it above the code, and it decides what the Copy buttons copy.
#   new      a whole new program: type every line
#   add      add or change only the highlighted ('new') lines; the other lines are already in the student's code
#   replace  a whole program that replaces theirs; the highlighted lines are the new idea
#   check    a checkpoint: compare it with their own program
CODE_MODES = ("new", "add", "replace", "check")


def code_mode(item: dict) -> str:
    """The step's 'code_is', or the usual meaning: 'add' when lines are marked new, a 'new' program when none are."""
    if not (item.get("code") or item.get("blocks")):
        return ""
    return item.get("code_is") or ("add" if item.get("new") is not None else "new")
# MakeCode Blocks, written as text (6th grade). One block per line, 2 spaces of indent per level; a line ending in ":"
# holds the indented lines under it (on start:, forever:, repeat 4 times:, if ... then:, else:).
# [x] is a value you type or pick, (x) is a block snapped into a slot. {cat} at the start sets the color when
# the first word doesn't make it clear (client/lesson.js guesses the rest).
BLOCK_CATS = {"basic", "input", "music", "led", "radio", "loops", "logic", "variables", "math", "game", "functions", "ml", "text"}


# MakeCode Python puts every LED-drawing call in `led`, not `basic` (basic only has show_..., clear_screen, pause).
WRONG_CALLS = {r"\bbasic\.(plot|unplot|point|toggle|plot_bar_graph|plot_brightness|set_brightness|brightness|enable|stop_animation)\b": "led.",
               r"\bdisplay\.(scroll|show|clear|set_pixel)\b": "basic.show_string / basic.show_number / led.plot (that is MicroPython)",
               r"^\s*from microbit import": "nothing: MakeCode Python needs no import (that is MicroPython)"}


def check_calls(where: str, code: str) -> list[str]:
    """Calls that are wrong in MakeCode Python, like basic.plot_bar_graph (it's led.plot_bar_graph)."""
    errs = []
    for pat, fix in WRONG_CALLS.items():
        for m in re.finditer(pat, code or "", flags=re.M):
            name = m.group(0).strip()
            errs.append(f"{where}: `{name}` isn't MakeCode Python; use " + (f"`led.{m.group(1)}`" if fix == "led." else fix))
    return errs


# How a step's instruction (`say`) is written: docs/LESSONS.md, "Writing step instructions". Students typed code they
# couldn't explain when steps were one-line fragments, so every step explains itself in whole sentences:
# the idea first (what it is and why we need it), and the one thing to do now in the last paragraph.
# December 2026: the steps were still too much reading for 7th graders, so the limits came down from 75 and 26.
SAY_MAX_WORDS, SENTENCE_MAX_WORDS = 55, 18
GOAL_MAX_WORDS, ASK_MAX_WORDS, TIP_MAX_WORDS, WHAT_MAX_WORDS, LINE_MAX_WORDS = 50, 18, 40, 55, 22   # LINE: one test, stuck or wiring line
STARTER_MAX_WORDS = 8       # a sentence starter under a step's question: the first words of an answer, ending with ...
# Questions are short and ask ONE thing (students got lost in two-part questions and long quiz items).
TALK_MAX_WORDS, QUIZ_Q_MAX_WORDS, QUIZ_CHOICE_MAX_WORDS, QUIZ_WHY_MAX_WORDS, REFLECT_MAX_WORDS = 22, 20, 10, 25, 18


def paragraphs(text) -> list[str]:
    return [p.strip() for p in re.split(r"\n\s*\n", str(text or "").strip()) if p.strip()]


def sentences(par: str) -> list[str]:
    hidden = re.sub(r"`[^`]*`", lambda m: m.group(0).replace(".", "\x00").replace("!", "\x01").replace("?", "\x02"), par)
    out = [s.strip() for s in re.split(r"(?<=[.!?])[\"”)*]*\s+", hidden) if s.strip()]
    return [s.replace("\x00", ".").replace("\x01", "!").replace("\x02", "?") for s in out]


def check_say(where: str, say) -> list[str]:
    if not str(say or "").strip():
        return [f"{where}: write the step's instruction in 'say': what the idea is and why we need it, then the one thing to do now"]
    errs, pars = [], paragraphs(say)
    if not 2 <= len(pars) <= 3:
        errs.append(f"{where}: 'say' has {len(pars)} paragraph(s); use 2-3 short paragraphs (the idea first, then the one thing to do now), with a blank line between them")
    n = words(say)
    if n > SAY_MAX_WORDS:
        errs.append(f"{where}: 'say' is {n} words; keep it to {SAY_MAX_WORDS} (one idea per step: split it)")
    for p in pars:
        if re.match(r"^\s*([-*+]|\d+[.)])\s", p, flags=re.M):
            errs.append(f"{where}: 'say' has a list; write whole sentences in short paragraphs instead")
        if not re.search(r"[.!?:][\"”)*_]*$", p):
            errs.append(f"{where}: this paragraph doesn't end like a sentence: {p[-50:]!r}")
        for s in sentences(p):
            if words(s) > SENTENCE_MAX_WORDS:
                errs.append(f"{where}: a sentence is {words(s)} words (max {SENTENCE_MAX_WORDS}): {s[:60]!r}…")
    return errs


def check_rubric(rows) -> list[str]:
    """An optional `rubric:` replaces the three default review rows: a list of {id, label, levels: [4 descriptions, 1-4]}."""
    if rows is None:
        return []
    if not isinstance(rows, list) or not 1 <= len(rows) <= 6:
        return ["rubric: give 1-6 rows, each {id, label, levels: [four descriptions]}"]
    errs, ids = [], set()
    for i, r in enumerate(rows, 1):
        if not isinstance(r, dict) or not r.get("id") or not r.get("label"):
            errs.append(f"rubric row {i}: needs an 'id' and a 'label'")
            continue
        if r["id"] in ids:
            errs.append(f"rubric row {i}: id {r['id']!r} is used twice")
        ids.add(r["id"])
        if len(r.get("levels") or []) != 4:
            errs.append(f"rubric row {i} ({r['label']}): give exactly 4 'levels', from 1 (not yet) to 4 (beyond)")
    return errs


def words(text) -> int:
    return len(re.findall(r"[A-Za-z0-9][\w'’.-]*", re.sub(r"`[^`]*`", " x ", str(text or ""))))


def line_set(spec, n_lines: int) -> list[int] | None:
    """'3-9', '10' or '1-2, 5' -> 1-based line numbers. None if it doesn't parse or is out of range."""
    out = []
    for part in str(spec).split(","):
        m = re.fullmatch(r"\s*(\d+)\s*(?:-\s*(\d+))?\s*", part)
        if not m:
            return None
        a, b = int(m.group(1)), int(m.group(2) or m.group(1))
        if not 1 <= a <= b <= n_lines:
            return None
        out += range(a, b + 1)
    return sorted(set(out))


def standards_table() -> dict:
    data = yaml.safe_load((HERE / "standards.yaml").read_text(encoding="utf-8"))
    return {s["code"]: {**s, "topic": t["topic"], "strand": t["strand"]} for t in data["topics"] for s in t["standards"]}


def check_blocks(text: str) -> list[str]:
    """Problems with a blocks listing (see BLOCK_CATS above)."""
    errs, prev_indent, prev_opens = [], -1, True
    for n, line in enumerate(str(text).rstrip("\n").split("\n"), 1):
        if not line.strip():
            errs.append(f"line {n} is empty")
            continue
        spaces = len(line) - len(line.lstrip(" "))
        if spaces % 2:
            errs.append(f"line {n}: indent with 2 spaces per level")
        level = spaces // 2
        if level > prev_indent + (1 if prev_opens else 0) or (n == 1 and level):
            errs.append(f"line {n}: indented more than the line above allows (does that line end with ':'?)")
        m = re.match(r"\{(\w+)\}", line.strip())
        if m and m.group(1) not in BLOCK_CATS:
            errs.append(f"line {n}: unknown block color {{{m.group(1)}}}")
        if line.count("[") != line.count("]") or line.count("(") != line.count(")"):
            errs.append(f"line {n}: unbalanced [ ] or ( )")
        prev_indent, prev_opens = level, line.rstrip().endswith(":")
    return errs


def _check_code_block(item: dict, where: str) -> list[str]:
    errs = []
    if item.get("code") and item.get("blocks"):
        errs.append(f"{where}: use 'code' (Python) or 'blocks', not both")
    if item.get("blocks"):
        errs += [f"{where}: blocks {e}" for e in check_blocks(item["blocks"])]
    body = item.get("code") or item.get("blocks")
    if item.get("new") is not None:
        if not body:
            errs.append(f"{where}: 'new' needs 'code' or 'blocks'")
        elif line_set(item["new"], len(body.rstrip("\n").split("\n"))) is None:
            errs.append(f"{where}: 'new' must be line numbers like \"3-9\" inside the code")
    if item.get("code_is") is not None:
        if item["code_is"] not in CODE_MODES:
            errs.append(f"{where}: 'code_is' is one of {', '.join(CODE_MODES)}")
        elif not body:
            errs.append(f"{where}: 'code_is' needs 'code' or 'blocks'")
        elif item["code_is"] == "add" and item.get("new") is None:
            errs.append(f"{where}: 'code_is: add' needs 'new' (the lines to add)")
    return errs


def plan_by_id() -> dict:
    """lesson id -> (course id, plan row) for every course in rules.PLANS."""
    return {c[0]: (cid, c) for cid, (rows, _) in rules.PLANS.items() for c in rows}


def wire_kinds(step: dict, kit: str = "take") -> tuple[list[str], list[str]]:
    """A step's `wires: {take: id or [ids], also: [ids], breakout: id or [ids]}` as (the kinds to use, other kinds
    shown so they aren't mixed up). `take` is for the class's default kit. A step that takes an alligator kind always
    shows all three alligator kinds. kit="breakout" gives the wires for the breakout board kit (jumper wires)."""
    w = step.get("wires") or {}
    take = w.get(kit) or []
    take = [take] if isinstance(take, str) else list(take)
    if kit == "breakout":
        return take, [k for k in ("pin-pin", "pin-socket", "socket-socket") if k not in take] if take else []
    if any(k in rules.CLIP_WIRES for k in take):
        return take, [k for k in rules.CLIP_WIRES if k not in take]
    return take, list(w.get("also") or [])


def check_wires(where: str, step: dict) -> list[str]:
    errs = []
    if "wiring_breakout" in step and not (step.get("wiring") and step.get("breadboard")):
        errs.append(f"{where}: 'wiring_breakout' (the wiring list for the breakout board kit) goes with 'wiring' and a 'breadboard' picture")
    if "wires" not in step:
        return errs
    w = step["wires"]
    if not isinstance(w, dict) or set(w) - {"take", "also", "breakout"} or not w.get("take"):
        return errs + [f"{where}: 'wires' is {{take: kind, also: [kinds], breakout: kind}}, with kinds from rules.WIRES ({', '.join(rules.WIRES)})"]
    kinds = wire_kinds(step)[0] + list(w.get("also") or []) + wire_kinds(step, "breakout")[0]
    errs += [f"{where}: 'wires' has an unknown kind {k!r}; use one of {', '.join(rules.WIRES)}" for k in kinds if k not in rules.WIRES]
    if any(k in rules.CLIP_WIRES for k in wire_kinds(step, "breakout")[0]):
        errs.append(f"{where}: 'wires.breakout' is for the breakout board kit, which uses jumper wires, not alligator clips")
    if not step.get("wiring"):
        errs.append(f"{where}: 'wires' goes with 'wiring' (it is shown above the wiring list)")
    return errs


NEED_STATION = re.compile(r"\s*\{([^{}]*)\}\s*$")


def need_item(text) -> tuple[str, list[str]]:
    """One line of `you_need`: the text without its station tag, and the station ids from the tag ("... {2, 4}")."""
    text = str(text)
    m = NEED_STATION.search(text)
    if not m:
        return text, []
    return text[:m.start()], [x.strip() for x in m.group(1).split(",") if x.strip()]


def check_need(lesson: dict) -> list[str]:
    """Station tags name real stations of the lesson's course, and a course with stations tags at least one part."""
    known = [s["id"] for s in rules.STATIONS.get(lesson.get("course"), [])]
    errs, tagged = [], 0
    for line in (lesson.get("mission") or {}).get("you_need") or []:
        text, ids = need_item(line)
        tagged += bool(ids)
        bad = [i for i in ids if i not in known]
        if bad:
            errs.append(f"mission: you_need line {text!r} names station {bad} (this course's stations: {known or 'none'})")
        if not text.strip():
            errs.append("mission: a you_need line is only a station tag")
    if known and not tagged:
        errs.append("mission: no you_need line says which parts station it comes from (end a line with {1}, {2}...)")
    return errs


def validate(lesson: dict) -> list[str]:
    errs = []
    plan = plan_by_id()
    if lesson.get("id") not in plan:
        return [f"id {lesson.get('id')!r} isn't in a course plan in rules.py (COURSE or COURSE_6)"]
    if lesson.get("course") != plan[lesson["id"]][0]:
        errs.append(f"the file is in the wrong folder for course {plan[lesson['id']][0]}")
    m = lesson.get("mission") or {}
    for key in ("big_question", "goal", "you_need", "talk"):
        if not m.get(key):
            errs.append(f"mission: add '{key}'")
    errs += check_need(lesson)
    if words(m.get("big_question")) > 15:
        errs.append("mission: keep the big_question (the class display's question of the day) to 15 words")
    if words(m.get("goal")) > GOAL_MAX_WORDS:
        errs.append(f"mission: the goal is {words(m.get('goal'))} words; keep it to {GOAL_MAX_WORDS}")
    steps = lesson.get("build") or []
    if not 3 <= len(steps) <= 18:
        errs.append("build: use 3-18 steps")
    moves = lesson.get("steps_moved") or []      # earlier layouts of the build: where each of their steps is now (docs/LESSONS.md)
    kept = lambda m: [t for t in m if t]           # 0 = that step was taken out
    if not isinstance(moves, list) or any(not isinstance(m, list) or not m or any(not isinstance(t, int) or t < 0 for t in m) or not kept(m) or len(set(kept(m))) != len(kept(m)) for m in moves):
        errs.append("steps_moved: a list of lists of step numbers (1 = the first step, 0 = taken out), none repeated")
    elif moves and max(moves[-1]) > len(steps):
        errs.append(f"steps_moved: the last list names step {max(moves[-1])}, but the build has {len(steps)} steps")
    elif any(max(a) > len(b) for a, b in zip(moves, moves[1:])):
        errs.append("steps_moved: a list names a step the next layout did not have")
    for i, s in enumerate(steps, 1):
        where = f"build step {i} ({s.get('title', '?')})"
        extra = set(s) - STEP_KEYS
        if extra:
            errs.append(f"{where}: unknown keys {sorted(extra)}")
        if not s.get("title"):
            errs.append(f"{where}: add a 'title'")
        errs += check_say(where, s.get("say"))
        tests = s.get("test") or []
        if not 1 <= len(tests) <= 4:
            errs.append(f"{where}: give 1-4 'test' checkboxes, so students know it worked")
        if s.get("ask") and words(s["ask"]) > ASK_MAX_WORDS:
            errs.append(f"{where}: 'ask' is {words(s['ask'])} words; keep it to {ASK_MAX_WORDS}")
        if s.get("ask") and str(s["ask"]).count("?") != 1:
            errs.append(f"{where}: 'ask' asks one thing: exactly one question mark, not {str(s['ask']).count('?')}")
        if s.get("ask") and not str(s.get("starter") or "").rstrip().endswith("..."):
            errs.append(f"{where}: add 'starter', the first words of an answer to 'ask', ending with ... (\"The LED ...\")")
        if "danger" in s:                                   # ⚠️ the big red safety box at the top of a step
            d = s["danger"]
            if not isinstance(d, list) or not 1 <= len(d) <= 3 or any(not isinstance(x, str) or not 3 <= words(x) <= LINE_MAX_WORDS for x in d):
                errs.append(f"{where}: 'danger' is 1-3 short safety rules ({LINE_MAX_WORDS} words at most each), shown in a big red box")
        if "video" in s:
            from course import videos
            names = s["video"] if isinstance(s["video"], list) else [s["video"]]
            if not names or len(set(map(str, names))) != len(names) or any(n not in videos.HOW_TO for n in names):
                errs.append(f"{where}: 'video' names a how-to video in course/videos.py HOW_TO ({', '.join(videos.HOW_TO)}), or a list of them, not {s['video']!r}")
        if "starter" in s and (not s.get("ask") or not isinstance(s["starter"], str) or words(s["starter"]) > STARTER_MAX_WORDS):
            errs.append(f"{where}: 'starter' is the first few words of an answer to 'ask' ({STARTER_MAX_WORDS} words at most, in quotes)")
        for key, most in (("tip", TIP_MAX_WORDS), ("what", WHAT_MAX_WORDS)):
            if words(s.get(key)) > most:
                errs.append(f"{where}: '{key}' is {words(s.get(key))} words; keep it to {most}")
        for key in ("test", "stuck", "wiring", "wiring_breakout"):
            for line in s.get(key) or []:
                if not isinstance(line, str):
                    errs.append(f"{where}: a '{key}' line is not plain text (put it in quotes if it has a colon): {line!r}")
                elif words(line) > LINE_MAX_WORDS:
                    errs.append(f"{where}: a '{key}' line is {words(line)} words (max {LINE_MAX_WORDS}): {line[:50]!r}…")
        if len(s.get("stuck") or []) > 4:
            errs.append(f"{where}: 'stuck' has {len(s['stuck'])} lines; keep the 4 that matter most")
        if s.get("fields") and (not isinstance(s["fields"], list) or len(s["fields"]) > 4):
            errs.append(f"{where}: 'fields' is a list of up to 4 short labels")
        errs += check_wires(where, s)
        errs += _check_code_block(s, where)
        if s.get("breadboard"):
            errs += [f"{where}: breadboard: {e}" for e in check_breadboard(s["breadboard"])]
    quiz = lesson.get("quiz") or []
    if not 3 <= len(quiz) <= 6:
        errs.append("quiz: use 3-6 questions")
    for i, q in enumerate(quiz, 1):
        ch = q.get("choices") or []
        if not q.get("question") or not 2 <= len(ch) <= 4:
            errs.append(f"quiz {i}: needs a question and 2-4 choices")
        if not isinstance(q.get("answer"), int) or isinstance(q.get("answer"), bool) or not 0 <= q["answer"] < len(ch):
            errs.append(f"quiz {i}: 'answer' must be a 0-based index into choices")
        if not q.get("why"):
            errs.append(f"quiz {i}: add 'why', shown after they answer")
        if words(q.get("question")) > QUIZ_Q_MAX_WORDS or words(q.get("why")) > QUIZ_WHY_MAX_WORDS:
            errs.append(f"quiz {i}: keep the question to {QUIZ_Q_MAX_WORDS} words and 'why' to {QUIZ_WHY_MAX_WORDS}")
        if any(words(c) > QUIZ_CHOICE_MAX_WORDS for c in ch):
            errs.append(f"quiz {i}: keep each choice to {QUIZ_CHOICE_MAX_WORDS} words")
    ship = lesson.get("ship") or {}
    for i, e in enumerate(ship.get("extensions") or [], 1):
        if not (e.get("title") and e.get("goal")):
            errs.append(f"extension {i}: needs a title and a goal")
        if e.get("level") not in LEVELS:
            errs.append(f"extension {i}: level must be one of {LEVELS}")
        errs += _check_code_block(e, f"extension {i}")
    if not 1 <= len(ship.get("reflect") or []) <= 3:
        errs.append("ship: add 1-3 'reflect' questions")
    for i, r in enumerate(ship.get("reflect") or [], 1):
        if words(r) > REFLECT_MAX_WORDS or str(r).count("?") > 1:
            errs.append(f"ship: reflect {i} asks one thing in {REFLECT_MAX_WORDS} words or fewer")
    talk = (lesson.get("mission") or {}).get("talk")
    if talk and (words(talk) > TALK_MAX_WORDS or str(talk).count("?") != 1):
        errs.append(f"mission: 'talk' is one question of {TALK_MAX_WORDS} words or fewer")
    table = standards_table()
    if not lesson.get("standards"):
        errs.append("add 'standards' (MA DLCS codes, each with a 'how')")
    for st in lesson.get("standards") or []:
        if st.get("code") not in table:
            errs.append(f"standards: unknown code {st.get('code')!r}")
        elif not st.get("how"):
            errs.append(f"standards: {st['code']} needs a 'how'")
    errs += check_rubric(lesson.get("rubric"))
    for i, s in enumerate(lesson.get("build") or [], 1):
        errs += check_calls(f"build step {i} ({s.get('title', '?')})", s.get("code"))
    for e in (lesson.get("ship") or {}).get("extensions") or []:
        errs += check_calls(f"extension {e.get('title', '?')}", e.get("code"))
    return errs


@lru_cache(maxsize=1)
def _load() -> tuple:
    plan = plan_by_id()
    out = []
    for cid, meta in rules.COURSES.items():
        for path in sorted((HERE / meta["dir"]).glob("*.yaml")):
            data = yaml.safe_load(path.read_text(encoding="utf-8"))
            data["_file"] = meta["dir"].replace("lessons", "").strip("/") + ("/" if meta["dir"] != "lessons" else "") + path.name
            data["course"] = cid
            row = plan.get(data.get("id"))
            if row:
                _, data["number"], data["title_plan"], data["icon"], data["color"], data["python"], data["hardware"], data["pos"] = row[1]
            out.append(data)
    order = list(rules.COURSES)
    out.sort(key=lambda l: (order.index(l["course"]), l.get("number", 99)))
    return tuple(out)


def all_lessons() -> list[dict]:
    return list(_load())


def get(lesson_id: str) -> dict | None:
    return next((l for l in _load() if l["id"] == lesson_id), None)


BREADBOARD_KEYS = {"add", "before", "check", "caption", "board", "mb_title"}


def breadboard_steps(b: dict) -> list[dict]:
    """The picture's parts as drawing steps: what was built earlier, then what this step adds (drawn glowing)."""
    return ([{"add": b["before"]}] if b.get("before") else []) + [{"add": b.get("add") or []}]


def check_breadboard(b: dict) -> list[str]:
    """A wiring picture must be a real circuit: parts in real holes, nothing shorted, and every `check` group joined."""
    from . import circuits
    if not isinstance(b, dict) or not b.get("add"):
        return ["give an 'add' list of parts and wires"]
    errs = [f"unknown keys {sorted(set(b) - BREADBOARD_KEYS)}"] if set(b) - BREADBOARD_KEYS else []
    if b.get("board") not in (None, True, False, "driver"):
        errs.append("board: must be false (no breadboard) or driver (the motor driver board)")
    if b.get("board") == "driver":                # the micro:bit sits in the motor driver board: no breadboard, no breakout
        return errs + circuits.check_circuit({"steps": breadboard_steps(b), "board": "driver", "verify": {"connected": b.get("check") or []}})
    if b.get("board") is not False:               # the breakout board is plugged into holes j1-j22, so f-j of rows 1-22 belong to its pins
        for part in (b.get("before") or []) + (b.get("add") or []):
            for key, val in part.items():
                m = re.match(r"^([f-j])(\d+)$", str(val)) if key not in ("type", "id", "color", "label", "ohms") else None
                if m and int(m.group(2)) <= circuits.BREAKOUT_ROWS:
                    errs.append(f"hole {val} is in a row the breakout board's pins use (f-j of rows 1-{circuits.BREAKOUT_ROWS}); use rows {circuits.BREAKOUT_ROWS + 1}-30 or holes a-e")
    return errs + circuits.check_circuit({"steps": breadboard_steps(b), "verify": {"connected": b.get("check") or []}})


def wired(lesson: dict) -> bool:
    """True when a lesson has students build a circuit (any step with wiring)."""
    return any(s.get("wiring") for s in lesson.get("build") or [])
