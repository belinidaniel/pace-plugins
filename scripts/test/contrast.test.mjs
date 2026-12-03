import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { CONTRAST_PAIRS, contrastReport, formatRatio, over, parseColor, previewColors, ratio } from '../lib/contrast.mjs'

const defaults = JSON.parse(readFileSync(new URL('../defaults.json', import.meta.url), 'utf8'))

test('preto em branco dá 21:1 e branco em branco dá 1:1', () => {
  assert.equal(ratio(parseColor('#000'), parseColor('#FFFFFF')), 21)
  assert.equal(ratio(parseColor('#fff'), parseColor('#fff')), 1)
})

test('#777 em branco fica abaixo de 4.5 (4.47)', () => {
  const r = ratio(parseColor('#777777'), parseColor('#FFFFFF'))
  assert.ok(r < 4.5)
  assert.equal(formatRatio(r), '4.47')
})

test('formatRatio arredonda para baixo (4.499 não vira 4.50)', () => {
  assert.equal(formatRatio(4.4999), '4.49')
})

test('alfa compõe-se sobre a superfície', () => {
  const c = over(parseColor('rgba(0,0,0,.5)'), parseColor('#FFFFFF'))
  assert.equal(Math.round(c.r), 128)
  assert.equal(c.a, 1)
})

test('o tema padrão do PACE passa todos os pares, nas duas bases', () => {
  for (const base of ['light', 'dark']) {
    const report = contrastReport({ base, tokens: {} }, defaults)
    assert.equal(report.length, CONTRAST_PAIRS.length)
    for (const r of report) assert.ok(r.ok, `${base}: ${r.fg} em ${r.bg} deu ${formatRatio(r.ratio)}`)
  }
})

test('var() resolve-se pelo tema e cai nos padrões', () => {
  const report = contrastReport({ base: 'light', tokens: { '--btn': '#000000' } }, defaults)
  const nav = report.find((r) => r.fg === '--nav-onInk')
  // --nav-on é var(--btn) por omissão: herda o preto do tema.
  assert.equal(nav.bgHex, '#000000')
  assert.equal(nav.fgHex, '#FFFFFF')
})

test('um par fraco é apanhado', () => {
  const report = contrastReport({ base: 'light', tokens: { '--ink3': '#AAAAAA' } }, defaults)
  const ink3 = report.find((r) => r.fg === '--ink3')
  assert.equal(ink3.ok, false)
  assert.ok(report.filter((r) => !r.ok).length === 1)
})

test('fundo translúcido compõe-se sobre a superfície indicada', () => {
  // --redS translúcido sobre --sf escuro: o fundo efetivo é a mistura, não o vermelho puro.
  const report = contrastReport({ base: 'dark', tokens: { '--sf': '#000000', '--redS': 'rgba(255,0,0,.5)', '--redInk': '#FFFFFF' } }, defaults)
  const red = report.find((r) => r.fg === '--redInk')
  assert.equal(red.bgHex, '#800000')
})

test('texto translúcido compõe-se sobre o fundo', () => {
  const report = contrastReport({ base: 'light', tokens: { '--ink': 'rgba(0,0,0,.2)' } }, defaults)
  const ink = report.find((r) => r.fg === '--ink' && r.bg === '--bg')
  assert.equal(ink.ok, false)
})

test('referência circular é erro claro', () => {
  assert.throws(() => contrastReport({ base: 'light', tokens: { '--sf': 'var(--sf2)', '--sf2': 'var(--sf)' } }, defaults), /circular/)
})

test('themePreview sai em #RRGGBB, já composto', () => {
  const p = previewColors({ base: 'dark', tokens: { '--bg': '#061114', '--sf': 'rgba(255,255,255,.5)' } }, defaults)
  assert.deepEqual(Object.keys(p), ['background', 'foreground', 'accent', 'surface'])
  assert.equal(p.background, '#061114')
  assert.match(p.surface, /^#[0-9A-F]{6}$/)
})
