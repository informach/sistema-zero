import { expect, test } from 'bun:test'
import { etapasDeMontagem } from '../src/aventura/recursos/etapas'

test('o orçamento acumula fases curtas e não imputa a espera à ilha seguinte', async () => {
  let tempo = 0,
    pausas = 0
  const etapas = etapasDeMontagem(
    new AbortController().signal,
    () => tempo,
    async () => {
      pausas++
      tempo += 40
    },
  )
  tempo = 6
  await etapas.avancar('cena')
  expect(pausas).toBe(0)
  tempo = 9
  await etapas.avancar('faisca')
  expect(pausas).toBe(1)
  tempo += 4
  await etapas.avancar('bosque')
  tempo += 2
  expect(etapas.finalizar()).toEqual({ cena: 6, faisca: 3, bosque: 4, finalizacao: 2 })
  expect(pausas).toBe(1)
})
test('desmontar durante a espera impede tocar nos recursos já liberados', async () => {
  const controle = new AbortController()
  let tempo = 0
  const etapas = etapasDeMontagem(
    controle.signal,
    () => tempo,
    async () => controle.abort(new Error('perfil trocado')),
  )
  tempo = 22
  await expect(etapas.avancar('faisca')).rejects.toThrow('perfil trocado')
  expect(() => etapas.finalizar()).toThrow('perfil trocado')
})
