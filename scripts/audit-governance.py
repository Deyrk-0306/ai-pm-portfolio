"""Heuristic publication gate. Does not replace manual or legal review."""
from pathlib import Path
import hashlib
import json
import re
import subprocess

root = Path(__file__).resolve().parents[1]
scope = root / 'ai-governance-toolkit'
tracked = subprocess.check_output(['git', 'ls-files', '-co', '--exclude-standard', '-z'], cwd=root).decode().split('\0')
patterns = {
    'internal_control_id': re.compile(r'\b[PF]-(?:AIGC|AIC|ITD|PDPC|QMC)-[A-Za-z0-9*]+'),
    'credential_signature': re.compile(r'(?:ghp_|github_pat_|sk-proj-)[A-Za-z0-9_]{15,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'),
}
identifiers = re.compile(r'國泰|冠捷|嘉捷|北榮|彰基|Cathay|TPV|余政襄|Cheng-Hsiang', re.I)
policy = json.loads((root / 'scripts' / 'public-binaries.json').read_text(encoding='utf-8'))
findings = []
counts = {'repository_files': 0, 'anonymous_files': 0, 'text_files': 0, 'reviewed_binaries': 0}
for relative in sorted(set(filter(None, tracked))):
    path = root / relative
    if not path.is_file():
        continue
    counts['repository_files'] += 1
    anonymous = path.is_relative_to(scope)
    if anonymous:
        counts['anonymous_files'] += 1
    if path.suffix.lower() in {'.pdf', '.jpg', '.png', '.mp4'}:
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        if policy.get(relative, {}).get('sha256') != digest:
            findings.append([relative, 'unreviewed_binary'])
        else:
            counts['reviewed_binaries'] += 1
        continue
    try:
        text = path.read_text(encoding='utf-8')
    except UnicodeDecodeError:
        findings.append([relative, 'unexpected_binary'])
        continue
    counts['text_files'] += 1
    for label, pattern in patterns.items():
        if pattern.search(text):
            findings.append([relative, label])
    if anonymous and identifiers.search(text):
        findings.append([relative, 'institution_or_person_identifier'])
    if anonymous and path.suffix.lower() in {'.doc', '.docx', '.xlsx', '.pptx', '.pdf'}:
        findings.append([relative, 'source_attachment_not_allowed'])
print(json.dumps({'scan': counts, 'findings': findings, 'note': 'Known-pattern and binary-integrity checks only. Existing public biography is outside anonymous scope.'}, ensure_ascii=False, indent=2))
raise SystemExit(bool(findings))
