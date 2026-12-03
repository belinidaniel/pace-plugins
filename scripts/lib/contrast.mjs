// Contraste WCAG 2.x, AA (4.5:1), sobre os tokens de um tema (spec, secção 7).
// Um token em falta cai no padrão do PACE da mesma base; var() resolve-se;
// uma cor com alfa compõe-se sobre a superfície que fica por baixo.

export const AA_MIN = 4.5

/**
 * Pares verificados: [texto, fundo, superfície por baixo do fundo].
 * Sem superfície explícita, o fundo compõe-se sobre --bg (e --bg sobre a tela da base).
 */
export const CONTRAST_PAIRS = [
  ['--ink', '--bg'],
  ['--ink', '--sf'],
  ['--ink2', '--sf'],
  ['--ink3', '--sf'],
  ['--btnInk', '--btn'],
  ['--link', '--sf'],
  ['--redInk', '--redS', '--sf'],
  ['--tealInk', '--tealS', '--sf'],
  ['--blue', '--blueS', '--sf'],
  ['--side-ink', '--side-bg'],
  ['--side-ink2', '--side-bg'],
  ['--nav-onInk', '--nav-on', '--side-bg'],
  ['--hlInk', '--hl'],
  ['--ai-btnInk', '--ai-btn'],
  ['--ink', '--bubbleCli', '--sf'],
  ['--link', '--bubbleCli', '--sf'],
  ['--ink', '--bubbleInt', '--sf'],
  ['--link', '--bubbleInt', '--sf'],
  ['--violetInk', '--p-lilac', '--sf'],
]

/** @typedef {{ r: number, g: number, b: number, a: number }} Rgba */

/**
 * Lê uma cor já validada pela gramática (sem var()).
 * @param {string} value
 * @returns {Rgba}
 */
export function parseColor(value) {
  if (value === 'transparent') return { r: 0, g: 0, b: 0, a: 0 }
  if (value.startsWith('#')) {
    let hex = value.slice(1)
    if (hex.length === 3) hex = [...hex].map((c) => c + c).join('')
    const n = (i) => parseInt(hex.slice(i, i + 2), 16)
    return { r: n(0), g: n(2), b: n(4), a: hex.length === 8 ? n(6) / 255 : 1 }
  }
  const m = /^rgba?\(([^)]*)\)$/.exec(value)
  if (m) {
    const parts = m[1].split(',').map((p) => Number(p.trim()))
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length === 4 ? parts[3] : 1 }
  }
  throw new Error(`cor ilegível: ${value}`)
}

/**
 * Compõe uma cor (com alfa) sobre um fundo opaco.
 * @param {Rgba} top
 * @param {Rgba} under
 * @returns {Rgba}
 */
export function over(top, under) {
  const a = top.a
  return {
    r: top.r * a + under.r * (1 - a),
    g: top.g * a + under.g * (1 - a),
    b: top.b * a + under.b * (1 - a),
    a: 1,
  }
}

/** @param {number} c 0–255 */
function channel(c) {
  const s = c / 255
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

/** @param {Rgba} c */
export function luminance(c) {
  return 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b)
}

/**
 * @param {Rgba} a
 * @param {Rgba} b
 */
export function ratio(a, b) {
  const la = luminance(a)
  const lb = luminance(b)
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

/** @param {Rgba} c */
export function toHex(c) {
  const h = (n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0')
  return `#${h(c.r)}${h(c.g)}${h(c.b)}`.toUpperCase()
}

/**
 * Cria um resolvedor dos tokens de um tema sobre os padrões da base.
 * @param {Record<string, string>} tokens tokens do tema
 * @param {Record<string, string>} defaults padrões da mesma base (scripts/defaults.json)
 */
export function makeResolver(tokens, defaults) {
  /**
   * @param {string} token
   * @param {string[]} [seen]
   * @returns {Rgba}
   */
  function raw(token, seen = []) {
    if (seen.includes(token)) throw new Error(`referência circular: ${[...seen, token].join(' → ')}`)
    const value = Object.hasOwn(tokens, token) ? tokens[token] : defaults[token]
    if (value === undefined) throw new Error(`o token ${token} não tem valor nem padrão`)
    const v = /^var\(\s*(--[A-Za-z0-9-]+)\s*\)$/.exec(value)
    if (v) return raw(v[1], [...seen, token])
    return parseColor(value)
  }
  return { raw }
}

/**
 * Calcula os pares de contraste de um tema.
 * @param {{ base: 'light' | 'dark', tokens: Record<string, string> }} theme
 * @param {{ light: Record<string, string>, dark: Record<string, string> }} allDefaults
 */
export function contrastReport(theme, allDefaults) {
  const defaults = allDefaults[theme.base]
  const { raw } = makeResolver(theme.tokens ?? {}, defaults)
  const canvas = theme.base === 'dark' ? { r: 0, g: 0, b: 0, a: 1 } : { r: 255, g: 255, b: 255, a: 1 }
  const bg = over(raw('--bg'), canvas)
  /** @param {string} token */
  const surface = (token) => (token === '--bg' ? bg : over(raw(token), bg))

  return CONTRAST_PAIRS.map(([fgToken, bgToken, underToken]) => {
    const under = underToken ? surface(underToken) : bg
    const back = bgToken === '--bg' ? bg : over(raw(bgToken), under)
    const fore = over(raw(fgToken), back)
    const r = ratio(fore, back)
    return {
      fg: fgToken,
      bg: bgToken,
      under: underToken ?? null,
      ratio: r,
      ok: r >= AA_MIN,
      fgHex: toHex(fore),
      bgHex: toHex(back),
    }
  })
}

/** Mostra a razão com duas casas, arredondada para baixo (4.499 não aparece como 4.50). */
export function formatRatio(r) {
  return (Math.floor(r * 100) / 100).toFixed(2)
}

/**
 * Cores do themePreview do catálogo, já compostas e em #RRGGBB.
 * @param {{ base: 'light' | 'dark', tokens: Record<string, string> }} theme
 * @param {{ light: Record<string, string>, dark: Record<string, string> }} allDefaults
 */
export function previewColors(theme, allDefaults) {
  const { raw } = makeResolver(theme.tokens ?? {}, allDefaults[theme.base])
  const canvas = theme.base === 'dark' ? { r: 0, g: 0, b: 0, a: 1 } : { r: 255, g: 255, b: 255, a: 1 }
  const bg = over(raw('--bg'), canvas)
  const sf = over(raw('--sf'), bg)
  return {
    background: toHex(bg),
    foreground: toHex(over(raw('--ink'), bg)),
    accent: toHex(over(raw('--btn'), bg)),
    surface: toHex(sf),
  }
}
