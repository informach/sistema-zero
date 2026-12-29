import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { isInteractiveBlock } from '@sistemazero/core/learning'
import { roteiroResgate } from '../src/components/activity-library/games/explorador/estacao-resgate'
import {
  acionar,
  catracaInicial,
  partida,
  quadrosDoExemplo,
  simularEstacao,
} from '../src/components/activity-library/games/explorador/estacao-simulador'

function cena(n: number, j: number) {
  const arquivo =
    import.meta.dir +
    '/../../../docs/aulas-interativas/arquiteto/computacao/nativo/aula-' +
    n +
    '.manifesto.json'
  const bloco = JSON.parse(readFileSync(arquivo, 'utf8')).blocks.at(-1).content
  if (!isInteractiveBlock(bloco) || bloco.activity.type !== 'faisca-game') throw Error(arquivo)
  const c = bloco.activity.momentos[j]?.interaction.config
  if (c?.mechanic !== 'aula_aq_computacao') throw Error(arquivo)
  return c
}
test('A montagem e a execução refletem entradas, posições e intervalos da busca', () => {
  expect(simularEstacao(cena(1, 1), [1, 1]).at(-1)?.itens).toEqual([
    'A • 4',
    'B • 3',
    'C • 3',
    'D • 2',
  ])
  expect(partida(cena(2, 0), [2, -1, -1, -1, -1]).itens).toEqual(['24', '12', '✓', '39', '18'])
  expect(simularEstacao(cena(2, 0), [2, 1, 4, 0, 3]).at(-1)?.nota).toBe('Bandeja vazia')
  expect(simularEstacao(cena(2, 1), [1, 0, 1]).map((q) => q.itens[q.foco])).toEqual([
    '18',
    '6',
    '12',
  ])
})
test('O caso base produz o total e chamadas que não diminuem param com aviso', () => {
  const r = cena(3, 0),
    s = cena(3, 1)
  expect(simularEstacao(r, [1, 1]).at(-1)?.nota).toContain('7')
  expect(
    simularEstacao(s, [0, 1])
      .slice(-4)
      .map((x) => x.texto),
  ).toEqual([1, 3, 6, 10].map((v) => 'Subtotal • ' + v))
  expect(simularEstacao(r, [1, 0]).at(-1)?.texto).toContain('segurança')
  expect(simularEstacao(s, [1, 1]).at(-1)?.texto).toContain('segurança')
})
test('Um prazo bloqueia a próxima passagem somente depois da correção', () => {
  const c = cena(5, 1)
  for (const b of [0, 1]) {
    const p = [1, b]
    const aberta = acionar(c, p, catracaInicial, 'Ingresso válido')
    const limite = acionar(c, p, aberta, 'Fim do prazo')
    const final = acionar(c, p, limite, 'Passagem')
    expect(final.total).toBe(b)
    expect(simularEstacao(c, p).at(-1)?.nota).toBe('Total de passagens • ' + b)
    expect(acionar(c, p, final, 'Passagem').total).toBe(b)
  }
})
test('Duas ordens preservam o saldo e a leitura obsoleta perde uma retirada', () => {
  const c = cena(6, 1)
  for (const p of [
    [0, 2, 1, 3],
    [1, 3, 0, 2],
  ])
    expect(simularEstacao(c, p).at(-1)?.texto).toBe('Saldo • 2')
  expect(simularEstacao(c, [0, 1, 2, 3]).at(-1)?.texto).toBe('Saldo • 4')
  expect(simularEstacao(c, [2, 1, 0, 3]).at(-1)?.texto).toContain('sem leitura')
})
test('O simulador e a ficha exportada concordam nas nove configurações de energia', () => {
  const c = cena(15, 1)
  for (const energia of [3, 4, 5])
    for (const bonus of [0, 1, 2]) {
      const jogo = roteiroResgate(energia, bonus)
      const [direta, solar] = jogo.opcoes
      const oficina = solar!.proximo.opcoes[0]!.proximo
      const possivel = energia + bonus >= 5
      expect(direta!.proximo.opcoes.length > 0).toBe(energia === 5)
      expect(oficina.opcoes.length > 0).toBe(possivel)
      expect(
        simularEstacao(c, [energia - 3, bonus, 1]).at(-1)?.texto === 'Entrega confirmada',
      ).toBe(possivel)
      if (possivel) {
        expect(oficina.opcoes[0]!.proximo.opcoes[0]!.proximo.texto).toContain('Entrega concluída')
        expect(oficina.opcoes[1]!.proximo.texto).toContain('Portão fechado')
      }
    }
})
test('O trajeto pode voltar pela mesma aresta e não atravessa trechos inexistentes', () => {
  const c = cena(4, 1)
  for (const i of [0, 2]) {
    expect(simularEstacao(c, [i, 2]).at(-1)?.texto).toBe('Volta à Entrada')
    expect(simularEstacao(c, [i, 1]).at(-1)?.texto).toBe('Chegada ao Palco')
  }
  expect(simularEstacao(c, [1, 1])).toHaveLength(1)
  expect(simularEstacao(c, [2, 0]).at(-1)?.foco).toBe(1)
})
test('O painel distingue salto do caso base, repetição e término da recursão', () => {
  const c = cena(3, 0)
  expect(simularEstacao(c, [1, 2]).at(-1)?.nota).toContain('salto')
  expect(simularEstacao(c, [1, 0]).at(-1)?.nota).toContain('não diminuiu')
  expect(simularEstacao(c, [0, 2]).at(-1)?.texto).toBe('Parada no nível 1')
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
      const resultado = simularEstacao(c, exemplo).at(-1)?.texto
      expect(quadros.map((q) => q.texto)).not.toContain(resultado)
    }
})
