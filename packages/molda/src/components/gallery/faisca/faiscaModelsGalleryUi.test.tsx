/**
 * A galeria "Meus modelos" da Faísca (19/12/2026, canvas "Galerias do Pensa e do Molda da
 * Faísca"): as peças, os dois começos (o "Montar" direto e o modelo pronto sem a tela do nome),
 * o ladrilho com o selo e o nome lido, o "⋯" com cópia e "Tirar daqui" com o Desfazer, e os
 * estados.
 */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../../core/copy'
import { createMemoryPersistence } from '../../../state/memoryPersistence'
import {
  resetMoldaPersistenceForTests,
  setMoldaGenerationStoreFactory,
} from '../../../state/persistence'
import { DOCUMENT_KEY_PREFIX } from '../../../state/storageKeys'
import { makeModel, makeTexture } from '../../../testing/fixtures'
import { nativeDatabase } from '../../../testing/nativeDatabase'
import type { MoldaHostAdapter } from '../../appContext'
import { MoldaApp } from '../../MoldaApp'
import { FAISCA_GALERIA as T } from './faiscaGaleriaCopy'

const faisca = creatorPedagogicalPresentation('molda', 'faisca')

beforeEach(() => {
  resetMoldaPersistenceForTests()
})
afterEach(() => {
  cleanup()
})

function ladrilhos(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[data-mld-faisca-modelo]')]
}

async function galeria(
  assets = [makeModel(), makeTexture()],
  extra: Partial<MoldaHostAdapter> = {},
) {
  const persistence = createMemoryPersistence(assets)
  render(<MoldaApp persistence={persistence} adapter={{ presentation: faisca, ...extra }} />)
  // O título já aparece na espera: a galeria pronta tem o "Montar".
  await screen.findByRole('button', { name: T.montar })
  return persistence
}

/** A oficina abre: o armazenamento da galeria e o da oficina são o mesmo, como no host real. */
async function comOficina(
  assets: Parameters<typeof createMemoryPersistence>[0],
  run: (persistence: ReturnType<typeof createMemoryPersistence>) => Promise<void>,
) {
  const db = await nativeDatabase()
  setMoldaGenerationStoreFactory(() => db.store)
  try {
    const persistence = createMemoryPersistence(assets)
    const save = persistence.save
    persistence.save = async (asset) => {
      await save(asset)
      await db.seed(`${DOCUMENT_KEY_PREFIX}${asset.id}`, { ...asset, formatVersion: 1 })
    }
    render(<MoldaApp persistence={persistence} adapter={{ presentation: faisca }} />)
    // O título já aparece na espera: a galeria pronta tem o "Montar".
    await screen.findByRole('button', { name: T.montar })
    await run(persistence)
  } finally {
    cleanup()
    db.close()
    setMoldaGenerationStoreFactory(null)
  }
}

describe('Molda da Faísca: a galeria "Meus modelos"', () => {
  test('as peças: título, Zappy, Continuar, os dois começos e os ladrilhos com selo', async () => {
    const thumb = 'data:image/png;base64,AAA='
    await galeria([
      makeModel({ name: 'minha-criacao-2', updatedAt: 1_800_000_000_000, thumb }),
      makeTexture({ thumb }),
    ])
    expect(screen.getByText(T.zappy)).toBeTruthy()
    // O Continuar é o mais novo, com o nome como a criança lê.
    const continuar = screen.getByRole('heading', { level: 2, name: 'minha criação 2' })
    expect(continuar).toBeTruthy()
    expect(screen.getByRole('button', { name: T.montar })).toBeTruthy()
    expect(screen.getByRole('button', { name: T.modelo })).toBeTruthy()
    await waitFor(() => expect(ladrilhos()).toHaveLength(2))
    const selos = ladrilhos().map((li) => li.querySelector('[data-tipo]')?.textContent)
    expect(selos).toEqual([T.selo.modelo, T.selo.outro])
    expect(ladrilhos().every((li) => li.querySelector('img.object-cover') !== null)).toBe(true)
    expect(
      continuar.closest('.mld-fxg-continuar')?.querySelector('img.object-contain'),
    ).toBeTruthy()
    // Sem busca, filtros, cartão lilás e as ações de sempre.
    expect(screen.queryByText('Procurar')).toBeNull()
    expect(screen.queryByRole('button', { name: COPY.gallery.importJson })).toBeNull()
    expect(screen.queryByRole('button', { name: /Renomear/ })).toBeNull()
  })

  test('primeira vez: a frase do Zappy e os dois começos, sem Continuar', async () => {
    await galeria([])
    expect(screen.getByText(T.primeiraVez)).toBeTruthy()
    expect(screen.queryByRole('button', { name: T.continuar })).toBeNull()
    expect(screen.getByRole('button', { name: T.montar })).toBeTruthy()
  })

  test('"Montar" cria "meu-modelo" e abre a mesa, sem janela', async () => {
    await comOficina([makeModel()], async (persistence) => {
      fireEvent.click(screen.getByRole('button', { name: T.montar }))
      await waitFor(() =>
        expect(persistence.snapshot().some((asset) => asset.name === 'meu-modelo')).toBe(true),
      )
      expect(screen.queryByRole('dialog')).toBeNull()
      await waitFor(() => expect(document.querySelector('[data-mld-faisca-galeria]')).toBeNull())
    })
  })

  test('"Começar de um modelo": escolher o carro cria e abre, sem a tela do nome', async () => {
    await comOficina([makeModel()], async (persistence) => {
      fireEvent.click(screen.getByRole('button', { name: T.modelo }))
      const janela = await screen.findByRole('dialog')
      const carro = COPY.templates.items.carro.title
      fireEvent.click(within(janela).getByRole('button', { name: new RegExp(`^${carro}`) }))
      fireEvent.click(within(janela).getByRole('button', { name: T.modelos.comecarCom(carro) }))
      await waitFor(() =>
        expect(persistence.snapshot().some((asset) => asset.name === 'carro')).toBe(true),
      )
      const criado = persistence.snapshot().find((asset) => asset.name === 'carro')
      expect(criado?.kind === 'model' ? criado.parts.length : 0).toBeGreaterThan(0)
      expect(screen.queryByRole('textbox')).toBeNull()
      await waitFor(() => expect(document.querySelector('[data-mld-faisca-galeria]')).toBeNull())
    })
  })

  test('"⋯": "Fazer uma cópia" e "Tirar daqui" com o Desfazer', async () => {
    const persistence = await galeria([makeModel()])
    await waitFor(() => expect(ladrilhos()).toHaveLength(1))
    fireEvent.click(screen.getByRole('button', { name: T.mais('nave') }))
    fireEvent.click(screen.getByRole('button', { name: T.copiar }))
    await screen.findByText(T.copiou)
    await waitFor(() => expect(persistence.snapshot()).toHaveLength(2))
    await waitFor(() => expect(ladrilhos()).toHaveLength(2))

    // Tirar e desfazer: volta sem apagar.
    const alvo = ladrilhos()[0]
    const nome = alvo?.querySelector('.fx-projeto__nome')?.textContent ?? ''
    fireEvent.click(screen.getByRole('button', { name: T.mais(nome) }))
    fireEvent.click(screen.getByRole('button', { name: T.tirar }))
    await screen.findByText(T.tirou)
    expect(ladrilhos()).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: T.desfazer }))
    await waitFor(() => expect(ladrilhos()).toHaveLength(2))
    expect(persistence.snapshot()).toHaveLength(2)

    // Tirar e fechar o aviso: sai de vez (sem as marcas do host, o Molda apaga).
    fireEvent.click(screen.getByRole('button', { name: T.mais(nome) }))
    fireEvent.click(screen.getByRole('button', { name: T.tirar }))
    await screen.findByText(T.tirou)
    fireEvent.click(screen.getByRole('button', { name: T.fecharAviso }))
    await waitFor(() => expect(persistence.snapshot()).toHaveLength(1))
  })

  test('o nome do ladrilho tem o Ouvir do aparelho e o selo da textura é "Outra criação"', async () => {
    await galeria([makeTexture()])
    await waitFor(() => expect(ladrilhos()).toHaveLength(1))
    const ladrilho = ladrilhos()[0]
    expect(ladrilho?.querySelector('[data-tipo]')?.textContent).toBe(T.selo.outro)
    expect(within(ladrilho as HTMLElement).getByRole('button', { name: 'grama' })).toBeTruthy()
  })
})

describe('Molda da Faísca: as marcas do host (lote 3)', () => {
  function marcas(estado: {
    checkedAt?: string
    removed?: { id: string; itemId: string; expiresAt: string }[]
    renames?: { id: string; itemId: string; name: string }[]
  }) {
    const gravadas: Array<[string, string]> = []
    const resolvidas: Array<[string, string]> = []
    return {
      gravadas,
      resolvidas,
      adapter: {
        list: async () => ({
          ...(estado.checkedAt ? { checkedAt: estado.checkedAt } : {}),
          removed: estado.removed ?? [],
          renames: estado.renames ?? [],
        }),
        remove: async (itemId: string, name: string) => {
          gravadas.push([itemId, name])
        },
        resolve: async (markId: string, resolution: 'deleted' | 'applied') => {
          resolvidas.push([markId, resolution])
        },
      },
    }
  }
  const nomes = () => ladrilhos().map((li) => li.querySelector('.fx-projeto__nome')?.textContent)

  test('o tirado some da lista; os outros ficam', async () => {
    const carro = makeModel({ id: 'carro', name: 'carro' })
    const { adapter } = marcas({
      removed: [{ id: 'm1', itemId: carro.id, expiresAt: '2099-01-01T00:00:00.000Z' }],
    })
    await galeria([makeModel(), carro], { modelMarks: adapter })
    await waitFor(() => expect(nomes()).toEqual(['nave']))
  })

  test('com as marcas, "Tirar daqui" guarda a marca e o modelo fica no aparelho', async () => {
    const { adapter, gravadas } = marcas({})
    const persistence = await galeria([makeModel(), makeTexture()], { modelMarks: adapter })
    await waitFor(() => expect(ladrilhos()).toHaveLength(2))
    fireEvent.click(screen.getByRole('button', { name: T.mais('nave') }))
    fireEvent.click(screen.getByRole('button', { name: T.tirar }))
    fireEvent.click(screen.getByRole('button', { name: T.fecharAviso }))
    await waitFor(() => expect(gravadas.length).toBe(1))
    expect(gravadas[0]?.[1]).toBe('nave')
    expect(persistence.snapshot()).toHaveLength(2)
    expect(nomes()).toEqual(['grama'])
  })

  test('o vencido sai de vez pelo relógio do servidor; o nome novo ganha o número livre', async () => {
    const velho = makeModel({ id: 'velho', name: 'velho' })
    const outro = makeModel({ id: 'outro', name: 'bicho' })
    const { adapter, resolvidas } = marcas({
      checkedAt: '2027-02-01T00:00:00.000Z',
      removed: [{ id: 'm1', itemId: velho.id, expiresAt: '2027-01-15T00:00:00.000Z' }],
      renames: [{ id: 'm2', itemId: outro.id, name: 'Nave' }],
    })
    const persistence = await galeria([makeModel(), velho, outro], { modelMarks: adapter })
    await waitFor(() => expect(resolvidas.length).toBe(2))
    expect(resolvidas).toEqual([
      ['m1', 'deleted'],
      ['m2', 'applied'],
    ])
    expect(
      persistence
        .snapshot()
        .map((a) => a.name)
        .sort(),
    ).toEqual(['nave', 'nave-2'])
  })

  test('sem o relógio do servidor, o vencido só fica escondido', async () => {
    const velho = makeModel({ id: 'velho', name: 'velho' })
    const { adapter, resolvidas } = marcas({
      removed: [{ id: 'm1', itemId: velho.id, expiresAt: '2000-01-01T00:00:00.000Z' }],
    })
    const persistence = await galeria([makeModel(), velho], { modelMarks: adapter })
    await waitFor(() => expect(nomes()).toEqual(['nave']))
    expect(resolvidas).toEqual([])
    expect(persistence.snapshot()).toHaveLength(2)
  })
})
