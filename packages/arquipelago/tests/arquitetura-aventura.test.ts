import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'
import R from '@dimforge/rapier3d-compat'
import { estadoDeNado } from '../src/aventura/aguas'
import { controleResolucao } from '../src/aventura/apresentacao/resolucao'
import { agrupar } from '../src/aventura/apresentacao/setores'
import { FIM_ESCADA, passosEscada, percorrerEscorregador } from '../src/aventura/escorregador'
import { propostas } from '../src/aventura/faixas'
import { camada, grupo } from '../src/aventura/fisica/camadas'
import { MundoDasIlhas } from '../src/aventura/fisica/mundo'
import {
  direcao,
  podeAndar,
  progressoTorre,
  proximaFracao,
  registrarPasseio,
} from '../src/aventura/interacoes'
import { atracoes, visitas } from '../src/aventura/passeios'
import { decodificar, preparar } from '../src/aventura/recursos/decodificar'
import { relogio } from '../src/aventura/simulacao'
import { amostras, distribuicao } from '../src/engine/medidas'

const pasta = join(import.meta.dir, '../src/aventura')
test('dependências locais sem ciclos, domínio sem renderizador, passo de Rapier centralizado', () => {
  const fontes = readdirSync(pasta, { recursive: true, encoding: 'utf8' }).filter(
    (f) => /\.(?:tsx?|js)$/.test(f) && !/\.d(?:\.\w+)?\.ts$/.test(f),
  )
  const mapa = new Map<string, string[]>()
  const tsx = new Bun.Transpiler({ loader: 'tsx' }),
    ts = new Bun.Transpiler({ loader: 'ts' })
  for (const arquivo of fontes) {
    const codigo = readFileSync(join(pasta, arquivo), 'utf8')
    const imports = (arquivo.endsWith('.ts') ? ts : tsx).scanImports(codigo).map((i) => i.path)
    // O transpiler omite importações usadas apenas para tipos.
    if (arquivo.endsWith('.ts')) {
      for (const m of codigo.matchAll(/import type [^'"]+ from ['"]([^'"]+)['"]/g))
        imports.push(m[1]!)
    }
    expect(arquivo.endsWith('.js')).toBeFalse()
    for (const caminho of imports) {
      expect(caminho).not.toMatch(/(?:^|\/)(?:estudio|studio|playground|scripts|tests)(?:\/|$)/)
      expect(caminho).not.toMatch(/(?:^|\/)modelos\.json$/)
    }
    if (arquivo.startsWith('fisica/')) expect(imports).not.toContain('../motor')
    if (arquivo !== 'fisica/mundo.ts') expect(codigo).not.toMatch(/\b(?:world|mundo)\.step\(/)
    if (
      /^(interacoes|simulacao|escorregador|aguas|faixas|fisica\/(remar|casco|nado|intencao)|passeios|jornada|sessao|sessao\/(passo|progresso)|regras\/(atividades|entorno)|apresentacao\/quadro)\.ts$/.test(
        arquivo,
      )
    ) {
      expect(imports.some((id) => /^(?:three|react|@dimforge)/.test(id))).toBe(false)
      expect(codigo).not.toMatch(/\b(?:window|document|localStorage)\./)
    }
    const deps = imports
      .filter((k) => k.startsWith('.'))
      .map((k) => normalize(join(dirname(arquivo), k)).replace(/\.(tsx?|js)$/, ''))
    mapa.set(arquivo.replace(/\.(tsx?|js)$/, ''), deps)
  }
  const visitados = new Set<string>()
  function visitar(id: string, pilha: string[]) {
    if (pilha.includes(id)) throw Error([...pilha, id].join(' → '))
    if (visitados.has(id)) return
    visitados.add(id)
    for (const alvo of mapa.get(id) ?? []) visitar(alvo, [...pilha, id])
  }
  // A aventura tem uma entrada React e um Worker compilado à parte.
  // Um arquivo isolado não pode passar pela verificação só por existir.
  for (const raiz of ['index', 'recursos/decodificador.worker']) visitar(raiz, [])
  expect([...mapa.keys()].filter((id) => !visitados.has(id))).toEqual([])
})
test('uma revisão do terreno atualiza consultas imediatamente sem integrar o mundo', async () => {
  await R.init()
  const w = new MundoDasIlhas()
  try {
    const anterior = w.timestep
    const a = w.criarObstaculo(0, 0, 1, 1, 0, false, 0, 2, false)
    const raio = new R.Ray({ x: 0, y: 1, z: -3 }, { x: 0, y: 0, z: 1 })
    for (const ativo of [true, false, true]) {
      a.setEnabled(ativo)
      w.sincronizar()
      expect(Boolean(w.castRay(raio, 5, true))).toBe(ativo)
      expect(w.timestep).toBe(anterior)
    }
    w.removeCollider(a, true)
    w.sincronizar()
    expect(w.castRay(raio, 5, true)).toBeNull()
    expect(() => w.criarObstaculo(0, NaN, 1, 1, 0, false, 0, 1, true)).toThrow()
    const corpo = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, 5, 0))
    expect(() => w.sincronizar()).toThrow()
    expect(corpo.translation().y).toBe(5)
  } finally {
    w.free()
  }
})
test('máscaras distinguem as nove famílias dos pares aceitos', () => {
  const todas = Object.values(camada)
  expect(new Set(todas).size).toBe(9)
  for (const a of todas)
    for (const b of todas) {
      expect(Boolean(grupo(a) & b)).toBe(Boolean(grupo(b) & a))
      expect(grupo(a, b) >>> 16).toBe(a)
      expect(grupo(a, b) & 0xffff).toBe(b)
    }
})
for (const faixa of Object.keys(propostas) as (keyof typeof propostas)[]) {
  test(faixa + ' preserva os nove selos e o ritmo em 30, 60 e 120 Hz', () => {
    expect(visitas[faixa].codigo.length).toBeGreaterThan(0)
    const estado = { rides: 0, brinquedos: [] as number[] }
    for (const a of atracoes) {
      expect(registrarPasseio(estado, a.id)).toBe(true)
      expect(registrarPasseio(estado, a.id)).toBe(false)
      for (const hz of [30, 60, 120]) {
        const r = relogio(),
          p = { fracao: 0, lento: false, atracao: a }
        for (let i = 0; i < hz * a.segundos; i++)
          r.avancar(1 / hz, (dt) => {
            p.fracao = proximaFracao(p, dt)
          })
        expect(p.fracao).toBe(1)
        expect(r.tick).toBe(a.segundos * 60)
      }
    }
    expect(estado.brinquedos).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8])
    expect(estado.rides).toBe(18)
  })
}
test('troca de modo cancela o saldo, a torre segura a passada durante o descanso', () => {
  const r = relogio()
  r.avancar(0.08, () => r.pausar())
  expect(r.tick).toBe(1)
  expect(progressoTorre(1.65, true, false)).toBe(progressoTorre(2.8, true, false))
  expect(progressoTorre(0, false, true)).toBe(1)
  for (let j = 0; j < 12; j++) {
    const f = (j * FIM_ESCADA) / 12
    expect(passosEscada(f)).toBeCloseTo(j)
    expect(percorrerEscorregador(f)[1]!).toBeCloseTo(Math.max(0.025, (j * 4.125) / 12))
  }
  const p = { ocupado: false, correndo: false }
  expect(podeAndar(null, false, null, {}, p)).toBe(false)
  expect(podeAndar(null, false, null, null, p)).toBe(true)
  expect(direcao({ w: 1, d: 1 }, 0, 0)).toEqual(direcao({}, 1, -1))
})
test('as margens de nado têm histerese e o perfil gráfico não oscila com um quadro lento', () => {
  expect(estadoDeNado(-0.06, 0, false, false).dentro).toBe(false)
  expect(estadoDeNado(-0.06, 0, true, false).dentro).toBe(true)
  expect(estadoDeNado(-0.6, 0, true, true).fundo).toBe(true)
  expect(estadoDeNado(-0.6, 0, true, false).fundo).toBe(false)
  const ajuste = controleResolucao()
  let dpr = 1
  for (let i = 0; i < 100; i++) dpr = ajuste(0.016, dpr, 1.6)
  expect(dpr).toBe(1)
  for (let i = 0; i < 50; i++) dpr = ajuste(0.05, dpr, 1.6)
  expect(dpr).toBe(0.85)
})
test('setores contêm todo o alcance das peças inclusive nas bordas e no Bosque', () => {
  const itens = Array.from({ length: 150 }, (_, i) => ({ x: i * 5 - 320, z: -i * 6, dist: 20 + i }))
  const grupos = agrupar(itens, 1.22)
  expect(grupos.flatMap((g) => g.itens).length).toBe(itens.length)
  for (const g of grupos)
    for (const item of g.itens) {
      expect(
        Math.max(Math.abs(item.x - g.x), Math.abs(item.z - g.z)) + item.dist * 1.22 + 2,
      ).toBeLessThanOrEqual(g.margem)
    }
})
test('histograma cumulativo e amostras circulares preservam a ordem', () => {
  const d = distribuicao(),
    r = amostras<number>(4)
  for (let i = 1; i <= 100; i++) {
    d.adicionar(i)
    r.adicionar(i)
  }
  expect(d.resumo().p95).toBe(95)
  expect(d.resumo().p99).toBe(99)
  expect(r.valores()).toEqual([97, 98, 99, 100])
  expect(r.ultimo()).toBe(100)
})
test('arte real nas duas ilhas. Todos os índices, atributos e quadros são válidos', async () => {
  const arquivos = JSON.parse(readFileSync(join(pasta, 'modelos.json'), 'utf8'))
  let total = 0
  await preparar(arquivos, 4, (m) => {
    // Limites do acervo aprovado. A quantização de normais é Int8.
    expect(m.indices.length / 3).toBeLessThanOrEqual(22000)
    expect(m.quadros.length).toBe(['capi', 'dog'].includes(m.id) ? 9 : 1)
    for (const q of m.quadros) {
      let pe = Infinity,
        topo = -Infinity,
        desvio = 0
      for (let i = 0; i < q.pos.length; i += 3) {
        pe = Math.min(pe, q.pos[i + 1]!)
        topo = Math.max(topo, q.pos[i + 1]!)
        desvio = Math.max(
          desvio,
          Math.abs(Math.hypot(q.normal[i]!, q.normal[i + 1]!, q.normal[i + 2]!) - 1),
        )
      }
      expect(desvio).toBeLessThan(0.01)
      const margem = m.quadros.length > 1 ? 0.05 : 0.001
      expect(Math.abs(pe / m.d[1]!)).toBeLessThan(margem)
      expect(Math.abs(topo / m.d[1]! - 1)).toBeLessThan(margem)
      total++
      expect(q.pos.length).toBe(m.rgb.length)
      expect(q.normal.length).toBe(m.rgb.length)
    }
  })
  // A Capi e o filhote têm oito quadros adicionais cada. A reserva
  // do jogador é esquelética e tem seu próprio teste de clipes.
  expect(Object.keys(arquivos)).toHaveLength(143)
  expect(Object.hasOwn(arquivos, 'hero')).toBe(false)
  expect(total).toBe(Object.keys(arquivos).length + 16)
  await expect(decodificar('invalido', '?')).rejects.toThrow()
  const ab = new AbortController()
  ab.abort()
  await expect(
    preparar(
      arquivos,
      2,
      () => {
        throw Error('instalação após cancelamento')
      },
      ab.signal,
    ),
  ).rejects.toThrow()
}, 30000)

import {
  alturaDaAgua,
  amostraDaAgua,
  nivel,
  onda,
  perfilDaAgua,
  superficieDeNado,
} from '../src/aventura/aguas'
import { teclado } from '../src/aventura/fisica/comandos'
import { sementes, sorteio } from '../src/aventura/ilhas/sementes'

test('100 toques curtos mantêm as duas bordas, soltar foco cancela o saldo', () => {
  const entrada = teclado()
  for (let i = 0; i < 100; i++) {
    entrada.receber('w', true)
    entrada.receber('w', false)
  }
  for (let i = 0; i < 100; i++) {
    expect(entrada.consumir().w).toBe(1)
    expect(entrada.consumir().w).toBeUndefined()
  }
  expect(entrada.pendente).toBe(false)
  entrada.receber('r', true)
  entrada.receber('Tab', true)
  entrada.limpar()
  expect(entrada.consumir()).toEqual({})
})
test('a referência de montagem das ilhas independe da atmosfera e da ordem de visita', () => {
  const ceu = sorteio('ceu')
  for (let i = 0; i < 24 * 16 + 1250 - 1; i++) ceu.rnd()
  expect(ceu.rnd() * 2 ** 32).toBe(sementes.faisca)
  const b = sorteio('bosque'),
    a = sorteio('faisca')
  for (let i = 0; i < 1000; i++) a.rnd()
  expect(b.rnd()).toBe(sorteio('bosque').rnd())
  expect(sementes.bosque).toBe(4288698357)
})
test('casco, nado e efeitos leem a mesma fase da superfície', () => {
  for (const [x, z] of [
    [-92, -762],
    [23, 223],
    [-52, 186],
  ] as const) {
    const tipo = perfilDaAgua(x, z)
    for (let i = 0; i < 120; i++) {
      const t = i / 10
      const q = amostraDaAgua(tipo, x, z, t, -2)
      expect(q.altura).toBeCloseTo(nivel(x, z) + onda(x, z, t, tipo === 'lago'), 8)
      expect(superficieDeNado(x, z, t, false).flutuar + 0.82).toBeCloseTo(q.altura, 8)
      expect(superficieDeNado(x, z, t, true).flutuar + 0.82).toBeCloseTo(
        alturaDaAgua(tipo, x, z, 0),
        8,
      )
      expect(Math.hypot(q.normal.x, q.normal.y, q.normal.z)).toBeCloseTo(1, 8)
      expect(q.profundidade).toBeGreaterThan(0)
    }
  }
  expect(distribuicao().resumo().p99).toBeNull()
  expect(() => amostras(0)).toThrow()
})

import { interpretar } from '../src/aventura/interface/entrada'

test('a tecla mantida não atua de novo após desembarcar ou levantar', () => {
  const c = {
    modo: 'livre' as const,
    passeio: null,
    sinal: false,
    foco: false,
    torre: false,
    saltando: false,
    molhado: false,
  }
  expect(
    interpretar('e', false, { ...c, modo: 'passeio', passeio: { type: 'roda', tipoParque: true } }),
  ).toEqual({ tipo: 'botao', id: 'exitride' })
  expect(interpretar('e', true, c)).toBeUndefined()
  expect(interpretar('escape', false, { ...c, modo: 'móvel' })).toEqual({
    tipo: 'botao',
    id: 'levantar',
  })
  expect(interpretar('escape', true, c)).toBeUndefined()
  expect(interpretar(' ', false, { ...c, foco: true })).toBeUndefined()
  expect(interpretar(' ', false, c)).toEqual({ tipo: 'pular' })
  expect(interpretar('w', false, { ...c, modo: 'missão' })).toBeUndefined()
  expect(
    interpretar('w', false, { ...c, modo: 'passeio', passeio: { type: 'sail', guiado: false } }),
  ).toEqual({ tipo: 'andar', tecla: 'w' })
  expect(interpretar('a', true, { ...c, modo: 'construir' })).toEqual({
    tipo: 'camera',
    tecla: 'a',
  })
})
