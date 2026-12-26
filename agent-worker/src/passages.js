// Splits the public documents into numbered passages. The model cites numbers, and code supplies
// the original text, so a quote can be neither misquoted nor made up.
import knowledge from './knowledge.js';

const PREFIX = {
  'index.html': 'home', 'README.md': 'readme',
  'case-studies/voice-to-form-agent.md': 'sdm', 'case-studies/high-compliance-audit-agent.md': 'audit',
  'case-studies/nursing-handoff-evaluation.md': 'nursing', 'case-studies/clinical-coding-rag.md': 'rag',
  'stockmonitor/README.md': 'stock',
};
const unmark = text => text.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<br\s*\/?>/gi, ' ').replace(/\*\*|`|~~/g, '')
  .replace(/^\s*(?:>\s*)*(?:[-*]\s+|\d+\.\s+)?/, '').replace(/\s+/g, ' ').trim();

function split(line) {
  if (line.trim().startsWith('|')) {
    if (/^[\s|:-]+$/.test(line)) return [];
    return [line.trim().replace(/^\||\|$/g, '').split('|').map(unmark).filter(Boolean).join('｜')];
  }
  const parts = [];
  for (const piece of unmark(line).split(/(?<=[。！？])(?![」）])|(?<=[.!?])\s+(?=[A-Z])/u)) {
    if (parts.length && [...parts.at(-1)].length < 12) parts[parts.length - 1] += piece;
    else if (piece.trim()) parts.push(piece.trim());
  }
  return parts;
}

export const passages = new Map();
export const corpus = Object.entries(knowledge).map(([path, text]) => {
  let count = 0;
  const lines = text.split('\n').flatMap(line => {
    if (/^#{1,6}\s/.test(line)) return [line];
    return split(line).map(quote => {
      if ([...quote].length < 6) return quote;
      const id = `${PREFIX[path]}-${count += 1}`;
      passages.set(id, { path, quote });
      return `[${id}] ${quote}`;
    });
  });
  return `<document path="${path}">\n${lines.join('\n')}\n</document>`;
}).join('\n\n');

const MAX_QUOTE = 200;
export function sourcesFor(ids) {
  const unique = [...new Set(Array.isArray(ids) ? ids : [])].filter(id => passages.has(id)).slice(0, 3);
  return unique.map(id => {
    const { path, quote } = passages.get(id);
    const chars = [...quote];
    return { path, quote: chars.length > MAX_QUOTE ? `${chars.slice(0, MAX_QUOTE).join('')}…` : quote };
  });
}
