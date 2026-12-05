import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hashFiles, hashedPaths } from '../lib/hash.mjs'

const enc = (s) => new TextEncoder().encode(s)

test('vetor da secção 3.4 da spec', () => {
  const hash = hashFiles([
    { path: 'pace-plugin.json', bytes: enc('{"id":"x"}\n') },
    { path: 'themes/a.json', bytes: enc('{"base":"light"}\n') },
  ])
  assert.equal(hash, '458531964edf1f2a35ca965d083a0d9032a7062a06311925008e7d19f4c2e390')
})

test('a ordem de entrada não muda o hash (ordena pelo caminho em bytes UTF-8)', () => {
  const a = { path: 'pace-plugin.json', bytes: enc('{"id":"x"}\n') }
  const b = { path: 'themes/a.json', bytes: enc('{"base":"light"}\n') }
  assert.equal(hashFiles([b, a]), hashFiles([a, b]))
})

test('ordena por bytes e não por localeCompare (maiúsculas antes de minúsculas)', () => {
  const upper = { path: 'themes/B.json', bytes: enc('1') }
  const lower = { path: 'themes/a.json', bytes: enc('2') }
  // «B» (0x42) vem antes de «a» (0x61) em bytes; com localeCompare seria ao contrário.
  const manual = hashFiles([upper, lower])
  assert.equal(hashFiles([lower, upper]), manual)
})

test('mudar um byte muda o hash', () => {
  const base = hashFiles([{ path: 'pace-plugin.json', bytes: enc('{"id":"x"}\n') }])
  const other = hashFiles([{ path: 'pace-plugin.json', bytes: enc('{"id":"y"}\n') }])
  assert.notEqual(base, other)
})

test('o tamanho entra no hash: separar bytes entre arquivos dá outro hash', () => {
  const one = hashFiles([
    { path: 'a', bytes: enc('xy') },
    { path: 'b', bytes: enc('') },
  ])
  const two = hashFiles([
    { path: 'a', bytes: enc('x') },
    { path: 'b', bytes: enc('y') },
  ])
  assert.notEqual(one, two)
})

test('hashedPaths: manifesto mais os temas, sem repetidos', () => {
  const paths = hashedPaths({
    contributes: { themes: [{ path: 'themes/a.json' }, { path: 'themes/a.json' }, { path: 'themes/b.json' }] },
  })
  assert.deepEqual(paths, ['pace-plugin.json', 'themes/a.json', 'themes/b.json'])
})

test('hashedPaths: num plugin de layouts, o manifesto mais os layouts na ordem do manifesto', () => {
  const paths = hashedPaths({
    contributes: { layouts: [{ path: 'layouts/b.json' }, { path: 'layouts/a.json' }, { path: 'layouts/b.json' }] },
  })
  assert.deepEqual(paths, ['pace-plugin.json', 'layouts/b.json', 'layouts/a.json'])
})

test('um layout mudado muda o hash', () => {
  const manifest = { path: 'pace-plugin.json', bytes: enc('{"id":"x"}\n') }
  const one = hashFiles([manifest, { path: 'layouts/a.json', bytes: enc('{"startTab":"description"}\n') }])
  const two = hashFiles([manifest, { path: 'layouts/a.json', bytes: enc('{"startTab":"conversation"}\n') }])
  assert.notEqual(one, two)
})
