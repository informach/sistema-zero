import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'

const navigation = await import('next/navigation')
const push = mock((_href: string) => {})
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push }) }))
const {
  ExploradorAulaConcluida,
  ExploradorAulaTopo,
  ExploradorConte,
  ExploradorPlano,
  FRASES_DO_EXPLORADOR,
  planoDaParte,
} = await import('../src/components/kids/explorador/explorador-aula')

const originalFetch = globalThis.fetch
beforeEach(() => window.localStorage.clear())
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

const objetivos = [
  { id: 'o1', label: 'Troque os 3 blocos por um Repetir' },
  { id: 'o2', label: 'O gato anda 3 casas' },
  { id: 'o3', label: 'Pegue a estrela' },
  { id: 'extra', label: 'Mude a cor', optional: true },
]

test('o plano: o guardado e o verificado agora ficam feitos, o próximo é o de agora', () => {
  expect(
    planoDaParte({ objetivos, guardados: [{ id: 'o1', passed: true }], resposta: null }).map(
      (p) => p.estado,
    ),
  ).toEqual(['feito', 'agora', 'depois'])
  const resposta = {
    passed: false,
    objectives: [
      { label: 'Troque os 3 blocos por um Repetir', hint: null, optional: false, passed: true },
      { label: 'O gato anda 3 casas', hint: null, optional: false, passed: true },
      { label: 'Pegue a estrela', hint: 'Olhe o se', optional: false, passed: false },
    ],
  }
  expect(planoDaParte({ objetivos, guardados: undefined, resposta }).map((p) => p.estado)).toEqual([
    'feito',
    'feito',
    'agora',
  ])
})

test('o plano aparece com o passo de agora marcado', () => {
  const view = render(
    <ExploradorPlano
      passos={planoDaParte({ objetivos, guardados: [{ id: 'o1', passed: true }], resposta: null })}
    />,
  )
  const plano = view.getByRole('region', { name: 'Seu plano' })
  expect(plano.querySelectorAll('li')).toHaveLength(3)
  expect(plano.querySelector('[aria-current="step"]')?.textContent).toContain('O gato anda 3 casas')
})

test('topo: sair volta ao curso, moedas e Me ajuda à vista', () => {
  const view = render(
    <ExploradorAulaTopo cursoHref="/cursos/c" cursoNome="Curso" percentual={50} moedas={120} />,
  )
  expect(view.getByRole('link', { name: 'Sair da aula e voltar ao curso Curso' })).toBeTruthy()
  expect(view.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('50')
  expect(view.getByText('moedas Zappy', { exact: false })).toBeTruthy()
  // Sem o pedido de ajuda na aula, o botão leva à página Me ajuda.
  fireEvent.click(view.getByRole('button', { name: 'Me ajuda' }))
  expect(push.mock.calls).toEqual([['/como-fazer']])
})

test('topo com partes: um pedaço por parte, a de agora marcada; o Me ajuda abre a ajuda da aula', () => {
  push.mockClear()
  const abrir = mock(() => true)
  const view = render(
    <ExploradorAulaTopo
      cursoHref="/cursos/c"
      cursoNome="Curso"
      percentual={33}
      moedas={null}
      partes={['feito', 'agora', 'depois']}
      aoPedirAjuda={abrir}
    />,
  )
  const partes = view.getByRole('list', { name: 'Parte 2 de 3' })
  expect(partes.querySelectorAll('li')).toHaveLength(3)
  expect(partes.querySelector('[aria-current="step"]')?.textContent).toBe('Parte 2, agora')
  expect(view.queryByRole('progressbar') === null).toBe(true)
  fireEvent.click(view.getByRole('button', { name: 'Me ajuda' }))
  expect(abrir).toHaveBeenCalledTimes(1)
  expect(push).not.toHaveBeenCalled()
})

test('fim: XP, moedas, previsões e o Continuar para a próxima aula', () => {
  const view = render(
    <ExploradorAulaConcluida
      ganhos={{
        xpAwarded: 40,
        totalXp: 380,
        streak: { current: 5, best: 5, extended: true },
        badgesUnlocked: [],
        unitCompleted: false,
        coinsAwarded: 20,
      }}
      previsoes={{ certas: 2, total: 3 }}
      proximaHref="/cursos/c/aulas/2"
      cursoHref="/cursos/c"
      onFechar={() => {}}
    />,
  )
  expect(view.getByRole('heading', { name: 'Aula concluída!' })).toBeTruthy()
  expect(view.getByText('+40')).toBeTruthy()
  expect(view.getByText('+20')).toBeTruthy()
  expect(view.getByText('2 de 3')).toBeTruthy()
  expect(view.getByRole('link', { name: 'Continuar' }).getAttribute('href')).toBe(
    '/cursos/c/aulas/2',
  )
})

const AULA = '33333333-3333-4333-8333-333333333333'
const ganhos = {
  xpAwarded: 40,
  totalXp: 380,
  streak: { current: 5, best: 5, extended: true },
  badgesUnlocked: [],
  unitCompleted: false,
  coinsAwarded: 20,
}

test('fim: o "Conte o que você mudou" vai para a conta como a reflexão da aula', async () => {
  const corpos: unknown[] = []
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body))
    corpos.push(body)
    return Response.json({
      note: { ...body, updatedAt: '2026-12-11T12:00:00.000Z' },
    })
  }) as unknown as typeof fetch
  const view = render(
    <ExploradorAulaConcluida
      ganhos={ganhos}
      previsoes={null}
      proximaHref={null}
      cursoHref="/cursos/c"
      conte={<ExploradorConte lessonId={AULA} viewerId="v" contexto="Aula" voz={false} />}
      onFechar={() => {}}
    />,
  )
  const botao = view.getByRole('button', { name: 'Guardar' }) as HTMLButtonElement
  expect(botao.disabled).toBe(true)
  fireEvent.change(view.getByLabelText('Conte o que você mudou'), {
    target: { value: 'Troquei o 3 por 5 e o gato andou mais.' },
  })
  fireEvent.click(botao)
  await waitFor(() => expect(view.getByRole('status').textContent).toBe('Guardado.'))
  expect(corpos).toEqual([
    {
      kind: 'reflexao',
      sectionId: null,
      text: 'Troquei o 3 por 5 e o gato andou mais.',
      spoken: false,
    },
  ])
})

test('o "Conte o que você mudou": sem a conta, fica no aparelho e a tela diz', async () => {
  globalThis.fetch = (async () => new Response('{}', { status: 503 })) as unknown as typeof fetch
  const view = render(<ExploradorConte lessonId={AULA} viewerId="v" contexto="Aula" voz={false} />)
  fireEvent.change(view.getByLabelText('Conte o que você mudou'), {
    target: { value: 'Mudei a cor.' },
  })
  fireEvent.click(view.getByRole('button', { name: 'Guardar' }))
  await waitFor(() =>
    expect(view.getByRole('status').textContent).toContain('Ficou neste aparelho'),
  )
  expect(window.localStorage.getItem(`sz:reflexao:v:${AULA}`)).toBe('Mudei a cor.')
})

test('o "Conte o que você mudou" mostra o que já está na conta; sem perfil, não aparece', () => {
  const view = render(
    <ExploradorConte
      lessonId={AULA}
      viewerId="v"
      contexto="Aula"
      voz={false}
      inicial="Já contei."
    />,
  )
  expect((view.getByLabelText('Conte o que você mudou') as HTMLTextAreaElement).value).toBe(
    'Já contei.',
  )
  cleanup()
  const semPerfil = render(
    <ExploradorConte lessonId={AULA} viewerId={null} contexto="Aula" voz={false} />,
  )
  expect(semPerfil.queryByLabelText('Conte o que você mudou') === null).toBe(true)
})

test('"Escolher uma frase": a frase vai para a caixa, dá para completar e guarda como o texto', async () => {
  const corpos: unknown[] = []
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body))
    corpos.push(body)
    return Response.json({ note: { ...body, updatedAt: '2026-12-11T12:00:00.000Z' } })
  }) as unknown as typeof fetch
  const view = render(<ExploradorConte lessonId={AULA} viewerId="v" contexto="Aula" voz={false} />)
  const grupo = view.getByRole('group', { name: 'Escolha uma frase' })
  const frases = Array.from(grupo.querySelectorAll('button[aria-pressed]'))
  expect(frases.map((botao) => botao.textContent)).toEqual([...FRASES_DO_EXPLORADOR])
  // Curtas para 7–8 anos: cabem num botão só.
  for (const frase of FRASES_DO_EXPLORADOR) expect(frase.length <= 24).toBe(true)

  const caixa = view.getByLabelText('Conte o que você mudou') as HTMLTextAreaElement
  fireEvent.click(view.getByRole('button', { name: 'Errei e descobri' }))
  expect(caixa.value).toBe('Errei e descobri')
  expect(view.getByRole('button', { name: 'Errei e descobri' }).getAttribute('aria-pressed')).toBe(
    'true',
  )
  expect(view.getByRole('button', { name: 'Mudei o número' }).getAttribute('aria-pressed')).toBe(
    'false',
  )

  // Completar a frase: ela deixa de estar marcada, e o texto completo é o que vai para a conta.
  fireEvent.change(caixa, { target: { value: 'Errei e descobri que o gato vira.' } })
  expect(view.getByRole('button', { name: 'Errei e descobri' }).getAttribute('aria-pressed')).toBe(
    'false',
  )
  fireEvent.click(view.getByRole('button', { name: 'Guardar' }))
  await waitFor(() => expect(view.getByRole('status').textContent).toBe('Guardado.'))
  expect(corpos).toEqual([
    {
      kind: 'reflexao',
      sectionId: null,
      text: 'Errei e descobri que o gato vira.',
      spoken: false,
    },
  ])
})

test('a frase escolhida sem completar também vai para a conta, igual ao texto escrito', async () => {
  const corpos: unknown[] = []
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body))
    corpos.push(body)
    return Response.json({ note: { ...body, updatedAt: '2026-12-11T12:00:00.000Z' } })
  }) as unknown as typeof fetch
  const view = render(<ExploradorConte lessonId={AULA} viewerId="v" contexto="Aula" voz={false} />)
  fireEvent.click(view.getByRole('button', { name: 'Mudei o número' }))
  fireEvent.click(view.getByRole('button', { name: 'Guardar' }))
  await waitFor(() => expect(view.getByRole('status').textContent).toBe('Guardado.'))
  expect(corpos).toEqual([
    { kind: 'reflexao', sectionId: null, text: 'Mudei o número', spoken: false },
  ])
})
