#!/usr/bin/env node
// Gera a prévia de um tema: a tela do ticket do PACE em HTML estático, só com os tokens
// do produto. Com --png, tira a captura com o Chrome em modo headless.
//
// Uso: node scripts/preview.mjs <chave>/<tema> [--html <arquivo>] [--png] [--out <arquivo.png>]
//   <chave> é <publisher>.<id> do plugin (ex.: trh.claro-nitido); /<tema> pode faltar se o plugin tiver um só tema
//   --html  onde gravar o HTML (por omissão, na pasta temporária do sistema)
//   --png   grava a captura em plugins/<id>/images/cover.png (ou em --out)
// O Chrome é o do macOS; noutro sistema, indique-o em CHROME_PATH.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { renderPreview } from './lib/preview-page.mjs'
import { REPO_ROOT, loadDefaults, parseArgs } from './lib/repo.mjs'
import { loadPlugin } from './lib/validate.mjs'

const USAGE = 'uso: node scripts/preview.mjs <chave>/<tema> [--html <arquivo>] [--png] [--out <arquivo.png>] [--root <pasta>]'
const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

function main() {
  let args
  try {
    args = parseArgs(process.argv.slice(2), ['--html', '--out', '--root'])
  } catch (e) {
    console.error(`preview: ${e instanceof Error ? e.message : e}\n${USAGE}`)
    return 2
  }
  const { flags, positional } = args
  if (flags['--help']) {
    console.log(USAGE)
    return 0
  }
  const known = new Set(['--html', '--out', '--root', '--png', '--help'])
  const unknown = Object.keys(flags).filter((f) => !known.has(f))
  if (unknown.length > 0 || positional.length !== 1) {
    console.error(`preview: indique um tema como <chave>/<tema>, por exemplo trh.claro-nitido/claro-nitido\n${USAGE}`)
    return 2
  }

  const root = typeof flags['--root'] === 'string' ? resolve(flags['--root']) : REPO_ROOT
  const [key, themeId] = positional[0].split('/', 2)
  const dot = key.indexOf('.')
  const publisher = key.slice(0, dot)
  const id = key.slice(dot + 1)
  if (dot <= 0 || !id || !existsSync(join(root, 'plugins', id, 'pace-plugin.json'))) {
    console.error(`preview: não achei o plugin «${key}» (esperava plugins/${id || '<id>'}/pace-plugin.json)`)
    return 1
  }

  const defaults = loadDefaults(root)
  const plugin = loadPlugin(root, id, defaults)
  if (plugin.manifest && plugin.manifest.publisher !== publisher) {
    console.error(`preview: o plugin em plugins/${id} é de «${plugin.manifest.publisher}», não de «${publisher}»`)
    return 1
  }
  const entries = plugin.manifest?.contributes?.themes ?? []
  const wanted = themeId ?? (entries.length === 1 ? entries[0].id : undefined)
  if (!wanted) {
    console.error(`preview: o plugin tem ${entries.length} temas; indique qual: ${entries.map((e) => `${key}/${e.id}`).join(', ')}`)
    return 2
  }
  const found = plugin.themes.find((t) => t.entry.id === wanted)
  // O formato tem de estar certo para a página (os valores entram num <style>); o contraste não impede a prévia.
  const blocking = plugin.errors.filter((e) => !e.includes(': contraste '))
  if (!found || blocking.length > 0) {
    console.error(`preview: o tema «${wanted}» não pode ser mostrado`)
    for (const e of blocking) console.error(`  - ${e}`)
    if (!found && blocking.length === 0) console.error(`  - não existe em contributes.themes de plugins/${id}/pace-plugin.json`)
    return 1
  }
  for (const e of plugin.errors.filter((x) => x.includes(': contraste '))) console.warn(`aviso: ${e}`)

  const theme = found.theme
  const html = renderPreview({
    title: found.entry.title,
    base: theme.base,
    sidebarBase: theme.sidebarBase ?? theme.base,
    tokens: { ...defaults[theme.base], ...theme.tokens },
  })
  const htmlFile = typeof flags['--html'] === 'string' ? resolve(flags['--html']) : join(tmpdir(), `pace-preview-${id}-${wanted}.html`)
  mkdirSync(dirname(htmlFile), { recursive: true })
  writeFileSync(htmlFile, html)
  console.log(`preview: HTML em ${htmlFile}`)

  if (flags['--png']) {
    const out = typeof flags['--out'] === 'string' ? resolve(flags['--out']) : join(root, 'plugins', id, 'images', 'cover.png')
    const chrome = process.env.CHROME_PATH || MAC_CHROME
    if (!existsSync(chrome)) {
      console.error(`preview: não achei o Chrome em «${chrome}»; indique o caminho em CHROME_PATH`)
      return 1
    }
    mkdirSync(dirname(out), { recursive: true })
    try {
      execFileSync(
        chrome,
        [
          '--headless=new',
          '--disable-gpu',
          '--hide-scrollbars',
          '--window-size=1600,1000',
          '--virtual-time-budget=6000',
          `--screenshot=${out}`,
          pathToFileURL(htmlFile).href,
        ],
        { stdio: 'ignore', timeout: 90_000 },
      )
    } catch (e) {
      console.error(`preview: o Chrome falhou ao tirar a captura (${e instanceof Error ? e.message : e})`)
      return 1
    }
    if (!existsSync(out)) {
      console.error('preview: o Chrome terminou sem gravar a captura')
      return 1
    }
    const kb = Math.round(statSync(out).size / 1024)
    const rel = relative(process.cwd(), out)
    const shown = rel && !rel.startsWith('..') ? rel : out
    console.log(`preview: PNG em ${shown} (${kb} KB)`)
  }
  return 0
}

process.exitCode = main()
