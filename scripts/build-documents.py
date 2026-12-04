from pathlib import Path
import json
root = Path(__file__).resolve().parents[1]
documents = {p.relative_to(root).as_posix(): p.read_text(encoding="utf-8") for p in root.rglob("*.md") if ".git" not in p.parts}
(root / "assets/documents.json").write_text(json.dumps(documents, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Bundled {len(documents)} Markdown documents")
