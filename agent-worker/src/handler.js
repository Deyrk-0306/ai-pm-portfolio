import { answer } from './agent.js';
import { providersFor } from './providers.js';
import { MAX_TURNS, cleanQuestion, digest, signTurn, verifyHistory } from './guard.js';

const MAX_BODY = 64 * 1024;

const reply = (status, body, headers = {}) => new Response(body === null ? null : JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', vary: 'Origin', ...headers },
});

// One IPv6 customer usually holds a whole /64, so count that as one visitor.
export function visitorAddress(ip) {
  if (!ip.includes(':')) return ip;
  const [head, tail] = ip.split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const groups = tail === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right];
  return groups.slice(0, 4).map(group => group.replace(/^0+(?=.)/, '').toLowerCase()).join(':');
}

const safeError = error => (/^model_/.test(error?.message) ? error.message : error?.name);

async function answerWithFallback(env, providers, question, history) {
  let failure;
  for (const provider of providers) {
    try {
      return { ...await answer(env, question, history, provider), provider };
    } catch (error) {
      failure = error;
      console.error(JSON.stringify({ event: 'provider_error', provider, message: safeError(error) }));
    }
  }
  throw failure;
}

export async function handle(request, env) {
  const url = new URL(request.url);
  if (url.pathname === '/health' && request.method === 'GET') return reply(200, { ok: true });
  if (url.pathname !== '/chat') return reply(404, { error: 'not_found' });

  const origin = request.headers.get('origin') ?? '';
  if (!env.ALLOWED_ORIGINS.split(',').map(item => item.trim()).includes(origin)) return reply(403, { error: 'origin' });
  const cors = { 'access-control-allow-origin': origin };
  if (request.method === 'OPTIONS') {
    return reply(204, null, { ...cors, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' });
  }
  if (request.method !== 'POST') return reply(405, { error: 'method' }, cors);
  const providers = providersFor(env, request.cf?.country);
  if (!providers.length || !env.SIGNING_KEY) return reply(503, { error: 'unavailable' }, cors);

  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) return reply(413, { error: 'too_large' }, cors);
  const raw = await request.text();
  if (raw.length > MAX_BODY) return reply(413, { error: 'too_large' }, cors);
  let body;
  try { body = JSON.parse(raw); } catch { return reply(400, { error: 'invalid' }, cors); }

  const question = cleanQuestion(body?.question);
  if (!question) return reply(400, { error: 'invalid' }, cors);
  const history = await verifyHistory(env.SIGNING_KEY, body.history ?? []);
  if (!history) return reply(400, { error: 'history' }, cors);
  if (history.length >= MAX_TURNS) return reply(400, { error: 'conversation_full' }, cors);

  try {
    const day = new Date().toISOString().slice(0, 10);
    const visitor = await digest(env.SIGNING_KEY, `ip|${day}|${visitorAddress(request.headers.get('cf-connecting-ip') ?? 'unknown')}`);
    const quota = await env.QUOTA.get(env.QUOTA.idFromName('site')).take(visitor, day, {
      minute: Number(env.LIMIT_IP_MINUTE), ip: Number(env.LIMIT_IP_DAY), site: Number(env.LIMIT_SITE_DAY),
    });
    if (quota !== 'ok') {
      console.log(JSON.stringify({ event: 'limited', quota }));
      return reply(429, { error: quota }, cors);
    }
    const { reason, provider, ...result } = await answerWithFallback(env, providers, question, history);
    // Outcome only. Never log the question, the answer or the address.
    console.log(JSON.stringify({ event: 'chat', reason, provider, turn: history.length + 1 }));
    return reply(200, { ...result, turn: await signTurn(env.SIGNING_KEY, history, question, result.answer) }, cors);
  } catch (error) {
    console.error(JSON.stringify({ event: 'error', message: safeError(error) }));
    return reply(503, { error: 'unavailable' }, cors);
  }
}
