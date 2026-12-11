import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'

const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({ refresh: () => {}, push: () => {} }),
}))
const { RecadosClient } = await import('../src/app/(app)/recados/recados-client')
afterEach(cleanup)

const conversa = {
  id: 't1',
  title: 'Seu jogo da porta',
  contextType: 'studio_submission',
  unread: true,
  lastMessagePreview: 'Ficou muito bom!',
  lastMessageRole: 'teacher',
  lastMessageAt: '2026-12-11T10:00:00Z',
} as never

test('na faixa, cada conversa é um cartão com o tipo, o "Novo" e quem falou por último', () => {
  const view = render(
    <RecadosClient initialThreads={[conversa]} initialNextCursor={null} visual="explorador" />,
  )
  const link = view.getByRole('link', { name: /Seu jogo da porta/ })
  expect(link.className).toContain('fx-carta')
  expect(link.textContent).toContain('Novo')
  expect(link.textContent).toContain('A equipe: Ficou muito bom!')
})

test('na faixa, sem conversa: o Zappy e o Continuar criando', () => {
  const view = render(
    <RecadosClient initialThreads={[]} initialNextCursor={null} visual="faisca" />,
  )
  expect(view.getByText('Tudo tranquilo por aqui')).toBeTruthy()
  expect(view.getByRole('link', { name: /Continuar criando/ }).getAttribute('href')).toBe('/criar')
})

test('sem faixa, a lista de sempre', () => {
  const view = render(<RecadosClient initialThreads={[conversa]} initialNextCursor={null} />)
  expect(view.getByRole('link', { name: /Seu jogo da porta/ }).className).toContain('kids-carta')
})
