import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareSemver, validateManifest, validateTheme } from '../lib/validate.mjs'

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
