import { DurableObject } from 'cloudflare:workers';
import { handle } from './handler.js';
import { take } from './quota.js';

export class Quota extends DurableObject {
  take(visitor, day, limits) { return take(this.ctx.storage.kv, visitor, day, limits); }
}

export default { fetch: handle };
