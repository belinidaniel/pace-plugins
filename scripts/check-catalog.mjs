#!/usr/bin/env node
// Valida o repositório inteiro: o formato do catálogo, dos manifestos, dos temas e dos layouts,
// o contentHash de cada versão, o contraste AA e as versões já publicadas.
//
// Uso: node scripts/check-catalog.mjs [--verbose] [--root <pasta>] [--base <ref> | --no-base]
//   --verbose  mostra a tabela de contraste de cada tema
//   --base     ref do git com o que já está publicado (por omissão origin/main, ou main)
//   --no-base  não compara com o que já está publicado
import { resolve } from 'node:path'
import { formatRatio } from './lib/contrast.mjs'
import { REPO_ROOT, loadDefaults, loadPublished, parseArgs } from './lib/repo.mjs'
import { checkRepo } from './lib/validate.mjs'

const USAGE = 'uso: node scripts/check-catalog.mjs [--verbose] [--root <pasta>] [--base <ref> | --no-base]'

function main() {
  let args
  try {
    args = parseArgs(process.argv.slice(2), ['--root', '--base'])
  } catch (e) {
    console.error(`check-catalog: ${e instanceof Error ? e.message : e}\n${USAGE}`)
    return 2
  }
  const { flags, positional } = args
  if (flags['--help']) {
    console.log(USAGE)
    return 0
  }
  const known = new Set(['--root', '--base', '--no-base', '--verbose', '--help'])
  const unknown = Object.keys(flags).filter((f) => !known.has(f))
  if (unknown.length > 0 || positional.length > 0) {
    console.error(`check-catalog: argumento desconhecido: ${[...unknown, ...positional].join(' ')}\n${USAGE}`)
    return 2
  }

  const root = typeof flags['--root'] === 'string' ? resolve(flags['--root']) : REPO_ROOT
  const defaults = loadDefaults(root)

  let published = null
  let publishedRef = null
  if (!flags['--no-base']) {
    try {
      const p = loadPublished(root, typeof flags['--base'] === 'string' ? flags['--base'] : undefined)
      published = p.catalog
      publishedRef = p.ref
    } catch (e) {
      console.error(`check-catalog: ${e instanceof Error ? e.message : e}`)
      return 2
    }
  }

  const { errors, plugins, themeCount, layoutCount } = checkRepo(root, defaults, { published })

  if (flags['--verbose']) {
    for (const p of plugins) {
      for (const t of p.themes) {
        console.log(`\n${p.rel}/${t.entry.path} (${t.theme.base})`)
        for (const r of t.report) {
          const sobre = r.under ? ` sobre ${r.under}` : ''
          const marca = r.ok ? 'ok   ' : 'FALHA'
          console.log(`  ${marca} ${formatRatio(r.ratio).padStart(6)}:1  ${r.fg} em ${r.bg}${sobre}  (${r.fgHex} em ${r.bgHex})`)
        }
      }
    }
    console.log('')
  }

  if (errors.length > 0) {
    console.error(`check-catalog: ${errors.length} problema(s)\n`)
    for (const e of errors) console.error(`  - ${e}`)
    console.error('')
    return 1
  }
  const base = published ? `; versões publicadas em ${publishedRef} intactas` : ''
  console.log(`check-catalog: tudo certo (${plugins.length} plugin(s), ${themeCount} tema(s) com contraste AA, ${layoutCount} layout(s)${base}).`)
  return 0
}

process.exitCode = main()
