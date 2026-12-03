// Lista fechada de tokens que um tema pode definir e a gramática dos valores
// (spec «Temas como plugins», secções 5 e 6). Mudar esta lista é mudar o contrato
// com o PACE: só junto com a mudança equivalente na aplicação.

/** Tokens que já existem no globals.css do PACE. */
export const EXISTING_TOKENS = [
  // Superfícies e tinta
  '--bg', '--sf', '--sf2', '--sf3', '--bd', '--bd2', '--ink', '--ink2', '--ink3',
  // Ações e destaque
  '--btn', '--btnInk', '--link', '--hl', '--hlInk', '--hlSub', '--hlBd',
  // Estados e cores
  '--teal', '--tealS', '--tealInk', '--red', '--redS', '--redInk', '--blue', '--blueFill', '--blueS',
  '--p-green', '--p-pink', '--p-lilac', '--p-peach', '--warn', '--violetInk', '--intBg', '--shadow',
  // Balões do fio do ticket
  '--bubbleCli', '--bubbleCliBd', '--bubbleInt', '--bubbleIntBd',
  // Constantes do cartão destaque
  '--hl-sf', '--hl-bd2', '--hl-body', '--hl-muted', '--hl-red', '--hl-teal', '--dot-ok',
]

/** Tokens novos da secção 5 (os componentes passam a lê-los). */
export const NEW_TOKENS = [
  '--side-bg', '--side-ink', '--side-ink2', '--side-bd', '--side-hover',
  '--nav-on', '--nav-onInk', '--tab-bar',
  '--ai-btn', '--ai-btnInk', '--ai-btnBd',
  '--orb-from', '--orb-to',
  '--card-stripe', '--card-stripe-h',
  '--bubble-rule', '--bubble-rule-w',
  '--glow', '--bg-dot',
]

export const ALL_TOKENS = [...EXISTING_TOKENS, ...NEW_TOKENS]
export const TOKEN_SET = new Set(ALL_TOKENS)

/** Tokens de tamanho: de 0px a 12px, em passos de .5. */
export const SIZE_TOKENS = new Set(['--card-stripe-h', '--bubble-rule-w'])
/** O único token de sombra. */
export const SHADOW_TOKENS = new Set(['--shadow'])

export const MAX_VALUE_LENGTH = 120

/** @param {string} token */
export function tokenKind(token) {
  if (SIZE_TOKENS.has(token)) return 'size'
  if (SHADOW_TOKENS.has(token)) return 'shadow'
  return 'color'
}

/** @param {string} token */
export function isColorToken(token) {
  return TOKEN_SET.has(token) && tokenKind(token) === 'color'
}

// Trechos recusados em qualquer valor, antes da gramática (secção 6).
const FORBIDDEN = [
  { re: /;/, what: '«;»' },
  { re: /\{/, what: '«{»' },
  { re: /\}/, what: '«}»' },
  { re: /</, what: '«<»' },
  { re: />/, what: '«>»' },
  { re: /["'`]/, what: 'aspas' },
  { re: /\\/, what: '«\\»' },
  { re: /url\s*\(/i, what: '«url(»' },
  { re: /expression/i, what: '«expression»' },
  { re: /@/, what: '«@»' },
]

const HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/
const BYTE = '(\\d{1,3})'
const ALPHA = '((?:0|1)(?:\\.\\d+)?|\\.\\d+)'
const SEP = '\\s*,\\s*'
const RGB_RE = new RegExp(`^rgb\\(\\s*${BYTE}${SEP}${BYTE}${SEP}${BYTE}\\s*\\)$`)
const RGBA_RE = new RegExp(`^rgba\\(\\s*${BYTE}${SEP}${BYTE}${SEP}${BYTE}${SEP}${ALPHA}\\s*\\)$`)
const VAR_RE = /^var\(\s*(--[A-Za-z0-9-]+)\s*\)$/
const SIZE_RE = /^(0|[1-9]\d?)(\.5)?px$/
const LENGTH_RE = /^(?:0|-?(?:\d+(?:\.\d+)?|\.\d+)px)$/

/**
 * Valida um valor de cor. Devolve `null` se for válido, ou a mensagem do problema.
 * @param {string} value
 * @returns {string | null}
 */
export function checkColor(value) {
  if (value === 'transparent') return null
  if (HEX_RE.test(value)) return null
  const rgb = RGB_RE.exec(value) ?? RGBA_RE.exec(value)
  if (rgb) {
    for (const part of rgb.slice(1, 4)) {
      if (Number(part) > 255) return `componente ${part} fora de 0–255 em «${value}»`
    }
    if (rgb[4] !== undefined && Number(rgb[4]) > 1) return `alfa ${rgb[4]} fora de 0–1 em «${value}»`
    return null
  }
  const v = VAR_RE.exec(value)
  if (v) {
    const ref = v[1]
    if (!TOKEN_SET.has(ref)) return `var(${ref}) aponta para um token que não está na lista`
    if (!isColorToken(ref)) return `var(${ref}) aponta para um token que não é cor`
    return null
  }
  return `«${value}» não é uma cor aceita (#rgb, #rrggbb, #rrggbbaa, rgb(), rgba(), transparent ou var(--token))`
}

/**
 * @param {string} value
 * @returns {string | null}
 */
export function checkSize(value) {
  const m = SIZE_RE.exec(value)
  if (!m) return `«${value}» não é um tamanho aceito (de 0px a 12px, em passos de .5, por exemplo 3px ou 2.5px)`
  const n = Number(m[1]) + (m[2] ? 0.5 : 0)
  if (n > 12) return `«${value}» passa de 12px`
  return null
}

/**
 * Divide por vírgulas que não estão dentro de parênteses.
 * @param {string} value
 */
function splitTopLevel(value) {
  const parts = []
  let depth = 0
  let start = 0
  for (let i = 0; i < value.length; i++) {
    const ch = value[i]
    if (ch === '(') depth++
    else if (ch === ')') depth--
    else if (ch === ',' && depth === 0) {
      parts.push(value.slice(start, i))
      start = i + 1
    }
  }
  parts.push(value.slice(start))
  return parts.map((p) => p.trim())
}

/**
 * Divide uma sombra em palavras, sem partir as funções (rgba(…), var(…)).
 * @param {string} shadow
 */
function splitWords(shadow) {
  const words = []
  let depth = 0
  let cur = ''
  for (const ch of shadow) {
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (/\s/.test(ch) && depth === 0) {
      if (cur) words.push(cur)
      cur = ''
    } else {
      cur += ch
    }
  }
  if (cur) words.push(cur)
  return words
}

/** @param {string} word */
function checkLength(word) {
  if (!LENGTH_RE.test(word)) return `«${word}» não é um tamanho de sombra aceito (0 ou um número em px)`
  if (word !== '0' && Math.abs(Number(word.slice(0, -2))) > 40) return `«${word}» fora de -40px a 40px`
  return null
}

/**
 * @param {string} value
 * @returns {string | null}
 */
export function checkShadow(value) {
  if (value === 'none') return null
  const shadows = splitTopLevel(value)
  if (shadows.length > 3) return `a sombra tem ${shadows.length} camadas; o máximo é 3`
  for (const shadow of shadows) {
    if (!shadow) return 'a sombra tem uma camada vazia (vírgula a mais?)'
    const words = splitWords(shadow)
    if (words[0] === 'inset') words.shift()
    if (words.length < 3 || words.length > 5) {
      return `«${shadow}» não segue [inset] <x> <y> [<blur> [<spread>]] <cor>`
    }
    const color = words.pop() ?? ''
    for (const w of words) {
      const err = checkLength(w)
      if (err) return err
    }
    const err = checkColor(color)
    if (err) return `cor da sombra: ${err}`
  }
  return null
}

/**
 * Valida o valor de um token pela gramática da secção 6.
 * @param {string} token
 * @param {unknown} value
 * @returns {string | null}
 */
export function checkTokenValue(token, value) {
  if (!TOKEN_SET.has(token)) return `o token ${token} não está na lista de tokens que um tema pode definir`
  if (typeof value !== 'string') return `o valor de ${token} tem de ser texto`
  if (value.length === 0) return `o valor de ${token} está vazio`
  if (value.length > MAX_VALUE_LENGTH) return `o valor de ${token} tem ${value.length} caracteres; o máximo é ${MAX_VALUE_LENGTH}`
  for (const f of FORBIDDEN) {
    if (f.re.test(value)) return `o valor de ${token} tem ${f.what}, que não é aceito`
  }
  if (value !== value.trim()) return `o valor de ${token} tem espaços no começo ou no fim`
  const kind = tokenKind(token)
  const err = kind === 'size' ? checkSize(value) : kind === 'shadow' ? checkShadow(value) : checkColor(value)
  return err ? `${token}: ${err}` : null
}
