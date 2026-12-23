"""Build the Google Apps Script files teachers paste: dist/apps-script/{Code,Assets,Data,Screens}.gs + INSTALL.md.

    python tools/build.py

Code.gs    apps_script/server/*.js, joined
Data.gs    the course: course/lessons/*.yaml (checked, Markdown turned into HTML) and course/rules.py
Screens.gs the no-scroll versions of lessons: course/simple/*.yaml (Data.gs has no room for them)
Assets.gs  the CSS and browser JavaScript, gzip-compressed (Apps Script would strip // and /* */ out of
           <script> and <style> blocks even inside strings, so they travel as data, not as HTML files)
"""
from __future__ import annotations

import base64
import gzip
import hashlib
import json
import os
import re
import shutil
import sys
from pathlib import Path

import markdown as md_lib
import yaml

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from course import lessons as L  # noqa: E402
from course import rules  # noqa: E402
from course import simple_lessons  # noqa: E402

OUT = Path(os.environ.get("MAKERLAB_APPS_SCRIPT_OUT") or ROOT / "dist" / "apps-script")
CLIENT = ROOT / "apps_script" / "client"


# ---------------------------------------------------------------- Markdown -> HTML (lesson text is written by the teacher)
def md(text) -> str:
    return md_lib.markdown(str(text or "").strip(), extensions=["sane_lists", "tables"])


def say_html(text) -> str:
    """A step's instruction: the idea first, and the last paragraph is the one thing to do now (styled as the action)."""
    html = md(text)
    i = html.rfind("<p>")
    return html[:i] + '<p class="do-now">' + html[i + 3:] if i > 0 else html


def md_inline(text) -> str:
    html = md(text)
    return re.sub(r"^<p>(.*)</p>$", r"\1", html, flags=re.S)


def plain(text) -> str:
    return re.sub(r"[*`_]", "", str(text or "")).strip()


def lesson_data(lesson: dict) -> dict:
    """The lesson as Data.gs holds it: text as HTML, plus what the server and pages need."""
    std = L.standards_table()
    m = lesson["mission"]
    out = {
        "id": lesson["id"], "course": lesson["course"], "file": "course/lessons/" + lesson["_file"], "number": lesson["number"], "title": lesson["title"], "tagline": lesson.get("tagline", ""),
        "editor": rules.COURSES[lesson["course"]]["editor"], "idea_label": rules.COURSES[lesson["course"]]["idea_label"],
        "icon": lesson["icon"], "color": lesson["color"], "python": lesson["python"], "hardware": lesson["hardware"],
        "minutes": lesson.get("minutes", 45), "wired": L.wired(lesson),
        # the build's steps have moved since students started: saved answers follow them (server: fixLayout_)
        **({"layout": {"v": len(lesson["steps_moved"]) + 1, "moves": [[t - 1 for t in m] for m in lesson["steps_moved"]]}} if lesson.get("steps_moved") else {}),
        "mission": {"goal": md(m["goal"]), "picture": m.get("picture"), "you_need": [md_inline(L.need_item(x)[0]) for x in m["you_need"]],
                    # the parts station of each line (rules.STATIONS), in the same order; left out when no line has one
                    **({"stations": [L.need_item(x)[1] for x in m["you_need"]],
                        "station_names": {s["id"]: s["name"] for s in rules.STATIONS.get(lesson["course"], [])}}
                       if any(L.need_item(x)[1] for x in m["you_need"]) else {}),
                    "learn": [md_inline(x) for x in m.get("learn") or []], "talk": md_inline(m["talk"]), "talk_text": plain(m["talk"]), "big_question": plain(m["big_question"])},
        "build": [],
        "quiz": [{"question": md_inline(q["question"]), "choices": [md_inline(c) for c in q["choices"]],
                  "answer": q["answer"], "why": md_inline(q["why"])} for q in lesson["quiz"]],
        "ship": {"extensions": [], "reflect": [plain(r) for r in (lesson.get("ship") or {}).get("reflect") or []]},
        "teacher_notes": md(lesson.get("teacher_notes", "")),
        "rubric": [{"id": str(r["id"]), "label": plain(r["label"]), "levels": [plain(x) for x in r["levels"]]} for r in lesson.get("rubric") or []],
        "standards_full": [{"code": s["code"], "text": std[s["code"]]["text"], "how": s["how"]} for s in lesson.get("standards") or []],
    }
    for s in lesson["build"]:
        code = (s.get("code") or "").rstrip("\n")
        blocks = (s.get("blocks") or "").rstrip("\n")
        out["build"].append({
            "part": s.get("part", ""), "title": plain(s["title"]), "say": say_html(s.get("say")),
            "code": code, "blocks": blocks, "new": L.line_set(s["new"], len((code or blocks).split("\n"))) if s.get("new") else [],
            "code_is": L.code_mode(s), "what_open": bool(s.get("what_open")),
            "what": md(s.get("what")), "tip": md(s.get("tip")), "stuck": [md_inline(x) for x in s.get("stuck") or []],
            "test": [md_inline(x) for x in s.get("test") or []], "ask": plain(s.get("ask")), "fields": s.get("fields") or [], "fields_prompt": md_inline(s.get("fields_prompt", "")) if s.get("fields_prompt") and s.get("picture") else "",
            "picture": step_picture(s.get("picture"), f"{lesson['id']}: {s['title']}"), "wires": wires_picture(*L.wire_kinds(s)), "breadboard": breadboard_data(s.get("breadboard")), "wiring": [md_inline(w.get("text", "") if isinstance(w, dict) else w) for w in s.get("wiring") or []],
        })
        # fields only some steps have: left out when empty, so the data file stays small
        extra = {"wires_breakout": wires_picture(*L.wire_kinds(s, "breakout")), "wiring_breakout": [md_inline(w) for w in s.get("wiring_breakout") or []],
                 "starter": plain(s.get("starter")), "video": how_to(s.get("video")), "danger": [md_inline(x) for x in s.get("danger") or []]}       # a list: the teacher's how-to videos for this step
        out["build"][-1].update({k: v for k, v in extra.items() if v})
    for e in (lesson.get("ship") or {}).get("extensions") or []:
        code = (e.get("code") or "").rstrip("\n")
        blocks = (e.get("blocks") or "").rstrip("\n")
        out["ship"]["extensions"].append({
            "title": plain(e["title"]), "level": e["level"], "goal": md_inline(e["goal"]), "where": md_inline(e.get("where")),
            "code": code, "blocks": blocks, "new": L.line_set(e["new"], len((code or blocks).split("\n"))) if e.get("new") else [],
            "hints": [md_inline(h) for h in e.get("hints") or []]})
    return out


def simple_data() -> dict:
    """The no-scroll versions of lessons (course/simple/*.yaml), by lesson id."""
    found = simple_lessons.load()
    problems = [f"course/simple/{s.get('id')}: {e}" for s in found for e in simple_lessons.validate(s, L.get(s.get("id")))]
    if problems:
        raise SystemExit("No-scroll lesson problems:\n" + "\n".join("  " + p for p in problems))
    return {s["id"]: simple_lessons.data(s, md_inline, how_to) for s in found}


def build_data() -> dict:
    problems = [(l["_file"], e) for l in L.all_lessons() for e in L.validate(l)]
    if problems:
        raise SystemExit("Lesson problems:\n" + "\n".join(f"  {f}: {e}" for f, e in problems))
    lessons = {l["id"]: lesson_data(l) for l in L.all_lessons()}
    courses, by_id, order = {}, {}, []
    for cid, (rows, requires) in rules.PLANS.items():
        plan = [{"id": c[0], "course": cid, "number": c[1], "title": c[2], "icon": c[3], "color": c[4], "python": c[5], "hardware": c[6],
                 "pos": list(c[7])} for c in rows]
        for c in plan:                   # a written lesson's own title wins over the plan's
            if c["id"] in lessons:
                c["title"] = lessons[c["id"]]["title"]
            by_id[c["id"]] = c
        written = [c["id"] for c in plan if c["id"] in lessons]
        order += written
        courses[cid] = dict(rules.COURSES[cid], id=cid, plan=plan, order=written, requires=requires,
                            robot=robot_plan(cid, {c["id"] for c in plan}))
    return {
        "lessons": lessons, "order": order, "courses": courses, "course_ids": list(rules.COURSES), "default_course": rules.DEFAULT_COURSE,
        "course_by_id": by_id,
        "xp": rules.XP, "labels": rules.LABELS, "quiz_pass": rules.QUIZ_PASS,
        "levels": [list(x) for x in rules.LEVELS], "badges": [list(b) for b in rules.BADGES],
        "avatar_options": {part: [[o[0], o[1], list(o[2]) if o[2] else None] for o in opts]
                           for part, opts in rules.AVATAR_OPTIONS.items()},
        "avatar_parts": rules.AVATAR_PARTS, "card_styles": rules.CARD_STYLES, "arcade": rules.ARCADE,
        "games": [dict(g, unlock=list(g["unlock"]) if g["unlock"] else None) for g in rules.GAMES],
        "powerups": [{"id": u[0], "icon": u[1], "name": u[2], "desc": u[3], "costs": u[4]} for u in rules.POWERUPS], "default_avatar": rules.DEFAULT_AVATAR, "makecode_url": rules.MAKECODE_URL,
        "robot_body": robot_body(),
        "robot_help": robot_help(),
        "photos": lesson_photos(),
        "code_cards": code_cards(),
        "video_ideas": video_ideas(lessons.values()),
        "vocab": vocab_data(lessons.values()),
        "robot_intro": robot_intro(),
        "wires": [dict(v, id=k) for k, v in rules.WIRES.items()],
        "diagnostics": diagnostics(lessons, by_id),
        "standards_all": [{"code": c, "topic": v["topic"], "text": v["text"]} for c, v in L.standards_table().items()],
    }


def diagnostics(lessons, by_id):
    """📊 The unit check for each course (course/diagnostic.yaml), checked. The answers stay on the server."""
    path = ROOT / "course" / "diagnostic.yaml"
    if not path.exists():
        return {}
    raw = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    std = L.standards_table()
    out, problems = {}, []
    for cid, D in raw.items():
        if cid not in rules.COURSES:
            problems.append(f"{cid!r} is not a course")
            continue
        seen, qs = set(), []
        for n, q in enumerate(D.get("questions") or [], 1):
            where = f"{cid} question {n} ({q.get('id')!r})"
            if not re.fullmatch(r"[a-z0-9-]{2,30}", str(q.get("id") or "")) or q["id"] in seen:
                problems.append(f"{where}: needs its own id (small letters, digits and -)")
            seen.add(q.get("id"))
            if q.get("standard") not in std:
                problems.append(f"{where}: {q.get('standard')!r} is not a standard in course/standards.yaml")
            choices = q.get("choices") or []
            if len(choices) != 4 or len(set(map(str, choices))) != 4:
                problems.append(f"{where}: needs 4 different choices")
            if not isinstance(q.get("answer"), int) or not 0 <= q["answer"] < len(choices):
                problems.append(f"{where}: 'answer' must be the number of the right choice, counting from 0")
            for lid in q.get("lessons") or []:
                if lid not in lessons or by_id.get(lid, {}).get("course") != cid:
                    problems.append(f"{where}: {lid!r} is not a written lesson in {cid}")
            if not q.get("lessons") or not q.get("area") or not q.get("q"):
                problems.append(f"{where}: needs q, area and lessons")
            qs.append({"id": q.get("id"), "standard": q.get("standard"), "area": q.get("area"), "lessons": list(q.get("lessons") or []),
                       "q": md_inline(q.get("q")), "code": str(q.get("code") or "").rstrip(), "choices": [md_inline(c) for c in choices], "answer": q.get("answer")})
        out[cid] = {"title": D.get("title") or "Unit check", "minutes": int(D.get("minutes") or 15), "questions": qs}
    if problems:
        raise SystemExit("course/diagnostic.yaml problems:\n" + "\n".join("  " + p for p in problems))
    return out


def robot_body():
    """The robot's body page (rules.ROBOT_BODY), with its pictures packed in as data: links."""
    B = getattr(rules, "ROBOT_BODY", None)
    if not B:
        return None
    folder = ROOT / "hardware" / "vexiq" / "pictures" / "web"

    def picture(name):
        f = folder / f"{name}.webp"
        if not f.exists():
            raise SystemExit(f"ROBOT_BODY: the picture {f.relative_to(ROOT)} is missing")
        return "data:image/webp;base64," + base64.b64encode(f.read_bytes()).decode("ascii")
    if B["course"] not in rules.COURSES:
        raise SystemExit(f"ROBOT_BODY: {B['course']!r} isn't a course")
    url = B.get("cad_url") or ""
    cad = (url + ("&" if "?" in url else "?") + "example=" + B["cad_example"]) if url else ""
    return {"course": B["course"], "cad": cad, "picture": picture(B["picture"]),
            "mounts": [dict(m, picture=picture(m["id"])) for m in B["mounts"]]}


def robot_help():
    """Build help (course/robot_help.py): shelf photos as data: links, text as HTML, and each challenge's starter
    code put together once for a servo robot and once for a DC motor robot."""
    from course import robot_help as RH
    H = RH.ROBOT_HELP
    if not H:
        return None
    problems = []
    folder = ROOT / "hardware" / "vexiq" / "pictures" / "lab"

    def photo(name):
        f = folder / f"{name}.webp"
        if not f.exists():
            problems.append(f"the photo {f.relative_to(ROOT)} is missing")
            return ""
        return "data:image/webp;base64," + base64.b64encode(f.read_bytes()).decode("ascii")

    def program(base_id, guide):
        base = H["bases"][base_id]
        parts = [base["code"]] + [H["helpers"][u] for u in guide["uses"]] + [guide["code"]]
        code = "\n".join(x.rstrip("\n") + "\n" for x in parts)
        code = code.replace("DigitalPin.TRIG", "DigitalPin." + base["trig"]).replace("DigitalPin.ECHO", "DigitalPin." + base["echo"])
        if base_id == "dc":          # a DC robot's moves take a speed. The helpers and guides are written without one
            code = re.sub(r"(?<!def )\b(forward|backward|turn_left|turn_right)\(\)", r"\1(power)", code)
        try:
            compile(code.replace("\t", "    "), f"<{base_id} starter>", "exec")
        except SyntaxError as e:
            problems.append(f"starter code ({base_id}): {e}")
        for line in code.split("\n"):
            if len(line) > 100:
                problems.append(f"starter code line over 100 characters: {line[:40]}...")
        return code
    R = getattr(rules, "ROBOT", None) or {"challenges": []}
    ids = [c["id"] for c in R["challenges"]]
    for cid in ids:
        if cid not in H["guides"]:
            problems.append(f"challenge {cid!r} has no guide")
    guides = {}
    for gid, g in H["guides"].items():
        if gid not in ids:
            problems.append(f"guide {gid!r} is not a challenge")
        for u in g["uses"]:
            if u not in H["helpers"]:
                problems.append(f"guide {gid!r} uses an unknown helper {u!r}")
        # written for 7th graders: a list is at most 5 things, and one thing is at most 2 short sentences
        for key, most in (("robot", 4), ("stages", 4), ("tune", 4), ("watch", 4), ("swap", 3)):
            if len(g.get(key, [])) > most:
                problems.append(f"guide {gid!r}: {key} has more than {most} things. Keep it short")
        for key in ("stages", "watch", "swap"):
            for a, b in g.get(key, []):
                if len(a) > 60 or len(b) > 230:
                    problems.append(f"guide {gid!r} {key}: too long for one chunk: {a[:40]!r}")
        if problems:
            continue
        guides[gid] = {"goal": g["goal"], "robot": [md_inline(x) for x in g["robot"]], "wire": [md_inline(x) for x in g["wire"]],
                       "eyes": "distance" in g["uses"], "stages": [[a, md_inline(b)] for a, b in g["stages"]],
                       "tune": [[n, md_inline(t)] for n, t in g["tune"]], "watch": [[a, md_inline(b)] for a, b in g["watch"]],
                       "swap": [[a, md_inline(b)] for a, b in g.get("swap", [])],
                       "code": {b: program(b, g) for b in H["bases"]},
                       "extra": [{"title": e["title"], "note": e.get("note", ""), "code": e["code"]} for e in g.get("extra", [])]}
        for e in g.get("extra", []):
            try:
                compile(e["code"], f"<{gid} extra>", "exec")
            except SyntaxError as err:
                problems.append(f"guide {gid!r} extra code: {err}")
    for x in H["shelves"]:
        if len(x["items"]) > 5:
            problems.append(f"shelf {x['title']!r} has more than 5 lines. Keep it short")
    for v in H["videos"]:
        if not re.match(r"^https://[\w.-]+/", v["url"]):
            problems.append(f"video link is not https: {v['url']}")
    out = {"course": H["course"],
           "shelves": [{"photo": photo(x["photo"]), "tall": bool(x.get("tall")), "short": x.get("short") or x["title"], "title": x["title"],
                        "where": x["where"], "items": [md_inline(i) for i in x["items"]], "tip": x.get("tip", "")} for x in H["shelves"]],
           "rules": H["rules"], "videos": H["videos"],
           "bases": {k: {"name": b["name"], "lesson": b["lesson"], "wire": [md_inline(x) for x in b["wire"]], "wire_eyes": md_inline(b["wire_eyes"]),
                         "videos": how_to(b.get("video"))}
                     for k, b in H["bases"].items()},
           "guides": guides}
    if problems:
        raise SystemExit("course/robot_help.py problems:\n" + "\n".join("  " + x for x in problems))
    return out


def vocab_data(lessons):
    """📖 The course's words (course/vocab.py): {word: {icon, def, also}}, and each lesson's own words (lesson["words"]).
    The lesson page marks the words in its text and opens a card with the meaning (client/lesson.js)."""
    from course import vocab as V
    seen = {}
    for word, v in V.VOCAB.items():
        if word != word.lower().strip() or set(v) - {"show"} != {"icon", "def", "also"}:
            raise SystemExit(f"course/vocab.py: {word!r} needs a lowercase key and icon, def, also")
        if not 3 <= len(v["def"].split()) <= 20:
            raise SystemExit(f"course/vocab.py: {word!r}: the definition is one short sentence (20 words at most)")
        for form in [word] + list(v["also"]):
            other = seen.setdefault(form.lower(), word)
            if other != word:
                raise SystemExit(f"course/vocab.py: {form!r} is a form of both {other!r} and {word!r}")
    by_id = {l["id"]: l for l in lessons}
    for lid, words in V.LESSON_WORDS.items():
        if lid not in by_id:
            raise SystemExit(f"course/vocab.py: LESSON_WORDS has no lesson {lid!r}")
        missing = [w for w in words if w not in V.VOCAB]
        if missing or len(set(words)) != len(words) or len(words) > 8:
            raise SystemExit(f"course/vocab.py: {lid}: up to 8 different words, all in VOCAB (not there: {missing})")
        by_id[lid]["words"] = list(words)
    for word in list(V.ONLY_OWN) + list(V.NOT_IN):
        if word not in V.VOCAB or any(lid not in by_id for lid in V.NOT_IN.get(word, [])):
            raise SystemExit(f"course/vocab.py: ONLY_OWN and NOT_IN name words in VOCAB and lessons that exist ({word!r})")
    for lid, lesson in by_id.items():                         # the words this lesson does not mark (their other meaning)
        own = set(lesson.get("words") or [])
        off = sorted({w for w in V.ONLY_OWN if w not in own} | {w for w, lids in V.NOT_IN.items() if lid in lids})
        if off:
            lesson["words_off"] = off
    return {w: {"icon": v["icon"], "def": v["def"], **({"also": list(v["also"])} if v["also"] else {}), **({"show": v["show"]} if v.get("show") else {})}
            for w, v in V.VOCAB.items()}


def video_embed(url):
    """The player address for one of the teacher's own videos, or None. Google Drive:
    https://drive.google.com/file/d/<file id>/view (its /preview page is the player). Vimeo: https://vimeo.com/<number>,
    or https://vimeo.com/<number>/<code> for an unlisted video (dnt=1 asks Vimeo not to track the viewer). YouTube:
    https://www.youtube.com/watch?v=..."""
    url = str(url or "")
    m = re.fullmatch(r"https://drive\.google\.com/file/d/([\w-]{20,80})/view", url)
    if m:
        return f"https://drive.google.com/file/d/{m.group(1)}/preview"
    m = re.fullmatch(r"https://vimeo\.com/(\d{6,12})(?:/([0-9a-f]{6,16}))?", url)
    if m:
        return f"https://player.vimeo.com/video/{m.group(1)}?" + (f"h={m.group(2)}&" if m.group(2) else "") + "dnt=1"
    m = re.fullmatch(r"https://www\.youtube\.com/watch\?v=([\w-]{11})", url)
    return "https://www.youtube-nocookie.com/embed/" + m.group(1) if m else None


VIDEO_LINK = ("a Google Drive link (https://drive.google.com/file/d/<file id>/view), a Vimeo link (https://vimeo.com/123456789) "
              "or a YouTube link (https://www.youtube.com/watch?v=...)")


def how_to(name):
    """🎬 The teacher's how-to videos (course/videos.py HOW_TO) for one name or a list of names: [{title, about, src, open, short}]."""
    from course import videos as V
    out = []
    for n in (name if isinstance(name, list) else [name] if name else []):
        v = V.HOW_TO.get(n)
        if v and not str(v.get("url") or "").strip():       # a place kept for a video the teacher has not recorded yet
            continue
        src = video_embed((v or {}).get("url"))
        if not src or not str(v.get("title") or "").strip():
            raise SystemExit(f"course/videos.py: HOW_TO[{n!r}] needs a title and {VIDEO_LINK}")
        out.append({"title": v["title"].strip(), "about": str(v.get("about") or "").strip(), "src": src, "open": v["url"], "short": str(v.get("short") or v["title"]).strip()})
    return out


def robot_intro():
    """🤖 The teacher's intro video on the home page's "Build your robot" card (course/videos.py ROBOT_INTRO), or None."""
    from course import videos as V
    v = getattr(V, "ROBOT_INTRO", None)
    if not v:
        return None
    src = video_embed(v.get("url"))
    if not src or not str(v.get("title") or "").strip():
        raise SystemExit(f"course/videos.py: ROBOT_INTRO needs a title and {VIDEO_LINK}")
    return {"title": v["title"].strip(), "about": str(v.get("about") or "").strip(), "src": src, "url": v["url"]}


def video_ideas(lessons):
    """🎬 Starter videos for lessons (course/videos.py): {lesson id: [{title, url, about}]}. A teacher turns them on."""
    from course import videos as V
    ids = {l["id"] for l in lessons}
    out = {}
    for lid, vids in V.SUGGESTED.items():
        if lid not in ids:
            raise SystemExit(f"course/videos.py: no lesson with the id {lid!r}")
        for v in vids:
            if set(v) != {"title", "url", "about"} or not all(str(v[k]).strip() for k in v):
                raise SystemExit(f"course/videos.py: {lid}: a video needs a title, a url and an about line: {v}")
            if not re.fullmatch(r"https://www\.youtube\.com/(watch\?v=|shorts/)[\w-]{11}", v["url"]):
                raise SystemExit(f"course/videos.py: {lid}: not a YouTube link (https://www.youtube.com/watch?v=...): {v['url']}")
        if len({v["url"] for v in vids}) != len(vids) or not 1 <= len(vids) <= 3:
            raise SystemExit(f"course/videos.py: {lid}: give 1-3 different videos")
        out[lid] = [dict(v) for v in vids]
    return out


def code_cards():
    """Code cards (course/code_cards.py): a card of code for each lesson of the robot course, checked against the
    lesson it comes from. A card whose code differs by motor kind gets one version for each (robot_help.BASES)."""
    from course import code_cards as CC, robot_help as RH
    C = CC.CODE_CARDS
    if not C:
        return None
    H, R = RH.ROBOT_HELP, getattr(rules, "ROBOT", None)
    problems, out, seen = [], [], set()
    by_id = {l["id"]: l for l in L.all_lessons()}

    def codes_in(v):                     # every piece of code a lesson shows, wherever it is in the file
        if isinstance(v, dict):
            for k, x in v.items():
                if k == "code" and isinstance(x, str):
                    yield x
                else:
                    yield from codes_in(x)
        elif isinstance(v, list):
            for x in v:
                yield from codes_in(x)
    commands = lambda text: set(re.findall(r"\b(?:basic|pins|input|music|radio|led|game|control|Math)\.\w+", text))
    basics = set()
    for b in (R or {}).get("basics", []):
        basics |= commands("\n".join(codes_in(by_id.get(b, {}))))
    words = lambda t: len(re.sub(r"[`*]", "", t).split())
    need = set((R or {}).get("basics", []) + [l for a in (R or {}).get("abilities", []) for l in a["lessons"]]) if R and R["course"] == C["course"] else set()
    for c in C["cards"]:
        lid, name = c["lesson"], c["name"]
        if lid in seen:
            problems.append(f"two cards for the lesson {lid!r}. One card for each lesson")
        seen.add(lid)
        lesson = by_id.get(lid)
        if not lesson or lesson.get("course", rules.DEFAULT_COURSE) != C["course"]:
            problems.append(f"card {name!r}: {lid!r} is not a lesson of the course {C['course']}")
            continue
        if c["job"] not in C["jobs"]:
            problems.append(f"card {name!r}: unknown job {c['job']!r}")
        code = ""
        if c.get("from_base"):
            code += H["bases"][c["from_base"]]["code"]
        if c.get("from_helper"):
            code += H["helpers"][c["from_helper"]]
        code = (code + c.get("code", "")).strip("\n") + "\n"
        versions = {}
        for base_id, base in H["bases"].items():
            v = code.replace("DigitalPin.TRIG", "DigitalPin." + base["trig"]).replace("DigitalPin.ECHO", "DigitalPin." + base["echo"])
            if base_id == "dc" and c.get("per_base"):       # a DC robot's moves take a speed, as in the Build help starters
                v = re.sub(r"(?<!def )\b(forward|backward|turn_left|turn_right)\(\)", r"\1(power)", v)
            versions[base_id] = v
        if not c.get("per_base") and len(set(versions.values())) > 1:
            problems.append(f"card {name!r}: the code differs by motor kind. Give it \"per_base\": True")
        for base_id, v in versions.items():
            try:
                compile(v, f"<card {name}>", "exec")
            except SyntaxError as e:
                problems.append(f"card {name!r} ({base_id}): {e}")
            if any(len(line) > 80 for line in v.split("\n")):
                problems.append(f"card {name!r}: a line of code is over 80 characters")
            if "TRIG" in v or "ECHO" in v:
                problems.append(f"card {name!r}: TRIG or ECHO was not given a pin")
        if len(code.split("\n")) > 50:
            problems.append(f"card {name!r}: over 50 lines of code. A card is small")
        known = commands("\n".join(codes_in(lesson))) | basics
        new = sorted(commands(code) - known)
        if new:
            problems.append(f"card {name!r} uses {', '.join(new)}, which the lesson {lid!r} never shows")
        if len(name) > 26 or words(c["does"]) > 16 or len(c["use"]) > 3 or any(words(u) > 18 for u in c["use"]):
            problems.append(f"card {name!r}: too long. A name is at most 26 letters, 'does' 16 words, and 3 tips of 18 words")
        card = {"id": lid, "lesson": lid, "icon": c["icon"], "name": name, "job": c["job"], "does": c["does"],
                "use": [md_inline(u) for u in c["use"]], "free": bool(c.get("free")), "base": c.get("base", "")}
        if c.get("per_base"):
            card["codes"] = versions
        else:
            card["code"] = code
        out.append(card)
    for lid in sorted(need - seen):
        problems.append(f"the lesson {lid!r} has no code card")
    if problems:
        raise SystemExit("course/code_cards.py problems:\n" + "\n".join("  " + x for x in problems))
    order = [l["id"] for l in L.all_lessons()]
    out.sort(key=lambda c: (not c["free"], order.index(c["lesson"])))          # the free card first, then lesson order
    return {"course": C["course"], "jobs": C["jobs"], "cards": out}


def robot_plan(cid, ids):
    """The course's robot plan (rules.ROBOT), checked: every lesson after the basics belongs to exactly one ability."""
    R = getattr(rules, "ROBOT", None)
    if not R or R["course"] != cid:
        return None
    ability_ids = [a["id"] for a in R["abilities"]]
    used = [l for a in R["abilities"] for l in a["lessons"]]
    problems = []
    for l in R["basics"] + used + [R["final"]["lesson"]]:
        if l not in ids:
            problems.append(f"{l!r} isn't a lesson in the {cid} plan")
    if len(set(used)) != len(used) or set(used) & set(R["basics"]) or R["final"]["lesson"] in used:
        problems.append("a lesson is in two places (basics, an ability, or the final)")
    if ids - set(R["basics"]) - set(used) - {R["final"]["lesson"]}:
        problems.append(f"lessons with no ability: {sorted(ids - set(R['basics']) - set(used) - {R['final']['lesson']})}")
    for a in R["abilities"]:
        if set(a.get("needs") or []) - set(ability_ids):
            problems.append(f"ability {a['id']!r} needs an ability that doesn't exist")
    for a in R["abilities"]:                               # "choose": how an ability's lessons differ, one entry for each lesson
        ch = a.get("choose")
        if ch and (sorted(o.get("lesson") for o in ch.get("options") or []) != sorted(a["lessons"]) or not ch.get("title")
                   or any(not o.get("best") or not o.get("points") for o in ch["options"])):
            problems.append(f"ability {a['id']!r}: 'choose' needs a title and one option (lesson, best, points) for each of its lessons")
    if set(R["final"]["needs"]) - set(ability_ids):
        problems.append("final.needs names an ability that doesn't exist")
    for c in R.get("challenges") or []:
        uses = (c.get("core") or []) + (c.get("must") or []) + (c.get("also") or [])
        if set(uses) - set(ability_ids) or set(uses) & set(R["final"]["needs"]) or len(set(uses)) != len(uses):
            problems.append(f"challenge {c['id']!r} lists an ability twice, one that doesn't exist, or one every robot has anyway")
        if uses and len(uses) < R["final"]["more"]:
            problems.append(f"challenge {c['id']!r} lists fewer abilities than the final lesson asks for, so nobody could pick it")
    if len({c["id"] for c in R.get("challenges") or []}) != len(R.get("challenges") or []):
        problems.append("two challenges have the same id")
    kinds = {"start": 3, "zone": 6, "wall": 6, "path": 2, "tape": 2, "thing": 5, "dim": 6, "ring": 4}
    for c in R.get("challenges") or []:                    # the brief: a map, the steps and the three checks
        where = f"challenge {c['id']!r}"
        if not c.get("story") or not (c.get("course") or {}).get("caption") or not (c.get("course") or {}).get("items"):
            problems.append(f"{where} needs a story and a course with a caption and items")
        for it in (c.get("course") or {}).get("items") or []:
            if kinds.get(it[0]) != len(it):
                problems.append(f"{where}: the course item {it!r} isn't one of {sorted(kinds)} with the right number of values")
        if not 3 <= len(c.get("steps") or []) <= 6 or len(c.get("pass_when") or []) != 3 or not c.get("setup"):
            problems.append(f"{where} needs 3 to 6 steps, exactly 3 pass_when checks and a setup list")
        texts = [c.get("story", "")] + list(c.get("steps") or []) + list(c.get("pass_when") or []) + list(c.get("level_up") or [])
        for o in c.get("options") or []:
            texts += [o.get("job", ""), o.get("station", "")]
            if o.get("ability") not in (c.get("core") or []):
                problems.append(f"{where}: the option {o.get('id')!r} needs an ability from the challenge's core list")
        if len({o["id"] for o in c.get("options") or []}) != len(c.get("options") or []):
            problems.append(f"{where}: two options have the same id")
        for t in texts:
            for sentence in re.split(r"(?<=[.?!])\s+", t):
                if len(sentence.split()) > 26:
                    problems.append(f"{where}: this sentence is over 26 words: {sentence!r}")
    if problems:
        raise SystemExit("rules.ROBOT problems:\n" + "\n".join("  " + p for p in problems))
    return {"basics": list(R["basics"]), "final": dict(R["final"]),
            "abilities": [{"id": a["id"], "icon": a["icon"], "name": a["name"], "blurb": a["blurb"], "lessons": list(a["lessons"]),
                           "needs": list(a.get("needs") or []), **({"choose": a["choose"]} if a.get("choose") else {})} for a in R["abilities"]],
            "challenges": [{"id": c["id"], "icon": c["icon"], "name": c["name"], "task": c["task"], "core": list(c.get("core") or []), "must": list(c.get("must") or []), "also": list(c.get("also") or []),
                            "story": c["story"], "course": c["course"], "steps": list(c["steps"]), "pass_when": list(c["pass_when"]),
                            "level_up": list(c.get("level_up") or []), "setup": list(c["setup"]), "options": list(c.get("options") or [])}
                           for c in R.get("challenges") or []]}


def lesson_photos():
    """The photos lesson steps can show (rules.LESSON_PHOTOS), packed in as data: links."""
    folder = ROOT / "hardware" / "vexiq" / "pictures" / "lab"
    out = {}
    for pid, p in (getattr(rules, "LESSON_PHOTOS", None) or {}).items():
        f = folder / f"{pid}.webp"
        if not f.exists():
            raise SystemExit(f"LESSON_PHOTOS: the photo {f.relative_to(ROOT)} is missing")
        if f.stat().st_size > 40 * 1024:
            raise SystemExit(f"LESSON_PHOTOS: {f.relative_to(ROOT)} is over 40 KB. Make it smaller: it is packed into Assets.gs")
        if not p.get("alt") or not p.get("title"):
            raise SystemExit(f"LESSON_PHOTOS: {pid!r} needs a title and an alt (what the photo shows, for a student who can't see it)")
        out[pid] = {"id": pid, "title": p["title"], "text": p.get("text", ""), "alt": p["alt"],
                    "picture": "data:image/webp;base64," + base64.b64encode(f.read_bytes()).decode("ascii")}
    return out


def step_picture(pic, where):
    """A step's picture. `type: mounts` shows printed robot mounts by id; the ids must be in rules.ROBOT_BODY.
    `type: photo` shows photos by id (rules.LESSON_PHOTOS), and after them any printed mounts listed in `mounts:`."""
    if not isinstance(pic, dict) or pic.get("type") not in ("mounts", "photo"):
        return pic
    body = robot_body() or {"mounts": []}
    known = {m["id"]: m for m in body["mounts"]}
    if pic["type"] == "photo":
        photos = getattr(rules, "LESSON_PHOTOS", None) or {}
        missing = [i for i in pic.get("show") or [] if i not in photos] + [i for i in pic.get("mounts") or [] if i not in known]
        if missing or not pic.get("show"):
            raise SystemExit(f"{where}: picture type photo needs 'show:' with ids from rules.LESSON_PHOTOS, and 'mounts:' ids from rules.ROBOT_BODY (unknown: {missing})")
        return {"type": "photo", "caption": pic.get("caption", ""), "show": list(pic["show"]), "mounts": list(pic.get("mounts") or [])}
    missing = [i for i in pic.get("show") or [] if i not in known]
    if missing or not pic.get("show"):
        raise SystemExit(f"{where}: picture type mounts needs 'show:' with mount ids from rules.ROBOT_BODY (unknown: {missing})")
    return {"type": "mounts", "caption": pic.get("caption", ""), "show": list(pic["show"])}       # the lesson page adds the mounts themselves


def wires_picture(take, also=()):
    """The "Which wire?" picture for a wiring step: the kinds to use (marked), then the kinds not to mix them up with."""
    if not take:
        return None
    kinds = list(take) + [k for k in also if k not in take]
    if set(kinds) == set(rules.CLIP_WIRES):                      # the three alligator wires, always in the same order
        kinds = list(rules.CLIP_WIRES)
    return {"type": "wires", "wires": [dict(rules.WIRES[k], id=k, take=k in take) for k in kinds]}


def breadboard_data(b):
    """A step's wiring picture, ready for client/lib/breadboard.js (the checks stay behind)."""
    if not b:
        return None
    out = {"steps": L.breadboard_steps(b), "caption": md_inline(b.get("caption", ""))}
    if b.get("board") is False or b.get("board") == "driver":
        out["board"] = b["board"]
    if b.get("mb_title"):
        out["mb_title"] = b["mb_title"]
    return out


# ---------------------------------------------------------------- CSS and JavaScript
def read(path) -> str:
    return (CLIENT / path).read_text(encoding="utf-8")


def build_assets() -> dict:
    styles = read("css/base.css") + "\n" + read("css/theme.css") + "\n" + read("css/simple.css")
    app = "\n".join([
        read("lib/sfx.js"), read("lib/prefs.js"), read("lib/bugs.js"), read("shim.js"), read("lib/avatar.js"), read("lib/rewards.js"), read("lib/breadboard.js"), read("lib/driverboard.js"), read("lib/schematic.js"), read("lib/visuals.js"), read("lib/lab.js"), read("lib/duecal.js"), read("lib/screen.js"), read("lib/game.js"), read("lib/circuit.js"), read("lib/blocks.js"), read("lib/translate.js"), read("lib/pixel.js"), read("lib/nudge.js"), read("lib/review.js"),
        "window.__runMap = function () {\n" + read("lib/map.js") + "\n};",
        "window.__runProfile = function () {\n" + read("lib/profile.js") + "\n};",
        read("pages.js"), read("lib/simple.js"), read("lesson.js"),
    ])
    packed = {k: pack_text(v) for k, v in {"styles": styles, "app": app}.items()}
    return {"Assets.gs": "// GENERATED by tools/build.py: the site's CSS and JavaScript, gzip-compressed. Don't edit.\n"
                         "var ASSETS_GZ = {\n" + ",\n".join(json.dumps(k) + ": " + json.dumps(v) for k, v in packed.items()) + "\n};\n"}       # one line each: no line gets too long to paste


PICTURE_HOLDERS = ("robot_body", "robot_help", "photos")
MAX_FILE_KB = 800


def take_pictures(data):
    """Move the packed pictures out of the data: {name: "data:image/..."}; the data keeps "pic:<name>".
    They go in Assets.gs. With them, Data.gs passed 1 MB and was cut short when pasted into the editor
    (a syntax error on its one long line). The server puts them back for the pages that show them (pictured_)."""
    pictures = {}

    def walk(v, path):
        if isinstance(v, str) and v.startswith("data:image/"):
            pictures[path] = v
            return "pic:" + path
        if isinstance(v, dict):
            return {k: walk(x, f"{path}.{k}") for k, x in v.items()}
        if isinstance(v, list):
            return [walk(x, f"{path}.{i}") for i, x in enumerate(v)]
        return v

    for key in PICTURE_HOLDERS:
        if data.get(key):
            data[key] = walk(data[key], key)
    return pictures


def js_lines(value, name):
    """`var name = {...};` as JavaScript with one entry on each line (lessons: one lesson on each line), so no line
    is enormous and a syntax error names a line that can be found."""
    dump = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":"))
    rows = []
    for k, v in value.items():
        if k == "lessons" and isinstance(v, dict):
            rows.append(dump(k) + ":{\n" + ",\n".join(dump(i) + ":" + dump(x) for i, x in v.items()) + "\n}")
        else:
            rows.append(dump(k) + ":" + dump(v))
    return f"var {name} = {{\n" + ",\n".join(rows) + "\n};\n"


def pack_text(text: str) -> str:
    """gzip of the text itself, as web-safe base64. The page hands the code to the browser like
    this and the browser unpacks it (DecompressionStream), so the server never unpacks or re-encodes it."""
    return base64.urlsafe_b64encode(gzip.compress(text.encode("utf-8"), 9, mtime=0)).decode("ascii")


def pack(value) -> str:
    raw = json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return base64.b64encode(gzip.compress(raw, 9, mtime=0)).decode("ascii")


def stamp(files):
    """Every .gs file gets a fingerprint of its own content, and Code.gs knows what each should be.
    The app can then say which file is missing, cut short while pasting, or out of date."""
    expect = {}
    for name in sorted(files):
        if name == "Code.gs":
            continue
        key = name[:-3]
        h = hashlib.sha1(files[name].encode("utf-8")).hexdigest()[:10]
        expect[key] = h
        files[name] += f"\nvar BUILD_STAMPS = BUILD_STAMPS || {{}};\nBUILD_STAMPS[{json.dumps(key)}] = {json.dumps(h)};\n"
    code_hash = hashlib.sha1(files["Code.gs"].encode("utf-8")).hexdigest()[:10]
    files["Code.gs"] += (f"var BUILD_ID = {json.dumps(code_hash)};\nvar BUILD_EXPECT = {json.dumps(expect)};\n"
                         f"var BUILD_FILES = {json.dumps(sorted(files))};\n"
                         f"var BUILD_SCOPES = {json.dumps(OAUTH_SCOPES)};\n")


def main():
    code = "\n".join(p.read_text(encoding="utf-8") for p in sorted((ROOT / "apps_script" / "server").glob("*.js")))
    data = build_data()
    pictures = take_pictures(data)
    files = {"Code.gs": code,
             "Data.gs": "// GENERATED by tools/build.py from course/. Don't edit.\n" + js_lines(data, "DATA"),
             "Screens.gs": "// GENERATED by tools/build.py from course/simple/: the no-scroll versions of lessons. Don't edit.\n" + js_lines(simple_data(), "SCREENS")}
    files.update(build_assets())
    files["Assets.gs"] += "// The pictures for the robot pages (the server puts them into the page data: pictured_).\n" + js_lines(pictures, "PICTURES")
    for name, text in files.items():
        kb = len(text.encode("utf-8")) // 1024
        if kb > MAX_FILE_KB:
            sys.exit(f"{name} is {kb} KB. Over about 1 MB a file is cut short when pasted into the Apps Script editor. "
                     f"Keep each under {MAX_FILE_KB} KB: shrink a picture or move data to another file.")
    stamp(files)
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    for name, text in files.items():
        (OUT / name).write_text(text, encoding="utf-8")
    (OUT / "INSTALL.md").write_text(install_md(files), encoding="utf-8")
    for name in sorted(files):
        print(f"  {name:10} {len(files[name]) / 1000:6.0f} KB")
    print(f"Built {len(data['lessons'])} lesson(s) into {OUT}")


OAUTH_SCOPES = [
    "https://www.googleapis.com/auth/drive",
    "https://www.googleapis.com/auth/script.external_request",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/classroom.courses.readonly",
    "https://www.googleapis.com/auth/classroom.rosters.readonly",
    "https://www.googleapis.com/auth/classroom.profile.emails",
    "https://www.googleapis.com/auth/classroom.coursework.students",     # post assignments and draft grades (48_classroom_push.js)
    "https://www.googleapis.com/auth/classroom.topics",                  # the "Robot Build" topic that groups the robot assignments
]


def install_md(files):
    scopes = ",\n".join(f'    "{x}"' for x in OAUTH_SCOPES)
    gs = sorted(n for n in files if n.endswith(".gs"))
    rows = "\n".join(f"| `{n}` | Script (+ → Script), name it `{n[:-3]}` | {len(files[n]) // 1000} KB |" for n in gs)
    return f"""# Installing Maker Lab in Google Apps Script

These files are **generated** by `python tools/build.py`. Don't edit them here: change the lessons
(`course/lessons/`) or the code in the repository and build again.

## 1. Make the project (your teacher account)

1. Go to <https://script.google.com/home/projects/create> in Chrome, signed in to your school account.
2. Rename it **micro:bit Maker Lab** (click "Untitled project").
3. Add one **Script** file for each row below. Click **+** next to "Files", choose **Script**, and type the name
   exactly (Apps Script adds `.gs`). Open the file from this folder, select all, copy, and paste it in.
   `Code.gs` already exists: replace what's in it.

| File | Add it as | Size |
|---|---|---|
{rows}

   **Updating from a version before the no-scroll lessons?** `Screens.gs` is new: add it as a Script file named `Screens`.

   **Updating from the earlier version?** Delete the old `Pages1` file (and any `Styles`, `App` or `Editor` HTML files).

4. Press **Ctrl+S**.

## 2. Settings (one time)

1. Click the **gear (Project Settings)**, tick **Show "appsscript.json" manifest file in editor**, then
   open `appsscript.json` and replace it with:

```json
{{
  "timeZone": "America/New_York",
  "runtimeVersion": "V8",
  "exceptionLogging": "STACKDRIVER",
  "webapp": {{ "executeAs": "USER_DEPLOYING", "access": "DOMAIN" }},
  "dependencies": {{
    "enabledAdvancedServices": [{{ "userSymbol": "Classroom", "serviceId": "classroom", "version": "v1" }}]
  }},
  "oauthScopes": [
{scopes}
  ]
}}
```

2. Open `Code.gs`, choose **setup** in the function menu at the top, and press **Run**. Allow access when Google
   asks ("Advanced → Go to micro:bit Maker Lab" if it warns you). It makes the **Maker Lab data** folder in your Drive.

## 3. Deploy

1. **Deploy → New deployment**. Gear → **Web app**.
2. **Execute as: Me**. **Who has access: Anyone within** your school.
3. **Deploy**, then copy the **Web app URL** (it ends in `/exec`).

Open it yourself first: you're the teacher, so you'll see **My classes**. Make a class (or import from Google
Classroom), assign lessons, then share the address and the class's join code. Students code in **MakeCode**
(makecode.microbit.org) in a second tab and turn in their MakeCode **share link** at the end of each lesson.

## Updating later

Paste the new files over the old ones, save, then **Deploy → Manage deployments → ✏️ → Version: New version →
Deploy**. The web address stays the same and student work is kept (it lives in your Drive, not in the code).

## If something "isn't allowed"

Maker Lab says this when Google has not given the script a permission it needs (for example, making a topic in
Google Classroom). In the Apps Script editor:

1. Open `appsscript.json` and check it matches the one in section 2, including the last line of `oauthScopes`. Press **Ctrl+S**.
2. Open `Code.gs`, choose **resetPermissions** in the function menu, and press **Run**. This only makes Google forget
   what the script was allowed to do. No data, classes or student work change.
3. Choose **checkInstall** and press **Run**. Google asks you to allow access again. Allow **everything** it lists.
   If it shows a list with boxes, tick every box (or **Select all**).
4. Look at the log under the code: every line should start with ✅. A line with ❌ says what Google answered.
5. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy.** Not "New deployment": that makes a second
   web address, and the old address keeps the old permissions.

## Where the data lives

* **My Drive → Maker Lab data → students**: one small file per student (their work, XP, robot).
* **Maker Lab data → config.json**: your classes, assignments, videos, feedback and bonus XP.
* **Maker Lab data → summary.json**: the gradebook's quick copy, rebuilt as students work.
"""


if __name__ == "__main__":
    main()
