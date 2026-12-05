// Validação do formato (spec dos temas, secções 3.1 a 3.3 e 6; spec dos layouts, secção 3), do contentHash (3.4) e do contraste (7).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { checkTokenValue } from './tokens.mjs'
import { contrastReport, formatRatio, AA_MIN, previewColors } from './contrast.mjs'
import { pluginHash } from './hash.mjs'

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/
export const SLUG_MAX = 40
export const SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
export const HASH_RE = /^[0-9a-f]{64}$/
export const THEME_PATH_RE = /^themes\/[a-z0-9][a-z0-9._-]*\.json$/
export const OFFICIAL_PUBLISHER = 'trh'
export const NAME_MAX = 60
export const DESCRIPTION_MAX = 240
export const MAX_THEMES = 6
export const LAYOUT_PATH_RE = /^layouts\/[a-z0-9][a-z0-9._-]*\.json$/
export const MAX_LAYOUTS = 6
export const LAYOUT_TITLE_MAX = 80
// As categorias de plugin que o repositório conhece, pela chave de `contributes`.
export const KINDS = ['themes', 'layouts']
export const LAYOUT_SCREENS = ['ticket']
export const LAYOUT_CARDS = ['details', 'development', 'agents', 'tracker']
// Os cartões que o layout pode esconder: só os de leitura (o resto tem ação e é sempre da tela).
export const LAYOUT_HIDEABLE_CARDS = ['tracker']
export const LAYOUT_PANEL_TABS = ['changes', 'plan', 'runs', 'artifacts', 'files', 'activity']
export const LAYOUT_CARDS_WIDTH = { min: 280, max: 480 }
export const LAYOUT_PANEL_WIDTH = { min: 280, max: 640 }

const MANIFEST_KEYS = ['manifestVersion', 'id', 'publisher', 'name', 'version', 'execution', 'description', 'license', 'contributes', 'capabilities']
const THEME_ENTRY_KEYS = ['id', 'title', 'path']
const THEME_KEYS = ['schemaVersion', 'base', 'sidebarBase', 'tokens']
const LAYOUT_ENTRY_KEYS = ['id', 'title', 'screen', 'path']
const LAYOUT_KEYS = ['schemaVersion', 'screen', 'columns', 'startTab', 'cards', 'hiddenCards', 'panel']
const LAYOUT_COLUMNS_KEYS = ['cards', 'cardsWidth']
const LAYOUT_CARD_KEYS = ['id', 'open']
const LAYOUT_PANEL_KEYS = ['open', 'tab', 'width']
const CATALOG_KEYS = ['schemaVersion', 'name', 'owner', 'plugins']
const CATALOG_PLUGIN_KEYS = ['id', 'source', 'description', 'categories', 'releases']
const SOURCE_KEYS = ['kind', 'path']
const RELEASE_KEYS = ['version', 'contentHash', 'execution', 'name', 'license', 'themePreview', 'contributes']
// Num plugin de layouts a versão não leva `themePreview`.
const LAYOUT_RELEASE_KEYS = RELEASE_KEYS.filter((k) => k !== 'themePreview')
const PREVIEW_KEYS = ['label', 'base', 'background', 'foreground', 'accent', 'surface']
const CONTRIB_KEYS = ['kind', 'name']
// Arquivos aceitos na pasta de um plugin (o resto é recusado: um plugin é só dados).
const PLUGIN_ENTRIES = new Set(['pace-plugin.json', 'LICENSE', 'README.md', 'themes', 'layouts', 'images'])
const IGNORED = new Set(['.DS_Store'])

/** @param {unknown} v */
const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * Recusa chaves desconhecidas e acusa as que faltam.
 * @param {Record<string, unknown>} obj
 * @param {string[]} allowed
 * @param {string[]} required
 * @param {string} where
 * @param {string[]} errors
 */
function checkKeys(obj, allowed, required, where, errors) {
  for (const k of Object.keys(obj)) {
    if (!allowed.includes(k)) errors.push(`${where}: chave desconhecida «${k}»`)
  }
  for (const k of required) {
    if (!Object.hasOwn(obj, k)) errors.push(`${where}: falta a chave «${k}»`)
  }
}

/**
 * @param {unknown} v
 * @param {number} max
 */
function isText(v, max) {
  return typeof v === 'string' && v.trim().length > 0 && v.length <= max && !/[\u0000-\u001f]/.test(v)
}

/** @param {unknown} v */
function isSlug(v) {
  return typeof v === 'string' && v.length <= SLUG_MAX && SLUG_RE.test(v)
}

/**
 * @param {string} a
 * @param {string} b
 */
export function compareSemver(a, b) {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i]
  }
  return 0
}

/**
 * Lê um JSON; devolve o valor ou a mensagem do erro.
 * @param {string} file
 * @returns {{ value?: any, error?: string }}
 */
export function readJson(file) {
  let text
  try {
    text = readFileSync(file, 'utf8')
  } catch {
    return { error: 'arquivo não encontrado' }
  }
  try {
    return { value: JSON.parse(text) }
  } catch (e) {
    return { error: `JSON inválido (${e instanceof Error ? e.message : String(e)})` }
  }
}

/**
 * Os temas de contributes.themes.
 * @param {unknown} themes
 * @param {string} where
 * @param {string[]} errors
 */
function validateThemeEntries(themes, where, errors) {
  if (!Array.isArray(themes) || themes.length < 1 || themes.length > MAX_THEMES) {
    errors.push(`${where}: contributes.themes tem de ter de 1 a ${MAX_THEMES} temas`)
    return
  }
  const ids = new Set()
  const paths = new Set()
  themes.forEach((t, i) => {
    const w = `${where}: contributes.themes[${i}]`
    if (!isObject(t)) {
      errors.push(`${w} tem de ser um objeto`)
      return
    }
    checkKeys(t, THEME_ENTRY_KEYS, THEME_ENTRY_KEYS, w, errors)
    if (Object.hasOwn(t, 'id')) {
      if (!isSlug(t.id)) errors.push(`${w}: id «${t.id}» tem de ser minúsculas, números e hífens (até ${SLUG_MAX})`)
      else if (ids.has(t.id)) errors.push(`${w}: id «${t.id}» repetido`)
      ids.add(t.id)
    }
    if (Object.hasOwn(t, 'title') && !isText(t.title, NAME_MAX)) errors.push(`${w}: title tem de ser um texto de 1 a ${NAME_MAX} caracteres`)
    if (Object.hasOwn(t, 'path')) {
      if (typeof t.path !== 'string' || t.path.includes('..') || !THEME_PATH_RE.test(t.path)) {
        errors.push(`${w}: path «${t.path}» tem de ser themes/<nome>.json (relativo, sem «..»)`)
      } else if (paths.has(t.path)) {
        errors.push(`${w}: path «${t.path}» repetido`)
      }
      paths.add(t.path)
    }
  })
}

/**
 * Os layouts de contributes.layouts (secção 3.1 da spec dos layouts).
 * @param {unknown} layouts
 * @param {string} where
 * @param {string[]} errors
 */
function validateLayoutEntries(layouts, where, errors) {
  if (!Array.isArray(layouts) || layouts.length < 1 || layouts.length > MAX_LAYOUTS) {
    errors.push(`${where}: contributes.layouts tem de ter de 1 a ${MAX_LAYOUTS} layouts`)
    return
  }
  const ids = new Set()
  const paths = new Set()
  layouts.forEach((l, i) => {
    const w = `${where}: contributes.layouts[${i}]`
    if (!isObject(l)) {
      errors.push(`${w} tem de ser um objeto`)
      return
    }
    checkKeys(l, LAYOUT_ENTRY_KEYS, LAYOUT_ENTRY_KEYS, w, errors)
    if (Object.hasOwn(l, 'id')) {
      if (!isSlug(l.id)) errors.push(`${w}: id «${l.id}» tem de ser minúsculas, números e hífens (até ${SLUG_MAX})`)
      else if (ids.has(l.id)) errors.push(`${w}: id «${l.id}» repetido`)
      ids.add(l.id)
    }
    if (Object.hasOwn(l, 'title') && !isText(l.title, LAYOUT_TITLE_MAX)) errors.push(`${w}: title tem de ser um texto de 1 a ${LAYOUT_TITLE_MAX} caracteres`)
    if (Object.hasOwn(l, 'screen') && !LAYOUT_SCREENS.includes(l.screen)) errors.push(`${w}: screen tem de ser ${LAYOUT_SCREENS.map((x) => `"${x}"`).join(' ou ')}`)
    if (Object.hasOwn(l, 'path')) {
      if (typeof l.path !== 'string' || l.path.includes('..') || !LAYOUT_PATH_RE.test(l.path)) {
        errors.push(`${w}: path «${l.path}» tem de ser layouts/<nome>.json (relativo, sem «..»)`)
      } else if (paths.has(l.path)) {
        errors.push(`${w}: path «${l.path}» repetido`)
      }
      paths.add(l.path)
    }
  })
}

/**
 * Valida o manifesto pace-plugin.json (secção 3.1).
 * @param {unknown} m
 * @param {string} where
 */
export function validateManifest(m, where = 'pace-plugin.json') {
  const errors = []
  if (!isObject(m)) return [`${where}: o manifesto tem de ser um objeto JSON`]
  checkKeys(m, MANIFEST_KEYS, MANIFEST_KEYS, where, errors)
  if (Object.hasOwn(m, 'manifestVersion') && m.manifestVersion !== 1) errors.push(`${where}: manifestVersion tem de ser 1`)
  if (Object.hasOwn(m, 'id') && !isSlug(m.id)) errors.push(`${where}: id «${m.id}» tem de ser minúsculas, números e hífens (até ${SLUG_MAX})`)
  if (Object.hasOwn(m, 'publisher') && !isSlug(m.publisher)) errors.push(`${where}: publisher «${m.publisher}» tem de ser minúsculas, números e hífens (até ${SLUG_MAX})`)
  if (Object.hasOwn(m, 'name') && !isText(m.name, NAME_MAX)) errors.push(`${where}: name tem de ser um texto de 1 a ${NAME_MAX} caracteres`)
  if (Object.hasOwn(m, 'version') && !(typeof m.version === 'string' && SEMVER_RE.test(m.version))) errors.push(`${where}: version «${m.version}» tem de ser semver X.Y.Z`)
  if (Object.hasOwn(m, 'execution') && m.execution !== 'data') errors.push(`${where}: execution tem de ser "data" (estes plugins não têm código)`)
  if (Object.hasOwn(m, 'description') && !isText(m.description, DESCRIPTION_MAX)) errors.push(`${where}: description tem de ser um texto de 1 a ${DESCRIPTION_MAX} caracteres`)
  if (Object.hasOwn(m, 'license') && !isText(m.license, 40)) errors.push(`${where}: license tem de ser um texto (ex.: "MIT")`)
  if (Object.hasOwn(m, 'capabilities') && !(Array.isArray(m.capabilities) && m.capabilities.length === 0)) errors.push(`${where}: capabilities tem de ser [] (um plugin de dados não pede permissões)`)
  if (Object.hasOwn(m, 'contributes')) {
    const c = m.contributes
    if (!isObject(c)) {
      errors.push(`${where}: contributes tem de ser um objeto`)
    } else {
      const kinds = Object.keys(c)
      if (kinds.length !== 1) errors.push(`${where}: contributes tem de ter exatamente uma chave (themes ou layouts), um plugin é de uma categoria só`)
      for (const k of kinds) {
        if (!KINDS.includes(k)) errors.push(`${where}: contributes: chave desconhecida «${k}»`)
      }
      if (Object.hasOwn(c, 'themes')) validateThemeEntries(c.themes, where, errors)
      if (Object.hasOwn(c, 'layouts')) validateLayoutEntries(c.layouts, where, errors)
    }
  }
  return errors
}

/**
 * Valida um tema themes/<tema>.json (secções 3.2 e 6).
 * @param {unknown} t
 * @param {string} where
 */
export function validateTheme(t, where = 'tema') {
  const errors = []
  if (!isObject(t)) return [`${where}: o tema tem de ser um objeto JSON`]
  checkKeys(t, THEME_KEYS, ['schemaVersion', 'base', 'tokens'], where, errors)
  if (Object.hasOwn(t, 'schemaVersion') && t.schemaVersion !== 1) errors.push(`${where}: schemaVersion tem de ser 1`)
  if (Object.hasOwn(t, 'base') && t.base !== 'light' && t.base !== 'dark') errors.push(`${where}: base tem de ser "light" ou "dark"`)
  if (Object.hasOwn(t, 'sidebarBase') && t.sidebarBase !== 'light' && t.sidebarBase !== 'dark') errors.push(`${where}: sidebarBase tem de ser "light" ou "dark"`)
  if (Object.hasOwn(t, 'tokens')) {
    if (!isObject(t.tokens)) {
      errors.push(`${where}: tokens tem de ser um objeto { "--token": "valor" }`)
    } else {
      for (const [k, v] of Object.entries(t.tokens)) {
        const err = checkTokenValue(k, v)
        if (err) errors.push(`${where}: ${err}`)
      }
    }
  }
  return errors
}

/**
 * Um inteiro dentro de limites.
 * @param {unknown} v
 * @param {{ min: number, max: number }} range
 */
const isIntIn = (v, range) => Number.isInteger(v) && /** @type {number} */ (v) >= range.min && /** @type {number} */ (v) <= range.max

/**
 * Valida um layout layouts/<nome>.json (secção 3.2 da spec dos layouts). Todos os objetos são estritos.
 * @param {unknown} l
 * @param {string} where
 */
export function validateLayout(l, where = 'layout') {
  const errors = []
  if (!isObject(l)) return [`${where}: o layout tem de ser um objeto JSON`]
  checkKeys(l, LAYOUT_KEYS, ['schemaVersion', 'screen'], where, errors)
  if (Object.hasOwn(l, 'schemaVersion') && l.schemaVersion !== 1) errors.push(`${where}: schemaVersion tem de ser 1`)
  if (Object.hasOwn(l, 'screen') && !LAYOUT_SCREENS.includes(/** @type {any} */ (l.screen))) errors.push(`${where}: screen tem de ser "ticket"`)

  if (Object.hasOwn(l, 'columns')) {
    const c = l.columns
    if (!isObject(c)) errors.push(`${where}: columns tem de ser um objeto`)
    else {
      checkKeys(c, LAYOUT_COLUMNS_KEYS, [], `${where}: columns`, errors)
      if (Object.hasOwn(c, 'cards') && c.cards !== 'right' && c.cards !== 'left') errors.push(`${where}: columns.cards tem de ser "right" ou "left"`)
      if (Object.hasOwn(c, 'cardsWidth') && !isIntIn(c.cardsWidth, LAYOUT_CARDS_WIDTH)) {
        errors.push(`${where}: columns.cardsWidth tem de ser um inteiro de ${LAYOUT_CARDS_WIDTH.min} a ${LAYOUT_CARDS_WIDTH.max}`)
      }
    }
  }

  if (Object.hasOwn(l, 'startTab') && l.startTab !== 'description' && l.startTab !== 'conversation') {
    errors.push(`${where}: startTab tem de ser "description" ou "conversation"`)
  }

  /** @type {Set<unknown>} */
  const listed = new Set()
  if (Object.hasOwn(l, 'cards')) {
    if (!Array.isArray(l.cards)) errors.push(`${where}: cards tem de ser uma lista`)
    else {
      l.cards.forEach((card, i) => {
        const w = `${where}: cards[${i}]`
        if (!isObject(card)) {
          errors.push(`${w} tem de ser um objeto`)
          return
        }
        checkKeys(card, LAYOUT_CARD_KEYS, ['id'], w, errors)
        if (Object.hasOwn(card, 'id')) {
          if (!LAYOUT_CARDS.includes(/** @type {any} */ (card.id))) errors.push(`${w}: id tem de ser ${LAYOUT_CARDS.map((x) => `"${x}"`).join(', ')}`)
          else if (listed.has(card.id)) errors.push(`${w}: id «${card.id}» repetido`)
          listed.add(card.id)
        }
        if (Object.hasOwn(card, 'open') && typeof card.open !== 'boolean') errors.push(`${w}: open tem de ser true ou false`)
      })
    }
  }

  if (Object.hasOwn(l, 'hiddenCards')) {
    if (!Array.isArray(l.hiddenCards)) errors.push(`${where}: hiddenCards tem de ser uma lista`)
    else {
      const hidden = new Set()
      l.hiddenCards.forEach((id, i) => {
        const w = `${where}: hiddenCards[${i}]`
        if (!LAYOUT_HIDEABLE_CARDS.includes(id)) {
          errors.push(`${w}: «${id}» não pode ser escondido (só ${LAYOUT_HIDEABLE_CARDS.map((x) => `«${x}»`).join(', ')}; o resto tem ação e é sempre da tela)`)
        } else if (hidden.has(id)) errors.push(`${w}: «${id}» repetido`)
        else if (listed.has(id)) errors.push(`${w}: «${id}» está escondido e também em cards`)
        hidden.add(id)
      })
    }
  }

  if (Object.hasOwn(l, 'panel')) {
    const p = l.panel
    if (!isObject(p)) errors.push(`${where}: panel tem de ser um objeto`)
    else {
      checkKeys(p, LAYOUT_PANEL_KEYS, [], `${where}: panel`, errors)
      if (Object.hasOwn(p, 'open') && typeof p.open !== 'boolean') errors.push(`${where}: panel.open tem de ser true ou false`)
      if (Object.hasOwn(p, 'tab') && !LAYOUT_PANEL_TABS.includes(/** @type {any} */ (p.tab))) {
        errors.push(`${where}: panel.tab tem de ser ${LAYOUT_PANEL_TABS.map((x) => `"${x}"`).join(', ')}`)
      }
      if (Object.hasOwn(p, 'width') && !isIntIn(p.width, LAYOUT_PANEL_WIDTH)) {
        errors.push(`${where}: panel.width tem de ser um inteiro de ${LAYOUT_PANEL_WIDTH.min} a ${LAYOUT_PANEL_WIDTH.max}`)
      }
    }
  }
  return errors
}

/**
 * Contraste de um tema já válido; devolve os erros e o relatório.
 * @param {{ base: 'light' | 'dark', tokens: Record<string, string> }} theme
 * @param {{ light: Record<string, string>, dark: Record<string, string> }} defaults
 * @param {string} where
 */
export function checkThemeContrast(theme, defaults, where = 'tema') {
  const errors = []
  let report = []
  try {
    report = contrastReport(theme, defaults)
  } catch (e) {
    return { errors: [`${where}: ${e instanceof Error ? e.message : String(e)}`], report }
  }
  for (const r of report) {
    if (!r.ok) {
      const sobre = r.under ? ` sobre ${r.under}` : ''
      errors.push(`${where}: contraste ${r.fg} em ${r.bg}${sobre} é ${formatRatio(r.ratio)}:1 (${r.fgHex} em ${r.bgHex}); o mínimo é ${AA_MIN}:1`)
    }
  }
  return { errors, report }
}

/**
 * A categoria de um manifesto: a única chave de `contributes` (themes ou layouts), ou null.
 * @param {unknown} manifest
 * @returns {'themes' | 'layouts' | null}
 */
export function pluginKind(manifest) {
  if (!isObject(manifest) || !isObject(manifest.contributes)) return null
  const keys = Object.keys(manifest.contributes)
  return keys.length === 1 && KINDS.includes(keys[0]) ? /** @type {'themes' | 'layouts'} */ (keys[0]) : null
}

/**
 * Lê e valida a pasta de um plugin. Não consulta o catálogo.
 * @param {string} root raiz do repositório
 * @param {string} folder nome da pasta em plugins/
 * @param {{ light: Record<string, string>, dark: Record<string, string> }} defaults
 */
export function loadPlugin(root, folder, defaults) {
  const rel = `plugins/${folder}`
  const dir = join(root, rel)
  const errors = []
  /** @type {{ entry: { id: string, title: string, path: string }, theme: any, report: any[] }[]} */
  const themes = []
  /** @type {{ entry: { id: string, title: string, screen: string, path: string }, layout: any }[]} */
  const layouts = []

  const mf = readJson(join(dir, 'pace-plugin.json'))
  if (mf.error) return { rel, dir, manifest: null, kind: null, themes, layouts, errors: [`${rel}/pace-plugin.json: ${mf.error}`] }
  const manifest = mf.value
  errors.push(...validateManifest(manifest, `${rel}/pace-plugin.json`))
  if (isObject(manifest) && manifest.id !== folder) {
    errors.push(`${rel}/pace-plugin.json: o id «${manifest.id}» tem de ser igual ao nome da pasta («${folder}»)`)
  }

  for (const name of readdirSync(dir)) {
    if (IGNORED.has(name)) continue
    if (!PLUGIN_ENTRIES.has(name)) errors.push(`${rel}: «${name}» não é aceito na pasta de um plugin (só pace-plugin.json, LICENSE, README.md, themes/, layouts/ e images/)`)
  }
  for (const req of ['LICENSE', 'README.md']) {
    if (!existsSync(join(dir, req))) errors.push(`${rel}: falta o arquivo ${req}`)
  }
  if (existsSync(join(dir, 'images'))) {
    for (const name of readdirSync(join(dir, 'images'))) {
      if (IGNORED.has(name)) continue
      if (name !== 'cover.png') errors.push(`${rel}/images: só se aceita cover.png («${name}» não)`)
    }
  }

  const kind = pluginKind(manifest)
  // Cada categoria tem a sua pasta, e uma pasta que o manifesto não usa não é aceita.
  const folders = { themes: { re: THEME_PATH_RE }, layouts: { re: LAYOUT_PATH_RE } }
  for (const k of KINDS) {
    const raw = isObject(manifest) && isObject(manifest.contributes) ? manifest.contributes[k] : undefined
    const entries = Array.isArray(raw) ? raw : []
    const declared = new Set(entries.map((e) => (isObject(e) ? e.path : undefined)))
    if (existsSync(join(dir, k))) {
      if (k !== kind) errors.push(`${rel}/${k}: o manifesto não declara contributes.${k}`)
      for (const name of readdirSync(join(dir, k))) {
        if (IGNORED.has(name)) continue
        const p = `${k}/${name}`
        if (statSync(join(dir, p)).isDirectory() || !declared.has(p)) errors.push(`${rel}/${p}: não está em contributes.${k} do manifesto`)
      }
    }
    if (k !== kind) continue

    for (const entry of entries) {
      if (!isObject(entry) || typeof entry.path !== 'string' || !folders[k].re.test(entry.path) || entry.path.includes('..')) continue
      const where = `${rel}/${entry.path}`
      const file = readJson(join(dir, entry.path))
      if (file.error) {
        errors.push(`${where}: ${file.error}`)
        continue
      }
      if (k === 'layouts') {
        const layoutErrors = validateLayout(file.value, where)
        errors.push(...layoutErrors)
        if (layoutErrors.length > 0) continue
        if (file.value.screen !== entry.screen) errors.push(`${where}: o screen «${file.value.screen}» tem de ser igual ao do manifesto («${entry.screen}»)`)
        layouts.push({ entry, layout: file.value })
        continue
      }
      const themeErrors = validateTheme(file.value, where)
      errors.push(...themeErrors)
      if (themeErrors.length > 0) continue
      const { errors: cErrors, report } = checkThemeContrast(file.value, defaults, where)
      errors.push(...cErrors)
      themes.push({ entry, theme: file.value, report })
    }
  }
  return { rel, dir, manifest, kind, themes, layouts, errors }
}

/**
 * A entrada do catálogo que corresponde à pasta (sem as versões anteriores).
 * Só se chama com um plugin sem erros.
 * @param {{ rel: string, dir: string, manifest: any, kind: 'themes' | 'layouts' | null, themes: { entry: any, theme: any }[], layouts: { entry: any }[] }} plugin
 * @param {{ light: Record<string, string>, dark: Record<string, string> }} defaults
 */
export function expectedEntry(plugin, defaults) {
  const m = plugin.manifest
  const kind = plugin.kind ?? 'themes'
  const origin = m.publisher === OFFICIAL_PUBLISHER ? 'official' : 'community'
  const release = {
    version: m.version,
    contentHash: pluginHash(plugin.dir, m),
    execution: 'data',
    name: m.name,
    license: m.license,
  }
  if (kind === 'layouts') {
    // Um layout não tem prévia de cores: a versão não leva themePreview.
    release.contributes = plugin.layouts.map(({ entry }) => ({ kind: 'layouts', name: entry.title }))
  } else {
    release.themePreview = plugin.themes.map(({ entry, theme }) => ({
      label: entry.title,
      base: theme.base,
      ...previewColors(theme, defaults),
    }))
    release.contributes = plugin.themes.map(({ entry }) => ({ kind: 'themes', name: entry.title }))
  }
  return {
    id: `${m.publisher}.${m.id}`,
    source: { kind: 'git', path: plugin.rel },
    description: m.description,
    categories: [kind, origin],
    release,
  }
}

/**
 * Valida o formato do catálogo (secção 3.3), sem olhar para as pastas.
 * @param {unknown} c
 * @param {string} where
 */
export function validateCatalogShape(c, where = 'pace-catalog.json') {
  const errors = []
  if (!isObject(c)) return [`${where}: o catálogo tem de ser um objeto JSON`]
  checkKeys(c, CATALOG_KEYS, CATALOG_KEYS, where, errors)
  if (Object.hasOwn(c, 'schemaVersion') && c.schemaVersion !== 1) errors.push(`${where}: schemaVersion tem de ser 1`)
  if (Object.hasOwn(c, 'name') && !isText(c.name, NAME_MAX)) errors.push(`${where}: name tem de ser um texto`)
  if (Object.hasOwn(c, 'owner') && !isText(c.owner, NAME_MAX)) errors.push(`${where}: owner tem de ser um texto`)
  if (!Array.isArray(c.plugins)) {
    if (Object.hasOwn(c, 'plugins')) errors.push(`${where}: plugins tem de ser uma lista`)
    return errors
  }
  const ids = new Set()
  c.plugins.forEach((p, i) => {
    const w = `${where}: plugins[${i}]`
    if (!isObject(p)) {
      errors.push(`${w} tem de ser um objeto`)
      return
    }
    checkKeys(p, CATALOG_PLUGIN_KEYS, CATALOG_PLUGIN_KEYS, w, errors)
    const parts = typeof p.id === 'string' ? p.id.split('.') : []
    if (parts.length !== 2 || !isSlug(parts[0]) || !isSlug(parts[1])) errors.push(`${w}: id «${p.id}» tem de ser <publisher>.<id>`)
    else if (ids.has(p.id)) errors.push(`${w}: id «${p.id}» repetido`)
    ids.add(p.id)
    if (Object.hasOwn(p, 'source')) {
      if (!isObject(p.source)) errors.push(`${w}: source tem de ser um objeto`)
      else {
        checkKeys(p.source, SOURCE_KEYS, SOURCE_KEYS, `${w}: source`, errors)
        if (p.source.kind !== 'git') errors.push(`${w}: source.kind tem de ser "git"`)
        if (parts.length === 2 && p.source.path !== `plugins/${parts[1]}`) errors.push(`${w}: source.path tem de ser "plugins/${parts[1]}"`)
      }
    }
    if (Object.hasOwn(p, 'description') && !isText(p.description, DESCRIPTION_MAX)) errors.push(`${w}: description tem de ser um texto de 1 a ${DESCRIPTION_MAX} caracteres`)
    if (Object.hasOwn(p, 'categories')) {
      const origin = parts[0] === OFFICIAL_PUBLISHER ? 'official' : 'community'
      const expected = [Array.isArray(p.categories) && p.categories[0] === 'layouts' ? 'layouts' : 'themes', origin]
      if (!isDeepStrictEqual(p.categories, expected)) errors.push(`${w}: categories tem de ser ["themes", "${origin}"] ou ["layouts", "${origin}"]`)
    }
    if (!Array.isArray(p.releases) || p.releases.length === 0) {
      if (Object.hasOwn(p, 'releases')) errors.push(`${w}: releases tem de ser uma lista com pelo menos uma versão`)
      return
    }
    const isLayouts = Array.isArray(p.categories) && p.categories[0] === 'layouts'
    const kindName = isLayouts ? 'layouts' : 'themes'
    let prev = null
    p.releases.forEach((r, j) => {
      const wr = `${w}.releases[${j}]`
      if (!isObject(r)) {
        errors.push(`${wr} tem de ser um objeto`)
        return
      }
      checkKeys(r, isLayouts ? LAYOUT_RELEASE_KEYS : RELEASE_KEYS, isLayouts ? LAYOUT_RELEASE_KEYS : RELEASE_KEYS, wr, errors)
      if (!(typeof r.version === 'string' && SEMVER_RE.test(r.version))) errors.push(`${wr}: version «${r.version}» tem de ser semver X.Y.Z`)
      else {
        if (prev && compareSemver(r.version, prev) <= 0) errors.push(`${wr}: version ${r.version} tem de ser maior do que a anterior (${prev})`)
        prev = r.version
      }
      if (!(typeof r.contentHash === 'string' && HASH_RE.test(r.contentHash))) errors.push(`${wr}: contentHash tem de ser um SHA-256 em hex minúsculo`)
      if (r.execution !== 'data') errors.push(`${wr}: execution tem de ser "data"`)
      if (!isText(r.name, NAME_MAX)) errors.push(`${wr}: name tem de ser um texto`)
      if (!isText(r.license, 40)) errors.push(`${wr}: license tem de ser um texto`)
      if (isLayouts) {
        // Sem themePreview: a chave já é recusada pelo checkKeys.
      } else if (!Array.isArray(r.themePreview) || r.themePreview.length === 0) errors.push(`${wr}: themePreview tem de ser uma lista`)
      else {
        r.themePreview.forEach((tp, k) => {
          const wp = `${wr}.themePreview[${k}]`
          if (!isObject(tp)) return errors.push(`${wp} tem de ser um objeto`)
          checkKeys(tp, PREVIEW_KEYS, PREVIEW_KEYS, wp, errors)
          if (tp.base !== 'light' && tp.base !== 'dark') errors.push(`${wp}: base tem de ser "light" ou "dark"`)
          for (const key of ['background', 'foreground', 'accent', 'surface']) {
            if (!(typeof tp[key] === 'string' && /^#[0-9A-F]{6}$/.test(tp[key]))) errors.push(`${wp}: ${key} tem de ser #RRGGBB`)
          }
        })
      }
      if (!Array.isArray(r.contributes) || r.contributes.length === 0) errors.push(`${wr}: contributes tem de ser uma lista`)
      else {
        r.contributes.forEach((ct, k) => {
          const wc = `${wr}.contributes[${k}]`
          if (!isObject(ct)) return errors.push(`${wc} tem de ser um objeto`)
          checkKeys(ct, CONTRIB_KEYS, CONTRIB_KEYS, wc, errors)
          if (ct.kind !== kindName) errors.push(`${wc}: kind tem de ser "${kindName}"`)
          if (!isText(ct.name, NAME_MAX)) errors.push(`${wc}: name tem de ser um texto`)
        })
      }
    })
  })
  return errors
}

/**
 * Valida o repositório inteiro: catálogo, pastas, hashes, contraste e versões publicadas.
 * @param {string} root
 * @param {{ light: Record<string, string>, dark: Record<string, string> }} defaults
 * @param {{ published?: any }} [options] published: catálogo da base (o que já está publicado), ou null
 */
export function checkRepo(root, defaults, options = {}) {
  const errors = []
  const cat = readJson(join(root, 'pace-catalog.json'))
  if (cat.error) return { errors: [`pace-catalog.json: ${cat.error}`], plugins: [], themeCount: 0, layoutCount: 0 }
  const catalog = cat.value
  errors.push(...validateCatalogShape(catalog))

  const pluginsDir = join(root, 'plugins')
  const folders = existsSync(pluginsDir)
    ? readdirSync(pluginsDir).filter((n) => !IGNORED.has(n) && statSync(join(pluginsDir, n)).isDirectory()).sort()
    : []
  const entries = isObject(catalog) && Array.isArray(catalog.plugins) ? catalog.plugins.filter(isObject) : []
  const plugins = []
  let themeCount = 0
  let layoutCount = 0

  for (const folder of folders) {
    const plugin = loadPlugin(root, folder, defaults)
    plugins.push(plugin)
    errors.push(...plugin.errors)
    themeCount += plugin.themes.length
    layoutCount += plugin.layouts.length
    if (plugin.errors.length > 0 || !plugin.manifest) continue
    const exp = expectedEntry(plugin, defaults)
    const entry = entries.find((e) => e.id === exp.id)
    const w = `pace-catalog.json: ${exp.id}`
    if (!entry) {
      errors.push(`${w}: o plugin da pasta ${plugin.rel} não está no catálogo; rode node scripts/release-entry.mjs ${plugin.rel}`)
      continue
    }
    for (const key of ['source', 'description', 'categories']) {
      if (!isDeepStrictEqual(entry[key], exp[key])) errors.push(`${w}: ${key} não bate com o manifesto; rode node scripts/release-entry.mjs ${plugin.rel}`)
    }
    const releases = Array.isArray(entry.releases) ? entry.releases : []
    const last = releases[releases.length - 1]
    if (!isObject(last)) continue
    if (last.version !== exp.release.version) {
      errors.push(`${w}: a última versão do catálogo é ${last.version}, mas o manifesto diz ${exp.release.version}; rode node scripts/release-entry.mjs ${plugin.rel}`)
    } else if (last.contentHash !== exp.release.contentHash) {
      errors.push(`${w}: o contentHash da versão ${last.version} não bate com os arquivos da pasta (o conteúdo mudou). Uma versão publicada nunca muda: suba o version no manifesto e rode node scripts/release-entry.mjs ${plugin.rel}`)
    } else {
      for (const key of ['execution', 'name', 'license', 'themePreview', 'contributes']) {
        if (!Object.hasOwn(exp.release, key) && !Object.hasOwn(last, key)) continue
        if (!isDeepStrictEqual(last[key], exp.release[key])) errors.push(`${w}: ${key} da versão ${last.version} não bate com a pasta; rode node scripts/release-entry.mjs ${plugin.rel}`)
      }
    }
  }

  for (const e of entries) {
    const parts = typeof e.id === 'string' ? e.id.split('.') : []
    if (parts.length === 2 && !folders.includes(parts[1])) errors.push(`pace-catalog.json: ${e.id} aponta para plugins/${parts[1]}, que não existe`)
    const plugin = plugins.find((p) => p.manifest && `${p.manifest.publisher}.${p.manifest.id}` === e.id)
    if (parts.length === 2 && folders.includes(parts[1]) && !plugin) {
      errors.push(`pace-catalog.json: ${e.id} aponta para plugins/${parts[1]}, mas o manifesto dessa pasta tem outro publisher ou id`)
    }
  }

  if (options.published && isObject(options.published) && Array.isArray(options.published.plugins)) {
    for (const pub of options.published.plugins.filter(isObject)) {
      const cur = entries.find((e) => e.id === pub.id)
      if (!cur) {
        errors.push(`pace-catalog.json: ${pub.id} já foi publicado e saiu do catálogo`)
        continue
      }
      for (const rel of Array.isArray(pub.releases) ? pub.releases.filter(isObject) : []) {
        const same = (Array.isArray(cur.releases) ? cur.releases : []).find((r) => isObject(r) && r.version === rel.version)
        if (!same) errors.push(`pace-catalog.json: ${pub.id} ${rel.version} já foi publicada e saiu do catálogo`)
        else if (!isDeepStrictEqual(same, rel)) {
          errors.push(`pace-catalog.json: ${pub.id} ${rel.version} já foi publicada e mudou. Uma versão publicada nunca muda: suba o version no manifesto e rode o release-entry`)
        }
      }
    }
  }

  return { errors, plugins, themeCount, layoutCount }
}
