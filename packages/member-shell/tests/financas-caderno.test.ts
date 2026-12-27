import { expect, test } from 'bun:test'
import { janelaDoJogo } from '@sistemazero/ui/kids/moldura'
import { cadernoDePalavras } from '../src/components/activity-library/games/moldura-das-financas/diario'

test('o verbete de saldo explica o fluxo sem perder a leitura e a saída', () => {
  const { html } = janelaDoJogo(
    cadernoDePalavras(['Saldo do dia', 'Entradas menos saídas.', 'R$ 8 − R$ 3 = R$ 5.'])(false),
  )
  expect(html).toContain('Entrou')
  expect(html).toContain('Saiu')
  expect(html).toContain('Exemplo')
  expect(html).toContain('data-do="readWord"')
  expect(html).toContain('Voltar ao jogo')
})

test('outros termos têm texto próprio e dispensam o diagrama de saldo', () => {
  const { html } = janelaDoJogo(cadernoDePalavras(['Preço', 'O valor de <um> produto.'])(false))
  expect(html).not.toContain('fluxo-do-saldo')
  expect(html).not.toContain('Exemplo')
  expect(html).toContain('&lt;um&gt;')
})
