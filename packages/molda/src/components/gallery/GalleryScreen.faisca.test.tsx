import { beforeEach, expect, test } from 'bun:test'
import { CONSTRUTOR_FORMATO } from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../core/copy'
import { FAISCA_SCENE_COPY } from '../../core/faiscaSceneCopy'
import { galleryToJsonText } from '../../export/projectJson'
import { createMemoryPersistence } from '../../state/memoryPersistence'
import { resetMoldaPersistenceForTests } from '../../state/persistence'
import { makeModel } from '../../testing/fixtures'
import type { MoldaGuardianInbox } from '../appContext'
import { MoldaApp } from '../MoldaApp'
import { FAISCA_GALERIA } from './faisca/faiscaGaleriaCopy'

beforeEach(() => {
  resetMoldaPersistenceForTests()
})

function creations(grid: HTMLElement): HTMLElement[] {
  return within(grid)
    .queryAllByRole('listitem')
    .filter((item) => !item.hasAttribute('data-mld-new-card'))
}

test('Faísca: a galeria não tem "Importar projeto" nem "Baixar tudo" (é do responsável)', async () => {
  render(
    <MoldaApp
      persistence={createMemoryPersistence([makeModel()])}
      adapter={{ presentation: creatorPedagogicalPresentation('molda', 'faisca') }}
    />,
  )
  // Desde 19/12/2026 a Faísca tem a galeria "Meus modelos" (os ladrilhos, sem a grade de sempre).
  await waitFor(() => expect(document.querySelectorAll('[data-mld-faisca-modelo]').length).toBe(1))
  expect(screen.queryByRole('button', { name: COPY.gallery.importJson }) === null).toBe(true)
  expect(screen.queryByRole('button', { name: COPY.gallery.downloadAll }) === null).toBe(true)
})

test('Explorador (17/12/2026): também sem "Importar projeto" e "Baixar tudo"', async () => {
  render(
    <MoldaApp
      persistence={createMemoryPersistence([makeModel()])}
      adapter={{ presentation: creatorPedagogicalPresentation('molda', 'explorador') }}
    />,
  )
  const grid = await screen.findByRole('list', { name: COPY.a11y.galleryGrid })
  await waitFor(() => expect(creations(grid)).toHaveLength(1))
  expect(screen.queryByRole('button', { name: COPY.gallery.importJson }) === null).toBe(true)
  expect(screen.queryByRole('button', { name: COPY.gallery.downloadAll }) === null).toBe(true)
})

test('Construtor (17/12/2026): sai só o "Importar projeto"; o "Baixar tudo" fica', async () => {
  const grava = CONSTRUTOR_FORMATO.grava
  CONSTRUTOR_FORMATO.grava = true
  try {
    render(
      <MoldaApp
        persistence={createMemoryPersistence([makeModel()])}
        adapter={{ presentation: creatorPedagogicalPresentation('molda', 'construtor') }}
      />,
    )
    const grid = await screen.findByRole('list', { name: COPY.a11y.galleryGrid })
    await waitFor(() => expect(creations(grid)).toHaveLength(1))
    expect(screen.queryByRole('button', { name: COPY.gallery.importJson }) === null).toBe(true)
    expect(screen.getByRole('button', { name: COPY.gallery.downloadAll }) !== null).toBe(true)
  } finally {
    CONSTRUTOR_FORMATO.grava = grava
  }
})

test('Construtor no passo A do formato: os dois continuam como antes', async () => {
  const grava = CONSTRUTOR_FORMATO.grava
  CONSTRUTOR_FORMATO.grava = false
  try {
    render(
      <MoldaApp
        persistence={createMemoryPersistence([makeModel()])}
        adapter={{ presentation: creatorPedagogicalPresentation('molda', 'construtor') }}
      />,
    )
    const grid = await screen.findByRole('list', { name: COPY.a11y.galleryGrid })
    await waitFor(() => expect(creations(grid)).toHaveLength(1))
    expect(screen.getByRole('button', { name: COPY.gallery.importJson }) !== null).toBe(true)
    expect(screen.getByRole('button', { name: COPY.gallery.downloadAll }) !== null).toBe(true)
  } finally {
    CONSTRUTOR_FORMATO.grava = grava
  }
})

for (const band of ['faisca', 'construtor'] as const) {
  test(`${band}: o envio do responsável entra pelo importador, é confirmado e avisa uma vez`, async () => {
    const acks: string[] = []
    const persistence = createMemoryPersistence([])
    const inbox: MoldaGuardianInbox = {
      list: async () => [
        {
          id: 'envio-1',
          name: 'galeria.molda.json',
          file: new Blob([galleryToJsonText([makeModel()])], { type: 'application/json' }),
        },
        {
          id: 'envio-2',
          name: 'torto.molda.json',
          file: new Blob(['{ isto não é json'], { type: 'application/json' }),
        },
      ],
      ack: async (id) => {
        acks.push(id)
      },
    }
    render(
      <MoldaApp
        persistence={persistence}
        adapter={{
          presentation: creatorPedagogicalPresentation('molda', band),
          guardianInbox: inbox,
        }}
      />,
    )
    // Na Faísca o aviso é o recado da galeria nova, com "Ver"; nas outras faixas, o de sempre.
    const aviso = band === 'faisca' ? FAISCA_GALERIA.chegouUm : FAISCA_SCENE_COPY.inbox
    await screen.findByText(aviso)
    await waitFor(() => expect(persistence.snapshot().some((a) => a.name === 'nave')).toBe(true))
    // Só o que entrou é confirmado; o arquivo torto fica para a próxima abertura.
    expect(acks).toEqual(['envio-1'])
    expect(screen.getAllByText(aviso)).toHaveLength(1)
    if (band === 'faisca')
      expect(screen.getByRole('button', { name: FAISCA_GALERIA.ver })).toBeTruthy()
  })
}

test('sem nada que entre, nada é confirmado e não há aviso', async () => {
  const acks: string[] = []
  let lists = 0
  render(
    <MoldaApp
      persistence={createMemoryPersistence([])}
      adapter={{
        guardianInbox: {
          list: async () => {
            lists++
            return [{ id: 'x', name: 'x.json', file: new Blob(['nada']) }]
          },
          ack: async (id) => {
            acks.push(id)
          },
        },
      }}
    />,
  )
  await waitFor(() => expect(lists).toBeGreaterThan(0))
  await Bun.sleep(20)
  expect(acks).toEqual([])
  expect(screen.queryByText(FAISCA_SCENE_COPY.inbox) === null).toBe(true)
})
