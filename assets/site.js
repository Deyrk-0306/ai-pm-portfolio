'use strict';
(() => {
  const root = document.documentElement;
  const language = document.querySelector('#language');
  const theme = document.querySelector('#theme');
  const nodes = [...document.querySelectorAll('[data-en]')];
  const links = [...document.querySelectorAll('[data-href-en]')];
  const chineseLinks = new Map(links.map(link => [link, link.getAttribute('href')]));
  const chinese = new Map(nodes.map(node => [node, node.innerHTML]));
  const storage = { get(key) { try { return localStorage.getItem(key); } catch { return null; } }, set(key, value) { try { localStorage.setItem(key, value); } catch {} } };
  function setLanguage(value) {
    root.lang = value === 'en' ? 'en' : 'zh-Hant';
    nodes.forEach(node => { if (root.lang === 'en') node.textContent = node.dataset.en; else node.innerHTML = chinese.get(node); });
    links.forEach(link => link.setAttribute('href', root.lang === 'en' ? link.dataset.hrefEn : chineseLinks.get(link)));
    language.textContent = root.lang === 'en' ? '中文' : 'EN';
    language.setAttribute('aria-label', root.lang === 'en' ? '切換繁體中文' : 'Switch to English');
    updateThemeLabel();
    storage.set('cy-language', root.lang);
  }
  function updateThemeLabel() {
    const dark = root.dataset.theme === 'dark';
    theme.setAttribute('aria-pressed', String(dark));
    theme.setAttribute('aria-label', root.lang === 'en' ? `Switch to ${dark ? 'light' : 'dark'} mode` : `切換${dark ? '淺' : '深'}色模式`);
    document.querySelector('meta[name="theme-color"]').content = dark ? '#111a17' : '#f8faf9';
  }
  root.dataset.theme = storage.get('cy-theme') === 'dark' ? 'dark' : 'light';
  setLanguage(storage.get('cy-language'));
  language.addEventListener('click', () => setLanguage(root.lang === 'en' ? 'zh-Hant' : 'en'));
  theme.addEventListener('click', () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; storage.set('cy-theme', root.dataset.theme); updateThemeLabel(); });
  document.querySelector('#year').textContent = new Date().getFullYear();

  const dialog = document.querySelector('#document-dialog');
  const content = document.querySelector('#document-content');
  const source = document.querySelector('#document-source');
  let documents;
  let currentPath = '';
  let returnFocus;
  const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
  function resolveLink(raw, path) {
    try {
      const url = new URL(raw, `https://github.com/Deyrk-0306/ai-pm-portfolio/blob/main/${path}`);
      const prefix = 'https://github.com/Deyrk-0306/ai-pm-portfolio/blob/main/';
      if (url.href.startsWith(prefix) && !url.pathname.endsWith('.md')) {
        return new URL(raw, new URL(path, new URL('./', window.location.href))).href;
      }
      return ['https:', 'http:', 'mailto:'].includes(url.protocol) ? url.href : '#';
    } catch { return '#'; }
  }
  function inline(value, path) {
    return escape(value)
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => `<a href="${escape(resolveLink(url.replaceAll('&amp;', '&'), path))}">${label}</a>`)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/&lt;br\s*\/?&gt;/gi, '<br>');
  }
  function diagram(path, block) {
    let items;
    let note;
    if (path === 'case-studies/high-compliance-audit-agent.md') {
      items = ['跨表整併與切分', '35／15 調優與隔離驗證', '凍結 V5／450 例盲測', '風險分層人工覆核', '金標準與變更記錄'];
      note = '五階段閉環：覆核結果供下一個獨立實驗版本使用，不回看修改本輪盲測。最終 Blind-450 準確率尚未定案。';
    } else if (path === 'case-studies/voice-to-form-agent.md' || path === 'docs/ARCHITECTURE_AND_CASE_STUDY.md') {
      items = ['記憶體串流／安全喚起', 'VAD／ASR／術語校正', '19 欄位抽取與事實補齊', '人工確認表單', '列印與隔離匯出'];
      note = '摘要模型異常時依序切換 Nemotron、Breeze 與規則保底；模型品質與延遲不保證相同。完整分支見下方 Mermaid 原始圖，亦可開啟互動路由展示。';
    } else {
      return `<pre><code>${escape(block.join('\n'))}</code></pre>`;
    }
    return `<p class="document-note">${escape(note)}</p><ol class="workflow-diagram">${items.map((item, i) => `<li><small>${String(i + 1).padStart(2, '0')}</small>${escape(item)}</li>`).join('')}</ol><details><summary>查看 Mermaid 原始流程圖</summary><pre><code>${escape(block.join('\n'))}</code></pre></details>`;
  }
  function markdown(text, path) {
    const lines = text.replaceAll('\r', '').split('\n');
    const result = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line.trim()) continue;
      if (line.startsWith('```')) {
        const type = line.slice(3).trim(); const block = [];
        while (++i < lines.length && !lines[i].startsWith('```')) block.push(lines[i]);
        result.push(type === 'mermaid' ? diagram(path, block) : `<pre><code>${escape(block.join('\n'))}</code></pre>`); continue;
      }
      const heading = /^(#{1,6})\s+(.+)$/.exec(line);
      if (heading) { const level = Math.min(heading[1].length, 3); result.push(`<h${level}>${inline(heading[2], path)}</h${level}>`); continue; }
      if (/^\s*---+\s*$/.test(line)) { result.push('<hr>'); continue; }
      if (line.startsWith('|') && lines[i + 1]?.match(/^\|[\s:|\-]+\|$/)) {
        const cells = row => row.split('|').slice(1, -1);
        result.push(`<div class="table-scroll"><table><thead><tr>${cells(line).map(cell => `<th>${inline(cell.trim(), path)}</th>`).join('')}</tr></thead><tbody>`); i++;
        while (lines[i + 1]?.startsWith('|')) result.push(`<tr>${cells(lines[++i]).map(cell => `<td>${inline(cell.trim(), path)}</td>`).join('')}</tr>`);
        result.push('</tbody></table></div>'); continue;
      }
      if (/^\s*>/.test(line)) { result.push(`<blockquote>${inline(line.replace(/^\s*>\s?/, ''), path)}</blockquote>`); continue; }
      if (/^\s*[-*]\s/.test(line)) {
        const items = [line]; while (/^\s*[-*]\s/.test(lines[i + 1] || '')) items.push(lines[++i]);
        result.push(`<ul>${items.map(item => `<li>${inline(item.replace(/^\s*[-*]\s/, ''), path)}</li>`).join('')}</ul>`); continue;
      }
      if (/^\s*\d+\.\s/.test(line)) { result.push(`<p>${inline(line, path)}</p>`); continue; }
      result.push(`<p>${inline(line, path)}</p>`);
    }
    return result.join('\n');
  }
  async function showDocument(path, trigger) {
    returnFocus = trigger || returnFocus;
    currentPath = path;
    source.href = `https://github.com/Deyrk-0306/ai-pm-portfolio/blob/main/${path}`;
    content.textContent = root.lang === 'en' ? 'Opening project notes…' : '正在開啟專案筆記…';
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    try {
      if (!documents) { const response = await fetch('assets/documents.json'); if (!response.ok) throw new Error('Unavailable'); documents = await response.json(); }
      if (!documents[path]) throw new Error('Not found');
      content.innerHTML = markdown(documents[path], path);
    } catch {
      content.textContent = root.lang === 'en' ? 'These notes are available on GitHub. Use the source link below to read them.' : '請使用下方的 GitHub 原始文件連結閱讀此案例。';
    }
    dialog.scrollTop = 0;
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-document]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); showDocument(link.dataset.document || link.getAttribute('href'), link);
  });
  content.addEventListener('click', event => {
    const link = event.target.closest('a'); if (!link) return;
    const prefix = 'https://github.com/Deyrk-0306/ai-pm-portfolio/blob/main/';
    if (link.href.startsWith(prefix)) {
      let path = decodeURIComponent(link.href.slice(prefix.length).split('#')[0]);
      if (path.endsWith('/')) path += 'README.md';
      if (documents?.[path]) { event.preventDefault(); showDocument(path); }
    }
  });
  document.querySelector('#close-document').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) { const bounds = dialog.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close(); } });
  dialog.addEventListener('close', () => { document.body.style.overflow = ''; returnFocus?.focus(); });
  const requestedDocument = new URLSearchParams(window.location.search).get('document');
  if (requestedDocument && /^[a-zA-Z0-9_/-]+\.md$/.test(requestedDocument)) showDocument(requestedDocument);
})();
