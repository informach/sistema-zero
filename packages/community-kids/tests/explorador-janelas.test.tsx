import { afterEach, beforeAll, expect, mock, test } from 'bun:test'
import type { LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import type { LessonHelpFormView } from '@sistemazero/member-shell/components/lesson-player-context'
import { comentarioDaAvaliacao } from '@sistemazero/member-shell/components/lesson-ui/avaliar-curso-explorador'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { frasesDoQueFalta } from '../src/components/kids/band-tracks/track-chest'
import { janelaDaEtapaNoExplorador } from '../src/components/kids/band-tracks/trail-step'
import { AjudaDaAula, textoDoPedido } from '../src/components/kids/explorador/ajuda-da-aula'
import { faltaNaUnidade } from '../src/components/kids/faisca/faisca-trilha'

// As janelas do Explorador (proposta de 24/12/2026): o que cada uma diz e o que ela envia. O
// desenho é conferido no navegador (tests/explorador-inicio-browser.mjs).

beforeAll(() => {
  // O happy-dom não abre `<dialog>` como janela.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true
  }
})
afterEach(cleanup)

const etapa = (n: number, extra: Partial<LearnerTrackItemView> = {}): LearnerTrackItemView => ({
  id: `00000000-0000-4000-8000-00000000000${n}`,
  slug: `curso-${n}`,
  title: `Curso ${n}`,
  subtitle: 'Uma frase',
  coverImageUrl: null,
  kind: 'course',
  ageBand: 'explorador',
  done: false,
  lessons: { done: 0, total: 3 },
  activity: null,
  ...extra,
})

test('o baú fechado conta o que falta na unidade e leva ao próximo', () => {
  const track = {
    id: 't',
    items: [etapa(1, { done: true }), etapa(2), etapa(3), etapa(4)],
  }
  const falta = faltaNaUnidade(track, { start: 0, count: 3 })
  expect(falta).toMatchObject({ quantos: 2, soCursos: true, proximo: { titulo: 'Curso 2' } })
  if (!falta) throw new Error('faltava alguma coisa na unidade')
  expect(frasesDoQueFalta(falta)).toEqual(['Faltam 2 cursos.', 'O próximo é “Curso 2”.'])
  expect(faltaNaUnidade(track, { start: 0, count: 1 })).toBeNull()
  expect(frasesDoQueFalta({ quantos: 1, soCursos: false, proximo: null })).toEqual([
    'Falta 1 etapa.',
  ])
})

test('a janela da etapa: curso, mapa de atividades e desafio', () => {
  expect(janelaDaEtapaNoExplorador(etapa(1), null)).toEqual({
    tipo: 'Curso',
    frase: 'Uma frase',
    acao: 'Entrar no curso',
  })
  expect(janelaDaEtapaNoExplorador(etapa(1, { kind: 'library' }), null).acao).toBe('Abrir o mapa')
  expect(janelaDaEtapaNoExplorador(etapa(1, { done: true }), null).acao).toBe('Fazer de novo')
  expect(janelaDaEtapaNoExplorador(etapa(1), 'Construtor')).toEqual({
    tipo: 'Desafio',
    frase: 'É da faixa Construtor. Vale XP em dobro.',
    acao: 'Tentar o desafio',
  })
})

test('o pedido junta a resposta tocada e o que a criança contou', () => {
  expect(textoDoPedido('Não entendi', '  ')).toBe('Não entendi.')
  expect(textoDoPedido('Não entendi', ' O placar não sobe ')).toBe('Não entendi. O placar não sobe')
  expect(textoDoPedido(null, ' Oi ')).toBe('Oi')
})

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

test('a ajuda da aula só envia depois de uma resposta, e manda a frase escolhida', () => {
  const send = mock((_texto?: string) => {})
  const view = render(<AjudaDaAula form={formulario({ send })} curso="Guarda-estrelas" />)
  expect(view.getByText('Você está na parte 2 de 3 do curso Guarda-estrelas.')).toBeTruthy()
  const pedir = view.getByRole('button', { name: 'Pedir ajuda' }) as HTMLButtonElement
  expect(pedir.disabled).toBe(true)
  fireEvent.click(view.getByRole('button', { name: 'Meu jogo não faz o que eu quero' }))
  expect(pedir.disabled).toBe(false)
  fireEvent.click(pedir)
  expect(send.mock.calls).toEqual([['Meu jogo não faz o que eu quero.']])
})

test('o pedido enviado e o que ficou esperando dizem coisas diferentes', () => {
  const view = render(
    <AjudaDaAula
      form={formulario({ result: { pending: false, href: '/recados/1' } })}
      curso="Guarda-estrelas"
    />,
  )
  expect(view.getByRole('heading', { name: 'Seu pedido foi!' })).toBeTruthy()
  cleanup()
  const guardado = render(
    <AjudaDaAula
      form={formulario({ result: { pending: true, href: '/recados' } })}
      curso="Guarda-estrelas"
    />,
  )
  expect(guardado.getByRole('heading', { name: 'Seu pedido está guardado.' })).toBeTruthy()
  expect(guardado.getByText(/Ele ainda não foi para ninguém\./)).toBeTruthy()
})

test('o comentário da avaliação junta as respostas tocadas e o texto livre', () => {
  expect(comentarioDaAvaliacao([], '')).toBe('')
  expect(comentarioDaAvaliacao(['Foi divertido', 'Gostei do meu jogo'], ' Quero mais ')).toBe(
    'Foi divertido. Gostei do meu jogo. Quero mais',
  )
})
