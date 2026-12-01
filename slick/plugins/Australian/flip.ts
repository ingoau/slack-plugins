// Turns text upside down: each character becomes a look-alike rotated 180°,
// and the order is reversed so it reads right way up from the other side.

const PAIRS: [string, string][] = [
  ['a', 'ɐ'], ['b', 'q'], ['c', 'ɔ'], ['d', 'p'], ['e', 'ǝ'], ['f', 'ɟ'], ['g', 'ƃ'], ['h', 'ɥ'],
  ['i', 'ᴉ'], ['j', 'ɾ'], ['k', 'ʞ'], ['m', 'ɯ'], ['n', 'u'], ['r', 'ɹ'], ['t', 'ʇ'], ['v', 'ʌ'],
  ['w', 'ʍ'], ['y', 'ʎ'],
  ['A', '∀'], ['B', 'ꓭ'], ['C', 'Ɔ'], ['D', 'ᗡ'], ['E', 'Ǝ'], ['F', 'Ⅎ'], ['G', '⅁'], ['J', 'ſ'],
  ['K', 'ꓘ'], ['L', '˥'], ['M', 'W'], ['P', 'Ԁ'], ['Q', 'Ό'], ['R', 'ꓤ'], ['T', 'ꓕ'], ['U', '∩'],
  ['V', 'Λ'], ['Y', '⅄'],
  ['1', 'Ɩ'], ['2', 'ᄅ'], ['3', 'Ɛ'], ['4', 'ㄣ'], ['5', 'ϛ'], ['6', '9'], ['7', 'ㄥ'],
  ['.', '˙'], [',', "'"], ['"', '„'], ['?', '¿'], ['!', '¡'], ['(', ')'], ['[', ']'], ['{', '}'],
  ['<', '>'], ['_', '‾'], ['&', '⅋'], [';', '؛'], ['‿', '⁀'], ['∴', '∵'],
];

// Both directions, so flipping flipped text turns it back.
const MAP = new Map<string, string>();
for (const [up, down] of PAIRS) {
  if (!MAP.has(up)) MAP.set(up, down);
  if (!MAP.has(down)) MAP.set(down, up);
}

const segmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

/** Characters, keeping emoji sequences and accents together. */
function graphemes(text: string): string[] {
  if (segmenter) return Array.from(segmenter.segment(text), (it) => it.segment);
  return Array.from(text);
}

export function flipText(text: string): string {
  return graphemes(text)
    .reverse()
    .map((char) => MAP.get(char) ?? char)
    .join('');
}

export type Op = { insert?: unknown; attributes?: Record<string, any> };

type Line = { parts: Op[]; end: Op | null };

const isCode = (attributes?: Record<string, any>) => !!attributes && ('code' in attributes || 'code-block' in attributes);

/**
 * Flips a Quill document. Lines swap order and each line's pieces are reversed
 * and flipped. Each line keeps its own newline, which carries its formatting
 * (lists, quotes); mentions, emoji and code stay as they are.
 */
export function flipOps(ops: readonly Op[]): Op[] | null {
  const lines: Line[] = [];
  let parts: Op[] = [];
  for (const op of ops) {
    if (!('insert' in op)) return null; // not a whole document; leave it alone
    if (typeof op.insert !== 'string') {
      parts.push(op);
      continue;
    }
    const pieces = op.insert.split('\n');
    pieces.forEach((piece, index) => {
      if (index > 0) {
        lines.push({ parts, end: op.attributes ? { insert: '\n', attributes: op.attributes } : { insert: '\n' } });
        parts = [];
      }
      if (piece) parts.push(op.attributes ? { insert: piece, attributes: op.attributes } : { insert: piece });
    });
  }
  if (parts.length) lines.push({ parts, end: null });

  // Trailing blank lines would end up at the top.
  const isBlank = (line: Line) => !line.parts.length && !line.end?.attributes;
  while (lines.length && isBlank(lines[lines.length - 1])) lines.pop();
  if (!lines.length) return null;

  const out: Op[] = [];
  for (const line of lines.reverse()) {
    const codeLine = isCode(line.end?.attributes);
    const lineParts = codeLine ? line.parts : [...line.parts].reverse();
    for (const part of lineParts) {
      if (typeof part.insert === 'string' && !codeLine && !isCode(part.attributes)) {
        out.push({ ...part, insert: flipText(part.insert) });
      } else {
        out.push(part);
      }
    }
    out.push(line.end ?? { insert: '\n' });
  }
  return out;
}
