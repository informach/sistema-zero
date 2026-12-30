import { expect, test } from 'bun:test'
import { confirmarCasa } from '../src/aventura/construcao/confirmar'
import { indiceDeFormas } from '../src/aventura/fisica/indice'
import { navegacao } from '../src/aventura/fisica/navegacao'
import { sorteio } from '../src/aventura/ilhas/sementes'
import { modoAventura, modos } from '../src/aventura/interacoes'

for (const editI of [0, 1]) {
  test('confirmação, rejeição e exceção preservam a outra morada e as culturas • ' + editI, () => {
    for (const falha of ['capacidade', 'falha', 'exceção', 'nenhuma']) {
      const mapa = {
        paginas: [{ id: 2 }],
        vasos: [
          [1, 2],
          [4, 5],
        ],
        primeiras: [{ x: 11 }, { x: 12 }],
      }
      const g = { houses: [{ original: 1 }, { original: 2 }], mapa }
      const anterior = g.houses[editI],
        outra = g.houses[1 - editI]
      const temp = { obra: 1, decor: [] }
      const antes = structuredClone(g)
      const executar = () =>
        confirmarCasa({
          g,
          editI,
          temp,
          cabe: () => falha !== 'capacidade',
          ordenarCulturas: () => [9],
          save: () => {
            if (falha === 'exceção') throw Error('conflito de revisão')
            return falha === 'nenhuma'
          },
        })
      if (falha === 'exceção') expect(executar).toThrow('conflito de revisão')
      else expect(executar().aceito).toBe(falha === 'nenhuma')
      if (falha === 'nenhuma') {
        expect(g.houses[editI]).toBe(temp)
        expect(g.mapa.anteriores[editI]).toBe(anterior)
        expect(g.mapa.primeiras).toEqual(antes.mapa.primeiras)
        expect(g.mapa.vasos[editI]).toEqual([9])
      } else {
        expect(g).toEqual(antes)
        expect(g.mapa).toBe(mapa)
        expect(g.houses[editI]).toBe(anterior)
      }
      expect(g.houses[1 - editI]).toBe(outra)
      expect(mapa).toEqual(antes.mapa)
    }
  })
}
test('sem espaço para um histórico novo, mantém as cópias que existiam', () => {
  const mapa = { paginas: [], anteriores: [{ de: 1 }, null] }
  const g = { mapa, houses: [{ a: 1 }, { a: 2 }] }
  const resultado = confirmarCasa({
    g,
    editI: 0,
    temp: { a: 3 },
    cabe: (v) => v.mapa === mapa,
    save: () => true,
  })
  expect(resultado).toEqual({ aceito: true, semCopia: true })
  expect(g.mapa).toBe(mapa)
})
test('o índice da navegação encontra os mesmos candidatos que a varredura completa', () => {
  const indice = indiceDeFormas()
  const { between } = sorteio('bosque')
  const formas = Array.from({ length: 3000 }, (_, i) => ({
    i,
    x: between(-310, 310),
    z: between(-990, 290),
    w: between(0.01, 21),
    d: between(0.01, 15),
  }))
  for (const item of formas) indice.inserir(item)
  for (let i = 0; i < 120; i++) {
    const x = between(-310, 310),
      z = between(-990, 290),
      r = between(0.5, 117)
    const alvos = formas.filter(
      (a) => Math.abs(x - a.x) < r + a.w + a.d && Math.abs(z - a.z) < r + a.w + a.d,
    )
    expect(
      indice
        .buscar(x, z, r)
        .map((a) => a.i)
        .sort((a, b) => a - b),
    ).toEqual(alvos.map((a) => a.i))
  }
})
test('uma casa editada, um apoio deslocado e a ponte fechada retiram destinos inválidos', () => {
  const n = navegacao({
    agua: () => ({}),
    land: () => 2,
    dry: () => true,
    mix: (a, b, t) => a + (b - a) * t,
  })
  const peca = (x, z) => ({
    x,
    z,
    w: 2,
    d: 2,
    base: 2,
    height: 2,
    ang: 0,
    hit: { isValid: () => true, isEnabled: () => true },
  })
  const a = peca(5, 5),
    b = peca(7, -701),
    movel = peca(10, 10)
  n.inserir(movel)
  n.atualizarLote(0, [a])
  n.atualizarLote(1, [b])
  expect(n.chegada(5, 5, () => true)).not.toEqual({ x: 5, z: 5 })
  n.atualizarLote(0, [])
  a.hit.isEnabled = () => {
    throw Error('colisor removido')
  }
  expect(n.chegada(5, 5, () => true)).toEqual({ x: 5, z: 5 })
  expect(n.chegada(7, -701, (z) => z >= -323)).toEqual({ x: 5, z: 5 })
  expect(n.obstacles(7, -701, 3)).toHaveLength(1)
  n.mover(movel, 80, 80)
  expect(n.obstacles(10, 10, 2)).toHaveLength(0)
  expect(n.obstacles(80, 80, 2)).toHaveLength(1)
})
test('apenas os modos com controle livre integram o passo do avatar', () => {
  const oficina = { ocupado: true, correndo: false },
    livre = { ocupado: false, correndo: false }
  for (const [uso, obra, missao, passeio, projetos, nado, esperado] of [
    [null, false, false, null, livre, false, 'livre'],
    [null, false, false, null, livre, true, 'nadar'],
    [null, false, false, null, oficina, false, 'oficina'],
    [null, false, false, null, { ...oficina, correndo: true }, false, 'corrida'],
    [{}, false, false, null, livre, false, 'móvel'],
    [null, true, false, null, livre, false, 'construir'],
    [null, false, true, null, livre, false, 'missão'],
    [null, false, false, {}, livre, false, 'passeio'],
  ]) {
    const atual = modoAventura(uso, obra, missao, passeio, projetos, nado)
    expect(atual).toBe(esperado)
    expect(modos[atual].andar).toBe(['livre', 'nadar', 'corrida'].includes(esperado))
  }
})

import { catalogar } from '../src/aventura/ilhas/distritos'
import { destino, sites } from '../src/aventura/ilhas/geografia'
import { acaoLocal } from '../src/aventura/interface/acoes'
import { locaisDosBichos } from '../src/aventura/jornada'

test('cada distrito e cada habitat têm âncora, câmera e posição qualificadas pela ilha', () => {
  const vistos = new Set()
  for (const [i, lista] of sites.entries()) {
    for (const [j, [nome]] of lista.entries()) {
      const p = destino(i, j, i ? -700 : 0, 1.6, false)
      expect(p.id).toBe(i + ':' + j)
      expect(vistos.has(p.id)).toBe(false)
      vistos.add(p.id)
      expect([p.x, p.z, p.olhar, p.inclinacao, p.zoom, p.rumo].every(Number.isFinite)).toBe(true)
      expect(p.z < -323).toBe(i === 1)
      expect(nome.length).toBeGreaterThan(0)
    }
  }
  expect(vistos.size).toBe(31)
  for (const j of locaisDosBichos) expect(vistos.has('1:' + j)).toBe(true)
  expect(destino(0, 8, 0, 1, true).zoom).toBe(19)
  expect(destino(0, 8, 0, 1, false).zoom).toBe(14)
  expect(destino(1, 10, -700, 0.7, false)).toMatchObject({ x: 70, z: -562, zoom: 15 })
  expect(destino(0, 15, 0, 0.6, false)).toMatchObject({ rumo: 1.25, zoom: 16 })
  expect(destino(1, 15, -700, 1, false)).toBeUndefined()
  const a = ['Porto', 1, 1, 'anchor']
  expect(() => catalogar([[a, a]], {})).toThrow('repetido')
  expect(() => catalogar([[a]], { '0:1': {} })).toThrow('sem distrito')
})
test('botões de destino malformados não cancelam uma missão ou desembarcam o avatar', () => {
  const c = { ilha: 1, distritos: sites, animais: 6, pistas: 4 }
  for (const id of ['mapTab', 'place', 'animal', 'seguirBicho']) {
    for (const v of [undefined, '', '-1', ' 0', '1.0', 'Infinity', '16', '0x1'])
      expect(acaoLocal(id, v, c)).toBeUndefined()
    expect(acaoLocal(id, '0', c)).toEqual({ tipo: 'destino', id, indice: 0 })
  }
  expect(acaoLocal('place', '15', c)).toBeUndefined()
  expect(acaoLocal('place', '15', { ...c, ilha: 0 }).indice).toBe(15)
  expect(acaoLocal('animal', '6', c)).toBeUndefined()
  expect(acaoLocal('oficina', '0', c)).toEqual({ tipo: 'extensao', id: 'oficina', valor: '0' })
})
test('uma chegada bloqueada não troca de ilha, não perde o retorno e respeita o limite a cada passo', () => {
  let seco = (x, z) => x === 11 && z === 30
  const n = navegacao({
    agua: () => ({}),
    land: () => 2,
    dry: (x, z) => seco(x, z),
    mix: (a, b, t) => a + (b - a) * t,
  })
  const livre = () => true
  expect(n.destinoLivre(11, 30, livre)).toEqual({ x: 11, z: 30 })
  expect(n.destinoLivre(93, -750, livre, 4)).toBeNull()
  expect(n.chegada(93, -750, livre)).toEqual({ x: 11, z: 30 })
  seco = (_, z) => z < 30
  expect(n.destinoLivre(11, 30, (z) => z >= 30, 2)).toBeNull()
  expect(n.destinoLivre(11, 30, livre, 2).z).toBeLessThan(30)
  expect(n.destinoLivre(NaN, 0, livre)).toBeNull()
})
