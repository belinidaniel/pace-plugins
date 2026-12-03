import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ALL_TOKENS, NEW_TOKENS, checkTokenValue } from '../lib/tokens.mjs'

const ok = (token, value) => assert.equal(checkTokenValue(token, value), null, `${token}: ${value} devia passar`)
const bad = (token, value, re) => {
  const err = checkTokenValue(token, value)
  assert.notEqual(err, null, `${token}: ${value} devia ser recusado`)
  if (re) assert.match(err, re)
}

test('a lista tem os 39 tokens de hoje e os 19 novos da secção 5', () => {
  assert.equal(ALL_TOKENS.length, 58)
  assert.equal(new Set(ALL_TOKENS).size, 58)
  assert.equal(NEW_TOKENS.length, 19)
})

test('cores aceitas', () => {
  for (const v of ['#fff', '#FFFFFF', '#00748a', '#0000001A', 'transparent', 'rgb(0, 0, 0)', 'rgb(255,255,255)', 'rgba(0,187,127,.14)', 'rgba(1, 2, 3, 0)', 'rgba(1,2,3,1)', 'rgba(1,2,3,0.5)', 'var(--sf)', 'var( --hl )']) {
    ok('--bg', v)
  }
})

test('cores recusadas', () => {
  bad('--bg', 'red', /não é uma cor aceita/)
  bad('--bg', '#ffff')
  bad('--bg', '#GGGGGG')
  bad('--bg', 'rgb(256, 0, 0)', /fora de 0–255/)
  bad('--bg', 'rgba(0, 0, 0, 1.5)', /alfa/)
  bad('--bg', 'rgba(0, 0, 0, -1)')
  bad('--bg', 'rgb(10%, 0, 0)')
  bad('--bg', 'hsl(0, 0%, 0%)')
  bad('--bg', 'var(--nao-existe)', /não está na lista/)
  bad('--bg', 'var(--card-stripe-h)', /não é cor/)
  bad('--bg', 'var(--sf, #fff)')
  bad('--bg', ' #fff', /espaços/)
  bad('--bg', '', /vazio/)
  bad('--bg', 12, /texto/)
})

test('valores perigosos são recusados antes da gramática', () => {
  bad('--bg', 'url(https://exemplo.com/x.png)', /url\(/)
  bad('--bg', 'URL (x)', /url\(/)
  bad('--bg', '#fff;background:red', /«;»/)
  bad('--bg', '#fff} body', /«\}»/)
  bad('--bg', '#fff{', /«\{»/)
  bad('--bg', '</style><script>', /«<»/)
  bad('--bg', 'a>b', /«>»/)
  bad('--bg', 'expression(alert(1))', /expression/)
  bad('--bg', 'Expression(1)', /expression/)
  bad('--bg', '"#fff"', /aspas/)
  bad('--bg', "'#fff'", /aspas/)
  bad('--bg', '\\66ff', /«\\»/)
  bad('--bg', '@import x', /«@»/)
  bad('--bg', `#${'f'.repeat(130)}`, /máximo é 120/)
})

test('tokens desconhecidos são recusados', () => {
  bad('--font', 'Inter', /não está na lista/)
  bad('--bubbleCli', '#fff', /não está na lista/)
  bad('color', '#fff', /não está na lista/)
  bad('--bg-image', 'none', /não está na lista/)
})

test('tamanhos: de 0px a 12px em passos de .5', () => {
  for (const v of ['0px', '0.5px', '3px', '4.5px', '12px']) ok('--card-stripe-h', v)
  for (const v of ['12.5px', '13px', '-1px', '3', '3.2px', '05px', '3em', '0', 'var(--sf)', '3 px']) bad('--bubble-rule-w', v)
})

test('sombras: none ou de 1 a 3 camadas', () => {
  ok('--shadow', 'none')
  ok('--shadow', '0 1px 2px rgba(0,0,0,.03), 0 8px 24px rgba(0,0,0,.04)')
  ok('--shadow', 'inset 0 0 0 1px #000')
  ok('--shadow', '0 2px 0 var(--bd)')
  ok('--shadow', '-2px -40px 40px 0 #000')
  bad('--shadow', '0 1px #000, 0 1px #000, 0 1px #000, 0 1px #000', /máximo é 3/)
  bad('--shadow', '0 41px 0 #000', /-40px a 40px/)
  bad('--shadow', '0 1em 0 #000')
  bad('--shadow', '0 1px', /não segue/)
  bad('--shadow', '0 1px 2px 3px 4px #000', /não segue/)
  bad('--shadow', '0 1px 2px red', /cor da sombra/)
  bad('--shadow', '0 1px 2px #000,', /vazia/)
  bad('--shadow', '#000', /não segue/)
})
