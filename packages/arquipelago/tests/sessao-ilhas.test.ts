import { expect, test } from 'bun:test'
import { gravacaoDaAventura, restaurarProgresso } from '../src/aventura/sessao/progresso'
import { LOTE_DA_CASA_GRANDE } from '../src/sistemas/construcao/lote'

const lote = { ...LOTE_DA_CASA_GRANDE, ocupadas: [] }

test('a troca de faixa reinicia só a trilha incompleta e isola o dado de origem', () => {
  const estado = restaurarProgresso({ faixa: 'faisca' }, lote)
  estado.phase = 3
  estado.faixaDaTrilha = 'faisca'
  estado.fruit = 8
  const novo = restaurarProgresso({ estado, faixa: 'inventor' }, lote)
  expect(novo.phase).toBe(2)
  expect(estado.phase).toBe(3)
  expect(novo.fruit).toBe(8)
  expect(novo.houses).toEqual(estado.houses)
  expect(novo.houses[0]).not.toBe(estado.houses[0])
  expect(restaurarProgresso({ estado, faixa: 'faisca' }, lote)).toEqual(estado)
})

test('uma recusa permite tentar de novo, uma confirmação deduplica e uma pausa bloqueia', () => {
  const estado = restaurarProgresso({ faixa: 'faisca' }, lote)
  const cuidados = { fome: 50, energia: 50, diversao: 50 }
  let tentativas = 0,
    avisos = 0,
    pausa = false
  const ac = new AbortController()
  const perfil = {
    signal: ac.signal,
    somenteLeitura: true,
    pausa: () => pausa,
    guardar: () => ++tentativas > 1,
  }
  const salvar = gravacaoDaAventura(
    perfil,
    estado,
    { fast: true, reduce: false },
    () => cuidados,
    () => {
      avisos++
    },
  )
  expect(salvar()).toBe(false)
  perfil.somenteLeitura = false
  pausa = true
  expect(salvar()).toBe(false)
  expect(tentativas).toBe(0)
  pausa = false
  expect(salvar()).toBe(false)
  expect(avisos).toBe(1)
  expect(salvar()).toBe(true)
  expect(salvar()).toBe(true)
  expect(tentativas).toBe(2)
  cuidados.fome++
  expect(salvar()).toBe(true)
  ac.abort()
  expect(salvar()).toBe(false)
  expect(tentativas).toBe(3)
})
