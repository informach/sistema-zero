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

import { cadenciaDeDesenho } from '../src/aventura/apresentacao/quadro'
import type { Viagem } from '../src/aventura/contratos'
import { criarPasso } from '../src/aventura/sessao/passo'

test('120 passos sem desenho mantêm a ordem da física e concluem a ponte uma única vez', () => {
  let tempo = 0,
    chegadas = 0
  let viagem: Viagem | null = null
  const ordem: string[] = []
  const jogador = { x: 0, y: 0, z: 0, angle: 0, vy: 0 }
  const passo = criarPasso({
    consumir: () => ordem.push('entrada'),
    avancar(dt) {
      tempo += dt
      return tempo
    },
    somenteLeitura: true,
    atualizarCuidados: () => {
      throw Error('somente leitura')
    },
    viagem: () => viagem,
    navegar: () => {
      throw Error('fora da canoa')
    },
    prepararPisos: () => ordem.push('pisos'),
    podeAndar: () => true,
    integrar: () => ordem.push('corpo'),
    simularProjetos: () => ordem.push('projetos'),
    simularMissao() {
      ordem.push('missão')
      if (!viagem && !chegadas) viagem = { type: 'cross', t: tempo }
    },
    jogador,
    inicio: 0,
    fim: -10,
    terreno: () => 2,
    reduzir: () => true,
    concluirTravessia() {
      viagem = null
      chegadas++
    },
    chegarNaTorre: () => {
      throw Error('fora da torre')
    },
    desembarcar: () => {
      throw Error('fora do parque')
    },
  })
  const desenhar = cadenciaDeDesenho()
  for (let i = 0; i < 120; i++) {
    ordem.length = 0
    passo(1 / 60)
    expect(desenhar((i * 1000) / 60, false, true, true)).toBe(false)
    expect(ordem).toEqual(['entrada', 'pisos', 'corpo', 'projetos', 'missão'])
    expect(chegadas).toBe(1)
  }
  expect(jogador.z).toBe(-10)
  expect(desenhar(2000, true, true, true)).toBe(true)
  expect(desenhar(2041, false, false, true)).toBe(false)
  expect(desenhar(2042, false, false, true)).toBe(true)
})
