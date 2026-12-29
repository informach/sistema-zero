import { expect, test } from 'bun:test'
import { fireEvent, render, waitFor } from '@testing-library/react'
import { createEmptyProject } from '../../core/project'
import { StudioStoresContext } from '../../state/storesContext'
import { createStudioStores } from '../../state/studioStores'
import {
  type StudioSonoraLibraryAdapter,
  StudioSonoraLibraryProvider,
} from '../../studio/sonora-library'
import { SonoraItems } from './SonoraImport'

function painel(list: StudioSonoraLibraryAdapter['list']) {
  const stores = createStudioStores({ persistence: 'none' })
  stores.project.getState().hydrateProject(createEmptyProject('jogo', 'Sons'))
  const view = render(
    <StudioStoresContext.Provider value={stores}>
      <StudioSonoraLibraryProvider value={{ list, open: () => {} }}>
        <SonoraItems onBrought={() => {}} />
      </StudioSonoraLibraryProvider>
    </StudioStoresContext.Provider>,
  )
  return { view, assets: () => stores.project.getState().project?.assets ?? [] }
}
test('Sonora distingue falha de galeria vazia e cancela a consulta ao fechar', async () => {
  let chamado = 0
  let signal: AbortSignal | undefined
  const { view } = painel(async (options) => {
    signal = options?.signal
    if (!chamado++) throw Error('Sem rede')
    return []
  })
  await view.findByRole('alert')
  expect(view.queryByText(/Crie no Sonora/)).toBeNull()
  fireEvent.click(view.getByRole('button', { name: 'Atualizar lista' }))
  await view.findByText(/Crie no Sonora/)
  expect(view.queryByRole('alert')).toBeNull()
  view.unmount()
  expect(signal?.aborted).toBe(true)
})
test('Sonora traz a cópia local durante a falha e preserva o nome usado no jogo ao atualizar', async () => {
  let titulo = '🎵'
  const { view, assets } = painel(async (options) => {
    if (titulo === '🎵') options?.onIncomplete?.()
    return [
      {
        id: 'sonora:projeto:musica',
        project: titulo,
        name: titulo,
        role: 'music',
        audio: () =>
          new Blob(
            [
              Uint8Array.from(
                Buffer.from(
                  '524946462800000057415645666d7420100000000100020044ac000010b1020004001000646174610400000000000000',
                  'hex',
                ),
              ),
            ],
            { type: 'audio/wav' },
          ),
      },
    ]
  })
  await view.findByText(/Mostrando os sons deste aparelho/)
  fireEvent.click(view.getByRole('button', { name: 'Trazer' }))
  await waitFor(() => expect(assets().length).toBe(1))
  const antes = assets()[0]!
  expect(antes.name).toBe('musica')
  titulo = 'Outro nome'
  fireEvent.click(view.getByRole('button', { name: 'Atualizar lista' }))
  await view.findByText(titulo)
  expect(view.queryByText(/Mostrando os sons/)).toBeNull()
  fireEvent.click(view.getByRole('button', { name: 'Atualizar' }))
  await waitFor(() =>
    expect(view.getByRole('button', { name: 'Atualizar' }).hasAttribute('disabled')).toBe(false),
  )
  expect(assets()).toEqual([antes])
})
