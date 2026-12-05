// contentHash de um plugin (spec, secção 3.4).
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * SHA-256 em hex minúsculo sobre a lista de arquivos. Para cada arquivo, por ordem do
 * caminho relativo em bytes UTF-8: o caminho, um byte 0, o tamanho em decimal ASCII,
 * um byte 0 e os bytes do arquivo.
 * @param {{ path: string, bytes: Uint8Array }[]} files
 */
export function hashFiles(files) {
  const unique = new Map()
  for (const f of files) unique.set(f.path, f)
  const sorted = [...unique.values()].sort((a, b) => Buffer.compare(Buffer.from(a.path, 'utf8'), Buffer.from(b.path, 'utf8')))
  const h = createHash('sha256')
  const zero = Buffer.from([0])
  for (const f of sorted) {
    h.update(Buffer.from(f.path, 'utf8'))
    h.update(zero)
    h.update(Buffer.from(String(f.bytes.length), 'ascii'))
    h.update(zero)
    h.update(f.bytes)
  }
  return h.digest('hex')
}

/**
 * Arquivos que entram no hash: o manifesto e os arquivos de contributes (os temas ou os layouts,
 * na ordem do manifesto).
 * @param {{ contributes?: { themes?: { path: string }[], layouts?: { path: string }[] } }} manifest
 */
export function hashedPaths(manifest) {
  const paths = ['pace-plugin.json']
  for (const t of manifest.contributes?.themes ?? []) paths.push(t.path)
  for (const l of manifest.contributes?.layouts ?? []) paths.push(l.path)
  return [...new Set(paths)]
}

/**
 * contentHash da pasta de um plugin, a partir do manifesto já lido.
 * @param {string} dir pasta do plugin
 * @param {{ contributes?: { themes?: { path: string }[], layouts?: { path: string }[] } }} manifest
 */
export function pluginHash(dir, manifest) {
  return hashFiles(hashedPaths(manifest).map((path) => ({ path, bytes: readFileSync(join(dir, path)) })))
}
