import { afterEach, expect, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'
import { PlatformWelcome } from '../src/components/kids/home/platform-welcome'

afterEach(cleanup)

test('sem curso, há um caminho para começar e ajuda, sem exigir avatar', () => {
  const view = render(
    <PlatformWelcome band="faisca" hasCourseActivity={false} courses={[]} tracks={null} />,
  )
  expect(view.getByRole('link', { name: 'Abrir Aprender' }).getAttribute('href')).toBe('/trilhas')
  expect(view.getByRole('link', { name: 'Me ajuda' }).getAttribute('href')).toBe('/como-fazer')
  expect(view.queryByText(/0%|0 de|crie seu avatar/i)).toBeNull()
})

test('um curso iniciado não recebe o convite de início', () => {
  const view = render(
    <PlatformWelcome band="inventor" hasCourseActivity={true} courses={[]} tracks={null} />,
  )
  expect(view.container.childElementCount).toBe(0)
})

test('Realizador tem linguagem adulta e mantém acesso às criações existentes', () => {
  const view = render(
    <PlatformWelcome band="realizador" hasCourseActivity={false} courses={[]} tracks={null} />,
  )
  expect(view.getByRole('heading', { name: 'O que você quer desenvolver agora?' })).toBeTruthy()
  expect(
    view.getByRole('link', { name: 'Ver minhas criações e ferramentas' }).getAttribute('href'),
  ).toBe('/criar')
})

test('faixa indisponível usa entrada neutra', () => {
  const view = render(
    <PlatformWelcome band={null} hasCourseActivity={false} courses={[]} tracks={null} />,
  )
  expect(view.getByRole('heading', { name: 'Escolha por onde começar' })).toBeTruthy()
  expect(view.queryByText('Vamos criar alguma coisa?')).toBeNull()
})
