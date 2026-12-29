/**
 * A moldura do Família (17/12/2026) nunca veste o bloco de AULA: mesmo que um host embrulhe o
 * `<PintaLesson>` num chrome com `frame`, o editor da aula segue com a `.pin-bar` de sempre.
 */
import { beforeEach, describe, expect, it } from 'bun:test'
import { render, screen, waitFor } from '@testing-library/react'
import { COPY } from '../core/copy'
import { createPixelSpriteAsset } from '../core/project'
import type { PintaHostChrome } from '../core/types'
import { clearIdbMock } from '../testing/idbMock'

const { PintaLesson } = await import('./PintaLesson')
const { PintaHostChromeProvider } = await import('../components/hostChrome')
const { setPintaStorageNamespace } = await import('../state/persistence')

beforeEach(() => {
  clearIdbMock()
  setPintaStorageNamespace('')
})

describe('<PintaLesson> × moldura do Família', () => {
  it('com frame no chrome, a aula continua com a barra de sempre', async () => {
    const chrome: PintaHostChrome = {
      menu: null,
      status: null,
      back: null,
      account: null,
      frame: {
        tool: 'pinta',
        tools: [
          {
            key: 'pinta',
            nome: 'Pinta',
            descricao: 'Desenhos',
            href: '/pinta',
            colecao: 'Meus desenhos',
            acao: { nome: 'Ver desenho', icone: 'olho' },
          },
        ],
      },
    }
    const { container } = render(
      <PintaHostChromeProvider value={chrome}>
        <PintaLesson initialAsset={createPixelSpriteAsset({ name: 'nave', frameSize: 32 })} />
      </PintaHostChromeProvider>,
    )
    await waitFor(() => {
      expect(screen.getByRole('toolbar', { name: COPY.a11y.tools })).toBeTruthy()
    })
    expect(container.querySelector('header.pin-bar') === null).toBe(false)
    expect(container.querySelector('.sz-ed-top, .sz-ed-bar, .sz-ed-foot') === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Meus desenhos' }) === null).toBe(true)
  })
})
