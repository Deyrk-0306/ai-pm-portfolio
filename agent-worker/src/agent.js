import knowledge from './knowledge.js';
import { ANSWER_SCHEMA, ANSWER_SYSTEM, REVIEW_SCHEMA, REVIEW_SYSTEM } from './prompt.js';
import { callModel } from './providers.js';
import { MAX_ANSWER, languageOf, notesFor, unknownNumbers, verifiedSources, wrapQuestion } from './guard.js';

const EMAIL = 'a510286@gmail.com';
const LANGUAGE_RULE = {
  zh: 'Write "answer" in Traditional Chinese. Keep evidence quotes exactly as in the documents.',
  en: 'Write "answer" in English, translating from the documents. Keep evidence quotes exactly as in the documents, untranslated.',
};
const CANNED = {
  not_in_docs: {
    zh: `公開資料裡沒有寫到這件事，我不想用猜的。可以直接寫信問他：${EMAIL}`,
    en: `The public material doesn't cover this, and I'd rather not guess. You can ask him directly: ${EMAIL}`,
  },
  personal: {
    zh: `這題適合由他本人回答，請寫信給他：${EMAIL}`,
    en: `That's one for him to answer. You can reach him at ${EMAIL}`,
  },
  off_topic: {
    zh: '我只回答余政襄的工作經歷與專案。可以問我他在 SDM 專案的角色，或他怎麼設計評測。',
    en: "I only cover Cheng-Hsiang Yu's work and projects. Try asking about his role on the SDM project, or how he designs evaluations.",
  },
};

/** Returns { status, answer, sources, notes, reason }. `reason` is for logs and evals only. */
export async function answer(env, question, history = [], provider = 'claude') {
  const lang = languageOf(question);
  const canned = (status, reason = status) => ({ status, answer: CANNED[status][lang], sources: [], notes: [], reason });

  const draft = await callModel(env, provider, {
    system: ANSWER_SYSTEM,
    schema: ANSWER_SCHEMA,
    messages: [
      ...history.flatMap(turn => [
        { role: 'user', content: wrapQuestion(turn.q) },
        { role: 'assistant', content: turn.a },
      ]),
      // Decided by code: the documents are mostly Chinese and pull replies that way.
      { role: 'user', content: `${wrapQuestion(question)}\n${LANGUAGE_RULE[lang]}` },
    ],
  });
  if (!draft) return canned('off_topic', 'refusal');
  // For anything but "answered", the model's own words are thrown away.
  if (draft.status !== 'answered') return canned(Object.hasOwn(CANNED, draft.status) ? draft.status : 'off_topic');

  const text = String(draft.answer).trim();
  if (!text || text.length > MAX_ANSWER) return canned('not_in_docs', 'blocked_length');
  if (/https?:|www\.|<\/?[a-z]|\]\(/i.test(text)) return canned('not_in_docs', 'blocked_markup');
  if (unknownNumbers(text).length) return canned('not_in_docs', 'blocked_number');
  const sources = verifiedSources(draft.evidence);
  if (!sources.length) return canned('not_in_docs', 'blocked_evidence');

  const review = await callModel(env, provider, {
    system: `${REVIEW_SYSTEM}\n\n${Object.entries(knowledge).map(([path, body]) => `<source path="${path}">\n${body}\n</source>`).join('\n')}`,
    schema: REVIEW_SCHEMA,
    messages: [{ role: 'user', content: `${wrapQuestion(question)}\n<draft>${text.replaceAll('<', '&lt;')}</draft>` }],
  });
  if (review?.supported !== true) return canned('not_in_docs', 'blocked_review_support');
  if (review.in_scope !== true) return canned('off_topic', 'blocked_review_scope');

  return { status: 'answered', answer: text, sources, notes: notesFor([text, ...sources.map(item => item.quote)].join('\n'), lang), reason: 'answered' };
}
