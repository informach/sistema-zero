import { expect, test } from 'bun:test'
import { montarGeometrias } from '../src/aventura/recursos/acervo'
import type { Pacote } from '../src/aventura/recursos/manifesto'
import { Reentrada } from '../src/aventura/recursos/reentrada'

const pacote: Pacote = {
  integridade: 'digest',
  arquivo: 'arte.json',
  setor: 'comum',
  bytes: 123,
  dependeDe: [],
  ids: ['arvore'],
}
const m = {
  id: 'arvore',
  indices: new Uint16Array([0, 1, 2]),
  d: [1, 1, 1],
  rgb: new Float32Array(9),
  quadros: [{ pos: new Float32Array(9), normal: new Float32Array(9) }],
}
const lote = new Map([[pacote.integridade, [m]]])
test('a entrega é única e refaz a geometria sem levar os objetos da sessão anterior', () => {
  const r = new Reentrada()
  r.guardar(lote)
  const original = montarGeometrias(m).frames[0]!
  original.setDrawRange(0, 0)
  original.dispose()
  const proximo = r.consumir([pacote])!.get('digest')![0]!
  const nova = montarGeometrias(proximo).frames[0]!
  expect(nova.drawRange.count).toBe(Infinity)
  expect(nova.attributes.position).not.toBe(original.attributes.position)
  expect(nova.attributes.position!.array).toBe(m.quadros[0]!.pos)
  expect(r.consumir([pacote])).toBeUndefined()
  nova.dispose()
})
test('não reaproveita alterações de versão, conjunto de modelos ou lote incompleto', () => {
  const r = new Reentrada()
  for (const p of [
    { ...pacote, integridade: 'outra' },
    { ...pacote, ids: ['pedra'] },
    { ...pacote, ids: ['arvore', 'pedra'] },
  ]) {
    r.guardar(lote)
    expect(r.consumir([p])).toBeUndefined()
    expect(r.consumir([pacote])).toBeUndefined()
  }
})
test('o limite inclui índices, cores, posições e normais e a validade é curta', () => {
  const limite = new Reentrada(113)
  limite.guardar(lote)
  expect(limite.consumir([pacote])).toBeUndefined()
  const expirou = new Reentrada(114, 0)
  expirou.guardar(lote)
  expect(expirou.consumir([pacote])).toBeUndefined()
})
