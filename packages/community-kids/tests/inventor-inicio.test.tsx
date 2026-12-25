import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { chaveDoDiario } from '../src/lib/diario-de-testes'
import { homeModel } from '../src/lib/home-model'
import { metaDoDia } from '../src/lib/meta-do-dia'
import { emptyHome, homeCourse, homeCreation } from './fixtures/home-data'
import { naFaixa } from './support/plataforma'

const navigation = await import('next/navigation')
const refresh = mock(() => {})
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh }) }))
const { ExploradorHome } = await import('../src/components/kids/explorador/explorador-home')
afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

const numeros = {
  dias: 12,
  semana: [true, true, true, true, true, false, false],
  hoje: 4,
  moedas: 480,
  xp: 3120,
  mostrarDias: true,
  meta: metaDoDia(30),
}

test('Inventor: a pergunta da faixa, as partes em grade, a hipótese em aberto e o "Seu dia"', async () => {
  window.localStorage.setItem(
    chaveDoDiario('v') as string,
    JSON.stringify([
      {
        id: 'i1',
        quando: '2026-12-11T10:00:00Z',
        onde: 'Investigar o erro',
        href: '/cursos/c/aulas/a',
        caso: 'Drone 2 com velocidade 6',
        esperava: 'Que virasse',
        hipotese: 'Com 6 ele pula a parede.',
        rotulo: 'suponho',
        mudanca: '',
        resultado: '',
        estado: 'aberta',
      },
    ]),
  )
  const view = render(
    <ExploradorHome
      faixa="inventor"
      greetName="Rafa"
      model={homeModel({ ...emptyHome(), courses: [homeCourse(1, 'aula-2')] })}
      creations={[homeCreation]}
      pintaAvailable
      partes={[
        { titulo: 'Controle', estado: 'feito' },
        { titulo: 'Drones', estado: 'agora' },
        { titulo: 'Fim da fase', estado: 'depois' },
      ]}
      numeros={numeros}
      missoes={[]}
      liga={null}
      rankingShown={false}
      viewerId="v"
      priorBlocks={undefined}
    />,
    { wrapper: naFaixa('inventor') },
  )
  expect(view.getByRole('heading', { level: 1, name: 'Olá, Rafa!' })).toBeTruthy()
  expect(view.getByText('Qual parte você vai testar agora?')).toBeTruthy()
  const partes = view.getByRole('list', { name: 'Partes desta aula' })
  expect(partes.textContent).toContain('ControleFeito')
  expect(partes.querySelector('[aria-current="step"]')?.textContent).toBe('DronesTestando')
  expect(partes.textContent).toContain('Fim da faseA fazer')
  // O Construtor mostra o plano em lista; o Inventor troca pela grade.
  expect(view.queryByRole('list', { name: 'Seu plano nesta aula' }) === null).toBe(true)
  await waitFor(() => expect(view.getByText('Com 6 ele pula a parede.')).toBeTruthy())
  expect(view.getByText('Com 6 ele pula a parede.').closest('a')?.getAttribute('href')).toBe(
    '/cursos/c/aulas/a',
  )
  // Marco C (C2): à direita um cartão só, "Seu dia", com a meta do dia em anel dentro dele
  // (decisão da dona, 12/12).
  expect(view.getAllByRole('complementary', { name: 'Seu dia' })).toHaveLength(1)
  expect(view.getByText('Faltam 20 XP para a meta.').closest('aside') !== null).toBe(true)
  expect(view.getByRole('link', { name: /Continuar o teste/ })).toBeTruthy()
})

test('Inventor, primeira vez: a frase da faixa e "O que você já fez?" com três respostas', async () => {
  const calls: { url: string; body: string }[] = []
  const original = globalThis.fetch
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    calls.push({ url: String(url), body: String(init?.body ?? '') })
    return new Response('{}', { status: 200 })
  }) as typeof fetch
  try {
    const view = render(
      <ExploradorHome
        faixa="inventor"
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
      { wrapper: naFaixa('inventor') },
    )
    expect(view.getByText('Construa sua primeira versão')).toBeTruthy()
    expect(
      view.getByRole('heading', { name: 'Primeiro a gente faz uma versão pequena que funciona' }),
    ).toBeTruthy()
    expect(view.getByRole('heading', { name: 'O que você já fez?' })).toBeTruthy()
    expect(view.queryByRole('heading', { name: 'Você já fez jogos com blocos?' }) === null).toBe(
      true,
    )
    fireEvent.click(view.getByRole('button', { name: /Já escrevi código/ }))
    await waitFor(() => expect(calls.length).toBe(1))
    expect(JSON.parse(calls[0]?.body ?? 'null')).toEqual({
      platform: { version: 1, priorBlocks: true, priorCode: true },
    })
    await waitFor(() => expect(refresh).toHaveBeenCalled())
  } finally {
    globalThis.fetch = original
  }
})
