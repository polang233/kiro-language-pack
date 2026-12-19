import { sha256 } from './patch-state.mjs';

/**
 * Never search for a short word such as "Allow" in arbitrary JavaScript.
 * The index records the exact quoted UI nodes selected by scripts/index-bundles.mjs.
 * If a file changes, no offsets from the old build are used.
 */
export function translateBundle(source, entry, keys, translations) {
  if (sha256(source) !== entry.sha256) return null;
  let cursor = 0;
  const chunks = [];
  const counts = new Map();
  for (const [offset, id] of entry.targets) {
    const english = keys[id];
    const literal = JSON.stringify(english);
    if (typeof english !== 'string' || !Number.isSafeInteger(offset) || offset < cursor ||
        !source.startsWith(literal, offset)) {
      throw new Error('Invalid Kiro UI literal index at ' + offset);
    }
    const translated = Object.hasOwn(translations, english) ? translations[english] : undefined;
    if (typeof translated !== 'string' || !translated.trim()) {
      throw new Error('Missing Kiro UI literal translation: ' + literal);
    }
    chunks.push(source.slice(cursor, offset), JSON.stringify(translated));
    cursor = offset + literal.length;
    if (translated === english) continue;
    if (!counts.has(id)) counts.set(id, { english, translated, count: 0 });
    counts.get(id).count++;
  }
  chunks.push(source.slice(cursor));
  return { after: chunks.join(''), replacements: [...counts.values()] };
}
