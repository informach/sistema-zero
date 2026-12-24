/** A galeria "Meus modelos" do Explorador (24/12/2026), no `MoldaApp` inteiro. */
import { beforeEach, expect, test } from 'bun:test'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryPersistence } from '../../../state/memoryPersistence'
import { resetMoldaPersistenceForTests } from '../../../state/persistence'
import { makeModel } from '../../../testing/fixtures'
import { MoldaApp } from '../../MoldaApp'

beforeEach(resetMoldaPersistenceForTests)

const clicar = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
async function galeria(assets: Parameters<typeof createMemoryPersistence>[0]) {
  const persistence = createMemoryPersistence(assets)
  render(
    <MoldaApp
      persistence={persistence}
      adapter={{ presentation: creatorPedagogicalPresentation('molda', 'explorador') }}
    />,
  )
  await waitFor(() =>
    expect(document.querySelector('.xg-comecos, .xg-primeiros') !== null).toBe(true),
  )
  return persistence
}

test('Continuar, os começos e o nome lido como a criança escreve', async () => {
  await galeria([{ ...makeModel(), name: 'casa-da-praia' }])
  expect(screen.getByRole('heading', { level: 1, name: 'Meus modelos' }) !== null).toBe(true)
  expect(screen.getByRole('button', { name: 'Continuar Casa da praia' }) !== null).toBe(true)
  expect(screen.getByRole('button', { name: 'Começar do zero' }) !== null).toBe(true)
  expect(screen.getByRole('button', { name: 'Mudar um pronto' }) !== null).toBe(true)
})

test('vazia: a primeira vez, com os dois começos', async () => {
  await galeria([])
  expect(document.querySelector('.xg-primeiros') !== null).toBe(true)
  expect(screen.getByRole('button', { name: 'Escolher um: Mudar um pronto' }) !== null).toBe(true)
})

test('começar do zero: um modelo com nome escolhido', async () => {
  const persistence = await galeria([makeModel()])
  clicar('Começar do zero')
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: /^Um modelo/ }) !== null).toBe(true),
  )
  clicar(/^Um modelo/)
  const janela = await screen.findByRole('dialog')
  fireEvent.change(within(janela).getByLabelText('Ou do seu jeito'), {
    target: { value: 'Casa do gato' },
  })
  fireEvent.click(janela.querySelector('button[type="submit"]') as HTMLButtonElement)
  await waitFor(async () =>
    expect((await persistence.loadAll()).map(({ name }) => name).sort()).toEqual([
      'casa-do-gato',
      'nave',
    ]),
  )
})
