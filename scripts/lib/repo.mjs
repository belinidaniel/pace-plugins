// Utilitários dos scripts: argumentos, padrões e o catálogo já publicado (no git).
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Raiz do repositório (a pasta acima de scripts/). */
export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')

/**
 * Lê os argumentos: as opções com valor vêm em `valued`; o resto são posicionais.
 * @param {string[]} argv
 * @param {string[]} valued opções que levam valor (ex.: ['--root', '--base'])
 */
export function parseArgs(argv, valued = []) {
  /** @type {Record<string, string | true>} */
  const flags = {}
  const positional = []
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a.startsWith('--')) {
      const [name, inline] = a.split('=', 2)
      if (valued.includes(name)) {
        const v = inline ?? argv[++i]
        if (v === undefined) throw new Error(`a opção ${name} precisa de um valor`)
        flags[name] = v
      } else {
        flags[name] = true
      }
    } else {
      positional.push(a)
    }
  }
  return { flags, positional }
}

/**
 * Os valores do tema padrão do PACE (claro e escuro).
 * @param {string} root
 * @returns {{ light: Record<string, string>, dark: Record<string, string> }}
 */
export function loadDefaults(root) {
  const data = JSON.parse(readFileSync(join(root, 'scripts', 'defaults.json'), 'utf8'))
  return { light: data.light, dark: data.dark }
}

/**
 * @param {string} root
 * @param {string[]} args
 */
function git(root, args) {
  return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
}

/**
 * O catálogo publicado: o pace-catalog.json da base (por omissão origin/main, ou main).
 * Devolve null quando não há base (repositório novo, sem git ou sem o arquivo na base).
 * @param {string} root
 * @param {string | undefined} base
 * @returns {{ ref: string | null, catalog: any }}
 */
export function loadPublished(root, base) {
  const candidates = base ? [base] : ['origin/main', 'main']
  for (const ref of candidates) {
    try {
      git(root, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`])
    } catch {
      continue
    }
    try {
      return { ref, catalog: JSON.parse(git(root, ['show', `${ref}:pace-catalog.json`])) }
    } catch {
      return { ref, catalog: null }
    }
  }
  if (base) throw new Error(`a base «${base}» não existe neste repositório`)
  return { ref: null, catalog: null }
}
