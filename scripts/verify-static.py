"""Check staged assets, subpath resolution, anonymous HTML and deployment boundary."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import base64
import hashlib
import re

root = Path(__file__).resolve().parents[1]
stage = root / '.tmp' / 'pages'
assert (stage / 'ai-governance-toolkit/index.html').is_file(), 'Run package-pages.py first'
errors = []
class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.links=[]; self.ids=[]; self.attributes=[]
    def handle_starttag(self, tag, attrs):
        data=dict(attrs); self.attributes.append((tag,data))
        if data.get('id'): self.ids.append(data['id'])
        for key in ['src','href']:
            if key in data: self.links.append(data[key])
for file in stage.rglob('*.html'):
    page=Page();page.feed(file.read_text(encoding='utf-8'))
    if len(page.ids)!=len(set(page.ids)): errors.append(f'Duplicate IDs: {file.relative_to(stage)}')
    for value in page.links:
        url=urlsplit(value)
        if url.scheme or url.netloc or not url.path: continue
        if url.path.startswith('/'):
            errors.append(f'Root-relative resource: {value}');continue
        target=(file.parent/unquote(url.path)).resolve()
        if not target.is_relative_to(stage.resolve()) or not target.exists():
            errors.append(f'Missing local resource: {file.relative_to(stage)} -> {value}')
for file in (stage/'ai-governance-toolkit').glob('*.mjs'):
    for module in re.findall(r"from\s+['\"]([^'\"]+)['\"]",file.read_text(encoding='utf-8')):
        if not (file.parent/module).is_file(): errors.append(f'Missing module: {module}')
for denied in ['.git','.github','scripts','tests','private','source-documents','conversation-exports']:
    if (stage/denied).exists(): errors.append(f'Unexpected published directory: {denied}')
tool=Page();tool.feed((stage/'ai-governance-toolkit/index.html').read_text(encoding='utf-8'))
meta={a.get('name') or a.get('property'):a.get('content') for tag,a in tool.attributes if tag=='meta'}
for key in ['description','og:title','og:description','og:image']:
    if not meta.get(key): errors.append(f'Missing metadata: {key}')
if "connect-src 'none'" not in meta.get(None,''):
    csp=[a.get('content','') for tag,a in tool.attributes if tag=='meta' and a.get('http-equiv')=='Content-Security-Policy']
    if not csp or "connect-src 'none'" not in csp[0]: errors.append('Missing network connection restriction')
sizer=(stage/'ai-hardware-sizer/index.html').read_text(encoding='utf-8')
digest=base64.b64encode(hashlib.sha256(re.search(r'<script>(.*?)</script>',sizer,re.S).group(1).encode()).digest()).decode()
if f"'sha256-{digest}'" not in sizer: errors.append(f'Sizer CSP hash is stale, expected sha256-{digest}')
print(f'Checked {len(list(stage.rglob("*.html")))} staged HTML pages and subpath resources')
for error in errors: print(error)
raise SystemExit(bool(errors))
