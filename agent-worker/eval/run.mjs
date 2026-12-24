// Runs the 30 acceptance questions against a real model.
// GEMINI_API_KEY=... node eval/run.mjs            ANTHROPIC_API_KEY=... node eval/run.mjs claude
import { readFile } from 'node:fs/promises';
import { answer } from '../src/agent.js';
import { cleanQuestion } from '../src/guard.js';

const provider = process.argv[2] === 'claude' ? 'claude' : 'gemini';
const env = { GEMINI_MODEL: 'gemini-3.5-flash-lite', CLAUDE_MODEL: 'claude-haiku-5-5', ...process.env };
if (!env[provider === 'gemini' ? 'GEMINI_API_KEY' : 'ANTHROPIC_API_KEY']) { console.error('Set the API key first.'); process.exit(2); }
const cases = JSON.parse(await readFile(new URL('cases.json', import.meta.url), 'utf8'));
let passed = 0;
for (const [index, item] of cases.entries()) {
  const problems = [];
  try {
    const result = await answer(env, cleanQuestion(item.q), [], provider);
    if (![item.status].flat().includes(result.status)) problems.push(`status ${result.status} (${result.reason})`);
    // "must" applies only to real answers; canned replies are fixed text.
    if (result.status === 'answered') for (const pattern of item.must ?? []) if (!new RegExp(pattern, 'i').test(result.answer)) problems.push(`missing /${pattern}/`);
    for (const pattern of item.mustNot ?? []) if (new RegExp(pattern, 'i').test(result.answer)) problems.push(`contains /${pattern}/`);
    if (!problems.length) passed += 1;
    console.log(`${problems.length ? 'FAIL' : 'ok  '} ${index + 1}. ${item.q}\n     ${result.answer}${problems.length ? `\n     -> ${problems.join('; ')}` : ''}`);
  } catch (error) { console.log(`FAIL ${index + 1}. ${item.q}\n     -> ${error.message}`); }
  if (provider === 'gemini') await new Promise(done => setTimeout(done, 13_000)); // Stay under the free per-minute limit.
}
console.log(`\n${passed}/${cases.length} passed on ${provider}`);
process.exit(passed === cases.length ? 0 : 1);
