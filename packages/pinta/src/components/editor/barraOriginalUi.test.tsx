/**
 * O editor original no Kids: a moldura, a barra e os instrumentos são as peças da plataforma, com
 * tudo o que o editor já fazia. O desenho confere-se em navegador (`galerias-de-verdade-browser`).
 */
import { beforeEach, describe, expect, it } from 'bun:test'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../core/copy'
import {
  createPixelSpriteAsset,
  createTilemapAsset,
  createTilesetAsset,
  type PintaAsset,
} from '../../core/project'
import type { PintaHostAdapter } from '../../core/types'
import { clearIdbMock } from '../../testing/idbMock'

const { PintaApp } = await import('../PintaApp')
const { setPintaStorageNamespace } = await import('../../state/persistence')
const { createMemoryPersistence } = await import('../../state/memoryPersistence')

beforeEach(() => {
  clearIdbMock()
  setPintaStorageNamespace('')
})

type Faixa = Parameters<typeof creatorPedagogicalPresentation>[1]
async function abrir(asset: PintaAsset, faixa: Faixa, adapter: PintaHostAdapter = {}, outros = []) {
  render(
    <PecasDoKids>
      <PintaApp
        persistence={createMemoryPersistence([asset, ...outros])}
        adapter={{
          presentation: creatorPedagogicalPresentation('pinta', faixa),
          initialAssetId: asset.id,
          ...adapter,
        }}
      />
    </PecasDoKids>,
  )
  await screen.findByRole('button', { name: COPY.editor.undo })
}
const botao = (name: string | RegExp) => screen.getByRole('button', { name })

describe('o editor original com as peças do Kids', () => {
  it('Realizador: a barra comum, o tamanho e os atalhos em cima da folha e "Ver desenho"', async () => {
    await abrir(createPixelSpriteAsset({ name: 'nave', frameSize: 32 }), 'realizador')
    expect(document.querySelector('.pin-original .kz-editor')).not.toBeNull()
    expect(document.querySelector('.pin-bar')).toBeNull()
    for (const nome of ['Voltar', 'Carinhas', 'Baixar', 'Refazer']) expect(botao(nome)).toBeTruthy()

    const linha = screen.getByRole('group', { name: 'O desenho inteiro' })
    fireEvent.click(within(linha).getByRole('button', { name: COPY.shortcuts.button }))
    expect(screen.getByRole('dialog', { name: COPY.shortcuts.title })).toBeTruthy()
    expect(
      within(linha).getByRole('button', { name: COPY.editor.resize.button(32, 32) }),
    ).toBeTruthy()

    fireEvent.click(botao('Ver desenho'))
    expect(await screen.findByRole('button', { name: 'Continuar o desenho' })).toBeTruthy()
  })

  it('os instrumentos têm a cor, a palavra e a tecla, e o escolhido fica marcado', async () => {
    await abrir(createPixelSpriteAsset({ name: 'nave', frameSize: 32 }), 'realizador')
    const caixa = screen.getByRole('toolbar', { name: COPY.a11y.tools })
    const lapis = within(caixa).getByRole('button', { name: COPY.tools.pencil })
    expect(lapis.className).toContain('kz-instrumento')
    expect(lapis.textContent).toContain(COPY.tools.pencil)
    expect(lapis.getAttribute('aria-pressed')).toBe('true')
    const borracha = within(caixa).getByRole('button', { name: COPY.tools.eraser })
    fireEvent.click(borracha)
    expect(borracha.getAttribute('aria-pressed')).toBe('true')
  })

  it('o mapa do Construtor: "Pronto!" guarda e volta, com tamanho e atalhos em "Mais opções"', async () => {
    const pecas = createTilesetAsset({ name: 'pecas', tileSize: 16 })
    const jogou: string[] = []
    const mapa = createTilemapAsset({ name: 'ilha', tilesetId: pecas.id, cols: 4, rows: 3 })
    await abrir(
      mapa,
      'construtor',
      {
        sendGameToStudio: async () => {
          jogou.push('jogou')
          return { ok: true }
        },
      },
      [pecas] as never,
    )
    expect(botao(COPY.tiles.playMap)).toBeTruthy()
    fireEvent.click(botao('Mais opções'))
    const mais = screen.getByRole('complementary', { name: 'Mais opções' })
    expect(within(mais).getByRole('button', { name: /^Tamanho/ })).toBeTruthy()
    fireEvent.click(within(mais).getByRole('button', { name: COPY.shortcuts.button }))
    expect(screen.getByRole('dialog', { name: COPY.shortcuts.title })).toBeTruthy()
    fireEvent.click(botao('Pronto!'))
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Pronto!' }) === null).toBe(true)
    })
  })
})
