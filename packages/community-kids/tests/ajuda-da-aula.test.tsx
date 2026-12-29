import { afterEach, expect, mock, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LessonHelpFormView } from '@sistemazero/member-shell/components/lesson-player-context'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { AjudaDaAula, textoDoPedido } from '../src/components/kids/moldura/ajuda-da-aula'
import { FaixaDaAula } from '../src/components/kids/moldura/faixa'

/** O pedido de ajuda dentro da aula nas sete faixas (canvas, página "Aula", 24/12/2026). */

afterEach(cleanup)

const formulario = (extra: Partial<LessonHelpFormView> = {}): LessonHelpFormView => ({
  text: '',
  setText: () => {},
  markSpoken: () => {},
  send: () => {},
  close: () => {},
  sending: false,
  failed: false,
  result: null,
  part: 2,
  parts: 3,
  voice: false,
  viewerId: 'v',
  context: 'O placar',
  ...extra,
})
const abrir = (faixa: AgeBand, extra: Partial<LessonHelpFormView> = {}, temBlocos = true) =>
  render(
    <FaixaDaAula band={faixa}>
      <AjudaDaAula form={formulario(extra)} temBlocos={temBlocos} />
    </FaixaDaAula>,
  )
const botao = (nome: string) => screen.getByRole<HTMLButtonElement>('button', { name: nome })

test('o pedido junta a resposta tocada e o que a pessoa contou', () => {
  expect(textoDoPedido('Não entendi', '  ')).toBe('Não entendi.')
  expect(textoDoPedido('Não entendi', ' O placar não sobe ')).toBe('Não entendi. O placar não sobe')
  expect(textoDoPedido(null, ' Oi ')).toBe('Oi')
})

test('o Explorador só envia depois de uma resposta, e vai a frase escolhida', () => {
  const send = mock((_texto: string) => {})
  abrir('explorador', { send })
  expect(screen.getByRole('dialog', { name: 'O que aconteceu?' })).toBeTruthy()
  const parte = screen.getByText('Você está na parte 2 de 3 da aula.')
  expect(parte.parentElement).toBe(
    screen.getByRole('heading', { name: 'O que aconteceu?' }).parentElement,
  )
  expect(botao('Pedir ajuda').disabled).toBe(true)
  fireEvent.click(botao('Meu jogo não faz o que eu quero'))
  fireEvent.click(botao('Pedir ajuda'))
  expect(send.mock.calls).toEqual([['Meu jogo não faz o que eu quero.']])
  expect(botao('Chamar um adulto')).toBeTruthy()
})

test('a Faísca responde com três figuras, sem precisar escrever', () => {
  const send = mock((_texto: string) => {})
  const { unmount } = abrir('faisca', { send })
  const janela = within(screen.getByRole('dialog', { name: 'Onde você precisa de ajuda?' }))
  expect(janela.queryByRole('textbox') === null).toBe(true)
  expect(janela.getByText('Toque em uma figura.')).toBeTruthy()
  fireEvent.click(botao('Nos blocos'))
  expect(janela.getByText('Agora toque em Pedir ajuda.')).toBeTruthy()
  fireEvent.click(botao('Pedir ajuda'))
  expect(send.mock.calls).toEqual([['Nos blocos.']])
  unmount()
  // Numa aula sem o Estúdio não há blocos.
  abrir('faisca', {}, false)
  expect(botao('Na atividade')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Nos blocos' }) === null).toBe(true)
})

test.each(['construtor', 'realizador'] as const)('%s: uma pergunta, com escrever', (faixa) => {
  const send = mock((_texto: string) => {})
  abrir(faixa, { send, text: 'O placar não muda' })
  expect(screen.getByRole('dialog', { name: 'Preciso de ajuda' })).toBeTruthy()
  expect(
    screen.getByRole('textbox', { name: 'Em que ponto desta parte você ficou com dúvida?' }),
  ).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Chamar um adulto' }) === null).toBe(true)
  fireEvent.click(botao('Enviar para a equipe'))
  expect(send.mock.calls).toEqual([['O placar não muda']])
})

test('o que não foi enviado continua ali, com "Tentar de novo"', () => {
  const send = mock((_texto: string) => {})
  const close = mock(() => {})
  const { unmount } = abrir('construtor', { send, close, text: 'O placar', failed: true })
  expect(screen.getByRole('dialog', { name: 'Não foi possível enviar' })).toBeTruthy()
  fireEvent.click(botao('Tentar de novo'))
  expect(send.mock.calls).toEqual([['O placar']])
  expect(botao('Agora não')).toBeTruthy()
  unmount()
  abrir('explorador', { text: 'O placar', failed: true })
  expect(screen.getByRole('dialog', { name: 'Não deu para enviar agora' })).toBeTruthy()
  expect(botao('Chamar um adulto')).toBeTruthy()
})

test('o pedido enviado e o que ficou esperando dizem coisas diferentes', () => {
  const enviado = abrir('construtor', { result: { pending: false, href: '/recados/1' } })
  expect(screen.getByRole('dialog', { name: 'Seu pedido foi!' })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Ver a conversa' }).getAttribute('href')).toBe(
    '/recados/1',
  )
  enviado.unmount()
  const guardado = abrir('explorador', { result: { pending: true, href: null } })
  expect(screen.getByRole('dialog', { name: 'Seu pedido está guardado' })).toBeTruthy()
  expect(screen.getByText(/Um adulto da sua família consegue ver\./)).toBeTruthy()
  guardado.unmount()
  // O Realizador já é adulto.
  abrir('realizador', { result: { pending: true, href: null } })
  expect(screen.queryByText(/Um adulto da sua família/) === null).toBe(true)
  expect(screen.getByText(/Ele aparece nos seus Recados\./)).toBeTruthy()
})
