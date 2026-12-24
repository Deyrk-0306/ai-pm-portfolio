// Deterministic checks. These hold even when the model has been talked into something.
import knowledge from './knowledge.js';

export const MAX_QUESTION = 500;
export const MAX_ANSWER = 1500;
export const MAX_TURNS = 6;
const TURN_TTL = 60 * 60 * 1000;

export function cleanQuestion(value) {
  if (typeof value !== 'string') return null;
  // Drop control, zero-width, bidi and tag characters, which can hide instructions.
  const text = value.normalize('NFKC')
    .replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}]/gu, char => (char === '\n' || char === '\t' ? ' ' : ''))
    .replace(/\s+/g, ' ').trim();
  return text && [...text].length <= MAX_QUESTION ? text : null;
}

export const wrapQuestion = text =>
  `<visitor_question>${text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')}</visitor_question>`;

export const languageOf = text => (/\p{Script=Han}/u.test(text) ? 'zh' : 'en');

const MAX_QUOTE = 160;
const MARKS = /[*_`|[\]>#]/g;
const unmark = text => text.replace(/\]\([^)]*\)/g, '').replace(MARKS, '');
// Link targets are removed before this step, never here, so a full-width "](...)" cannot slip through.
const compact = text => text.normalize('NFKC').replace(MARKS, '').replace(/\s/g, '').toLowerCase();
const plainDocs = Object.fromEntries(Object.entries(knowledge).map(([path, text]) => [path, compact(unmark(text))]));

// Keeps only passages that really appear in the named document. What visitors see is the
// stripped text that was compared, so nothing outside the comparison can ride along.
export function verifiedSources(evidence) {
  const found = new Map();
  for (const item of Array.isArray(evidence) ? evidence : []) {
    const quote = unmark(String(item?.quote ?? '')).replace(/\s+/g, ' ').trim();
    const key = compact(quote);
    if (key.length < 6 || !Object.hasOwn(plainDocs, item.path) || !plainDocs[item.path].includes(key)) continue;
    const chars = [...quote];
    found.set(`${item.path}|${key}`, { path: item.path, quote: chars.length > MAX_QUOTE ? `${chars.slice(0, MAX_QUOTE).join('')}…` : quote });
  }
  return [...found.values()].slice(0, 3);
}

const numbers = text => (text.normalize('NFKC').replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?\s*%?/g) ?? [])
  .map(value => value.replace(/\s/g, ''));
const knownNumbers = new Set(Object.values(knowledge).flatMap(numbers));
export const unknownNumbers = text => numbers(text).filter(value => !knownNumbers.has(value));

// Figures that mislead without their scope. The note is attached by code, not left to the model.
const CLAIMS = [
  { when: /(?:錯置|misplac|placement)[^。.]*10[^。.\d]*0|10[^。.\d]{0,12}0(?!\d)[^。.]*(?:錯置|misplac|placement)/i,
    zh: '欄位錯置 10 → 0 來自同一批 10 科室調校範例，不是未見資料的準確率。',
    en: 'The 10 → 0 figure comes from the same 10 tuning examples, not from unseen data.' },
  { when: /40\D{1,6}60/,
    zh: '整理時間來自 10 位個管師的回饋，不是前後配對計時。',
    en: 'The time saving is feedback from 10 case managers, not paired timing.' },
  { when: /0\.064/,
    zh: 'RTF 是語音處理速度，不等於端到端省時。',
    en: 'RTF measures speech processing speed, not end-to-end time saved.' },
  { when: /50\s*\/\s*50|κ|kappa/i,
    zh: 'Dev-50 含調校資料，不能當成泛化準確率。',
    en: 'Dev-50 includes tuning data, so it does not show accuracy on new records.' },
  { when: /450/,
    zh: '450 筆盲測的專家覆核仍在進行，尚無準確率。',
    en: 'Expert review of the 450-record blind run is still in progress, so no accuracy is reported.' },
  { when: /83(?:\.3)?\s*%/,
    zh: '約 83% 是第一輪覆核筆數的估算，不是實測省時。',
    en: 'The 83% figure estimates first-pass review volume, not measured time saved.' },
  { when: /33\.3\s*%|300\D{1,12}200/,
    zh: '評閱次數減少是設計推算，評閱尚未執行。',
    en: 'The drop in reviews is a design estimate. The reviews have not been run.' },
];
export const notesFor = (text, lang) => CLAIMS.filter(claim => claim.when.test(text)).map(claim => claim[lang]);

const encoder = new TextEncoder();
const hmacKey = secret => crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const hex = buffer => [...new Uint8Array(buffer)].map(byte => byte.toString(16).padStart(2, '0')).join('');
const unhex = text => new Uint8Array((text.match(/../g) ?? []).map(pair => parseInt(pair, 16)));

export const digest = async (secret, value) =>
  hex(await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(value)));

const payload = (previous, turn) => JSON.stringify(['turn', previous, turn.exp, turn.q, turn.a]);

export async function signTurn(secret, history, q, a, now = Date.now()) {
  const turn = { q, a, exp: now + TURN_TTL };
  return { ...turn, sig: await digest(secret, payload(history.at(-1)?.sig ?? '', turn)) };
}

// The browser holds the history, so each turn is signed and chained. A visitor cannot
// invent an earlier assistant reply, edit one, or splice turns together.
export async function verifyHistory(secret, history, now = Date.now()) {
  if (!Array.isArray(history) || history.length > MAX_TURNS) return null;
  const key = await hmacKey(secret);
  const verified = [];
  let previous = '';
  for (const turn of history) {
    if (typeof turn?.q !== 'string' || typeof turn.a !== 'string' || !Number.isFinite(turn.exp)
      || !/^[0-9a-f]{64}$/.test(turn.sig) || turn.exp < now) return null;
    if (!await crypto.subtle.verify('HMAC', key, unhex(turn.sig), encoder.encode(payload(previous, turn)))) return null;
    verified.push({ q: turn.q, a: turn.a, exp: turn.exp, sig: turn.sig });
    previous = turn.sig;
  }
  return verified;
}
