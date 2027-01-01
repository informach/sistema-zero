import { expect, test } from 'bun:test'
import { patio } from '@sistemazero/arquipelago-contracts/patio/planta'
import {
  aplicar,
  type PedidoPatio,
  PedidoPatioSchema,
  primeiro,
} from '@sistemazero/arquipelago-contracts/patio/registro'
import { inicio } from '@sistemazero/arquipelago-contracts/patio/regras'
import { reguaPatio } from '../../scripts/regua-patio'
import dados from '../../src/aventura/patio/arte.json'
import { filaPatio } from '../../src/aventura/patio/fila'
import { objetivo } from '../../src/aventura/patio/pistas'
import { casa, centro } from '../../src/aventura/patio/recintos'
import regua from '../../src/aventura/patio/regua.json'
import { nivelar, piso, reservado, trilha } from '../../src/aventura/patio/terreno'
import { decodificar } from '../../src/aventura/recursos/decodificar'

const descobrir = { acao: 'descobrir' } as const
const empurrar = { acao: 'empurrar', apoio: 7, sentido: 'U' } as const
function simular() {
  const dados = new Map<string, string>()
  const storage = {
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => {
      dados.set(k, v)
    },
    removeItem: (k: string) => {
      dados.delete(k)
    },
  }
  const pedidos: PedidoPatio[] = []
  const rede = {
    falha: false,
    fechado: false,
    servidor: primeiro(),
    async buscar(caminho: string, init?: { corpo?: unknown }) {
      expect(caminho).toBe('/patio')
      const p = PedidoPatioSchema.parse(init?.corpo)
      pedidos.push(p)
      if (rede.fechado) return { status: 403, corpo: null }
      const r = aplicar(rede.servidor, p)
      if (r) rede.servidor = r
      if (rede.falha) throw Error('Resposta perdida')
      return { status: r ? 200 : 409, corpo: rede.servidor }
    },
  }
  const abrir = (id = 'a') => {
    const c = new AbortController()
    const fila = filaPatio(rede.servidor, rede, c.signal, id, storage)
    return { fila, fechar: () => c.abort() }
  }
  return { abrir, pedidos, rede, dados }
}
test('gravação serial e idempotente após queda entre a confirmação e a resposta', async () => {
  const { abrir, pedidos, rede, dados } = simular()
  const a = abrir()
  rede.falha = true
  expect(a.fila.registrar(descobrir)).toBeTrue()
  expect(a.fila.registrar(empurrar)).toBeTrue()
  await a.fila.confirmar()
  expect(a.fila.situacao).toContain('conexão')
  expect(dados.size).toBe(1)
  rede.falha = false
  await a.fila.confirmar()
  expect(pedidos.map((p) => p.revisao)).toEqual([0, 0, 1])
  expect(pedidos[0]).toEqual(pedidos[1])
  expect(rede.servidor.progresso.concluidos).toBe(1)
  expect(dados.size).toBe(0)
  a.fechar()
})
test('remontar usa o rascunho somente no perfil que fez a jogada', async () => {
  const { abrir, rede, dados } = simular()
  const a = abrir()
  rede.falha = true
  a.fila.registrar(descobrir)
  a.fila.registrar(empurrar)
  await a.fila.confirmar()
  a.fechar()
  rede.falha = false
  const b = abrir('b')
  expect(b.fila.atual.progresso.concluidos).toBe(0)
  expect(dados.size).toBe(1)
  b.fechar()
  const c = abrir()
  await c.fila.confirmar()
  expect(c.fila.atual.progresso.concluidos).toBe(1)
  expect(dados.size).toBe(0)
  expect(a.fila.registrar({ acao: 'reiniciar' })).toBeFalse()
  c.fechar()
})
test('outro cliente não desfaz a vitória confirmada e a revogação bloqueia novas ações', async () => {
  const { abrir, rede } = simular()
  const a = abrir()
  a.fila.registrar(descobrir)
  await a.fila.confirmar()
  const b = abrir()
  a.fila.registrar(empurrar)
  await a.fila.confirmar()
  b.fila.registrar({ acao: 'reiniciar' })
  await b.fila.confirmar()
  expect(b.fila.atual).toEqual(rede.servidor)
  expect(b.fila.atual.progresso.concluidos).toBe(1)
  rede.fechado = true
  b.fila.registrar({ acao: 'reiniciar' })
  await b.fila.confirmar()
  expect(b.fila.desativado).toBeTrue()
  expect(b.fila.registrar(empurrar)).toBeFalse()
  a.fechar()
  b.fechar()
})
test('todas as casas ficam no patamar sem lacunas entre os vértices de 2 m', () => {
  let qtd = 0
  for (const r of patio.salas)
    for (let j = 0; j < r.w * r.h; j++) {
      const p = centro(r, j)
      expect(casa(r, p)).toBe(j)
      for (const x of [Math.floor(p.x / 2) * 2, Math.ceil(p.x / 2) * 2])
        for (const z of [Math.floor(p.z / 2) * 2, Math.ceil(p.z / 2) * 2])
          expect(nivelar(x, z, 8)).toBe(piso)
      qtd++
    }
  expect(qtd).toBe(239)
  for (const [x, z] of trilha) expect(reservado(x + 1.2, z, 0)).toBeTrue()
  expect(nivelar(-119, -144, 6.76)).toBe(6.76)
  expect(nivelar(-92, -76, 6.76)).toBe(6.76)
})
test('malhas do acervo são completas e a paleta acompanha a régua Kids', async () => {
  expect(Object.keys(dados)).toHaveLength(9)
  for (const [id, b] of Object.entries(dados)) {
    const { d, rgb, quadros } = await decodificar(id, b)
    expect(d.every((x) => x > 0)).toBeTrue()
    expect(quadros).toHaveLength(1)
    expect(rgb.length).toBe(quadros[0]!.pos.length)
  }
  expect(regua.css).toBe(await reguaPatio())
  for (const f of [
    'faisca',
    'explorador',
    'construtor',
    'inventor',
    'arquiteto',
    'visionario',
    'realizador',
  ]) {
    expect(regua.css).toContain('[data-band="' + f + '"][data-sz-large-controls="true"]')
  }
})

test('ao voltar para a aba, preserva a vitória remota e respeita o desligamento', async () => {
  const c = new AbortController()
  const r = primeiro()
  const vitoria = aplicar(
    aplicar(r, { id: crypto.randomUUID(), revisao: 0, operacao: descobrir })!,
    { id: crypto.randomUUID(), revisao: 1, operacao: empurrar },
  )!
  let aberto = true
  const fila = filaPatio(
    r,
    {
      async buscar() {
        return { status: 200, corpo: aberto ? vitoria : null }
      },
    },
    c.signal,
    'sintetico',
  )
  await fila.atualizar()
  expect(fila.atual.progresso.concluidos).toBe(1)
  aberto = false
  await fila.atualizar()
  expect(fila.desativado).toBeTrue()
  expect(fila.registrar({ acao: 'reiniciar' })).toBeFalse()
  expect(fila.atual.progresso.concluidos).toBe(1)
  c.abort()
})

test('a pista acompanha os encaixes nas salas 4 e 8, sem depender da posição dos pés', () => {
  const quatro = patio.salas[3]!,
    oito = patio.salas[7]!
  const sol = inicio(quatro)
  expect(objetivo(quatro, sol)).toContain('botão')
  expect(objetivo(quatro, { ...sol, s: 13, memoria: true })).toContain('tracejado')
  const e = inicio(oito)
  expect(objetivo(oito, e)).toContain('azul')
  const a = oito.travas[0]!.placa,
    b = oito.travas[1]!.placa
  expect(objetivo(oito, { ...e, p: a })).toBe(objetivo(oito, e))
  expect(objetivo(oito, { ...e, a })).toContain('triângulo')
  expect(objetivo(oito, { ...e, a, b })).toContain('sol')
})

test('leitura pode explorar sem enviar comandos nem recuperar ou apagar rascunhos', async () => {
  const { rede, dados, pedidos } = simular()
  const chave = 'arquipelago.patio.1.a'
  const rascunho = JSON.stringify([{ id: crypto.randomUUID(), revisao: 0, operacao: descobrir }])
  dados.set(chave, rascunho)
  const fila = filaPatio(
    primeiro(),
    rede,
    new AbortController().signal,
    'a',
    {
      getItem: (k) => dados.get(k) ?? null,
      setItem: (k, v) => dados.set(k, v),
      removeItem: (k) => dados.delete(k),
    },
    true,
  )
  expect(fila.atual.revisao).toBe(0)
  expect(fila.registrar(descobrir)).toBeTrue()
  expect(fila.atual.progresso.descoberto).toBeTrue()
  await fila.confirmar()
  expect(pedidos).toHaveLength(0)
  expect(dados.get(chave)).toBe(rascunho)
})
