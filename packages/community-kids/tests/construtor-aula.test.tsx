import { afterEach, beforeEach, expect, test } from 'bun:test'
import { cleanup, fireEvent, render } from '@testing-library/react'
import {
  ConstrutorAprendi,
  ConstrutorListaDeCasos,
  ConstrutorPlano,
  ConstrutorPrevisao,
  ConstrutorRespostaFaixa,
  casosQueBatem,
  chaveDaPrevisao,
} from '../src/components/kids/construtor/construtor-aula'
import {
  ExploradorAulaConcluida,
  ExploradorAulaTopo,
} from '../src/components/kids/explorador/explorador-aula'

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

const verificacao = (passou: boolean) => ({
  passed: passou,
  objectives: [
    { label: 'Sem a chave, a porta fica fechada', hint: null, optional: false, passed: true },
    {
      label: 'Com a chave e perto, a porta abre',
      hint: 'Olhe o bloco "perto da porta".',
      optional: false,
      passed: passou,
    },
    { label: 'Mude a cor da porta', hint: null, optional: true, passed: false },
  ],
})

test('o plano em três colunas: A fazer, Fazendo e Feito', () => {
  const view = render(
    <ConstrutorPlano
      passos={[
        { texto: 'Uma condição', estado: 'feito' },
        { texto: 'Abrir com chave E perto', estado: 'agora' },
        { texto: 'Testar os casos', estado: 'depois' },
      ]}
    />,
  )
  expect(view.getByRole('heading', { name: /A fazer · 1/ })).toBeTruthy()
  expect(view.getByRole('heading', { name: /Fazendo · 1/ })).toBeTruthy()
  expect(view.getByRole('heading', { name: /Feito · 1/ })).toBeTruthy()
  expect(view.getByText('Abrir com chave E perto').closest('[aria-current="step"]') !== null).toBe(
    true,
  )
})

test('a previsão fica guardada no aparelho, por perfil, aula e parte', () => {
  const chave = chaveDaPrevisao('v', 'aula-1', 'parte-2')
  expect(chave).toBe('sz:previsao:v:aula-1:parte-2')
  expect(chaveDaPrevisao(null, 'aula-1', 'parte-2')).toBeNull()
  const view = render(<ConstrutorPrevisao chave={chave} viewerId="v" contexto="Aula" voz={false} />)
  fireEvent.change(view.getByLabelText('O que vai acontecer quando você rodar o jogo?'), {
    target: { value: 'A porta continua fechada.' },
  })
  fireEvent.click(view.getByRole('button', { name: 'Guardar previsão' }))
  expect(window.localStorage.getItem('sz:previsao:v:aula-1:parte-2')).toBe(
    'A porta continua fechada.',
  )
  expect(view.getByRole('status').textContent).toContain('Guardada neste aparelho')
})

test('a lista de casos: os obrigatórios, se aconteceram, a previsão e o caso que não bateu', () => {
  expect(casosQueBatem(verificacao(false))).toEqual({ batem: 1, total: 2 })
  const view = render(
    <ConstrutorListaDeCasos resposta={verificacao(false)} previsao="A porta continua fechada." />,
  )
  expect(view.getAllByRole('row')).toHaveLength(3)
  expect(view.queryByText('Mude a cor da porta') === null).toBe(true)
  expect(view.getByText('A porta continua fechada.')).toBeTruthy()
  expect(view.getByText(/Olhe o bloco "perto da porta"/)).toBeTruthy()
})

test('a faixa: "Quase! 1 de 2 casos batem." com a dica, e "Isso!" quando tudo bate', () => {
  const quase = render(
    <ConstrutorRespostaFaixa resposta={verificacao(false)} onFechar={() => {}} />,
  )
  expect(quase.getByText('Quase! 1 de 2 casos batem.')).toBeTruthy()
  expect(quase.getByRole('button', { name: 'Testar de novo' })).toBeTruthy()
  cleanup()
  const isso = render(<ConstrutorRespostaFaixa resposta={verificacao(true)} onFechar={() => {}} />)
  expect(isso.getByText('Isso! 2 de 2 casos batem.')).toBeTruthy()
  expect(isso.getByRole('button', { name: 'Continuar' })).toBeTruthy()
})

test('o topo do Construtor tem o nome da aula; sem o pedido de ajuda na tela, leva ao Como fazer', () => {
  const view = render(
    <ExploradorAulaTopo
      cursoHref="/cursos/c"
      cursoNome="A chave e a porta"
      percentual={45}
      moedas={310}
      aulaNome="Duas condições"
    />,
  )
  expect(view.getByText('Duas condições')).toBeTruthy()
  expect(view.getByRole('link', { name: /Como fazer/ }).getAttribute('href')).toBe('/como-fazer')
})

test('o fim da aula do Construtor: casos testados, sequência e o que aprendeu', () => {
  const view = render(
    <ExploradorAulaConcluida
      ganhos={{
        xpAwarded: 15,
        totalXp: 300,
        streak: { current: 10, best: 10, extended: true },
        badgesUnlocked: [],
        unitCompleted: false,
        coinsAwarded: 5,
      }}
      previsoes={null}
      casos={{ batem: 4, total: 4 }}
      sequencia
      proximaHref="/cursos/c/aulas/3"
      cursoHref="/cursos/c"
      conte={
        <ConstrutorAprendi chave="sz:aprendi:v:aula" viewerId="v" contexto="Aula" voz={false} />
      }
      onFechar={() => {}}
    />,
  )
  expect(view.getByText('4 de 4')).toBeTruthy()
  expect(view.getByText('10 dias')).toBeTruthy()
  fireEvent.change(view.getByLabelText('O que você aprendeu a fazer?'), {
    target: { value: 'Usar "e" quando as duas coisas precisam valer.' },
  })
  fireEvent.click(view.getByRole('button', { name: 'Guardar' }))
  expect(window.localStorage.getItem('sz:aprendi:v:aula')).toBe(
    'Usar "e" quando as duas coisas precisam valer.',
  )
})
