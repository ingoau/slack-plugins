// Turns text upside down: each character becomes a look-alike rotated 180°,
// and the order is reversed so it reads right way up from the other side.

// Each token is a character and its 180° rotation. Earlier tokens win, so a
// rotation shared by several characters turns back into the first one.
const PAIRS = [
  'aɐ bq cɔ dp eǝ fɟ gƃ hɥ iᴉ jɾ kʞ lꞁ mɯ nu rɹ tʇ vʌ wʍ yʎ æᴂ œᴔ',
  'A∀ Bꓭ CƆ Dᗡ EƎ FℲ G⅁ Jſ Kꓘ L˥ MW PԀ QΌ Rꓤ Tꓕ U∩ VΛ Y⅄',
  '1Ɩ 2ᄅ 3Ɛ 4ㄣ 5ϛ 69 7ㄥ',
  `.˙ ,' "„ ‘‚ “„ ’, ”„ ´, ?¿ !¡ ‽⸘ () [] {} <> «» ‹› ⁅⁆ _‾ &⅋ ;؛ ‿⁀ ∴∵ …⋯ ^˅ \`ˎ ±∓`,
  '←→ ↑↓ ↖↘ ↗↙ ⇐⇒ ⇑⇓ ⟵⟶ ∈∋ ⊂⊃ ⊆⊇ ≤≥ ≺≻ ∧∨ ∩∪ ⊤⊥ Δ∇ ⌈⌋ ⌊⌉ Ω℧ ∏∐',
  '☝☟ 👍👎 👆👇 👈👉 🙂🙃',
  // accents above turn into the same accent below
  '̖̀ ̗́ ̬̂ ̭̌ ̰̃ ̱̄ ̯̆ ̮̑ ̣̇ ̤̈ ̥̊ ̧̒',
]
  .join(' ')
  .split(' ')

// both directions, so flipping flipped text turns it back
const MAP = new Map<string, string>()
for (const token of PAIRS) {
  const [up, down] = Array.from(token)
  if (!MAP.has(up)) MAP.set(up, down)
  if (!MAP.has(down)) MAP.set(down, up)
}

const segmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null

/** characters, keeping emoji sequences and accents together */
function graphemes(text: string): string[] {
  if (segmenter) return Array.from(segmenter.segment(text), (it) => it.segment)
  return Array.from(text)
}

/** one character rotated 180°; accented letters are split so the accent turns too */
function flipChar(char: string): string {
  const whole = MAP.get(char)
  if (whole) return whole
  return Array.from(char.normalize('NFD'), (part) => MAP.get(part) ?? part)
    .join('')
    .normalize('NFC')
}

/** each character swapped for one rotated 180°, in reverse order */
export function flipText(text: string): string {
  return graphemes(text).reverse().map(flipChar).join('')
}

export type Op = { insert?: unknown; attributes?: Record<string, any> };

type Line = { parts: Op[]; end: Op | null };

const isCode = (attributes?: Record<string, any>) => !!attributes && ('code' in attributes || 'code-block' in attributes);

/** text formatting that's safe to flip under; anything else, like a mention's `slackmention`, is Slack's and stays as it is */
const FLIPPABLE = new Set(['bold', 'italic', 'strike', 'link']);
const canFlip = (attributes?: Record<string, any>) =>
  !attributes || Object.keys(attributes).every((key) => FLIPPABLE.has(key));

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
      if (typeof part.insert === 'string' && !codeLine && canFlip(part.attributes)) {
        out.push({ ...part, insert: flipText(part.insert) });
      } else {
        out.push(part);
      }
    }
    out.push(line.end ?? { insert: '\n' });
  }
  return out;
}
