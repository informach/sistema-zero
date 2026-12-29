import { expect, test } from 'bun:test'
import {
  compraPedida,
  desafio,
  eventoDaVez,
  leitura,
  resolveuOficina,
  simular,
} from '../src/activity-games/oficina'

test('o valor exato e o limite têm instruções distintas na quitanda', () => {
  expect(compraPedida(5).texto).toContain('exatamente 3 moedas')
  expect(resolveuOficina('explorador', 2, 'maçã', 1)).toBe(false)
  expect(resolveuOficina('explorador', 2, 'uva', 1)).toBe(true)
  expect(compraPedida(21).texto).toContain('até ')
})

test('o balanço distingue atingir a procura de cumprir a meta de impacto', () => {
  const dia = 12
  const evento = eventoDaVez(dia)
  const r = simular(true, dia, { quantidade: evento.base, preco: 5, divulgar: false }, 400)
  expect(r.meta).toBe(false)
  expect(leitura(true, r)).toContain('divulgar')
})

test('pedidos e propostas mostram as parcelas das contas nas três rodadas de cada situação', () => {
  for (let dia = 0; dia < 57; dia++) {
    const pedido = desafio('arquiteto', dia)
    const proposta = desafio('realizador', dia)
    expect(proposta.pedido).not.toContain('até 0%')
    const numero = (n: string) => Number(n.replace('R$ ', ''))
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++) {
        const producao = Object.fromEntries(pedido.testar(a, b).dados)
        expect(producao['Prazo total']).not.toBe('1 dias')
        expect(numero(producao.Material!) + numero(producao.Equipe!)).toBe(
          numero(producao['Custo total']!),
        )
        const venda = Object.fromEntries(proposta.testar(a, b).dados)
        expect(numero(venda.Entrada!) + numero(venda['A receber na entrega']!)).toBe(
          numero(proposta.opcoes[0]![a]!),
        )
      }
  }
})
