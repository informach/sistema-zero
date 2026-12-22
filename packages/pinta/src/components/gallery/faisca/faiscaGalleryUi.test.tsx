/**
 * A galeria "Meus desenhos" da Faísca (19/12/2026, canvas "Galeria do Pinta da Faísca (5–6 anos):
 * proposta"): o `PintaApp` inteiro com a apresentação da Faísca e o armazenamento em memória.
 *
 * ⚠️ Dentro de `waitFor`, nunca um elemento num `expect` que pode falhar (o Bun formata o
 * documento inteiro): compare com `null` e afirme o booleano.
 */
import { beforeEach, describe, expect, test } from 'bun:test'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../../core/copy'
import {
  createPixelSpriteAsset,
  createTilemapAsset,
  createTilesetAsset,
  createVectorBackgroundAsset,
  createVectorSpriteAsset,
  type PintaAsset,
} from '../../../core/project'
import type { PintaHostAdapter } from '../../../core/types'
import { galleryToPintaJson } from '../../../export/projectJson'
import { createMemoryPersistence } from '../../../state/memoryPersistence'
import type { PintaPersistence, PintaPersistenceEvent } from '../../../state/persistence'
import { clearIdbMock } from '../../../testing/idbMock'
import { PintaApp } from '../../PintaApp'
import { FAISCA_GALERIA as T } from './faiscaGaleriaCopy'

beforeEach(clearIdbMock)

const presentation = creatorPedagogicalPresentation('pinta', 'faisca')

async function galeria(
  assets: PintaAsset[],
  adapter: Partial<PintaHostAdapter> = {},
  persistence: PintaPersistence = createMemoryPersistence(assets),
) {
  render(<PintaApp persistence={persistence} adapter={{ presentation, ...adapter }} />)
  await waitFor(() =>
    expect(document.querySelector('[data-pin-faisca-galeria] .pin-fx-comecos') !== null).toBe(true),
  )
  return persistence
}

const personagem = (name: string, now = Date.now()) =>
  createVectorSpriteAsset({ name, frameSize: 64, now })
const cenario = (name: string, now = Date.now()) =>
  createVectorBackgroundAsset({ name, width: 480, height: 360, now })

describe('a galeria da Faísca: o que aparece', () => {
  test('título com o Ouvir, o Zappy, o Continuar do mais novo e os dois começos', async () => {
    await galeria([personagem('gato', 1000), cenario('meu-cenario-2', 2000)])
    expect(screen.getByRole('heading', { level: 1, name: T.titulo }) !== null).toBe(true)
    expect(screen.getByText(T.zappy) !== null).toBe(true)
    // O Continuar é o mais recente, com o nome como a criança lê.
    const continuar = screen.getByRole('heading', { name: 'meu cenário 2' })
    expect(continuar.closest('.pin-fx-continuar') !== null).toBe(true)
    expect(screen.getByRole('button', { name: T.continuar }) !== null).toBe(true)
    expect(screen.getByRole('button', { name: T.desenhar }) !== null).toBe(true)
    expect(screen.getByRole('button', { name: T.modelo }) !== null).toBe(true)
    // Saem a busca, os filtros, o cartão lilás e as três ações à vista.
    expect(screen.queryByRole('searchbox') === null).toBe(true)
    expect(screen.queryByText(COPY.gallery.savedHintFaisca) === null).toBe(true)
    expect(screen.queryByRole('button', { name: `${COPY.gallery.rename} gato` }) === null).toBe(
      true,
    )
  })

  test('cada ladrilho tem o selo do tipo, o nome lido e o ⋯', async () => {
    const pixel = createPixelSpriteAsset({ name: 'heroi', frameSize: 32 })
    await galeria([personagem('gato'), cenario('ceu-com-sol'), pixel])
    const lista = screen.getByRole('list')
    const selos = Array.from(lista.querySelectorAll('.pin-fx-selo')).map((s) => s.textContent)
    expect(selos.sort()).toEqual(
      [T.selo.personagem, T.selo.cenario, T.selo.outro].sort() as string[],
    )
    expect(within(lista).getByRole('button', { name: 'céu com sol' }) !== null).toBe(true)
    const heroi = within(lista).getByRole('button', { name: 'herói' })
    expect(heroi.querySelector('[data-pin-thumb-fit="cover"] canvas') !== null).toBe(true)
    expect(within(lista).getByRole('button', { name: T.mais('gato') }) !== null).toBe(true)
  })

  test('não anuncia o primeiro desenho enquanto chegam os desenhos da conta', async () => {
    const persistence = createMemoryPersistence()
    const listeners = new Set<(event: PintaPersistenceEvent) => void>()
    persistence.subscribe = (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    }
    await galeria([], {}, persistence)
    act(() => {
      for (const listener of listeners) listener({ type: 'sync-start' })
    })
    expect(screen.queryByText(T.primeiraVez)).toBeNull()
    await persistence.persistAsset(personagem('gatinho'))
    await act(async () => {
      for (const listener of listeners) listener({ type: 'sync-end' })
      await Bun.sleep(0)
    })
    await screen.findByRole('button', { name: 'Continuar' })
    expect(screen.queryByText(T.primeiraVez)).toBeNull()
  })

  test('primeira vez: a frase do vazio, sem Continuar e sem a lista', async () => {
    await galeria([])
    expect(screen.getAllByText(T.primeiraVez).length > 0).toBe(true)
    expect(screen.queryByRole('button', { name: T.continuar }) === null).toBe(true)
    expect(screen.queryByRole('heading', { name: T.todos }) === null).toBe(true)
  })

  test('a leitura que falha diz que os desenhos continuam guardados, nunca o vazio', async () => {
    const base = createMemoryPersistence([])
    let falhar = true
    const persistence: PintaPersistence = {
      ...base,
      listAllAssets: async () => {
        if (falhar) throw new Error('rede')
        return base.listAllAssets()
      },
    }
    render(<PintaApp persistence={persistence} adapter={{ presentation }} />)
    await waitFor(() => expect(screen.queryByRole('alert') !== null).toBe(true))
    expect(screen.getByRole('alert').textContent?.includes(T.naoVeio)).toBe(true)
    expect(screen.queryByText(T.primeiraVez) === null).toBe(true)
    falhar = false
    fireEvent.click(screen.getByRole('button', { name: T.tentar }))
    await waitFor(() => expect(screen.queryByRole('alert') === null).toBe(true))
    expect(screen.getAllByText(T.primeiraVez).length > 0).toBe(true)
  })

  test('mais de 6 desenhos: "Ver mais desenhos" mostra o resto', async () => {
    await galeria(Array.from({ length: 8 }, (_, i) => personagem(`bicho-${i}`, 1000 + i)))
    expect(within(screen.getByRole('list')).getAllByRole('listitem').length).toBe(6)
    fireEvent.click(screen.getByRole('button', { name: T.verMais }))
    expect(within(screen.getByRole('list')).getAllByRole('listitem').length).toBe(8)
  })
})

describe('a galeria da Faísca: o ⋯', () => {
  test('Fazer uma cópia guarda o desenho com o próximo número', async () => {
    const persistence = await galeria([personagem('gato')])
    fireEvent.click(screen.getByRole('button', { name: T.mais('gato') }))
    fireEvent.click(screen.getByRole('button', { name: T.copiar }))
    await waitFor(() => expect(screen.queryByText(T.copiou) !== null).toBe(true))
    const nomes = (await persistence.listAllAssets()).map((a) => a.name).sort()
    expect(nomes).toEqual(['gato', 'gato-2'])
    expect(screen.getByRole('button', { name: 'gato 2' }) !== null).toBe(true)
  })

  test('Tirar daqui some na hora; Desfazer traz de volta sem apagar nada', async () => {
    const persistence = await galeria([personagem('gato'), cenario('praia')])
    fireEvent.click(screen.getByRole('button', { name: T.mais('gato') }))
    fireEvent.click(screen.getByRole('button', { name: T.tirar }))
    expect(screen.queryByRole('button', { name: 'gato' }) === null).toBe(true)
    expect(screen.getByText(T.tirou) !== null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: T.desfazer }))
    expect(screen.getByRole('button', { name: 'gato' }) !== null).toBe(true)
    expect((await persistence.listAllAssets()).length).toBe(2)
  })

  test('sem as marcas do host, o tirado sai de vez quando o aviso fecha', async () => {
    const persistence = await galeria([personagem('gato'), cenario('praia')])
    fireEvent.click(screen.getByRole('button', { name: T.mais('gato') }))
    fireEvent.click(screen.getByRole('button', { name: T.tirar }))
    fireEvent.click(screen.getByRole('button', { name: T.fecharAviso }))
    await waitFor(async () => {
      const nomes = (await persistence.listAllAssets()).map((a) => a.name)
      expect(nomes.join(',')).toBe('praia')
    })
    expect(screen.queryByRole('button', { name: 'gato' }) === null).toBe(true)
  })

  test('as peças que um mapa usa não saem (o mapa ficaria sem elas)', async () => {
    const pecas = createTilesetAsset({ name: 'pecas', tileSize: 16 })
    const mapa = createTilemapAsset({ name: 'mapa', tilesetId: pecas.id, cols: 4, rows: 4 })
    const persistence = await galeria([pecas, mapa])
    fireEvent.click(screen.getByRole('button', { name: T.mais('peças') }))
    fireEvent.click(screen.getByRole('button', { name: T.tirar }))
    expect(screen.getByText(T.usado) !== null).toBe(true)
    expect(screen.getByRole('button', { name: 'peças' }) !== null).toBe(true)
    expect((await persistence.listAllAssets()).length).toBe(2)
  })
})

describe('a galeria da Faísca: começar', () => {
  test('Desenhar → Cenário nasce "meu-cenario" (a tela diz "meu cenário")', async () => {
    const persistence = await galeria([])
    fireEvent.click(screen.getByRole('button', { name: T.desenhar }))
    const janela = screen.getByRole('dialog', { name: T.desenharJanela.pergunta })
    fireEvent.click(within(janela).getByRole('button', { name: T.desenharJanela.cenario }))
    await waitFor(() =>
      expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
    )
    const [novo] = await persistence.listAllAssets()
    expect(novo?.name).toBe('meu-cenario')
  })

  test('os modelos trazem as figuras da Cena Viva; o gato nasce com os dois desenhos', async () => {
    const persistence = await galeria([])
    fireEvent.click(screen.getByRole('button', { name: T.modelo }))
    // A primeira abertura carrega o diálogo e as figuras da Cena Viva sob demanda.
    const janela = within(
      await screen.findByRole('dialog', { name: T.modelos.titulo }, { timeout: 5000 }),
    )
    for (const nome of [
      'Fantasminha',
      'Céu com sol',
      'Gato',
      'Sapo',
      'Peixe',
      'Estrela',
      'Praia',
      'Lagoa',
    ])
      expect(janela.queryByText(nome) !== null).toBe(true)
    // Antes de escolher, o botão pede a escolha.
    expect(
      (janela.getByRole('button', { name: T.modelos.escolha }) as HTMLButtonElement).disabled,
    ).toBe(true)
    fireEvent.click(janela.getByRole('button', { name: /^Gato/ }))
    fireEvent.click(janela.getByRole('button', { name: T.modelos.comecarCom('Gato') }))
    await waitFor(() =>
      expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
    )
    const [novo] = await persistence.listAllAssets()
    expect(novo?.name).toBe('gato')
    expect(novo?.kind === 'vector-sprite' && novo.animations[0]?.frames.length === 2).toBe(true)
  })
})

describe('a galeria da Faísca: o desenho que o adulto manda', () => {
  test('a frase nova com o "Ver", que abre o desenho que chegou', async () => {
    const enviado = createVectorBackgroundAsset({ name: 'casa-do-vovo', width: 480, height: 360 })
    const json = galleryToPintaJson([enviado])
    const confirmados: string[] = []
    await galeria([], {
      guardianInbox: {
        list: async () => [
          {
            id: 'drop-1',
            name: 'casa.pinta.json',
            file: new Blob([json], { type: 'application/json' }),
          },
        ],
        ack: async (id: string) => {
          confirmados.push(id)
        },
      },
    })
    await waitFor(() => expect(screen.queryByText(T.chegouUm) !== null).toBe(true))
    expect(confirmados).toEqual(['drop-1'])
    // Não é o aviso de sempre (a palavra "responsável" é difícil aos 5 anos).
    expect(screen.queryByText(COPY.faisca.inboxOne) === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: T.ver }))
    await waitFor(() =>
      expect(screen.queryByRole('navigation', { name: COPY.faisca.tools }) !== null).toBe(true),
    )
  })
})

describe('a galeria da Faísca: as marcas do host (lote 2)', () => {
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

  test('o tirado some da lista, mas o nome segue em uso', async () => {
    const praia = cenario('praia')
    const { adapter } = marcas({
      removed: [{ id: 'm1', itemId: praia.id, expiresAt: '2099-01-01T00:00:00.000Z' }],
    })
    await galeria([personagem('gato'), praia], { drawingMarks: adapter })
    await waitFor(() => expect(screen.queryByRole('button', { name: 'praia' }) === null).toBe(true))
    expect(screen.getByRole('button', { name: 'gato' }) !== null).toBe(true)
  })

  test.each([
    'personagem',
    'cenario',
  ] as const)('Desenhar numera %s mesmo com o original tirado', async (tipo) => {
    const nome = tipo === 'personagem' ? 'personagem' : 'cenário'
    const base = `meu-${tipo}`
    const original = (tipo === 'personagem' ? personagem : cenario)(base)
    const { adapter } = marcas({
      removed: [{ id: 'm1', itemId: original.id, expiresAt: '2099-01-01T00:00:00.000Z' }],
    })
    const persistence = await galeria([original], { drawingMarks: adapter })
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: `meu ${nome}` }) === null).toBe(true),
    )

    for (const number of [2, 3]) {
      fireEvent.click(await screen.findByRole('button', { name: T.desenhar }))
      const dialog = screen.getByRole('dialog', { name: T.desenharJanela.pergunta })
      fireEvent.click(within(dialog).getByRole('button', { name: T.desenharJanela[tipo] }))
      const voltar = await screen.findByRole('button', { name: COPY.faisca.back })
      const nomes = (await persistence.listAllAssets()).map((asset) => asset.name).sort()
      expect(nomes).toEqual(number === 2 ? [base, `${base}-2`] : [base, `${base}-2`, `${base}-3`])
      fireEvent.click(voltar)
      await screen.findByRole('button', { name: `meu ${nome} ${number}` })
    }
  })

  test('com as marcas, "Tirar daqui" guarda a marca e o desenho fica no aparelho', async () => {
    const { adapter, gravadas } = marcas({})
    const persistence = await galeria([personagem('gato'), cenario('praia')], {
      drawingMarks: adapter,
    })
    fireEvent.click(screen.getByRole('button', { name: T.mais('gato') }))
    fireEvent.click(screen.getByRole('button', { name: T.tirar }))
    fireEvent.click(screen.getByRole('button', { name: T.fecharAviso }))
    await waitFor(() => expect(gravadas.length).toBe(1))
    expect(gravadas[0]?.[1]).toBe('gato')
    expect((await persistence.listAllAssets()).length).toBe(2)
    expect(screen.queryByRole('button', { name: 'gato' }) === null).toBe(true)
  })

  test('o vencido sai de vez pelo relógio do servidor; o nome novo ganha o número livre', async () => {
    const gato = personagem('gato')
    const velho = personagem('velho')
    const outro = personagem('bicho')
    const { adapter, resolvidas } = marcas({
      checkedAt: '2027-02-01T00:00:00.000Z',
      removed: [{ id: 'm1', itemId: velho.id, expiresAt: '2027-01-15T00:00:00.000Z' }],
      renames: [{ id: 'm2', itemId: outro.id, name: 'Gato' }],
    })
    const persistence = await galeria([gato, velho, outro], { drawingMarks: adapter })
    await waitFor(() => expect(resolvidas.length).toBe(2))
    expect(resolvidas).toEqual([
      ['m1', 'deleted'],
      ['m2', 'applied'],
    ])
    const nomes = (await persistence.listAllAssets()).map((a) => a.name).sort()
    expect(nomes).toEqual(['gato', 'gato-2'])
  })

  test('sem o relógio do servidor, o vencido só fica escondido', async () => {
    const velho = personagem('velho')
    const { adapter, resolvidas } = marcas({
      removed: [{ id: 'm1', itemId: velho.id, expiresAt: '2000-01-01T00:00:00.000Z' }],
    })
    const persistence = await galeria([personagem('gato'), velho], { drawingMarks: adapter })
    await waitFor(() => expect(screen.queryByRole('button', { name: 'velho' }) === null).toBe(true))
    expect(resolvidas).toEqual([])
    expect((await persistence.listAllAssets()).length).toBe(2)
  })
})
