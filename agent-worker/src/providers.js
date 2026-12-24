// Google allows only paid services for visitors in the EEA, Switzerland and the UK.
const PAID_ONLY = new Set(('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE '
  + 'IS LI NO CH GB').split(' '));

/** Providers to try, in order. Gemini runs on its free tier; Claude is the paid backup. */
export function providersFor(env, country) {
  const list = [];
  if (env.GEMINI_API_KEY && country && country !== 'T1' && country !== 'XX' && !PAID_ONLY.has(country)) list.push('gemini');
  if (env.ANTHROPIC_API_KEY) list.push('claude');
  return list;
}

async function post(url, headers, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    signal: AbortSignal.timeout(20_000),
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const error = new Error(`model_http_${response.status}`);
    // For the eval script. The Worker logs only the message, never this.
    error.detail = await response.text().catch(() => '');
    throw error;
  }
  return response.json();
}

async function gemini(env, { system, messages, schema }) {
  const base = env.GEMINI_URL || 'https://generativelanguage.googleapis.com';
  const data = await post(`${base}/v1beta/models/${env.GEMINI_MODEL}:generateContent`, { 'x-goog-api-key': env.GEMINI_API_KEY }, {
    systemInstruction: { parts: [{ text: system }] },
    contents: messages.map(({ role, content }) => ({ role: role === 'assistant' ? 'model' : 'user', parts: [{ text: content }] })),
    generationConfig: { maxOutputTokens: 4000, responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema } } },
  });
  const candidate = data.candidates?.[0];
  if (!candidate || ['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII', 'RECITATION'].includes(candidate.finishReason)) return null;
  if (candidate.finishReason !== 'STOP') throw new Error(`model_stop_${candidate.finishReason}`);
  return candidate.content.parts.filter(part => !part.thought).map(part => part.text ?? '').join('');
}

async function claude(env, { system, messages, schema }) {
  const base = env.ANTHROPIC_URL || 'https://api.anthropic.com';
  const data = await post(`${base}/v1/messages`, { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2026-10-21' }, {
    model: env.CLAUDE_MODEL,
    max_tokens: 4000, // Thinking counts towards this.
    system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
    messages,
    output_config: { effort: 'low', format: { type: 'json_schema', schema } },
  });
  if (data.stop_reason === 'refusal') return null;
  if (data.stop_reason !== 'end_turn') throw new Error(`model_stop_${data.stop_reason}`);
  return data.content.filter(block => block.type === 'text').map(block => block.text).join('');
}

/** Parsed JSON, or null when the provider declined to answer. */
export async function callModel(env, provider, request) {
  const text = await (provider === 'gemini' ? gemini : claude)(env, request);
  if (text === null) return null;
  try { return JSON.parse(text); } catch { throw new Error('model_bad_json'); }
}
