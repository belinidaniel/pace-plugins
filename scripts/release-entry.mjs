#!/usr/bin/env node
// Escreve ou atualiza a entrada de um plugin no pace-catalog.json: a versão do manifesto,
// o contentHash, o contributes e, nos temas, o themePreview (calculado dos tokens). Os plugins
// de layouts levam categories ["layouts", ...] e não levam themePreview.
//
// Uso: node scripts/release-entry.mjs <pasta do plugin> [--root <pasta>] [--base <ref> | --no-base]
//   ex.: node scripts/release-entry.mjs plugins/claro-nitido
//
// Uma versão já publicada (na base do git) nunca muda: para mudar um tema, sobe-se o version.
import { existsSync, writeFileSync } from 'node:fs'
import { basename, join, relative, resolve, sep } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { REPO_ROOT, loadDefaults, loadPublished, parseArgs } from './lib/repo.mjs'
import { OFFICIAL_PUBLISHER, compareSemver, expectedEntry, loadPlugin, readJson, validateCatalogShape } from './lib/validate.mjs'

const USAGE = 'uso: node scripts/release-entry.mjs <pasta do plugin> [--root <pasta>] [--base <ref> | --no-base]'

/** Ordem do catálogo: os oficiais primeiro, depois pela chave. */
function sortPlugins(plugins) {
  const rank = (p) => (p.id.startsWith(`${OFFICIAL_PUBLISHER}.`) ? 0 : 1)
  return [...plugins].sort((a, b) => rank(a) - rank(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
}

function main() {
  let args
  try {
    args = parseArgs(process.argv.slice(2), ['--root', '--base'])
  } catch (e) {
    console.error(`release-entry: ${e instanceof Error ? e.message : e}\n${USAGE}`)
    return 2
  }
  const { flags, positional } = args
  const known = new Set(['--root', '--base', '--no-base', '--help'])
  const unknown = Object.keys(flags).filter((f) => !known.has(f))
  if (flags['--help']) {
    console.log(USAGE)
    return 0
  }
  if (unknown.length > 0 || positional.length !== 1) {
    console.error(`release-entry: indique uma pasta de plugin${unknown.length ? ` (argumento desconhecido: ${unknown.join(' ')})` : ''}\n${USAGE}`)
    return 2
  }

  const root = typeof flags['--root'] === 'string' ? resolve(flags['--root']) : REPO_ROOT
  // A pasta lê-se a partir do diretório atual e, se aí não for um plugin, a partir da raiz.
  const inPlugins = (d) => relative(root, d).split(sep).join('/') === `plugins/${basename(d)}`
  const fromCwd = resolve(positional[0])
  const dir = inPlugins(fromCwd) && existsSync(fromCwd) ? fromCwd : resolve(root, positional[0])
  const rel = relative(root, dir).split(sep).join('/')
  const folder = basename(dir)
  if (rel !== `plugins/${folder}` || !existsSync(dir)) {
    console.error(`release-entry: «${positional[0]}» tem de ser uma pasta existente em plugins/ (ex.: plugins/claro-nitido)`)
    return 2
  }

  const defaults = loadDefaults(root)
  const plugin = loadPlugin(root, folder, defaults)
  if (plugin.errors.length > 0) {
    console.error(`release-entry: o plugin tem ${plugin.errors.length} problema(s); corrija antes de escrever no catálogo\n`)
    for (const e of plugin.errors) console.error(`  - ${e}`)
    return 1
  }
  const exp = expectedEntry(plugin, defaults)

  const catalogFile = join(root, 'pace-catalog.json')
  let catalog = { schemaVersion: 1, name: 'PACE Plugins', owner: 'belinidaniel', plugins: [] }
  if (existsSync(catalogFile)) {
    const c = readJson(catalogFile)
    if (c.error) {
      console.error(`release-entry: pace-catalog.json: ${c.error}`)
      return 1
    }
    catalog = c.value
    const shape = validateCatalogShape(catalog)
    if (shape.length > 0) {
      console.error('release-entry: o pace-catalog.json tem problemas de formato; corrija-os antes\n')
      for (const e of shape) console.error(`  - ${e}`)
      return 1
    }
  }

  let published = null
  if (!flags['--no-base']) {
    try {
      published = loadPublished(root, typeof flags['--base'] === 'string' ? flags['--base'] : undefined).catalog
    } catch (e) {
      console.error(`release-entry: ${e instanceof Error ? e.message : e}`)
      return 2
    }
  }
  const pubEntry = published?.plugins?.find((p) => p.id === exp.id)
  const pubRelease = pubEntry?.releases?.find((r) => r.version === exp.release.version)

  const entry = catalog.plugins.find((p) => p.id === exp.id)
  let action
  if (!entry) {
    catalog.plugins.push({
      id: exp.id,
      source: exp.source,
      description: exp.description,
      categories: exp.categories,
      releases: [exp.release],
    })
    action = `entrada nova, versão ${exp.release.version}`
  } else {
    entry.source = exp.source
    entry.description = exp.description
    entry.categories = exp.categories
    const last = entry.releases[entry.releases.length - 1]
    const cmp = compareSemver(exp.release.version, last.version)
    if (cmp < 0) {
      console.error(`release-entry: ${exp.id}: o manifesto diz ${exp.release.version}, mas o catálogo já vai na ${last.version}; suba o version no manifesto`)
      return 1
    }
    if (cmp === 0) {
      if (isDeepStrictEqual(last, exp.release)) {
        action = `versão ${exp.release.version} já estava em dia`
      } else if (pubRelease && !isDeepStrictEqual(pubRelease, exp.release)) {
        console.error(`release-entry: ${exp.id} ${exp.release.version} já foi publicada e o conteúdo mudou. Uma versão publicada nunca muda: suba o version em ${rel}/pace-plugin.json e rode de novo`)
        return 1
      } else {
        entry.releases[entry.releases.length - 1] = exp.release
        action = `versão ${exp.release.version} atualizada (ainda não publicada)`
      }
    } else {
      entry.releases.push(exp.release)
      action = `versão ${exp.release.version} acrescentada (a anterior era ${last.version})`
    }
  }

  catalog.plugins = sortPlugins(catalog.plugins)
  writeFileSync(catalogFile, `${JSON.stringify(catalog, null, 2)}\n`)
  console.log(`release-entry: ${exp.id}: ${action}; contentHash ${exp.release.contentHash}.`)
  console.log('Confira com: node scripts/check-catalog.mjs')
  return 0
}

process.exitCode = main()
