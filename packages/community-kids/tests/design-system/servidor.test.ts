import { expect, test } from 'bun:test'
import { doServidorParaONavegador } from './servidor'

test('nenhuma página do servidor passa ícone, componente ou função para uma peça do navegador', () => {
  // Reprovou? A parte com o ícone ou o clique vira um componente com `'use client'`, e a página passa
  // só textos e números para ele. O React recusa o resto, e só quando a página abre.
  const { achados, modulos } = doServidorParaONavegador()
  expect(modulos).toBeGreaterThan(500)
  expect(achados).toEqual([])
}, 30_000)

test('a conferência reprova os três erros e deixa passar o ícone dado a uma peça comum', () => {
  const { achados } = doServidorParaONavegador('tests/design-system/servidor-errado.fixture.tsx')
  expect(achados.map((a) => a.replace(/^.*:\d+ /, ''))).toEqual([
    '<Janela acoes>: função',
    '<Janela onFechar>: função fechar',
    '<Filtro onAbrir>: função fechar',
    '<Filtro opcoes>: ícone Star',
  ])
}, 30_000)
