import { expect, test } from 'bun:test'
import type { PintaPixelFrame, PintaPixelLayer } from '../core/project'
import type { VectorShape } from '../vector/model'
import { mudancaDoQuadroPixel, mudancaDoQuadroVetorial } from './frameChanges'

function rect(id: string, motionId: string, x: number): VectorShape {
  return {
    id,
    motionId,
    type: 'rect',
    x,
    y: 0,
    w: 4,
    h: 4,
    rx: 0,
    fill: '#ff0000',
    stroke: null,
    opacity: 1,
    rotation: 0,
  } as VectorShape
}

test('vetor: o primeiro quadro é o ponto de partida e o seguinte lista só o que mudou', () => {
  const q1 = [rect('a', 'm1', 0), rect('b', 'm2', 10)]
  const q2 = [rect('c', 'm1', 0), rect('d', 'm2', 14)]
  expect(mudancaDoQuadroVetorial([q1, q2], 0)?.frase).toContain('ponto de partida')
  const m = mudancaDoQuadroVetorial([q1, q2], 1)
  expect(m?.mudaram).toBe(1)
  expect(m?.frase).toBe('Muda Retângulo. O resto fica igual ao quadro 1.')
})

test('vetor: forma nova e forma que sai aparecem; quadro igual diz que nada muda', () => {
  const q1 = [rect('a', 'm1', 0)]
  const q2 = [rect('b', 'm1', 0)]
  const q3 = [rect('c', 'm1', 0), rect('d', 'm9', 3)]
  expect(mudancaDoQuadroVetorial([q1, q2], 1)?.frase).toBe('Igual ao quadro 1: nada muda aqui.')
  expect(mudancaDoQuadroVetorial([q2, q3], 1)?.frase).toContain('Retângulo (nova)')
  expect(mudancaDoQuadroVetorial([q3, q2], 1)?.frase).toContain('Retângulo (sai)')
})

test('pixel: a camada que mudou e quantos pontos', () => {
  const layers: PintaPixelLayer[] = [
    { id: 'l1', name: 'Corpo', visible: true },
    { id: 'l2', name: 'Braço', visible: true },
  ]
  const cel = (v: number[]) => ({ width: 2, height: 2, data: Uint8Array.from(v) })
  const q1: PintaPixelFrame = [cel([1, 1, 1, 1]), cel([0, 0, 0, 0])]
  const q2: PintaPixelFrame = [cel([1, 1, 1, 1]), cel([2, 2, 0, 0])]
  expect(mudancaDoQuadroPixel([q1, q2], layers, 1)?.frase).toBe(
    'Muda a camada Braço (2 pontos). O resto fica igual ao quadro 1.',
  )
})
