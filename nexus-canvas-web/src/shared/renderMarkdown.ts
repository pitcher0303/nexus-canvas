// 마크다운 → 안전한 HTML. marked로 변환하고 DOMPurify로 거른다. 원문 HTML은 글자로 보인다
//  #NX-12 → <span data-node="NX-12">, @이름 → <span data-mention="이름"> (2단계에서 NodeChip이 이 자리를 쓴다)
import DOMPurify from 'dompurify'
import { Marked, type TokenizerAndRendererExtension, type Tokens } from 'marked'

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
/** 앞 글자가 영문·숫자·점이면 이메일·주소의 일부로 보고 건너뛴다 */
const glued = (tokens: { raw: string }[]) => /[\w.]$/.test(tokens.at(-1)?.raw ?? '')

/** meName = 내 이름(손으로 친 @이름과 맞춘다), meId = 내 사용자 ID(@[이름](ID)와 맞춘다) */
export interface MarkdownOptions { plain?: boolean; meName?: string; meId?: string }

function build({ plain, meName, meId }: MarkdownOptions) {
  const nodeRef: TokenizerAndRendererExtension = {
    name: 'nodeRef', level: 'inline',
    start: (src) => src.match(/#(?:\[[A-Z]+-\d+\]\(|[A-Z]+-\d)/)?.index,
    tokenizer(src, tokens) {
      // 서버가 저장하는 꼴 #[NX-104](노드 ID): 번호는 글자로, ID는 눌렀을 때 쓴다. 손으로 친 #NX-104(번호만)도 읽는다
      const b = /^#\[([A-Z]+-\d+)\]\(([^)\s]+)\)/.exec(src)
      if (b && !glued(tokens)) return { type: 'nodeRef', raw: b[0], key: b[1], id: b[2] }
      const m = /^#([A-Z]+-\d+)/.exec(src)
      if (m && !glued(tokens)) return { type: 'nodeRef', raw: m[0], key: m[1], id: null }
    },
    renderer: (t) => (plain ? `<b class="md-tid">${esc(t.key)}</b>`
      : `<span class="md-node" data-node="${esc(t.id ?? t.key)}"${t.id ? '' : ` data-node-key="${esc(t.key)}"`}>${esc(t.key)}</span>`),
  }
  const mention: TokenizerAndRendererExtension = {
    name: 'mention', level: 'inline',
    start: (src) => src.match(/@(?:\[[^\]\n]+\]\(|[가-힣A-Za-z])/)?.index,
    tokenizer(src, tokens) {
      // 서버가 저장하는 꼴 @[이름](사용자 ID). 손으로 친 @이름도 읽는다
      const b = /^@\[([^\]\n]+)\]\(([^)\s]+)\)/.exec(src)
      if (b && !glued(tokens)) return { type: 'mention', raw: b[0], name: b[1], userId: b[2] }
      const m = /^@([가-힣A-Za-z]+)/.exec(src)
      if (m && !glued(tokens)) return { type: 'mention', raw: m[0], name: m[1], userId: null }
    },
    renderer: (t) => `<span class="md-mention${t.name === meName || (meId && t.userId === meId) ? ' md-me' : ''}" data-mention="${esc(t.name)}">@${esc(t.name)}</span>`,
  }
  return new Marked({
    gfm: true, breaks: true, async: false,
    extensions: [nodeRef, mention],
    renderer: { html: ({ text }: Tokens.HTML | Tokens.Tag) => esc(text) },
  })
}

// 링크는 새 창으로, 원래 창을 건드리지 못하게
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') { node.setAttribute('target', '_blank'); node.setAttribute('rel', 'noopener noreferrer') }
})

const cache = new Map<string, Marked>()

export function renderMarkdown(src: string, opts: MarkdownOptions = {}) {
  const key = `${opts.plain ? 1 : 0}|${opts.meName ?? ''}|${opts.meId ?? ''}`
  let md = cache.get(key)
  if (!md) { md = build(opts); cache.set(key, md) }
  const html = md.parse(src) as string
  // img: 본문에는 이미지를 보이지 않는다 (이미지는 첨부로만). 외부 주소 이미지로 읽은 시각·IP를 몰래 모으는 것도 막는다
  return DOMPurify.sanitize(html, { ADD_ATTR: ['target'], FORBID_TAGS: ['style', 'form', 'input', 'button', 'img'] })
}

/** 미리보기·인용용: 마크다운 기호를 지운 한 줄 텍스트 */
export function mdPlain(src: string, n = 60) {
  const t = src.replace(/```[\s\S]*?```/g, '[코드]').replace(/^\s*[-*] |^\s*\d+\. |^#{1,3} /gm, '')
    .replace(/[*~`>]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim()
  return t.length > n ? `${t.slice(0, n)}…` : t
}
