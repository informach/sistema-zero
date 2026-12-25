import { afterEach, expect, mock, test } from 'bun:test'
import type { LearnerTracksView } from '@sistemazero/core/band-tracks'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { partesDaAula } from '../src/components/kids/explorador/explorador-parts'
import { creationThumb } from '../src/lib/home-data-read'
import { homeModel } from '../src/lib/home-model'
import { emptyHome, homeCourse, homeCreation } from './fixtures/home-data'
import { naFaixa } from './support/plataforma'

const navigation = await import('next/navigation')
const refresh = mock(() => {})
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh }) }))
const { ExploradorHome } = await import('../src/components/kids/explorador/explorador-home')
const { ExploradorInicio } = await import('../src/components/kids/explorador/explorador-inicio')
const { PlatformSupports } = await import('../src/components/kids/platform-supports')
afterEach(cleanup)

const item = (id: string, done = false) => ({
  id,
  slug: id,
  title: `Curso ${id}`,
  subtitle: null,
  coverImageUrl: null,
  kind: 'course' as const,
  ageBand: 'explorador' as const,
  done,
  lessons: { done: 0, total: 3 },
  activity: null,
})
const trilha = (items: ReturnType<typeof item>[]): LearnerTracksView => ({
  band: { band: 'explorador', source: 'age', stale: false, classEndsOn: null },
  official: [
    {
      id: 't',
      name: 'Criação de Jogos · Explorador',
      objective: 'Objetivo',
      areaSlug: 'criacao-de-jogos',
      ageBand: 'explorador',
      goals: [],
      done: items.filter((i) => i.done).length,
      total: items.length,
      items,
    },
  ],
  free: [],
  review: [],
  allAges: [],
  challenges: null,
})

test('"já montei" sugere a segunda etapa da trilha; a primeira continua sendo a de quem não montou', () => {
  const sources = { ...emptyHome(), tracks: trilha([item('um'), item('dois')]) }
  expect(homeModel(sources).primary?.href).toContain('/cursos/um')
  expect(homeModel(sources, 'guided', true).primary?.href).toContain('/cursos/dois')
  const feita = { ...emptyHome(), tracks: trilha([item('um'), item('dois', true)]) }
  expect(homeModel(feita, 'guided', true).primary?.href).toContain('/cursos/um')
})

test('as partes da aula: as feitas, a primeira aberta como agora e o resto depois', () => {
  const secao = (id: string, status: 'completed' | 'available' | 'locked') => ({
    id,
    title: id,
    status,
    pending: [],
    pendingItems: [],
  })
  expect(
    partesDaAula({
      revision: 'r',
      completed: 1,
      total: 4,
      percent: 25,
      sections: [
        secao('Veja', 'completed'),
        secao('Mude', 'available'),
        secao('Teste', 'locked'),
        secao('Conte', 'locked'),
      ],
    }).map((parte) => parte.estado),
  ).toEqual(['feito', 'agora', 'depois', 'depois'])
  expect(partesDaAula(undefined)).toEqual([])
})

test('a miniatura só aceita a imagem que o members guardaria', () => {
  expect(creationThumb('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA')
  expect(creationThumb('https://exemplo.com/a.png')).toBeNull()
  expect(creationThumb(`data:image/png;base64,${'A'.repeat(20_001)}`)).toBeNull()
  expect(creationThumb(null)).toBeNull()
})

const numeros = {
  dias: 4,
  semana: [true, true, true, true, false, false, false],
  hoje: 3,
  moedas: 120,
  xp: 340,
  mostrarDias: true,
}
const liga = {
  tier: 'bronze',
  weekKey: 'w:2026-12-07',
  promotionCount: 7,
  relegationCount: 0,
  entries: [],
  myPosition: 5,
}
const missao = {
  slug: 'm1',
  cadence: 'daily' as const,
  goalType: 'lesson_complete',
  target: 1,
  progress: 1,
  completed: true,
  claimed: false,
  rewardXp: 10,
  rewardCoins: 5,
  periodKey: 'd',
}
const missoes = [missao]

/** O que o Início do Explorador mostra a mais, desligado. */
const semMais = {
  criacoesFalharam: false,
  live: null,
  novidade: null,
  avisoFamilia: false,
}

test('retomar: Continuar, partes da aula, números, missões, liga e a semana', () => {
  const view = render(
    <PlatformSupports band="explorador" viewerId="v" readOnly={false}>
      <ExploradorInicio
        greetName="Davi"
        model={homeModel({ ...emptyHome(), courses: [homeCourse(1, 'aula-2')] })}
        creations={[{ ...homeCreation, coverImageUrl: 'data:image/png;base64,AAAA' }]}
        pintaAvailable
        partes={[
          { titulo: 'Veja', estado: 'feito' },
          { titulo: 'Mude', estado: 'agora' },
        ]}
        numeros={numeros}
        numerosDoAlto={<span>os números</span>}
        missoes={[
          missao,
          { ...missao, slug: 'm2', goalType: 'quiz_passed', progress: 0, completed: false },
        ]}
        liga={liga}
        rankingShown
        viewerId="v"
        priorBlocks={undefined}
        {...semMais}
      />
    </PlatformSupports>,
  )
  expect(view.getByRole('heading', { level: 1, name: 'Oi, Davi!' })).toBeTruthy()
  expect(view.getByRole('link', { name: /Continuar/ }).getAttribute('href')).toBe(
    '/cursos/meu-jogo/aulas/aula-2',
  )
  expect(view.getByText('Curso · aula 2 de 3')).toBeTruthy()
  expect(view.getByRole('list', { name: 'Partes da aula' }).querySelectorAll('li')).toHaveLength(2)
  expect(view.getByText('os números')).toBeTruthy()
  expect(view.getByText('Conclua 1 aula')).toBeTruthy()
  expect(view.getByText('Você está em 5º lugar.')).toBeTruthy()
  expect(view.getByText('Termina no domingo')).toBeTruthy()
  expect(view.getByRole('heading', { name: 'Seu dia' })).toBeTruthy()
  expect(view.getByLabelText('sexta: ainda não')).toBeTruthy()
  expect(view.getByRole('heading', { name: 'Minhas criações' })).toBeTruthy()
})

test('missões do dia todas feitas: o alto comemora e deixa a criança escolher', () => {
  const view = render(
    <PlatformSupports band="explorador" viewerId="v" readOnly={false}>
      <ExploradorInicio
        greetName="Davi"
        model={homeModel({ ...emptyHome(), courses: [homeCourse(1, 'aula-2')] })}
        creations={[{ ...homeCreation, coverImageUrl: 'data:image/png;base64,AAAA' }]}
        pintaAvailable
        partes={[
          { titulo: 'Veja', estado: 'feito' },
          { titulo: 'Mude', estado: 'agora' },
        ]}
        numeros={numeros}
        missoes={missoes}
        liga={liga}
        rankingShown
        viewerId="v"
        priorBlocks={undefined}
        {...semMais}
      />
    </PlatformSupports>,
  )
  expect(view.getByRole('heading', { name: 'Você fez tudo de hoje!' })).toBeTruthy()
  expect(view.getByRole('link', { name: 'Criar do meu jeito' }).getAttribute('href')).toBe('/criar')
  expect(view.queryByRole('link', { name: /Continuar/ }) === null).toBe(true)
})

test('sem ranking (família ou faixa), a liga some; sem dias (família), o fogo some', () => {
  const view = render(
    <PlatformSupports band="explorador" viewerId="v" readOnly={false}>
      <ExploradorInicio
        greetName="Davi"
        model={homeModel({ ...emptyHome(), courses: [homeCourse(1, 'aula-2')] })}
        creations={[]}
        pintaAvailable
        partes={[]}
        numeros={{ ...numeros, mostrarDias: false }}
        missoes={[]}
        liga={liga}
        rankingShown={false}
        viewerId="v"
        priorBlocks={undefined}
        {...semMais}
      />
    </PlatformSupports>,
  )
  expect(view.queryByText('Liga Bronze') === null).toBe(true)
})

test('primeira vez: as duas escolhas e a pergunta dos blocos guardam a resposta', async () => {
  const calls: { url: string; body: string }[] = []
  const original = globalThis.fetch
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    calls.push({ url: String(url), body: String(init?.body) })
    return new Response('{}', { status: 200 })
  }) as typeof fetch
  try {
    const view = render(
      <PlatformSupports band="explorador" viewerId="v" readOnly={false}>
        <ExploradorInicio
          greetName="Davi"
          model={homeModel(emptyHome())}
          creations={[]}
          pintaAvailable
          partes={[]}
          numeros={numeros}
          missoes={missoes}
          liga={liga}
          rankingShown
          viewerId="v"
          priorBlocks={undefined}
          {...semMais}
        />
      </PlatformSupports>,
    )
    expect(view.getByRole('heading', { name: 'Por onde você quer começar?' })).toBeTruthy()
    const escolhas = view.getByRole('navigation', { name: 'Escolha como começar' })
    expect(escolhas.querySelectorAll('a')).toHaveLength(2)
    expect(view.getByRole('link', { name: /Desenhar um personagem/ }).getAttribute('href')).toBe(
      '/pinta',
    )
    fireEvent.click(view.getByRole('button', { name: 'Já montei' }))
    await waitFor(() => expect(calls.length).toBe(1))
    expect(calls[0]?.url).toBe('/api/members/preferences')
    expect(JSON.parse(calls[0]?.body ?? 'null')).toEqual({
      platform: { version: 1, priorBlocks: true },
    })
    await waitFor(() => expect(refresh).toHaveBeenCalled())
  } finally {
    globalThis.fetch = original
  }
})

test('Construtor: Olá, o plano da aula em Feito/Fazendo/A fazer e a liga com quem desce', () => {
  const view = render(
    <ExploradorHome
      faixa="construtor"
      greetName="Davi"
      model={homeModel({ ...emptyHome(), courses: [homeCourse(1, 'aula-2')] })}
      creations={[homeCreation]}
      pintaAvailable
      partes={[
        { titulo: 'pegar a chave', estado: 'feito' },
        { titulo: 'abrir a porta', estado: 'agora' },
        { titulo: 'testar os casos', estado: 'depois' },
      ]}
      numeros={numeros}
      missoes={missoes}
      liga={{ ...liga, tier: 'prata', relegationCount: 2 }}
      rankingShown
      viewerId="v"
      priorBlocks={undefined}
    />,
    { wrapper: naFaixa('construtor') },
  )
  expect(view.getByRole('heading', { level: 1, name: 'Olá, Davi!' })).toBeTruthy()
  expect(view.getByText('Continue seu projeto.')).toBeTruthy()
  const plano = view.getByRole('list', { name: 'Seu plano nesta aula' })
  expect(plano.textContent).toContain('Feito: pegar a chave')
  expect(plano.textContent).toContain('Fazendo: abrir a porta')
  expect(plano.textContent).toContain('A fazer: testar os casos')
  expect(plano.querySelector('[aria-current="step"]')?.textContent).toContain('abrir a porta')
  expect(view.getByText(/Os 2 últimos descem\./)).toBeTruthy()
  expect(view.getByRole('heading', { name: 'Meus projetos' })).toBeTruthy()
  expect(view.getByRole('link', { name: /Meu acervo/ }).getAttribute('href')).toBe('/criar')
})

test('Construtor: no Bronze ninguém desce, mesmo com a semana marcando os últimos', () => {
  const view = render(
    <ExploradorHome
      faixa="construtor"
      greetName="Davi"
      model={homeModel({ ...emptyHome(), courses: [homeCourse(1, 'aula-2')] })}
      creations={[]}
      pintaAvailable
      partes={[]}
      numeros={numeros}
      missoes={[]}
      liga={{ ...liga, relegationCount: 2 }}
      rankingShown
      viewerId="v"
      priorBlocks={undefined}
    />,
    { wrapper: naFaixa('construtor') },
  )
  expect(view.queryByText(/descem/) === null).toBe(true)
})

test('Construtor, primeira vez: três propostas com o Pensa e a pergunta dos jogos com blocos', () => {
  const view = render(
    <ExploradorHome
      faixa="construtor"
      greetName={null}
      model={homeModel(emptyHome())}
      creations={[]}
      pintaAvailable
      pensaAvailable
      partes={[]}
      numeros={null}
      missoes={[]}
      liga={null}
      rankingShown
      viewerId="v"
      priorBlocks={undefined}
    />,
    { wrapper: naFaixa('construtor') },
  )
  expect(view.getByRole('heading', { level: 1, name: 'Olá!' })).toBeTruthy()
  const escolhas = view.getByRole('navigation', { name: 'Escolha como começar' })
  expect(escolhas.querySelectorAll('a')).toHaveLength(3)
  expect(view.getByRole('link', { name: /Plano do meu jogo/ }).getAttribute('href')).toBe('/pensa')
  expect(view.getByRole('heading', { name: 'Você já fez jogos com blocos?' })).toBeTruthy()
  expect(view.getByRole('button', { name: 'Já fiz' })).toBeTruthy()
})
