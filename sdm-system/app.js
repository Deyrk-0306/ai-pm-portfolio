'use strict';
(() => {
  const scenarios = [
    ['主模型產出結構化草稿', '以 Structured Outputs 抽取骨架，接續五類事實校正及第二輪補齊，最後交由人工確認。'],
    ['備援 1 承接推論', '主模型不可用，改由 Nemotron 30B 承接。輸出仍須通過結構檢查與人工確認，不能假設品質等同主路徑。'],
    ['備援 2 承接推論', '主模型與備援 1 均不可用，改由 Breeze 2 8B 承接；未取得明確證據的欄位保留待確認。'],
    ['全模型不可用，產出保底表單', '不再要求 LLM 生成內容，改由 deterministic_fallback 提供可編輯保底表單，缺漏交由人工補齊。不中斷流程不等於內容品質不變。']
  ];
  const controls = document.querySelector('.scenario-controls');
  controls.addEventListener('click', event => {
    const button = event.target.closest('button[data-scenario]');
    if (!button) return;
    const tier = Number(button.dataset.scenario);
    if (!Number.isInteger(tier) || !scenarios[tier]) return;
    controls.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    document.querySelectorAll('[data-tier]').forEach((item, i) => {
      item.classList.toggle('active', i === tier);
      item.classList.toggle('unavailable', i < tier);
      item.querySelector('b').textContent = i < tier ? '不可用' : i === tier ? '使用中' : '待命';
    });
    document.querySelector('#route-number').textContent = `ROUTE 0${tier + 1} / 04`;
    document.querySelector('#route-title').textContent = scenarios[tier][0];
    document.querySelector('#route-detail').textContent = scenarios[tier][1];
  });
  const theme = document.querySelector('#lab-theme');
  function updateThemeButton() {
    const dark = document.documentElement.dataset.theme === 'dark';
    theme.setAttribute('aria-pressed', String(dark));
    theme.textContent = dark ? '淺色模式' : '深色模式';
  }
  updateThemeButton();
  theme.addEventListener('click', () => {
    const value = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = value;
    try { localStorage.setItem('cy-theme', value); } catch {}
    updateThemeButton();
  });
})();
