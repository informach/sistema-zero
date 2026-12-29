import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { isInteractiveBlock } from '@sistemazero/core/learning'
import {
  exportar,
  resumo,
} from '../src/components/activity-library/games/explorador/oficina-projeto'
import {
  calcular,
  cenarios,
  PARADA_PEDIDOS,
  quadrosDoExemplo,
  simularFila,
  simularOficina,
} from '../src/components/activity-library/games/explorador/oficina-simulador'

function cena(n: number, j = 0) {
  const path =
    import.meta.dir +
    '/../../../docs/aulas-interativas/realizador/computacao/nativo/aula-' +
    n +
    '.manifesto.json'
  const b = JSON.parse(readFileSync(path, 'utf8')).blocks.find(
    (bloco: { key: string }) => bloco.key === 'faca-voce',
  ).content
  if (!isInteractiveBlock(b) || b.activity.type !== 'faisca-game') throw Error(path)
  const c = b.activity.momentos[j]!.interaction.config
  if (c.mechanic !== 'aula_rl_computacao') throw Error('cena')
  return c
}
test('A falha offline, os registros duplicados e a recuperação afetam os resultados', () => {
  expect(simularOficina(cena(1), [0, 0]).at(-1)?.texto).toContain('indisponível')
  expect(simularOficina(cena(1), [1, 0]).at(-1)?.texto).toContain('abriu')
  expect(simularOficina(cena(4), [0, 1, 0]).at(-1)?.itens).toEqual(['31', '33'])
  expect(simularOficina(cena(4), [1, 0, 0]).at(-1)?.itens).toHaveLength(4)
  expect(simularOficina(cena(5, 1), [1, 0]).at(-1)?.itens).toEqual([
    'Recuperado',
    'Recuperado',
    'Pendente',
  ])
})
test('Sequência inválida para no primeiro salto e reserva indevida gera saldo negativo', () => {
  expect(simularOficina(cena(2, 1), [1, 0, 3, 2])).toHaveLength(2)
  expect(simularOficina(cena(6), [2, 3, 0, 1])).toHaveLength(7)
  expect(simularOficina(cena(6), [2, 3, 1, 0])).toHaveLength(3)
  for (const p of [
    [0, 0],
    [1, 1],
    [0, 1],
  ])
    expect(simularOficina(cena(3, 1), p).at(-1)?.texto).toContain('-1')
  expect(simularOficina(cena(3, 1), [1, 0]).at(-1)?.itens).toEqual(['A • aceito', 'B • espera'])
})
test('Duas passagens, estimativa de pico e fila com prioridade usam todas as entradas', () => {
  expect(simularOficina(cena(5), [1, 1]).at(-1)?.barras).toEqual([64, 16])
  expect(simularOficina(cena(8), [0, 1, 0]).at(-1)?.barras).toEqual([4, 2, 7, 4])
  expect(simularOficina(cena(8), [1, 1, 0]).at(-1)?.barras).toEqual([2, 4])
  expect(simularOficina(cena(8, 1), [1, 1, 1]).map((q) => q.barras)).toEqual([
    [4, 2],
    [4, 0],
  ])
  expect(simularOficina(cena(8, 1), [0, 0, 0]).map((q) => q.barras)).toEqual([
    [4, 0],
    [4, 0],
  ])
})
test('O programa gerado executa instruções em ordem, uma etiqueta não emite senhas', () => {
  expect(simularOficina(cena(10), [1, 1]).map((q) => q.foco)).toEqual([-1, 0, 1, 2])
  expect(simularOficina(cena(10), [1, 1]).at(-1)?.itens).toEqual([
    'Senha 41',
    'Senha 42',
    'Senha 43',
  ])
  expect(simularOficina(cena(10), [0, 1])).toHaveLength(1)
  expect(simularOficina(cena(10, 1), [1, 0, 1]).at(-1)?.barras).toEqual([PARADA_PEDIDOS, 0])
  expect(simularOficina(cena(10, 1), [0, 0, 1])).toHaveLength(PARADA_PEDIDOS - 1)
  expect(simularOficina(cena(10, 1), [0, 0, 1]).at(-1)?.nota).toContain('um pedido na fila')
})
test('O carrinho percorre a rota e nenhuma escolha atravessa a caixa', () => {
  expect(simularOficina(cena(11), [0, 1, 1]).at(-1)?.caminho).toEqual([3, 0, 1, 2])
  expect(simularOficina(cena(11), [1, 1, 0]).at(-1)?.caminho).toEqual([3])
  for (const v of [0, 1, 2])
    expect(simularOficina(cena(11, 1), [1, v]).map((q) => q.robo)).toEqual([1, 2, 3, 3])
  expect(simularOficina(cena(11, 1), [1, 0]).at(-1)?.nota).toContain('colisão')
  expect(simularOficina(cena(11, 1), [0, 1])).toHaveLength(1)
  expect(simularOficina(cena(11, 1), [1, 2]).at(-1)?.nota).toContain('aviso')
})
test('A agenda conserva lugares e pessoas, inclusive nos extremos, e preserva as duas soluções', () => {
  const validos = []
  for (let m = 0; m <= 10; m++) {
    const pares = cenarios.map((d) => calcular(m, 10, d))
    for (const r of pares) {
      const inscritos = r.turnos.reduce((s, t) => s + t.inscritos, 0)
      expect(inscritos + r.espera).toBe(9)
      expect(inscritos + r.livres).toBe(10)
    }
    if (pares.every((r) => r.espera <= 1)) validos.push(m)
    for (const linha of resumo(m)) expect(exportar(5, 6, [5, 6])).toContain(linha)
  }
  expect(validos).toEqual([5, 6])
  expect(calcular(4, 8, [5, 3])).toMatchObject({ livres: 1, espera: 1 })
})
test('A fila respeita o limite por turno e transporta a espera para o intervalo seguinte', () => {
  for (let n = 0; n <= 8; n++) {
    const [primeira, segunda] = simularFila(n)
    expect(primeira!.chegadas + segunda!.chegadas).toBe(8)
    expect(segunda!.anterior).toBe(primeira!.espera)
    expect(segunda!.atendidos + primeira!.atendidos + segunda!.espera).toBe(8)
    expect(segunda!.espera).toBe(Math.max(0, 4 - n))
    expect(Math.max(segunda!.espera, primeira!.espera)).toBe(Math.abs(4 - n))
  }
  expect(simularOficina(cena(8, 1), [1, 1, 1]).at(-1)?.intervalos).toEqual(simularFila(6))
})
test('A comparação preserva os dois cenários apenas quando solicitada e mostra as esperas reais', () => {
  for (let a = 0; a < 4; a++) {
    const completa = simularOficina(cena(15, 1), [a, 0, 1]).at(-1)!
    expect(completa.comparacao).toHaveLength(2)
    expect(completa.comparacao![0]).toContain(Math.max(0, 2 - a) + ' em espera')
    expect(completa.comparacao![1]).toContain(Math.max(0, a - 1) + ' em espera')
    expect(simularOficina(cena(15, 1), [a, 0, 0]).at(-1)?.comparacao).toBeUndefined()
    expect(simularOficina(cena(15, 1), [a, 1, 1]).at(-1)?.comparacao?.[0]).toContain('oculta')
  }
})
test('A rotina importada soma registro e revisão, e o tempo total está entre as opções', () => {
  const c = cena(12)
  const tempos = c.grupos[2]!.opcoes
  for (const [plano, barras] of [
    [
      [1, 0, 1],
      [10, 12, 22],
    ],
    [
      [0, 0, 2],
      [40, 12, 52],
    ],
    [
      [1, 1, 0],
      [10, 0, 10],
    ],
  ] as const) {
    const fim = simularOficina(c, plano).at(-1)!
    expect(fim.barras).toEqual([...barras])
    expect(tempos).toContain(barras[2] + ' min')
  }
})
test('O exemplo monta o plano da cena, uma escolha por quadro, e para antes do resultado', () => {
  for (let n = 1; n <= 15; n++)
    for (const j of [0, 1]) {
      const c = cena(n, j)
      const exemplo = c.exemplo ?? []
      expect(exemplo).toHaveLength(c.grupos.length)
      const quadros = quadrosDoExemplo(c)
      expect(quadros).toHaveLength(c.grupos.length + 1)
      expect(quadros.at(-1)?.texto).toBe('Exemplo montado')
      const resultado = simularOficina(c, exemplo).at(-1)?.texto
      expect(quadros.map((q) => q.texto)).not.toContain(resultado)
    }
})

test('o painel de vagas só revela o saldo de cada turno depois do respectivo cálculo', () => {
  expect(simularOficina(cena(3), [1, 1]).map((q) => q.saldos)).toEqual([[1], [1, 0]])
  expect(simularOficina(cena(3), [0, 1]).map((q) => q.saldos)).toEqual([[11], [11, 8]])
})
