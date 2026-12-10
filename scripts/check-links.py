"""Check that relative links and images in every Markdown file resolve.

Existing checks (verify-static.py) only inspect the staged HTML, so broken
relative links in README / case studies only surface after a reader clicks them.
This guard runs on every push and pull request instead.

Rules:
- http(s), mailto, tel and pure anchors are ignored.
- Query strings and #anchors are stripped before resolution.
- A link to a directory counts as valid when the directory exists.
"""

from pathlib import Path
from urllib.parse import unquote, urlsplit
import re

root = Path(__file__).resolve().parents[1]
SKIP_DIRS = {".git", ".github", ".tmp", "node_modules", "assets"}  # assets = binary bundles
LINK = re.compile(r"!?\[[^\]]*\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")


def is_external(value: str) -> bool:
    parts = urlsplit(value)
    return bool(parts.scheme or parts.netloc) or value.startswith(("#", "mailto:", "tel:"))


def resolve(source: Path, value: str):
    parts = urlsplit(value)
    target = unquote(parts.path)
    if not target:
        return None
    return (source.parent / target).resolve()


errors = []
checked = 0

for path in sorted(root.rglob("*.md")):
    rel_parts = path.relative_to(root).parts
    if any(part in SKIP_DIRS for part in rel_parts[:-1]):
        continue
    text = path.read_text(encoding="utf-8")
    for raw in LINK.findall(text):
        if is_external(raw):
            continue
        target = resolve(path, raw)
        if target is None:
            continue
        checked += 1
        rel = path.relative_to(root).as_posix()
        if not target.exists():
            errors.append(f"{rel} -> missing: {raw}")
            continue
        try:
            target.relative_to(root)
        except ValueError:
            errors.append(f"{rel} -> escapes repository: {raw}")

print(f"Checked {checked} relative Markdown links across {len(list(root.rglob('*.md')))} files")
for error in errors:
    print(error)
raise SystemExit(bool(errors))
