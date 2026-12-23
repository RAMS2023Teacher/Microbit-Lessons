"""No-scroll lessons: course/simple/*.yaml, one for each lesson that has a no-scroll version (docs/LESSONS.md).

A no-scroll version shows one small action on each screen. It has a list of screens for every build step of its lesson,
in the same order, so saved steps, XP, the gradebook and the review page work the same in both versions. The build
checks that each screen is short enough to fit, that every "do" screen has something to try before calling the teacher,
and that the code a student ends each step with is exactly the code in the lesson.
"""
from __future__ import annotations

import hashlib
import re
from pathlib import Path

import yaml

from . import lessons as L

HERE = Path(__file__).resolve().parent / "simple"
KINDS = ("title", "tap", "number", "write", "pick", "sensor")
KEYS = {"title": {"title", "lines", "picture", "wire", "code", "only", "new", "show", "copy_all", "copy", "makecode", "open", "video", "button", "stuck", "swap", "_ref"},
        "tap": {"tap", "choices", "answer", "hints"},
        "number": {"number", "lines", "field", "unit", "stuck"},
        "write": {"write", "lines", "field", "stuck"},
        "pick": {"pick", "choices", "field", "lines", "stuck"},
        "sensor": {"sensor", "lines"}}
for _k in KEYS:
    KEYS[_k].add("when")
OPENS = {"/robot-help": "🧭 Open Build help ↗", "/robot-body": "🛠️ See the mounts ↗", "/robot": "🤖 Open Build your robot ↗"}   # pages a screen can open in a new tab
TITLE_MAX, LINE_MAX, LINES_MAX, STUCK_MAX, CHOICE_MAX, QUESTION_MAX, SHOW_MAX = 8, 17, 2, 18, 10, 14, 9


def load() -> list[dict]:
    out = [yaml.safe_load(p.read_text(encoding="utf-8")) for p in sorted(HERE.glob("*.yaml"))]
    for S in out:
        lesson = L.get(S.get("id"))
        if lesson:
            for i, cards in enumerate((S.get("steps") or [])[:len(lesson["build"])]):
                cards[:] = [_lesson_code(c, lesson["build"], i) for card in cards for c in _expand(card)]
            for a in S.get("addons") or []:
                ext = ((lesson.get("ship") or {}).get("extensions") or [])[a["ext"]] if "ext" in a else {}
                if "code" not in a:                 # the extension's own code, when it has no blanks
                    a.update(code=ext.get("code", ""), _ref=True)
                a.setdefault("title", ext.get("title"))
    return out


# ---------------------------------------------------------------- short ways to write screens many lessons share
def _expand(c: dict) -> list[dict]:
    if "when" in c and set(c) & {"start", "download", "sim", "unplug", "check_wires", "match"}:
        return [dict(x, when=c["when"]) for x in _expand({k: v for k, v in c.items() if k != "when"})]
    own = {k: v for k, v in c.items() if k in ("button", "lines", "stuck", "title", "video")}
    if "start" in c:                                # start: Project Name
        return [{"title": "Start a new project", "makecode": True, "button": "I made it",
                 "lines": ["Click **Open MakeCode**, then **New Project**.", f"Name it **{c['start']}**. Click **Create**."],
                 "stuck": ["MakeCode opens in a new tab at the top of your screen.", "New Project is the big box with a + sign, under My Projects."]},
                {"title": "Switch to Python", "makecode": True, "button": "It's empty",
                 "lines": ["At the top, click the arrow next to **JavaScript**. Pick **Python**.", "Delete all the code you see."],
                 "stuck": ["The switch is at the top, in the middle. It says Blocks and JavaScript, or Python.",
                           "To delete it all, click in the code, press Ctrl + A, then Backspace."]}]
    if "download" in c:                             # download: what to look for
        return [{"title": "Download and test", "lines": ["Click **Download**.", c["download"]], "button": "It works", **own,
                 "stuck": ["Did you click Download again? The micro:bit keeps the old code until you do."] + (c.get("stuck") or ["Red lines in MakeCode? Go Back and compare your code."]),
                 **({"picture": c["picture"]} if c.get("picture") else {})}]
    if "sim" in c:                                  # sim: what to look for on the micro:bit on the screen
        return [{"title": "Try it on the screen", "lines": ["Look at the micro:bit on the left in MakeCode.", c["sim"]], "button": "It works", **own,
                 "stuck": ["To run it again, click the circle arrow under the micro:bit."] + (c.get("stuck") or ["Red lines in MakeCode? Go Back and compare your code."])}]
    if "unplug" in c:
        return [{"title": "Unplug the USB cable", "lines": ["Pull the USB cable out of the micro:bit.", "Always unplug before you move wires."], "button": "It's unplugged",
                 "stuck": ["The micro:bit's lights should be off.", "Is a battery pack plugged in? Unplug that too."]}]
    if "check_wires" in c:                          # the finished wiring picture, checked by a partner
        return [{"title": "Ask your partner to check", "lines": ["Does every wire and part match the picture?", "Make sure no metal clips touch."], "wire": "all", "button": "My partner checked",
                 "stuck": ["Follow one wire at a time with your finger, from one end to the other.", "Working alone? Check each wire against the picture yourself."], **own}]
    if "match" in c:                                # match: what to say about pasting. The whole program, to compare or paste
        return [{"title": "Does it match?", "code": "lesson", "copy_all": True, "button": "My project works",
                 "lines": ["Here is the whole program.", c["match"] or "Not the same as yours? Click **Copy** and paste it over all of your code."],
                 "stuck": ["Click in your code. Press Ctrl + A. Then press Ctrl + V to paste over it.", "Click Download again after you paste."], **own}]
    return [c]


def _lesson_code(c: dict, build: list, i: int) -> dict:
    """`code: lesson` is the lesson's code for this step, so a change there changes both versions. `only: "1-8"` leaves
    out the lines a student hasn't added yet. The new lines are the lesson's, unless the screen says which.
    `code: ["9:1-15", "10"]` joins pieces of the lesson's code: step 9 lines 1-15, then all of step 10.
    `swap: {"== 0": "== 1"}` changes words in the lesson's code."""
    source = lambda n: (build[n].get("code") or "").rstrip("\n").split("\n")
    if isinstance(c.get("code"), list):
        parts = []
        for piece in c["code"]:
            n, _, spec = str(piece).partition(":")
            src = source(int(n) - 1)
            parts.append("\n".join(src[k - 1] for k in (L.line_set(spec, len(src)) if spec else range(1, len(src) + 1))))
        return dict(c, code="\n\n".join(parts))
    if c.get("code") != "lesson":
        return c
    src = source(i)
    keep = L.line_set(c["only"], len(src)) if c.get("only") else list(range(1, len(src) + 1))
    c = dict(c, code="\n".join(src[n - 1] for n in keep or []), _ref=keep)
    if not c.get("new") and not c.get("copy_all"):
        fresh = [keep.index(n) + 1 for n in (L.line_set(build[i]["new"], len(src)) if build[i].get("new") else keep) if n in keep]
        c["new"] = ",".join(map(str, fresh))
    for old, new in (c.pop("swap", None) or {}).items():
        if old not in c["code"]:
            raise SystemExit(f"course/simple: step {i + 1}: swap: {old!r} is not in the lesson's code any more")
        c["code"] = c["code"].replace(old, new)
        c.pop("_ref", None)
    return c


def _teaches(cards: list, step: dict) -> bool:
    """Does a student end the step with the lesson's code? One screen has every line of it, in order, or the lesson's
    own lines on the screens cover everything the step adds."""
    want = step["code"].rstrip().split("\n")
    for c in cards:
        if c.get("code"):
            lines = iter(c["code"].rstrip().split("\n"))
            if all(any(x == y for y in lines) for x in want):
                return True
    seen = {n for c in cards for n in c.get("_ref") or []}
    return bool(step.get("new")) and set(L.line_set(step["new"], len(want))) <= seen


def kind(card: dict) -> str:
    return next((k for k in KINDS if k in card), "")


def shown(card: dict) -> list[int]:
    n = len(card["code"].rstrip("\n").split("\n"))
    if not card.get("show") and card.get("new") and n > SHOW_MAX and not card.get("copy_all"):       # the new lines and what is around them
        new = L.line_set(card["new"], n) or [1]
        a, b = new[0], new[-1]
        while b - a + 1 < min(SHOW_MAX, new[-1] - new[0] + 5) and (a > 1 or b < n):
            a = a - 1 if a > 1 else a
            b = b + 1 if b < n and b - a + 1 < SHOW_MAX else b
        return list(range(a, b + 1))
    return L.line_set(card.get("show") or f"1-{n}", n) or []


def _short(where, texts, most):
    return [f"{where}: {L.words(t)} words (max {most}): {str(t)[:50]!r}" for t in texts if L.words(t) > most]


def _check_card(where: str, c: dict, step: dict, circuit: list) -> list[str]:
    k = kind(c)
    if not k:
        return [f"{where}: a screen starts with one of {', '.join(KINDS)}"]
    errs = [f"{where}: unknown keys {sorted(set(c) - KEYS[k])}"] if set(c) - KEYS[k] else []
    errs += _short(where, [c[k]], TITLE_MAX if k == "title" else QUESTION_MAX) + _short(where, c.get("lines") or [], LINE_MAX)
    if len(c.get("lines") or []) > LINES_MAX:
        errs.append(f"{where}: at most {LINES_MAX} lines on a screen")
    if k in ("title", "number", "write", "pick") and not (1 <= len(c.get("stuck") or []) <= 3):
        errs.append(f"{where}: add 1-3 'stuck' lines: what to try before calling the teacher")
    errs += _short(where, c.get("stuck") or [], STUCK_MAX)
    if k == "tap":
        ch = c.get("choices") or []
        if not 2 <= len(ch) <= 3 or c.get("answer") not in range(len(ch)):
            errs.append(f"{where}: 2 or 3 choices, and 'answer' is the right one's place (0 is the first)")
        elif set(c.get("hints") or {}) != set(range(len(ch))) - {c["answer"]}:
            errs.append(f"{where}: every wrong choice needs a hint")
        errs += _short(where, ch, CHOICE_MAX) + _short(where, (c.get("hints") or {}).values(), STUCK_MAX)
    if k == "pick":
        if not 2 <= len(c.get("choices") or []) <= 4:
            errs.append(f"{where}: 2 to 4 choices")
        errs += _short(where, c.get("choices") or [], CHOICE_MAX)
    if k in ("number", "write", "pick") and c.get("field") not in range(len(step.get("fields") or [])):
        errs.append(f"{where}: 'field' is the place of a blank in the lesson's step")
    if c.get("picture") == "lesson" and not step.get("picture"):
        errs.append(f"{where}: the lesson's step has no picture")
    wires = len(circuit) if circuit else len((step.get("breadboard") or {}).get("add") or [])
    if "wire" in c and not wires:
        errs.append(f"{where}: this step has no wiring picture")
    if c.get("wire") not in (None, "all") and not (L.line_set(c["wire"], wires) if isinstance(c["wire"], str) else c["wire"] in range(wires + 1)):
        errs.append(f"{where}: 'wire' is how many parts of the picture are in: 0 to {wires}, all, or \"4-6\" to add 4 to 6 together")
    if c.get("code"):
        n = len(c["code"].rstrip("\n").split("\n"))
        errs += L.check_calls(where, c["code"])
        try:
            compile(c["code"] + ("\n        pass" if c["code"].rstrip().endswith(":") else ""), where, "exec")     # a picture of code may stop at a loop's first line
        except SyntaxError as e:
            errs.append(f"{where}: the code is not Python: {e}")
        for key in ("new", "show"):
            if c.get(key) and L.line_set(c[key], n) is None:
                errs.append(f"{where}: '{key}' must be line numbers inside the code")
                return errs
        if len(shown(c)) > SHOW_MAX and not c.get("copy_all"):
            errs.append(f"{where}: shows {len(shown(c))} lines of code; {SHOW_MAX} fit beside the instructions (use 'show')")
        if c.get("new") and not set(L.line_set(c["new"], n)) <= set(shown(c)):
            errs.append(f"{where}: a new line is not shown")
    return errs


def validate(S: dict, lesson: dict | None) -> list[str]:
    if not lesson:
        return [f"id {S.get('id')!r} is not a lesson"]
    errs, steps, build = [], S.get("steps") or [], lesson["build"]
    if len(steps) != len(build):
        return [f"has {len(steps)} steps, but the lesson has {len(build)}: write one list of screens for each"]
    errs += _short("mission", S["mission"]["lines"], LINE_MAX)
    for i, (cards, step) in enumerate(zip(steps, build), 1):
        if not cards:
            errs.append(f"step {i}: add at least one screen")
            continue
        for j, c in enumerate(cards, 1):
            errs += _check_card(f"step {i} screen {j}", c, step, S.get("circuit") or [])
        missing = set(range(len(step.get("fields") or []))) - {c.get("field") for c in cards}
        if missing and any(kind(c) in ("number", "write", "pick") for c in cards):
            errs.append(f"step {i}: no screen asks for blank {sorted(missing)}")
        if step.get("code") and not S.get("own_code") and not _teaches(cards, step):
            errs.append(f"step {i}: a student must end with exactly the lesson's code for that step")
        if cards[-1].get("when"):
            errs.append(f"step {i}: the last screen saves the step, so everyone must see it (no 'when')")
        for c in cards:
            for w in c.get("when") or []:
                asked = [x for x in (steps[w[0] - 1] if len(w) == 3 and w[0] in range(1, i + 1) else []) if kind(x) == "pick" and x["field"] == w[1]]
                if not any(str(x).startswith(w[2]) for q in asked for x in q["choices"]):
                    errs.append(f"step {i}: 'when' is a list of [step, blank, how the choice starts], for a 'pick' in this step or an earlier one: {w}")
            if c.get("open") and c["open"] not in OPENS:
                errs.append(f"step {i}: 'open' is one of {', '.join(OPENS)}")
    ext = (lesson.get("ship") or {}).get("extensions") or []
    if not 2 <= len(S.get("addons") or []) <= 3:
        errs.append("give 2 or 3 addons")
    for a in S.get("addons") or []:
        where = f"addon {a.get('title')!r}"
        if a.get("ext") not in range(len(ext)) or ext[a["ext"]]["title"] != a.get("title"):
            errs.append(f"{where}: 'ext' and 'title' must match one of the lesson's extensions")
        if "___" in a.get("code", "") or not a.get("stuck"):
            errs.append(f"{where}: no blanks to fill in, and it needs 'stuck' lines")
        errs += _short(where, a.get("lines") or [], LINE_MAX) + L.check_calls(where, a.get("code"))
    if not (S.get("reflect") or {}).get("ask") or not str(S["reflect"].get("starter") or "").endswith("..."):
        errs.append("reflect: one 'ask', and a 'starter' that ends with ...")
    return errs


def _mixed(c: dict, seed: str) -> dict:
    """Writers put the right answer first, so its place is mixed here (the same way in every build)."""
    n = len(c["choices"])
    order = sorted(range(n), key=lambda i: hashlib.sha1(f"{seed}{c['tap']}{i}".encode()).hexdigest())
    return dict(c, choices=[c["choices"][i] for i in order], answer=order.index(c["answer"]), hints={order.index(i): h for i, h in c["hints"].items()})


def data(S: dict, md_inline, how_to) -> dict:
    """The no-scroll version as Data.gs holds it: text as HTML, code cut to the lines a screen shows."""
    def card(c):
        k = kind(c)
        if k == "tap" and c["answer"] == 0:
            c = _mixed(c, S["id"])
        out = {"kind": "do" if k == "title" else k, "title": md_inline(c[k]), "lines": [md_inline(x) for x in c.get("lines") or []]}
        if c.get("stuck"):
            out["stuck"] = [md_inline(x) for x in c["stuck"]]
        for key in ("button", "picture", "wire", "makecode", "field", "unit", "answer", "when"):
            if key in c:
                out[key] = c[key]
        if c.get("open"):
            out["open"] = [c["open"], OPENS[c["open"]]]
        if c.get("video"):
            out["video"] = how_to(c["video"])
        if k in ("tap", "pick"):
            out["choices"] = [md_inline(x) for x in c["choices"]]
        if k == "tap":
            out["hints"] = {str(i): md_inline(h) for i, h in c["hints"].items()}
        if c.get("code"):
            src, new = c["code"].rstrip("\n").split("\n"), set(L.line_set(c["new"], len(c["code"].rstrip("\n").split("\n"))) if c.get("new") else [])
            fresh, ref = sorted(new), c.get("_ref")
            if ref:                                  # the lesson's own lines: the page has them already (simple.js, codeOf)
                out["from"] = {"keep": ref, "show": shown(c), "new": fresh, "copy": "all" if c.get("copy_all") or len(fresh) == len(src) else "new" if len(fresh) > 1 or len(src[fresh[0] - 1]) > 45 else ""}
                return out
            if c.get("copy") is False:              # code to look for (and delete), not to paste
                out["code"] = [[n, src[n - 1], int(n in new)] for n in shown(c)]
                return out
            out["code"] = [[n, src[n - 1], int(n in new)] for n in shown(c)]
            if c.get("copy_all") or len(fresh) == len(src):
                out["copy"] = c["code"].rstrip("\n")
            elif len(fresh) > 1:                     # one line is quicker (and safer for the spaces) to type
                out["copy"] = "\n".join(src[n - 1] for n in fresh)
        return out
    return {"mission": {"title": md_inline(S["mission"]["title"]), "lines": [md_inline(x) for x in S["mission"]["lines"]]},
            "circuit": S.get("circuit") or [], "steps": [[card(c) for c in cards] for cards in S["steps"]],
            "addons": [{"ext": a["ext"], "icon": a["icon"], "title": a["title"], "about": a["about"], "lines": [md_inline(x) for x in a["lines"]],
                        **({} if a.get("_ref") else {"copy": a["code"].rstrip("\n")}),
                        "stuck": [md_inline(x) for x in a["stuck"]]} for a in S["addons"]],
            "reflect": {"ask": S["reflect"]["ask"], "starter": S["reflect"]["starter"]}}
