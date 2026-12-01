// Adds an Australia button to the message box that sends your messages upside down,
// with emoji swapped for their Australian versions, like :yay: for :yay_australian:

import { TautPlugin } from '$taut'

type Block = Record<string, any>
type Element = Record<string, any>

/** block_id prefix on blocks already flipped, so a resend doesn't flip them back */
const FLIPPED = 'taut-au-'

/** how often the workspace's custom emoji are fetched again */
const EMOJI_REFRESH = 30 * 60_000
const WORDS = ['australian', 'aussie', 'australia']
const SEPARATORS = ['_', '-']
/** already Australian, which also keeps a resend from adding a second suffix */
const AUSSIE = /aussie|australia/i

/** the first Australian version of `name` that `exists`, or `name` */
function aussieName(name: string, exists: (name: string) => boolean): string {
  if (AUSSIE.test(name)) return name
  for (const word of WORDS) {
    for (const separator of SEPARATORS) {
      for (const candidate of [
        `${name}${separator}${word}`,
        `${word}${separator}${name}`,
      ]) {
        if (exists(candidate)) return candidate
      }
    }
  }
  return name
}

/** every emoji under `node` swapped for its Australian version */
function aussieNode(node: Element, exists: (name: string) => boolean): Element {
  if (node?.type === 'emoji' && typeof node.name === 'string') {
    const name = aussieName(node.name, exists)
    if (name === node.name) return node
    // a custom emoji has no unicode or skin tone
    return node.style
      ? { type: 'emoji', name, style: node.style }
      : { type: 'emoji', name }
  }
  if (!Array.isArray(node?.elements)) return node
  let changed = false
  const elements = node.elements.map((child: Element) => {
    const next = aussieNode(child, exists)
    if (next !== child) changed = true
    return next
  })
  return changed ? { ...node, elements } : node
}

const AUSTRALIA =
  'M1.3 11.2L1.8 8.8L4.2 8L6.1 6.8L6.8 6L8.6 4.5L9.7 5.2L10.6 3.9L11.6 3.4L13.8 3.6L13.4 5.2L15.5 6.6L16.4 4L16.9 3L17.4 4.8L18.6 6.2L20.4 8.5L22.5 10.5L22.7 12.4L21.5 15.3L20.8 17.2L18.9 18L17.9 17.6L16.4 17.6L15.4 17L14.7 15.8L14.4 14.6L13.3 15.7L12.2 14.3L10.8 14L8.1 14.4L5.9 15.3L3.8 15.8L2.3 15.5L2.6 14.3L2.1 12.6Z' +
  'M18 18.9L19.9 19L19.8 20.2L18.7 20.4L18 19.3Z'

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

/** a run of inline elements turned around; newlines in the text reverse the lines too */
function flipInline(elements: Element[]): Element[] {
  // trailing newlines stay at the end instead of becoming leading ones
  let trailing = ''
  const list = [...elements]
  while (list.length) {
    const last = list[list.length - 1]
    if (last.type !== 'text' || typeof last.text !== 'string') break
    const text = last.text.replace(/\n+$/, '')
    trailing = last.text.slice(text.length) + trailing
    if (text) {
      list[list.length - 1] = { ...last, text }
      break
    }
    list.pop()
  }
  const out = list.reverse().map((element) => {
    if (element.style?.code) return element
    if (element.type === 'text' && typeof element.text === 'string') {
      return { ...element, text: flipText(element.text) }
    }
    if (element.type === 'link' && typeof element.url === 'string') {
      return { ...element, text: flipText(element.text || element.url) }
    }
    return element
  })
  if (trailing) out.push({ type: 'text', text: trailing })
  return out
}

/** a top-level rich text element turned around; code blocks are left as they are */
function flipContainer(container: Element): Element {
  if (!Array.isArray(container.elements)) return container
  switch (container.type) {
    case 'rich_text_section':
    case 'rich_text_quote':
      return { ...container, elements: flipInline(container.elements) }
    case 'rich_text_list':
      return {
        ...container,
        elements: [...container.elements].reverse().map(flipContainer),
      }
    default:
      return container
  }
}

function flipBlock(block: Block): Block {
  if (block.type !== 'rich_text' || !Array.isArray(block.elements)) return block
  if (typeof block.block_id === 'string' && block.block_id.startsWith(FLIPPED))
    return block
  return {
    ...block,
    block_id: `${FLIPPED}${block.block_id ?? Math.random().toString(36).slice(2, 8)}`,
    elements: [...block.elements].reverse().map(flipContainer),
  }
}

export default class Australian extends TautPlugin<typeof Australian> {
  static readonly id = 'Australian'
  static readonly pluginName = 'Australian'
  static readonly description =
    'Adds an Australia button to the message box that sends your messages upside down, with Australian versions of emoji'
  static readonly authors = [
    { name: 'Ingo Wolf', url: 'https://github.com/ingoau' },
  ]
  static readonly category = 'messageBox'
  static readonly defaultConfig = {
    enabled: false,
  }

  /** messages are being sent upside down */
  private readonly active = this.api.storage.store('active', false)
  /** names of the workspace's custom emoji */
  private emoji = new Set<string>()

  start(): void {
    this.api.onMessageSendBlocks((blocks) => {
      if (!this.active.get()) return blocks
      const exists = (name: string) => this.emoji.has(name)
      return blocks.map((block) =>
        block.type === 'rich_text' ? aussieNode(flipBlock(block), exists) : block
      )
    })

    void this.loadEmoji()
    const timer = setInterval(() => void this.loadEmoji(), EMOJI_REFRESH)
    this.api.signal.addEventListener('abort', () => clearInterval(timer))

    this.api.setStyle(`
      .taut-australian-icon {
        transition: transform 0.2s;
      }
      .taut-australian-icon--on {
        transform: rotate(180deg);
      }
    `)

    this.api.composer.addButton({
      id: 'taut-australian',
      placement: 'end',
      render: () => {
        const active = this.active.use()
        const label = active ? 'Stop sending upside down' : 'Send upside down'
        return {
          icon: (
            <svg
              className={`taut-australian-icon${active ? ' taut-australian-icon--on' : ''}`}
              width="18"
              height="18"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                d={AUSTRALIA}
                fill={active ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          ),
          label,
          tooltip: label,
          pressed: active,
          onClick: () => void this.active.set(!active),
        }
      },
    })

    this.log('Started')
  }

  private async loadEmoji() {
    try {
      const res = await this.api.userAPI<{ emoji?: Record<string, string> }>(
        'emoji.list',
        {},
        { signal: this.api.signal }
      )
      if (this.api.signal.aborted) return
      this.emoji = new Set(Object.keys(res.emoji ?? {}))
      this.log(`${this.emoji.size} custom emoji loaded`)
    } catch (error) {
      if (!this.api.signal.aborted) this.log('Could not load custom emoji', error)
    }
  }
}
