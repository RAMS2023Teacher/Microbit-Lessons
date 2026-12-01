"""Rewrite build steps in a lesson file without touching the rest of it (comments, code blocks and layout stay).

    python tools/set_steps.py course/lessons/06-dodge-the-drop.yaml changes.yaml

changes.yaml is a list, one entry per step to change (steps count from 1):

    - step: 2
      say: |                    # the new instruction: 2-3 paragraphs, blank line between them
        A **while loop** repeats ...

        Type this code ...
      drop: [do, tip]           # optional: keys to remove from the step
      set:                      # optional: keys to add or replace (any step key: test, ask, tip, what, ...)
        test: [It shows 0 to 4]

`say` replaces the old one (and the old `do` list is always removed: the action is the last paragraph of `say`).
Then run python tools/build.py: it checks the writing rules in docs/LESSONS.md.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

import yaml


def block_say(text: str) -> list[str]:
    out = ["    say: |"]
    for line in text.strip("\n").split("\n"):
        out.append(("      " + line).rstrip())
    return out


def dump_key(key: str, value) -> list[str]:
    raw = yaml.safe_dump({key: value}, allow_unicode=True, sort_keys=False, width=1000, default_flow_style=False).rstrip("\n")
    return ["    " + line if line else "" for line in raw.split("\n")]


def step_spans(lines: list[str]) -> list[tuple[int, int]]:
    """(start, end) line ranges of each build step: '  - ' items under 'build:' until the next top-level key."""
    start = next(i for i, l in enumerate(lines) if l.rstrip() == "build:")
    spans, cur = [], None
    for i in range(start + 1, len(lines)):
        l = lines[i]
        if l and not l.startswith(" ") and not l.startswith("#"):       # next top-level key
            break
        if l.startswith("  - "):
            if cur is not None:
                spans.append((cur, i))
            cur = i
    else:
        i = len(lines)
    if cur is not None:
        spans.append((cur, i))
    out = []
    for a, b in spans:                                                   # don't swallow trailing blank lines
        while b > a + 1 and not lines[b - 1].strip():
            b -= 1
        out.append((a, b))
    return out


def key_ranges(step: list[str]) -> dict[str, tuple[int, int]]:
    """Where each step key's lines are, inside one step (keys sit at indent 4; the first line is '  - key: ...')."""
    keys, order = {}, []
    for i, l in enumerate(step):
        m = re.match(r"^(?:  - |    )([a-z_]+):", l)
        if m and (i == 0 or l.startswith("    ") and not l.startswith("     ")):
            order.append((m.group(1), i))
    for k, (name, i) in enumerate(order):
        end = order[k + 1][1] if k + 1 < len(order) else len(step)
        keys[name] = (i, end)
    return keys


def apply(path: Path, changes: list[dict]) -> None:
    lines = path.read_text(encoding="utf-8").split("\n")
    spans = step_spans(lines)
    for ch in sorted(changes, key=lambda c: -c["step"]):               # from the bottom, so earlier spans stay valid
        a, b = spans[ch["step"] - 1]
        step = lines[a:b]
        step[0] = "    " + step[0][4:]                                    # treat every key the same, put the dash back after
        drop = set(ch.get("drop") or []) | {"do"} | ({"say"} if "say" in ch else set()) | set((ch.get("set") or {}).keys())
        rng = key_ranges(step)
        keep = [l for i, l in enumerate(step) if not any(s <= i < e for k, (s, e) in rng.items() if k in drop)]
        rng = key_ranges(keep)
        insert_at = rng["title"][1] if "title" in rng else 1
        new = (block_say(ch["say"]) if "say" in ch else [])
        keep[insert_at:insert_at] = new
        for k, v in (ch.get("set") or {}).items():
            keep.extend(dump_key(k, v))
        keep[0] = "  - " + keep[0][4:]
        lines[a:b] = keep
    text = "\n".join(lines)
    yaml.safe_load(text)                                                 # check it before writing: never save a broken file
    path.write_text(text, encoding="utf-8")


if __name__ == "__main__":
    p, c = Path(sys.argv[1]), Path(sys.argv[2])
    apply(p, yaml.safe_load(c.read_text(encoding="utf-8")))
    yaml.safe_load(p.read_text(encoding="utf-8"))                       # still valid YAML
    print("updated", p)
