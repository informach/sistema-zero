import { expect, test } from 'bun:test'
import { analisar } from '@sistemazero/arquipelago-contracts/patio/busca'
import { lerPlanta, patio } from '@sistemazero/arquipelago-contracts/patio/planta'
import {
  grafo,
  novo,
  partida,
  registrar,
  resgatar,
  retomar,
} from '@sistemazero/arquipelago-contracts/patio/progresso'
import {
  ativa,
  inicio,
  type Sentido,
  sentidos,
  tentar,
  venceu,
} from '@sistemazero/arquipelago-contracts/patio/regras'
import dados from '../../../arquipelago-contracts/src/patio/planta-v4.json'

const quatro = patio.salas[3]!,
  oito = patio.salas[7]!
test('a planta rejeita dimensões, soleiras, peças e vínculos inconsistentes', () => {
  for (const erro of [
    { p: [0, 0, 3, 3] },
    { out: [1, 1, 0] },
    { s: [1, 1] },
    { pads: [[2, 2, 'p']] },
    { pads: [[2, 2, 'b']] },
    { gates: [] },
    { b: [7, 6] },
    { extra: true },
  ]) {
    const copia = structuredClone(dados)
    Object.assign(copia.salas[7]!, erro)
    expect(() => lerPlanta(copia)).toThrow()
  }
})
for (const [i, r] of patio.salas.entries()) {
  const ref = patio.referencias[i]!
  test(`sala ${r.nivel} • solução mínima, faces, mecanismos, saída e atalhos`, () => {
    const busca = analisar(r)
    expect(busca.estados.size).toBe(ref.states)
    expect(busca.viaveis).toBe(ref.viable)
    let e = inicio(r)
    expect(busca.custo(e)).toMatchObject({
      empurroes: [1, 2, 3, 5, 6, 7, 8, 10, 11][i],
      passos: ref.minMovesAtMinPush,
    })
    for (const [k, x, z, caminho, n] of ref.steps) {
      for (const [j, d] of [...caminho].entries()) {
        const a = busca.jogar(e, d as Sentido)!
        expect(a.peca).toBe(j === caminho.length - 1 ? k : undefined)
        e = a.estado
      }
      expect(e[k]).toBe(x + z * r.w)
      expect(r.travas.filter((t) => ativa(t, e))).toHaveLength(n)
    }
    expect(venceu(r, e)).toBe(true)
    for (const d of ref.walkOut) e = busca.jogar(e, d as Sentido)!.estado
    expect(e.p).toBe(r.fim)
    for (const a of busca.estados.values()) {
      const [primeira, segunda] = r.travas
      if (segunda && ativa(segunda, a)) expect(ativa(primeira!, a)).toBe(true)
      if (a.s === r.alvo) expect(venceu(r, a)).toBe(true)
      const custo = busca.custo(a)
      if (custo?.dica)
        expect(busca.custo(busca.jogar(a, custo.dica)!.estado)!.passos).toBe(custo.passos - 1)
      for (const d of sentidos) {
        const b = tentar(r, a, d)
        if (!b) continue
        if (!busca.custo(b.estado)) expect(busca.jogar(a, d)).toBeNull()
        for (const t of r.travas) {
          if (ativa(t, a)) expect(ativa(t, b.estado)).toBe(true)
          else if (ativa(t, b.estado)) expect(b.peca).toBe(t.peca)
        }
      }
    }
  })
}
test('só a confirmação do sol memoriza a placa, desfazer restaura a grade', () => {
  const j = partida(quatro)
  const p = j.planejar(13, 'L')!
  expect(j.estado.memoria).toBe(false)
  expect(p.confirmar()).toBe(true)
  expect(p.confirmar()).toBe(false)
  expect(j.planejar(10, 'R')!.confirmar()).toBe(true)
  expect(j.estado.memoria).toBe(true)
  expect(j.desfazer()).toBe(true)
  expect(j.estado.memoria).toBe(true)
  expect(j.desfazer()).toBe(true)
  expect(j.estado.memoria).toBe(false)
  expect(j.desfazer()).toBe(false)
})
test('a tentativa retoma apenas um estado viável do próximo nível e o prêmio é único', () => {
  let p = novo()
  expect(retomar(undefined)).toEqual(p)
  expect(() => registrar(p, quatro, inicio(quatro))).toThrow()
  p.descoberto = true
  expect(() => registrar(p, oito, inicio(oito))).toThrow()
  for (const r of patio.salas) {
    const b = grafo(r)
    let e = inicio(r)
    expect(resgatar(p)).toBe(p)
    while (!venceu(r, e)) {
      p = retomar(JSON.parse(JSON.stringify(registrar(p, r, e))))
      expect(p.tentativa?.estado).toEqual(e)
      e = b.jogar(e, b.custo(e)!.dica!)!.estado
    }
    p = registrar(p, r, e)
    expect(p.tentativa).toBeUndefined()
    expect(() => registrar(p, r, e)).toThrow()
  }
  const premio = resgatar(p)
  expect(premio.insigniaRecolhida).toBe(true)
  expect(resgatar(premio)).toBe(premio)
  expect(retomar({ ...premio, usarNaCapa: true }).concluidos).toBe(9)
})
test('dados incompatíveis não pulam salas, forjam prêmios ou ocupam obstáculos', () => {
  const p = registrar({ ...novo(), descoberto: true, concluidos: 7 }, oito, inicio(oito))
  for (const erro of [
    { versao: 2 },
    { descoberto: false },
    { usarNaCapa: true },
    { insigniaRecolhida: true },
    { concluidos: 9 },
    { concluidos: 7.1 },
    { extra: true },
  ])
    expect(() => retomar({ ...p, ...erro })).toThrow()
  for (const erro of [
    { ancora: 4 },
    { nivel: 9 },
    { planta: 3 },
    { estado: { ...inicio(oito), a: 3 } },
    { estado: { ...inicio(oito), memoria: true } },
  ])
    expect(() => retomar({ ...p, tentativa: { ...p.tentativa, ...erro } })).toThrow()
})
