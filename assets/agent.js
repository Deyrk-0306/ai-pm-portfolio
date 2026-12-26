'use strict';
(() => {
  const endpoint = document.querySelector('#agent-script').dataset.endpoint;
  const open = document.querySelector('#agent-open');
  if (!endpoint) return;
  const dialog = document.querySelector('#agent-dialog');
  const log = document.querySelector('#agent-log');
  const form = document.querySelector('#agent-form');
  const input = document.querySelector('#agent-input');
  const send = document.querySelector('#agent-send');
  const close = document.querySelector('#agent-close');
  const EMAIL = 'a510286@gmail.com';
  const TEXT = {
    zh: {
      starters: ['SDM 專案他實際負責什麼？', '他怎麼評估病歷稽核的模型？', '他為什麼不讓稽核全自動？'],
      placeholder: '例如：他怎麼決定用哪個模型？', close: '關閉', wait: '正在查文件並核對答案…', again: '開始新對話', source: '來源：',
      sources: { 'index.html': '作品集首頁', 'README.md': '作品集總覽', 'case-studies/voice-to-form-agent.md': 'SDM 語音轉表單', 'case-studies/high-compliance-audit-agent.md': '病歷稽核評測', 'case-studies/nursing-handoff-evaluation.md': '護理交班驗證', 'case-studies/clinical-coding-rag.md': '臨床編碼 RAG', 'stockmonitor/README.md': 'StockMonitor 研究 Agent' },
      errors: {
        visitor_minute: '問得有點快，請一分鐘後再試。', visitor_day: `你今天的提問次數用完了，可以寫信給他：${EMAIL}`,
        site_day: `今天的額度用完了，可以寫信給他：${EMAIL}`, history: '這段對話已過期，請開始新對話。',
        conversation_full: '這段對話已達上限，請開始新對話。', other: `現在無法回答，請稍後再試，或寫信給他：${EMAIL}`,
      },
    },
    en: {
      starters: ['What did he own on the SDM project?', 'How did he evaluate the record audit model?', "Why didn't he fully automate the audit?"],
      placeholder: 'For example: how did he choose the models?', close: 'Close', wait: 'Reading the documents and checking the answer…', again: 'Start a new chat', source: 'Source: ',
      sources: { 'index.html': 'Portfolio home', 'README.md': 'Portfolio overview', 'case-studies/voice-to-form-agent.md': 'SDM voice-to-form', 'case-studies/high-compliance-audit-agent.md': 'Record audit evaluation', 'case-studies/nursing-handoff-evaluation.md': 'Nursing handoff validation', 'case-studies/clinical-coding-rag.md': 'Clinical coding RAG', 'stockmonitor/README.md': 'StockMonitor research agent' },
      errors: {
        visitor_minute: 'That was quick. Please try again in a minute.', visitor_day: `You've used today's questions. You can email him at ${EMAIL}`,
        site_day: `Today's limit has been reached. You can email him at ${EMAIL}`, history: 'This chat has expired. Please start a new one.',
        conversation_full: 'This chat has reached its limit. Please start a new one.', other: `I can't answer right now. Try again later, or email him at ${EMAIL}`,
      },
    },
  };
  const text = () => TEXT[document.documentElement.lang === 'en' ? 'en' : 'zh'];
  let history = [];
  let busy = false;

  // Everything from the server is written as text, never as HTML.
  function add(parent, tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    parent.append(node);
    return node;
  }
  function reset() {
    history = [];
    log.replaceChildren();
    const starters = add(log, 'div', 'agent-starters');
    for (const question of text().starters) add(starters, 'button', '', question).addEventListener('click', () => ask(question));
    starters.querySelectorAll('button').forEach(button => { button.type = 'button'; });
  }
  function localize() {
    input.placeholder = text().placeholder;
    close.setAttribute('aria-label', text().close);
    if (!history.length && !busy) reset();
  }
  function showAnswer(result) {
    const box = add(log, 'div', 'agent-answer');
    add(box, 'p', '', result.answer);
    if (result.notes?.length) {
      const notes = add(box, 'ul', 'agent-notes');
      result.notes.forEach(note => add(notes, 'li', '', note));
    }
    const known = (result.sources ?? []).filter(item => Object.hasOwn(text().sources, item.path));
    if (known.length) {
      const sources = add(box, 'div', 'agent-sources');
      for (const { path, quote } of known) {
        const figure = add(sources, 'figure');
        add(figure, 'blockquote', '', quote);
        const caption = add(figure, 'figcaption', '', text().source);
        const link = add(caption, 'a', '', text().sources[path]);
        link.href = path === 'index.html' ? '#work' : path;
        if (path === 'index.html') link.addEventListener('click', () => dialog.close());
        else link.dataset.document = path;
      }
    }
    return box;
  }
  function showError(code) {
    const messages = text().errors;
    const box = add(log, 'div', 'agent-answer');
    add(box, 'p', '', Object.hasOwn(messages, code) ? messages[code] : messages.other);
    if (code === 'history' || code === 'conversation_full') {
      const again = add(add(box, 'div', 'agent-starters'), 'button', '', text().again);
      again.type = 'button';
      again.addEventListener('click', () => { reset(); input.focus(); });
    }
    return box;
  }
  async function ask(question) {
    if (busy || !question.trim()) return;
    busy = true;
    send.disabled = true;
    log.querySelector(':scope > .agent-starters')?.remove();
    const asked = add(log, 'div', 'agent-question', question.trim());
    const wait = add(log, 'p', 'agent-wait', text().wait);
    log.scrollTop = log.scrollHeight;
    try {
      const response = await fetch(`${endpoint.replace(/\/$/, '')}/chat`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'omit', referrerPolicy: 'origin',
        body: JSON.stringify({ question, history }), signal: AbortSignal.timeout(90_000),
      });
      const result = await response.json();
      wait.remove();
      if (response.ok) { showAnswer(result); history.push(result.turn); input.value = ''; } else { showError(result.error); }
    } catch {
      wait.remove();
      showError('other');
    } finally {
      busy = false;
      send.disabled = false;
      log.scrollTop = asked.offsetTop - log.offsetTop - 16;
    }
  }

  open.hidden = false;
  open.addEventListener('click', () => { dialog.showModal(); document.body.style.overflow = 'hidden'; });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { document.body.style.overflow = ''; });
  form.addEventListener('submit', event => { event.preventDefault(); ask(input.value); });
  input.addEventListener('keydown', event => {
    // isComposing: Enter also confirms a word in Chinese input methods.
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); form.requestSubmit(); }
  });
  new MutationObserver(localize).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  localize();
})();
