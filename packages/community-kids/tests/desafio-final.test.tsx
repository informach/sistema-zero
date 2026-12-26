import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { jogoNaTrilha } from '../src/components/kids/jogos/na-trilha'
import { SimuladoTrocado } from '../src/components/kids/simulado/trocado'

test('o desafio final da Faísca tem a placa dele nas três matérias', () => {
  for (const [titulo, mecanica] of [
    ['Desafio final de Computação', 'pergunta'],
    ['Desafio final de Matemática', 'pergunta'],
    ['Desafio das pequenas escolhas', 'planejamento'],
  ] as const) {
    const jogo = jogoNaTrilha(titulo, mecanica)
    expect(jogo.desafio, titulo).toBe(true)
    expect(jogo.pagina, titulo).toBeNull()
    expect(renderToStaticMarkup(<>{jogo.placa}</>), titulo).toContain('>Desafio final<')
  }
})

test('jogo comum com "Desafio" no nome continua com as rodadas e as estrelas', () => {
  expect(jogoNaTrilha('Desafio 3D', 'pergunta').desafio).toBe(false)
})

test('a prova que saiu do ar diz que foi trocada e leva de volta', () => {
  const tela = renderToStaticMarkup(
    <SimuladoTrocado volta={{ href: '/trilhas/t1', label: 'Voltar para a trilha' }} />,
  )
  expect(tela).toContain('Este simulado foi trocado por um novo')
  expect(tela).toContain('O resultado do anterior continua guardado.')
  expect(tela.match(/href="\/trilhas\/t1"/g)).toHaveLength(2)
  expect(tela).toContain('Voltar para a trilha</')
})
