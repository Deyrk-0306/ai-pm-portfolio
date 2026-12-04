from pathlib import Path
import json
root = Path(__file__).resolve().parents[1]
documents = {p.relative_to(root).as_posix(): p.read_text(encoding="utf-8") for p in sorted(root.rglob("*.md")) if not any(part in {".git", ".tmp", "node_modules"} for part in p.relative_to(root).parts)}
(root / "assets/documents.json").write_text(json.dumps(documents, ensure_ascii=False, indent=2, sort_keys=True), encoding="utf-8")
print(f"Bundled {len(documents)} Markdown documents")
