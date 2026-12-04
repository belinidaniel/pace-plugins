// Integração: release-entry e check-catalog numa cópia temporária do repositório.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { checkRepo } from '../lib/validate.mjs'

const SCRIPTS = fileURLToPath(new URL('..', import.meta.url))
const REAL_ROOT = join(SCRIPTS, '..')
const defaults = JSON.parse(readFileSync(join(SCRIPTS, 'defaults.json'), 'utf8'))

const root = mkdtempSync(join(tmpdir(), 'pace-plugins-test-'))
after(() => rmSync(root, { recursive: true, force: true }))
mkdirSync(join(root, 'scripts'))
cpSync(join(SCRIPTS, 'defaults.json'), join(root, 'scripts', 'defaults.json'))

const dir = join(root, 'plugins', 'teste')
const manifest = {
  manifestVersion: 1,
  id: 'teste',
  publisher: 'fulano',
  name: 'Teste',
  version: '1.0.0',
  execution: 'data',
  description: 'Um tema de teste.',
  license: 'MIT',
  contributes: { themes: [{ id: 'teste', title: 'Teste', path: 'themes/teste.json' }] },
  capabilities: [],
}
const theme = { schemaVersion: 1, base: 'light', tokens: { '--bg': '#F2F4F6', '--ink': '#0B1015' } }
mkdirSync(join(dir, 'themes'), { recursive: true })
const writeJson = (file, value) => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
writeJson(join(dir, 'pace-plugin.json'), manifest)
writeJson(join(dir, 'themes', 'teste.json'), theme)
writeFileSync(join(dir, 'LICENSE'), 'MIT\n')
writeFileSync(join(dir, 'README.md'), '# Teste\n')

function run(script, args) {
  try {
    const stdout = execFileSync(process.execPath, [join(SCRIPTS, script), ...args, '--root', root, '--no-base'], { encoding: 'utf8', stdio: 'pipe' })
    return { code: 0, out: stdout }
  } catch (e) {
    return { code: e.status, out: `${e.stdout}${e.stderr}` }
  }
}
const catalog = () => JSON.parse(readFileSync(join(root, 'pace-catalog.json'), 'utf8'))

test('sem catálogo, o check-catalog falha', () => {
  const r = run('check-catalog.mjs', [])
  assert.equal(r.code, 1)
  assert.match(r.out, /pace-catalog\.json/)
})

test('release-entry cria a entrada e o check-catalog passa', () => {
  const r = run('release-entry.mjs', ['plugins/teste'])
  assert.equal(r.code, 0, r.out)
  const entry = catalog().plugins[0]
  assert.equal(entry.id, 'fulano.teste')
  assert.deepEqual(entry.categories, ['themes', 'community'])
  assert.equal(entry.releases[0].version, '1.0.0')
  assert.match(entry.releases[0].contentHash, /^[0-9a-f]{64}$/)
  assert.deepEqual(entry.releases[0].themePreview[0], { label: 'Teste', base: 'light', background: '#F2F4F6', foreground: '#0B1015', accent: '#007C93', surface: '#FFFFFF' })
  const c = run('check-catalog.mjs', [])
  assert.equal(c.code, 0, c.out)
  assert.match(c.out, /tudo certo/)
})

test('rodar de novo sem mudanças não altera nada', () => {
  const before = readFileSync(join(root, 'pace-catalog.json'), 'utf8')
  const r = run('release-entry.mjs', ['plugins/teste'])
  assert.equal(r.code, 0, r.out)
  assert.equal(readFileSync(join(root, 'pace-catalog.json'), 'utf8'), before)
})

test('mudar um tema sem subir a versão faz o check-catalog falhar', () => {
  writeJson(join(dir, 'themes', 'teste.json'), { ...theme, tokens: { ...theme.tokens, '--bg': '#EEEEEE' } })
  const c = run('check-catalog.mjs', [])
  assert.equal(c.code, 1)
  assert.match(c.out, /suba o version/)
})

test('a versão publicada não pode ser reescrita', () => {
  // Com a 1.0.0 na base (publicada), o conteúdo novo na mesma versão é recusado.
  const published = catalog()
  const result = checkRepo(root, defaults, { published })
  assert.ok(result.errors.some((e) => e.includes('suba o version')))
})

test('subir a versão e rodar o release-entry volta a passar, e guarda a anterior', () => {
  const published = catalog()
  writeJson(join(dir, 'pace-plugin.json'), { ...manifest, version: '1.1.0' })
  const r = run('release-entry.mjs', ['plugins/teste'])
  assert.equal(r.code, 0, r.out)
  const releases = catalog().plugins[0].releases
  assert.deepEqual(releases.map((x) => x.version), ['1.0.0', '1.1.0'])
  assert.deepEqual(releases[0], published.plugins[0].releases[0])
  const c = run('check-catalog.mjs', [])
  assert.equal(c.code, 0, c.out)
  assert.deepEqual(checkRepo(root, defaults, { published }).errors, [])
})

test('mudar uma versão já publicada no catálogo é apanhado', () => {
  const published = catalog()
  const changed = catalog()
  changed.plugins[0].releases[0].name = 'Outro nome'
  writeJson(join(root, 'pace-catalog.json'), changed)
  const errors = checkRepo(root, defaults, { published }).errors
  assert.ok(errors.some((e) => e.includes('1.0.0 já foi publicada e mudou')))
  writeJson(join(root, 'pace-catalog.json'), published)
})

test('um arquivo fora do formato na pasta do plugin é recusado', () => {
  writeFileSync(join(dir, 'tema.css'), 'body{}\n')
  const c = run('check-catalog.mjs', [])
  assert.equal(c.code, 1)
  assert.match(c.out, /tema\.css/)
  rmSync(join(dir, 'tema.css'))
})

test('um tema sem contraste AA é recusado pelo check-catalog e pelo release-entry', () => {
  writeJson(join(dir, 'pace-plugin.json'), { ...manifest, version: '1.2.0' })
  writeJson(join(dir, 'themes', 'teste.json'), { ...theme, tokens: { ...theme.tokens, '--ink3': '#AAAAAA' } })
  const c = run('check-catalog.mjs', [])
  assert.equal(c.code, 1)
  assert.match(c.out, /contraste --ink3/)
  const r = run('release-entry.mjs', ['plugins/teste'])
  assert.notEqual(r.code, 0)
})

// Plugin de layouts, numa pasta à parte do mesmo repositório temporário.
const ldir = join(root, 'plugins', 'teste-layouts')
const lmanifest = {
  manifestVersion: 1,
  id: 'teste-layouts',
  publisher: 'fulano',
  name: 'Teste de layouts',
  version: '1.0.0',
  execution: 'data',
  description: 'Um layout de teste.',
  license: 'MIT',
  contributes: { layouts: [{ id: 'um', title: 'Um', screen: 'ticket', path: 'layouts/um.json' }] },
  capabilities: [],
}
const lfile = { schemaVersion: 1, screen: 'ticket', columns: { cards: 'left', cardsWidth: 340 } }

test('um plugin de layouts: release-entry grava categories layouts, sem themePreview, e o check-catalog passa', () => {
  // Volta o plugin de tema ao estado publicado e limpa o catálogo dele para isolar o caso.
  writeJson(join(dir, 'pace-plugin.json'), { ...manifest, version: '1.2.0' })
  writeJson(join(dir, 'themes', 'teste.json'), theme)
  assert.equal(run('release-entry.mjs', ['plugins/teste']).code, 0)

  mkdirSync(join(ldir, 'layouts'), { recursive: true })
  writeJson(join(ldir, 'pace-plugin.json'), lmanifest)
  writeJson(join(ldir, 'layouts', 'um.json'), lfile)
  writeFileSync(join(ldir, 'LICENSE'), 'MIT\n')
  writeFileSync(join(ldir, 'README.md'), '# Teste de layouts\n')
  const r = run('release-entry.mjs', ['plugins/teste-layouts'])
  assert.equal(r.code, 0, r.out)
  const entry = catalog().plugins.find((p) => p.id === 'fulano.teste-layouts')
  assert.deepEqual(entry.categories, ['layouts', 'community'])
  assert.equal('themePreview' in entry.releases[0], false)
  assert.deepEqual(entry.releases[0].contributes, [{ kind: 'layouts', name: 'Um' }])
  const c = run('check-catalog.mjs', [])
  assert.equal(c.code, 0, c.out)
  assert.match(c.out, /1 layout\(s\)/)
})

test('um plugin de layouts oficial recebe a categoria official', () => {
  const odir = join(root, 'plugins', 'oficial-layouts')
  mkdirSync(join(odir, 'layouts'), { recursive: true })
  writeJson(join(odir, 'pace-plugin.json'), { ...lmanifest, id: 'oficial-layouts', publisher: 'trh' })
  writeJson(join(odir, 'layouts', 'um.json'), lfile)
  writeFileSync(join(odir, 'LICENSE'), 'MIT\n')
  writeFileSync(join(odir, 'README.md'), '# Oficial\n')
  assert.equal(run('release-entry.mjs', ['plugins/oficial-layouts']).code, 0)
  assert.deepEqual(catalog().plugins.find((p) => p.id === 'trh.oficial-layouts').categories, ['layouts', 'official'])
  rmSync(odir, { recursive: true })
  const broken = catalog()
  broken.plugins = broken.plugins.filter((p) => p.id !== 'trh.oficial-layouts')
  writeJson(join(root, 'pace-catalog.json'), broken)
})

test('mudar um layout sem subir a versão faz o check-catalog falhar', () => {
  writeJson(join(ldir, 'layouts', 'um.json'), { ...lfile, startTab: 'conversation' })
  const c = run('check-catalog.mjs', [])
  assert.equal(c.code, 1)
  assert.match(c.out, /suba o version/)
  writeJson(join(ldir, 'layouts', 'um.json'), lfile)
})

test('um layout inválido é recusado pelo check-catalog e pelo release-entry', () => {
  writeJson(join(ldir, 'layouts', 'um.json'), { ...lfile, hiddenCards: ['agents'] })
  const c = run('check-catalog.mjs', [])
  assert.equal(c.code, 1)
  assert.match(c.out, /«agents» não pode ser escondido/)
  assert.notEqual(run('release-entry.mjs', ['plugins/teste-layouts']).code, 0)
  writeJson(join(ldir, 'layouts', 'um.json'), lfile)
})

test('um layout que o manifesto não declara, ou uma pasta themes/ num plugin de layouts, é recusado', () => {
  writeJson(join(ldir, 'layouts', 'extra.json'), lfile)
  let c = run('check-catalog.mjs', [])
  assert.match(c.out, /layouts\/extra\.json: não está em contributes\.layouts/)
  rmSync(join(ldir, 'layouts', 'extra.json'))

  mkdirSync(join(ldir, 'themes'))
  writeJson(join(ldir, 'themes', 'x.json'), theme)
  c = run('check-catalog.mjs', [])
  assert.equal(c.code, 1)
  assert.match(c.out, /o manifesto não declara contributes\.themes/)
  rmSync(join(ldir, 'themes'), { recursive: true })
})

test('o screen do arquivo tem de bater com o do manifesto', () => {
  writeJson(join(ldir, 'layouts', 'um.json'), { ...lfile, screen: 'kanban' })
  const c = run('check-catalog.mjs', [])
  assert.equal(c.code, 1)
  assert.match(c.out, /screen/)
  writeJson(join(ldir, 'layouts', 'um.json'), lfile)
})

test('uma versão de layouts com themePreview no catálogo é recusada', () => {
  const bad = catalog()
  const entry = bad.plugins.find((p) => p.id === 'fulano.teste-layouts')
  entry.releases[0].themePreview = []
  writeJson(join(root, 'pace-catalog.json'), bad)
  const c = run('check-catalog.mjs', [])
  assert.equal(c.code, 1)
  assert.match(c.out, /chave desconhecida «themePreview»/)
})

test('o repositório real passa o check-catalog', () => {
  const out = execFileSync(process.execPath, [join(SCRIPTS, 'check-catalog.mjs'), '--root', REAL_ROOT, '--no-base'], { encoding: 'utf8' })
  assert.match(out, /tudo certo/)
})
