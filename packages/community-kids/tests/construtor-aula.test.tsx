import { afterEach, beforeEach, expect, test } from 'bun:test'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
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
import { ComRota } from './support/rota'

const originalFetch = globalThis.fetch
beforeEach(() => window.localStorage.clear())
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

const AULA = '33333333-3333-4333-8333-333333333333'
const PARTE = '44444444-4444-4444-8444-444444444444'
type Chamada = { url: string; method: string; viewer: string | null; body: unknown }
/** O servidor da aula: devolve o registro como ficou (ou falha, para a reserva do aparelho). */
function servidor(falha = false) {
  const chamadas: Chamada[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) : null
    chamadas.push({
      url: String(input),
      method: init?.method ?? 'GET',
      viewer: new Headers(init?.headers).get('x-sz-viewer'),
      body,
    })
    if (falha)
      return new Response(JSON.stringify({ error: { code: 'UPSTREAM_ERROR' } }), { status: 502 })
    return Response.json({
      note: {
        kind: body.kind,
        sectionId: body.sectionId,
        text: body.text,
        spoken: body.spoken,
        updatedAt: '2026-12-11T12:00:00.000Z',
      },
    })
  }) as unknown as typeof fetch
  return chamadas
}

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

test('a previsão vai para a conta; "Guardada" só depois da resposta', async () => {
  const chamadas = servidor()
  const chave = chaveDaPrevisao('v', AULA, PARTE)
  expect(chave).toBe(`sz:previsao:v:${AULA}:${PARTE}`)
  expect(chaveDaPrevisao(null, AULA, PARTE)).toBeNull()
  const guardadas: string[] = []
  const view = render(
    <ConstrutorPrevisao
      chave={chave}
      lessonId={AULA}
      sectionId={PARTE}
      viewerId="v"
      contexto="Aula"
      voz={false}
      aoGuardar={(nota) => guardadas.push(nota.text)}
    />,
  )
  fireEvent.change(view.getByLabelText('O que vai acontecer quando você rodar o jogo?'), {
    target: { value: 'A porta continua fechada.' },
  })
  fireEvent.click(view.getByRole('button', { name: 'Guardar previsão' }))
  await waitFor(() => expect(guardadas).toEqual(['A porta continua fechada.']))
  expect(chamadas).toEqual([
    {
      url: `/api/members/lessons/${AULA}/learner-notes`,
      method: 'PUT',
      viewer: 'v',
      body: {
        kind: 'previsao',
        sectionId: PARTE,
        text: 'A porta continua fechada.',
        spoken: false,
      },
    },
  ])
  expect(view.getByRole('status').textContent).toContain('Previsão guardada')
  // Na conta, o aparelho não guarda nada.
  expect(window.localStorage.getItem(`sz:previsao:v:${AULA}:${PARTE}`)).toBeNull()
})

test('a gravação falhou: fica no aparelho, a tela diz, e a previsão volta ao abrir de novo', async () => {
  servidor(true)
  const chave = chaveDaPrevisao('v', AULA, PARTE)
  const props = { chave, lessonId: AULA, sectionId: PARTE, viewerId: 'v', contexto: 'Aula' }
  const view = render(<ConstrutorPrevisao {...props} voz={false} />)
  fireEvent.change(view.getByLabelText('O que vai acontecer quando você rodar o jogo?'), {
    target: { value: 'A porta abre.' },
  })
  fireEvent.click(view.getByRole('button', { name: 'Guardar previsão' }))
  await waitFor(() =>
    expect(view.getByRole('status').textContent).toContain('Ficou neste aparelho'),
  )
  expect(view.queryByText(/Previsão guardada/) === null).toBe(true)
  expect(window.localStorage.getItem(`sz:previsao:v:${AULA}:${PARTE}`)).toBe('A porta abre.')
  cleanup()
  const reaberta = render(<ConstrutorPrevisao {...props} voz={false} inicial="Da conta" />)
  const caixa = reaberta.getByLabelText('O que vai acontecer quando você rodar o jogo?')
  // O que ficou no aparelho é mais novo que o da conta.
  expect((caixa as HTMLTextAreaElement).value).toBe('A porta abre.')
})

test('a previsão já guardada na conta aparece ao abrir a parte', () => {
  servidor()
  const view = render(
    <ConstrutorPrevisao
      chave={chaveDaPrevisao('v', AULA, PARTE)}
      lessonId={AULA}
      sectionId={PARTE}
      viewerId="v"
      contexto="Aula"
      voz={false}
      inicial="A porta continua fechada."
    />,
  )
  const caixa = view.getByLabelText('O que vai acontecer quando você rodar o jogo?')
  expect((caixa as HTMLTextAreaElement).value).toBe('A porta continua fechada.')
  expect(view.getByRole('status').textContent).toContain('Previsão guardada')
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

test('"Aconteceu" mostra o que o jogo mostrou quando a verificação leu; senão, Sim ou Ainda não', () => {
  const resposta = verificacao(false)
  const comValor = {
    ...resposta,
    objectives: resposta.objectives.map((objetivo, i) =>
      i === 1 ? { ...objetivo, observado: 'fechada' } : objetivo,
    ),
  }
  const view = render(<ConstrutorListaDeCasos resposta={comValor} previsao="" />)
  const celulas = view
    .getAllByRole('row')
    .map((linha) => linha.querySelectorAll('td')[1]?.textContent)
  // O cabeçalho não tem <td>; o primeiro caso (sem leitura) diz "Sim"; o segundo, o valor.
  expect(celulas).toEqual([undefined, 'Sim', 'fechada'])
})

test('a faixa: "Quase! 1 de 2 casos batem." com a dica, e "Isso!" quando tudo bate', () => {
  const quase = render(
    <ConstrutorRespostaFaixa
      resposta={verificacao(false)}
      onFechar={() => {}}
      continuationAction={null}
    />,
  )
  expect(quase.getByText('Quase! 1 de 2 casos batem.')).toBeTruthy()
  expect(quase.getByRole('button', { name: 'Testar de novo' })).toBeTruthy()
  cleanup()
  const isso = render(
    <ConstrutorRespostaFaixa
      resposta={verificacao(true)}
      onFechar={() => {}}
      continuationAction={<button type="button">Continuar</button>}
    />,
  )
  expect(isso.getByText('Isso! 2 de 2 casos batem.')).toBeTruthy()
  expect(isso.getByRole('button', { name: 'Continuar' })).toBeTruthy()
})
test('continuar no Construtor preserva a ação real, suas travas e o resultado enquanto o envio falha', () => {
  let advanced = 0,
    closed = 0
  const feedback = (disabled: boolean) => (
    <ConstrutorRespostaFaixa
      resposta={verificacao(true)}
      onFechar={() => {
        closed++
      }}
      continuationAction={
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            advanced++
          }}
        >
          Concluir pela ação real
        </button>
      }
    />
  )
  const view = render(feedback(true))
  fireEvent.click(view.getByRole('button', { name: 'Concluir pela ação real' }))
  expect(advanced).toBe(0)
  expect(closed).toBe(0)
  view.rerender(feedback(false))
  fireEvent.click(view.getByRole('button', { name: 'Concluir pela ação real' }))
  expect(advanced).toBe(1)
  expect(closed).toBe(0)
  expect(view.getByRole('status').textContent).toContain('Isso!')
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

test('o fim da aula do Construtor: casos testados, sequência e o que aprendeu', async () => {
  const chamadas = servidor()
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
        <ConstrutorAprendi
          chave={`sz:aprendi:v:${AULA}`}
          lessonId={AULA}
          viewerId="v"
          contexto="Aula"
          voz={false}
        />
      }
      onFechar={() => {}}
    />,
    { wrapper: ComRota },
  )
  expect(view.getByText('4 de 4')).toBeTruthy()
  expect(view.getByText('10 dias')).toBeTruthy()
  fireEvent.change(view.getByLabelText('O que você aprendeu a fazer?'), {
    target: { value: 'Usar "e" quando as duas coisas precisam valer.' },
  })
  fireEvent.click(view.getByRole('button', { name: 'Guardar' }))
  await waitFor(() => expect(view.getByRole('status').textContent).toBe('Guardado.'))
  expect(chamadas.map((chamada) => chamada.body)).toEqual([
    {
      kind: 'aprendi',
      sectionId: null,
      text: 'Usar "e" quando as duas coisas precisam valer.',
      spoken: false,
    },
  ])
  expect(window.localStorage.getItem(`sz:aprendi:v:${AULA}`)).toBeNull()
})
