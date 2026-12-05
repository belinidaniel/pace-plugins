import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareSemver, pluginKind, validateLayout, validateManifest, validateTheme } from '../lib/validate.mjs'

const manifest = () => ({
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
})

test('um manifesto certo passa', () => {
  assert.deepEqual(validateManifest(manifest()), [])
})

test('chaves desconhecidas no manifesto são recusadas, em qualquer nível', () => {
  const m = manifest()
  m.main = 'index.js'
  m.contributes.commands = []
  m.contributes.themes[0].css = 'x.css'
  const errors = validateManifest(m)
  assert.ok(errors.some((e) => e.includes('chave desconhecida «main»')))
  assert.ok(errors.some((e) => e.includes('chave desconhecida «commands»')))
  assert.ok(errors.some((e) => e.includes('chave desconhecida «css»')))
})

test('o manifesto recusa código, permissões e caminhos fora de themes/', () => {
  const m = manifest()
  m.execution = 'node'
  m.capabilities = ['network']
  m.contributes.themes[0].path = '../outro/tema.json'
  const errors = validateManifest(m)
  assert.ok(errors.some((e) => e.includes('execution tem de ser "data"')))
  assert.ok(errors.some((e) => e.includes('capabilities tem de ser []')))
  assert.ok(errors.some((e) => e.includes('themes/<nome>.json')))
})

test('id, publisher e version seguem o formato', () => {
  const m = manifest()
  m.id = 'Tema_Bonito'
  m.publisher = 'a.b'
  m.version = '1.0'
  const errors = validateManifest(m)
  assert.equal(errors.length, 3)
})

test('um tema certo passa', () => {
  assert.deepEqual(validateTheme({ schemaVersion: 1, base: 'dark', sidebarBase: 'light', tokens: { '--bg': '#000' } }), [])
})

test('chaves desconhecidas no tema e nos tokens são recusadas', () => {
  const errors = validateTheme({ schemaVersion: 1, base: 'light', css: 'body{}', tokens: { '--bg': '#fff', '--fonte': 'Comic Sans' } })
  assert.ok(errors.some((e) => e.includes('chave desconhecida «css»')))
  assert.ok(errors.some((e) => e.includes('--fonte')))
})

test('um valor perigoso num tema é recusado', () => {
  const errors = validateTheme({ schemaVersion: 1, base: 'light', tokens: { '--bg': 'url(https://x/y.png)' } })
  assert.equal(errors.length, 1)
  assert.match(errors[0], /url\(/)
})

test('base tem de ser light ou dark', () => {
  const errors = validateTheme({ schemaVersion: 1, base: 'sepia', tokens: {} })
  assert.ok(errors.some((e) => e.includes('base tem de ser')))
})

test('compareSemver compara números, não texto', () => {
  assert.ok(compareSemver('1.10.0', '1.9.0') > 0)
  assert.ok(compareSemver('1.0.0', '1.0.1') < 0)
  assert.equal(compareSemver('2.0.0', '2.0.0'), 0)
})

// Layouts (spec dos layouts, secção 3)

const layoutManifest = () => ({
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
})

const layout = () => ({ schemaVersion: 1, screen: 'ticket' })

test('um manifesto de layouts certo passa, e a categoria é layouts', () => {
  assert.deepEqual(validateManifest(layoutManifest()), [])
  assert.equal(pluginKind(layoutManifest()), 'layouts')
  assert.equal(pluginKind(manifest()), 'themes')
})

test('o contributes tem exatamente uma chave: duas, nenhuma ou desconhecida são recusadas', () => {
  const both = layoutManifest()
  both.contributes.themes = [{ id: 'teste', title: 'Teste', path: 'themes/teste.json' }]
  assert.ok(validateManifest(both).some((e) => e.includes('exatamente uma chave')))
  assert.equal(pluginKind(both), null)

  const none = layoutManifest()
  none.contributes = {}
  assert.ok(validateManifest(none).some((e) => e.includes('exatamente uma chave')))

  const other = layoutManifest()
  other.contributes = { commands: [] }
  assert.ok(validateManifest(other).some((e) => e.includes('chave desconhecida «commands»')))
})

test('os layouts do manifesto: de 1 a 6, ids e caminhos sem repetidos', () => {
  const m = layoutManifest()
  m.contributes.layouts = []
  assert.ok(validateManifest(m).some((e) => e.includes('de 1 a 6 layouts')))

  m.contributes.layouts = Array.from({ length: 7 }, (_, i) => ({ id: `l${i}`, title: 'L', screen: 'ticket', path: `layouts/l${i}.json` }))
  assert.ok(validateManifest(m).some((e) => e.includes('de 1 a 6 layouts')))

  m.contributes.layouts = [
    { id: 'um', title: 'Um', screen: 'ticket', path: 'layouts/um.json' },
    { id: 'um', title: 'Dois', screen: 'ticket', path: 'layouts/um.json' },
  ]
  const errors = validateManifest(m)
  assert.ok(errors.some((e) => e.includes('id «um» repetido')))
  assert.ok(errors.some((e) => e.includes('path «layouts/um.json» repetido')))
})

test('cada layout do manifesto: screen ticket, título de 1 a 80, caminho em layouts/ e chaves estritas', () => {
  const m = layoutManifest()
  m.contributes.layouts[0] = { id: 'Um_Bom', title: 'x'.repeat(81), screen: 'dashboard', path: 'themes/um.json', css: 'x' }
  const errors = validateManifest(m)
  assert.ok(errors.some((e) => e.includes('id «Um_Bom»')))
  assert.ok(errors.some((e) => e.includes('title tem de ser um texto de 1 a 80')))
  assert.ok(errors.some((e) => e.includes('screen tem de ser "ticket"')))
  assert.ok(errors.some((e) => e.includes('layouts/<nome>.json')))
  assert.ok(errors.some((e) => e.includes('chave desconhecida «css»')))

  m.contributes.layouts[0] = { id: 'um', title: 'Um', screen: 'ticket', path: 'layouts/../x.json' }
  assert.ok(validateManifest(m).some((e) => e.includes('layouts/<nome>.json')))
  m.contributes.layouts[0] = { id: 'um', title: 'Um', screen: 'ticket', path: 'layouts/um.txt' }
  assert.ok(validateManifest(m).some((e) => e.includes('layouts/<nome>.json')))
  m.contributes.layouts[0] = { id: 'um', title: 'x'.repeat(80), screen: 'ticket' }
  assert.ok(validateManifest(m).some((e) => e.includes('falta a chave «path»')))
})

test('um layout mínimo e um layout completo passam', () => {
  assert.deepEqual(validateLayout(layout()), [])
  assert.deepEqual(
    validateLayout({
      schemaVersion: 1,
      screen: 'ticket',
      columns: { cards: 'left', cardsWidth: 340 },
      startTab: 'conversation',
      cards: [{ id: 'agents', open: true }, { id: 'details' }],
      hiddenCards: ['tracker'],
      panel: { open: true, tab: 'runs', width: 480 },
    }),
    [],
  )
})

test('schemaVersion e screen são obrigatórios e têm valor fixo', () => {
  assert.ok(validateLayout({}).some((e) => e.includes('falta a chave «schemaVersion»')))
  assert.ok(validateLayout({}).some((e) => e.includes('falta a chave «screen»')))
  assert.ok(validateLayout({ schemaVersion: 2, screen: 'ticket' }).some((e) => e.includes('schemaVersion tem de ser 1')))
  assert.ok(validateLayout({ schemaVersion: 1, screen: 'kanban' }).some((e) => e.includes('screen tem de ser "ticket"')))
  assert.equal(validateLayout([]).length, 1)
})

test('chaves desconhecidas são recusadas em todos os objetos do layout', () => {
  const errors = validateLayout({
    schemaVersion: 1,
    screen: 'ticket',
    css: 'x',
    columns: { gap: 1 },
    cards: [{ id: 'details', color: 'red' }],
    panel: { side: 'left' },
  })
  for (const k of ['css', 'gap', 'color', 'side']) assert.ok(errors.some((e) => e.includes(`chave desconhecida «${k}»`)), k)
})

test('columns: lado só right ou left, largura inteira de 280 a 480', () => {
  assert.ok(validateLayout({ ...layout(), columns: { cards: 'top' } }).some((e) => e.includes('"right" ou "left"')))
  for (const width of [279, 481, 300.5, '300', null]) {
    assert.ok(validateLayout({ ...layout(), columns: { cardsWidth: width } }).some((e) => e.includes('cardsWidth')), String(width))
  }
  for (const width of [280, 480]) assert.deepEqual(validateLayout({ ...layout(), columns: { cardsWidth: width } }), [])
})

test('startTab só aceita description ou conversation', () => {
  assert.deepEqual(validateLayout({ ...layout(), startTab: 'description' }), [])
  assert.ok(validateLayout({ ...layout(), startTab: 'files' }).some((e) => e.includes('startTab')))
})

test('cards: só os quatro ids, sem repetidos, open booleano', () => {
  assert.ok(validateLayout({ ...layout(), cards: [{ id: 'comments' }] }).some((e) => e.includes('cards[0]: id tem de ser')))
  assert.ok(validateLayout({ ...layout(), cards: [{ id: 'agents' }, { id: 'agents' }] }).some((e) => e.includes('«agents» repetido')))
  assert.ok(validateLayout({ ...layout(), cards: [{ id: 'agents', open: 'sim' }] }).some((e) => e.includes('open tem de ser')))
  assert.ok(validateLayout({ ...layout(), cards: [{ open: true }] }).some((e) => e.includes('falta a chave «id»')))
  assert.ok(validateLayout({ ...layout(), cards: {} }).some((e) => e.includes('cards tem de ser uma lista')))
})

test('hiddenCards: só o tracker; um cartão core escondido é recusado', () => {
  for (const id of ['details', 'development', 'agents']) {
    assert.ok(validateLayout({ ...layout(), hiddenCards: [id] }).some((e) => e.includes(`«${id}» não pode ser escondido`)), id)
  }
  assert.ok(validateLayout({ ...layout(), hiddenCards: ['tracker', 'tracker'] }).some((e) => e.includes('repetido')))
  assert.ok(validateLayout({ ...layout(), hiddenCards: 'tracker' }).some((e) => e.includes('hiddenCards tem de ser uma lista')))
})

test('um cartão escondido não pode estar também em cards', () => {
  const errors = validateLayout({ ...layout(), cards: [{ id: 'tracker' }], hiddenCards: ['tracker'] })
  assert.ok(errors.some((e) => e.includes('escondido e também em cards')))
})

test('panel: aba da lista, largura inteira de 280 a 640, open booleano', () => {
  for (const tab of ['changes', 'plan', 'runs', 'artifacts', 'files', 'activity']) assert.deepEqual(validateLayout({ ...layout(), panel: { tab } }), [])
  assert.ok(validateLayout({ ...layout(), panel: { tab: 'logs' } }).some((e) => e.includes('panel.tab')))
  for (const width of [279, 641, 480.5, '480']) {
    assert.ok(validateLayout({ ...layout(), panel: { width } }).some((e) => e.includes('panel.width')), String(width))
  }
  for (const width of [280, 640]) assert.deepEqual(validateLayout({ ...layout(), panel: { width } }), [])
  assert.ok(validateLayout({ ...layout(), panel: { open: 1 } }).some((e) => e.includes('panel.open')))
})
