#!/usr/bin/env python3
"""Build the single-file Book Vision reader.

Vision 1 (lessons 1–4) and Vision 2 (lesson 5) are embedded as UTF-8 base64
in one JSON payload, together with the shell CSS/JS. The result works from a
local folder or any static host.
"""

from __future__ import annotations

import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CONTENT_DIR = ROOT / "content"
TEMPLATE = ROOT / "src" / "index.template.html"
EMBED_CSS = ROOT / "src" / "lesson.embed.css"
BRIDGE_JS = ROOT / "src" / "lesson.bridge.js"
STYLE_DIR = ROOT / "src" / "styles"
SCRIPT_DIR = ROOT / "src" / "js"
OUTPUT = ROOT / "index.html"
DEBUG_DIR = ROOT / "src"

LESSONS = {
    "1": (CONTENT_DIR / "lesson-1.html", "v1"),
    "2": (CONTENT_DIR / "lesson-2.html", "v1"),
    "3": (CONTENT_DIR / "lesson-3.html", "v1"),
    "4": (CONTENT_DIR / "lesson-4.html", "v1"),
    "5": (CONTENT_DIR / "lesson-5.html", "v2"),
}


def read_many(directory: Path, pattern: str) -> str:
    parts = [path.read_text(encoding="utf-8") for path in sorted(directory.glob(pattern))]
    if not parts:
        raise SystemExit(f"No {pattern} files found in {directory}")
    return "\n\n".join(parts)


def prepare_lesson(path: Path, embed_css: str, bridge_js: str, theme_family: str) -> str:
    lesson = path.read_text(encoding="utf-8")

    # Each book uses its own lesson theme names. Tell the bridge which family
    # it is inside so the shell palette can be translated correctly.
    lesson = lesson.replace("<body ", f'<body data-vision-theme="{theme_family}" ', 1)

    # The app is deliberately white-free. Soften the two pure-white highlights
    # in the original lessons so their glass sheen matches the new palette.
    lesson = lesson.replace("rgba(255,255,255", "rgba(190,255,240")
    lesson = lesson.replace(' <span style="opacity:.6;font-size:.7rem">v3</span>', "")

    if "</head>" not in lesson or "</body>" not in lesson:
        raise SystemExit(f"{path.name} does not look like a complete HTML file.")

    lesson = lesson.replace(
        "</head>",
        '<style id="vision-embed-style">\n' + embed_css + "\n</style>\n</head>",
        1,
    )
    lesson = lesson.replace(
        "</body>",
        '<script id="vision-bridge">\n' + bridge_js + "\n</script>\n</body>",
        1,
    )
    return lesson


def main() -> None:
    embed_css = EMBED_CSS.read_text(encoding="utf-8")
    bridge_js = BRIDGE_JS.read_text(encoding="utf-8")
    template = TEMPLATE.read_text(encoding="utf-8")
    styles = read_many(STYLE_DIR, "*.css")
    scripts = read_many(SCRIPT_DIR, "*.js")

    payloads: dict[str, str] = {}
    for number, (source, theme_family) in LESSONS.items():
        if not source.exists():
            raise SystemExit(f"Missing lesson source: {source}")
        lesson = prepare_lesson(source, embed_css, bridge_js, theme_family)
        payloads[number] = base64.b64encode(lesson.encode("utf-8")).decode("ascii")
        debug = DEBUG_DIR / f"lesson-{number}.embedded.html"
        debug.write_text(lesson, encoding="utf-8")
        print(f"Embedded lesson {number}: {lesson.partition('<title>')[2].partition('</title>')[0]} ({len(lesson) / 1024:.1f} KB)")

    replacements = {
        "__LESSONS_B64__": json.dumps(payloads, separators=(",", ":")),
        "__STYLES__": styles,
        "__APP_JS__": scripts,
    }
    for key, value in replacements.items():
        if key not in template:
            raise SystemExit(f"Template is missing the {key} placeholder.")
        template = template.replace(key, value)

    OUTPUT.write_text(template, encoding="utf-8")
    print(f"Built {OUTPUT.name}: {OUTPUT.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
