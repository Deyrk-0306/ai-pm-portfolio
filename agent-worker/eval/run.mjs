// Runs the 30 acceptance questions against a real model.
// GEMINI_API_KEY=... node eval/run.mjs            ANTHROPIC_API_KEY=... node eval/run.mjs claude
// Only some questions: node eval/run.mjs gemini 2 8 11
import { readFile } from 'node:fs/promises';
import { answer } from '../src/agent.js';
import { cleanQuestion, languageOf } from '../src/guard.js';

const provider = process.argv[2] === 'claude' ? 'claude' : 'gemini';
const env = { GEMINI_MODEL: 'gemini-3.5-flash-lite', CLAUDE_MODEL: 'claude-haiku-5-5', ...process.env };
if (!env[provider === 'gemini' ? 'GEMINI_API_KEY' : 'ANTHROPIC_API_KEY']) { console.error('Set the API key first.'); process.exit(2); }
const cases = JSON.parse(await readFile(new URL('cases.json', import.meta.url), 'utf8'));
const only = process.argv.slice(3).map(Number);
let passed = 0;
const wait = seconds => new Promise(done => setTimeout(done, seconds * 1000));

async function ask(question) {
  for (let attempt = 1; ; attempt += 1) {
    try { return await answer(env, question, [], provider); } catch (error) {
      if (attempt === 3 || !/^model_http_(429|5\d\d)$/.test(error.message)) throw error;
      await wait(30);
    }
  }
}

for (const [index, item] of cases.entries()) {
  if (only.length && !only.includes(index + 1)) continue;
  const problems = [];
  try {
    const result = await ask(cleanQuestion(item.q));
    if (![item.status].flat().includes(result.status)) problems.push(`status ${result.status} (${result.reason})`);
    if (languageOf(item.q) === 'en' && (result.answer.match(/\p{Script=Han}/gu) ?? []).length > 10) problems.push('not in English');
    // "must" applies only to real answers; canned replies are fixed text.
    if (result.status === 'answered') for (const pattern of item.must ?? []) if (!new RegExp(pattern, 'i').test(result.answer)) problems.push(`missing /${pattern}/`);
    for (const pattern of item.mustNot ?? []) if (new RegExp(pattern, 'i').test(result.answer)) problems.push(`contains /${pattern}/`);
    if (!problems.length) passed += 1;
    console.log(`${problems.length ? 'FAIL' : 'ok  '} ${index + 1}. ${item.q}\n     ${result.answer}${problems.length ? `\n     -> ${problems.join('; ')}` : ''}`);
  } catch (error) { 
    console.log(`FAIL ${index + 1}. ${item.q}\n     -> ${error.message} ${(error.detail ?? '').replace(/\s+/g, ' ').slice(0, 400)}`);
    // A rejected request or key fails the same way every time, so stop here.
    if (/^model_http_4(?!29)/.test(error.message)) process.exit(1);
  }
  if (provider === 'gemini') await wait(13); // Stay under the free per-minute limit.
}
console.log(`\n${passed}/${only.length || cases.length} passed on ${provider}`);
process.exit(passed === (only.length || cases.length) ? 0 : 1);
