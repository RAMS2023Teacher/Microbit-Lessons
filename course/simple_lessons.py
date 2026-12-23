"""No-scroll lessons: course/simple/*.yaml, one for each lesson that has a no-scroll version (docs/LESSONS.md).

A no-scroll version shows one small action on each screen. It has a list of screens for every build step of its lesson,
in the same order, so saved steps, XP, the gradebook and the review page work the same in both versions. The build
checks that each screen is short enough to fit, that every "do" screen has something to try before calling the teacher,
and that the code a student ends each step with is exactly the code in the lesson.
"""
from __future__ import annotations

import re
from pathlib import Path

import yaml

from . import lessons as L

HERE = Path(__file__).resolve().parent / "simple"
KINDS = ("title", "tap", "number", "sensor")
KEYS = {"title": {"title", "lines", "picture", "wire", "code", "new", "show", "copy_all", "makecode", "video", "button", "stuck"},
        "tap": {"tap", "choices", "answer", "hints"},
        "number": {"number", "lines", "field", "stuck"},
        "sensor": {"sensor", "lines"}}
TITLE_MAX, LINE_MAX, LINES_MAX, STUCK_MAX, CHOICE_MAX, QUESTION_MAX, SHOW_MAX = 8, 17, 2, 18, 10, 14, 9


def load() -> list[dict]:
    return [yaml.safe_load(p.read_text(encoding="utf-8")) for p in sorted(HERE.glob("*.yaml"))]


def kind(card: dict) -> str:
    return next((k for k in KINDS if k in card), "")


def shown(card: dict) -> list[int]:
    n = len(card["code"].rstrip("\n").split("\n"))
    return L.line_set(card.get("show") or f"1-{n}", n) or []


def _short(where, texts, most):
    return [f"{where}: {L.words(t)} words (max {most}): {str(t)[:50]!r}" for t in texts if L.words(t) > most]


def _check_card(where: str, c: dict, step: dict, wires: int) -> list[str]:
    k = kind(c)
    if not k:
        return [f"{where}: a screen starts with one of {', '.join(KINDS)}"]
    errs = [f"{where}: unknown keys {sorted(set(c) - KEYS[k])}"] if set(c) - KEYS[k] else []
    errs += _short(where, [c[k]], TITLE_MAX if k == "title" else QUESTION_MAX) + _short(where, c.get("lines") or [], LINE_MAX)
    if len(c.get("lines") or []) > LINES_MAX:
        errs.append(f"{where}: at most {LINES_MAX} lines on a screen")
    if k in ("title", "number") and not (1 <= len(c.get("stuck") or []) <= 3):
        errs.append(f"{where}: add 1-3 'stuck' lines: what to try before calling the teacher")
    errs += _short(where, c.get("stuck") or [], STUCK_MAX)
    if k == "tap":
        ch = c.get("choices") or []
        if not 2 <= len(ch) <= 3 or c.get("answer") not in range(len(ch)):
            errs.append(f"{where}: 2 or 3 choices, and 'answer' is the right one's place (0 is the first)")
        elif set(c.get("hints") or {}) != set(range(len(ch))) - {c["answer"]}:
            errs.append(f"{where}: every wrong choice needs a hint")
        errs += _short(where, ch, CHOICE_MAX) + _short(where, (c.get("hints") or {}).values(), STUCK_MAX)
    if k == "number" and c.get("field") not in range(len(step.get("fields") or [])):
        errs.append(f"{where}: 'field' is the place of a blank in the lesson's step")
    if c.get("wire") not in (None, "all") and c["wire"] not in range(wires + 1):
        errs.append(f"{where}: 'wire' is 0 (only the sensor), 1 to {wires}, or all")
    if c.get("code"):
        n = len(c["code"].rstrip("\n").split("\n"))
        errs += L.check_calls(where, c["code"])
        try:
            compile(c["code"], where, "exec")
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
            errs += _check_card(f"step {i} screen {j}", c, step, len(S.get("circuit") or []))
        missing = set(range(len(step.get("fields") or []))) - {c["field"] for c in cards if kind(c) == "number"}
        if kind_in(cards, "number") and missing:
            errs.append(f"step {i}: no screen asks for blank {sorted(missing)}")
        code = [c["code"] for c in cards if c.get("code")]
        if step.get("code") and (not code or code[-1].rstrip() != step["code"].rstrip()):
            errs.append(f"step {i}: the last code screen must end with exactly the lesson's code for that step")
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


def kind_in(cards, k):
    return any(kind(c) == k for c in cards)


def data(S: dict, md_inline, how_to) -> dict:
    """The no-scroll version as Data.gs holds it: text as HTML, code cut to the lines a screen shows."""
    def card(c):
        k = kind(c)
        out = {"kind": "do" if k == "title" else k, "title": md_inline(c[k]), "lines": [md_inline(x) for x in c.get("lines") or []]}
        if c.get("stuck"):
            out["stuck"] = [md_inline(x) for x in c["stuck"]]
        for key in ("button", "picture", "wire", "makecode", "field", "answer"):
            if key in c:
                out[key] = c[key]
        if c.get("video"):
            out["video"] = how_to(c["video"])
        if k == "tap":
            out["choices"] = [md_inline(x) for x in c["choices"]]
            out["hints"] = {str(i): md_inline(h) for i, h in c["hints"].items()}
        if c.get("code"):
            src, new = c["code"].rstrip("\n").split("\n"), set(L.line_set(c["new"], len(c["code"].rstrip("\n").split("\n"))) if c.get("new") else [])
            out["code"] = [[n, src[n - 1], int(n in new)] for n in shown(c)]
            fresh = sorted(new)
            if c.get("copy_all") or len(fresh) == len(src):
                out["copy"] = c["code"].rstrip("\n")
            elif len(fresh) > 1:                     # one line is quicker (and safer for the spaces) to type
                out["copy"] = "\n".join(src[n - 1] for n in fresh)
        return out
    return {"mission": {"title": md_inline(S["mission"]["title"]), "lines": [md_inline(x) for x in S["mission"]["lines"]]},
            "circuit": S.get("circuit") or [], "steps": [[card(c) for c in cards] for cards in S["steps"]],
            "addons": [{"ext": a["ext"], "icon": a["icon"], "title": a["title"], "about": a["about"], "lines": [md_inline(x) for x in a["lines"]],
                        "code": [[n, ln, 1] for n, ln in enumerate(a["code"].rstrip("\n").split("\n"), 1)], "copy": a["code"].rstrip("\n"),
                        "stuck": [md_inline(x) for x in a["stuck"]]} for a in S["addons"]],
            "reflect": {"ask": S["reflect"]["ask"], "starter": S["reflect"]["starter"]}}
