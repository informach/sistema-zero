import { expect, test } from 'bun:test'
import { cameraKeys, type Shot, trocaSeca } from './camera'
import { integrar } from './integracao'

// O fim no meio de um quadro (992,5) caía no mesmo quadro do ponto anterior, e a peça se apagava
// devagar desde a entrada: a meia do Oi, Gato! sumia assim que chegava ao pé.
test('a troca seca muda em um quadro só, em qualquer instante', () => {
  for (let i = 0; i < 4000; i++) {
    const [entra, sai] = trocaSeca(1 + i / 777, 9 + i / 777, 60, 30)
    const quadros = (pontos?: [number, number][]) => pontos?.map(([t]) => Math.round(t * 30)) ?? []
    const [, antes, vista] = quadros(entra)
    const [ainda, sumiu] = quadros(sai)
    expect([vista! - antes!, sumiu! - ainda!]).toEqual([1, 1])
  }
  expect(trocaSeca(0, 60, 60, 30)).toEqual([])
})

const shot: Shot = {
  de: 0,
  ate: 2,
  entrada: 0,
  saida: 0,
  x: 900,
  y: 310,
  zoom: 2,
  alvo: 'helena',
  plano: 'medio',
  compor: [{ ids: ['helena'], dx: 675, dy: -78, escala: 1, ocultar: false }],
}
test('Corte direto preserva o último quadro, sem piscar o geral entre planos', () => {
  const list = [shot, { ...shot, de: 2, ate: 3, zoom: 1.5, compor: [] }]
  const keys = cameraKeys(list, 30, 90)
  expect(keys.get('sx')).toEqual([
    [0, 2],
    [59 / 30, 2],
    [2, 1.5],
    [89 / 30, 1.5],
  ])
  expect(keys.get('sy')).toEqual(keys.get('sx'))
  expect(cameraKeys(list, 30, 90, 'helena').get('x')).toEqual([
    [0, 675],
    [59 / 30, 675],
    [2, 0],
    [89 / 30, 0],
  ])
  expect(() => cameraKeys([shot, { ...shot, de: 2, ate: 3, entrada: 0.5 }], 30, 90)).toThrow(
    /sobrepostas/,
  )
})
test('Enquadramento suave mantém a leitura estável e devolve o conjunto', () => {
  const keys = cameraKeys([{ ...shot, de: 1, entrada: 0.5, saida: 0.4 }], 30, 90)
  expect(keys.get('sx')).toEqual([
    [0.5, 1],
    [1, 2],
    [2, 2],
    [2.4, 1],
  ])
})

await integrar('câmera das aulas', () => import('./camera.integracao'))
