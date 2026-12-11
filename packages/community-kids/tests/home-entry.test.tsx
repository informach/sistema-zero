import { afterEach, expect, mock, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { homeModel } from '../src/lib/home-model'
import { emptyHome, homeCreation } from './fixtures/home-data'

const navigation = await import('next/navigation')
const refresh = mock(() => {})
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh }) }))
const { HomeEntry } = await import('../src/components/kids/home/home-entry')
afterEach(() => {
  cleanup()
  refresh.mockClear()
})

test('as sete faixas têm entrada inicial utilizável sem avatar ou questionário', () => {
  for (const band of AGE_BANDS) {
    const view = render(<HomeEntry band={band} model={homeModel(emptyHome())} />)
    expect(view.getByRole('link', { name: 'Começar a criar' }).getAttribute('href')).toBe('/pinta')
    expect(view.queryByText(/0%|0 de|crie seu avatar/i)).toBeNull()
    cleanup()
  }
})
test('retomar abre o trabalho identificado e oferece um resumo consultável', () => {
  const model = homeModel({
    ...emptyHome(),
    creations: [{ items: [homeCreation], complete: true }],
  })
  const view = render(<HomeEntry band="explorador" model={model} />)
  expect(view.getByRole('link', { name: 'Continuar' }).getAttribute('href')).toBe(homeCreation.href)
  expect(view.getByText('Relembrar por onde continuar')).toBeTruthy()
})
test('falha de leitura tem recuperação e não afirma que o aluno não criou nada', () => {
  const view = render(
    <HomeEntry band={null} model={homeModel({ ...emptyHome(), attempts: null })} />,
  )
  expect(view.getByRole('status').textContent).toContain('Não conseguimos consultar')
  fireEvent.click(view.getByRole('button', { name: 'Tentar de novo' }))
  expect(refresh).toHaveBeenCalledTimes(1)
  expect(view.queryByText(/você ainda não criou|sua primeira criação/i)).toBeNull()
})
test('trabalhos locais têm caminho para as galerias sem exigir envio à conta', () => {
  const view = render(<HomeEntry band="realizador" model={homeModel(emptyHome())} />)
  expect(view.getByText(/Trabalhos que estão só neste aparelho/)).toBeTruthy()
  expect(
    view.getByRole('link', { name: 'Ver minhas criações e ferramentas' }).getAttribute('href'),
  ).toBe('/criar')
})
