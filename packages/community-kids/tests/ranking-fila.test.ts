import { expect, test } from 'bun:test'
import { filaDaLiga } from '../src/server/fila-da-liga'

test('a liga limita leituras simultâneas sem misturar resultados das sete contas', async () => {
  const ler = filaDaLiga()
  let simultaneas = 0
  let pico = 0
  const leituras = Array.from({ length: 7 }, (_, i) =>
    ler(async () => {
      pico = Math.max(pico, ++simultaneas)
      await Bun.sleep(3)
      simultaneas--
      return i
    }),
  )
  expect(await Promise.all(leituras)).toEqual([0, 1, 2, 3, 4, 5, 6])
  expect(pico).toBe(2)
})

test('falha ou expiração não deixa leitura presa nem inicia uma consulta atrasada', async () => {
  const ler = filaDaLiga(1, 10)
  let liberar!: () => void
  const demora = ler(
    () =>
      new Promise<void>((resolve) => {
        liberar = resolve
      }),
  )
  let abriu = false
  const vencida = ler(async () => {
    abriu = true
  })
  await expect(vencida).rejects.toThrow('demorou')
  liberar()
  await demora
  expect(abriu).toBe(false)
  const falha = ler(async () => {
    throw new Error('Sem rede')
  })
  const seguinte = ler(async () => 7)
  await expect(falha).rejects.toThrow('Sem rede')
  expect(await seguinte).toBe(7)
})

test('uma fila cheia não disputa a consulta que já começou', async () => {
  const ler = filaDaLiga(1)
  let liberar!: () => void
  const emCurso = ler(
    () =>
      new Promise<void>((resolve) => {
        liberar = resolve
      }),
  )
  const fila = [1, 2, 3].map((i) => ler(async () => i))
  await expect(ler(async () => 4)).rejects.toThrow('cheia')
  liberar()
  await emCurso
  expect(await Promise.all(fila)).toEqual([1, 2, 3])
})
