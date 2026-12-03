import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { SupportProfileSelector } from '../src/components/kids/support-profile-selector'

test('família sem perfil de criança tem um caminho para os cursos dos pais no suporte', () => {
  render(
    <SupportProfileSelector
      profiles={[]}
      actorName="Equipe"
      familyName="Responsável"
      mode="readonly"
    />,
  )
  expect(screen.getByRole('link', { name: /Área dos pais/ }).getAttribute('href')).toBe('/pais')
  expect(screen.getByText(/não tem perfis de criança/)).toBeTruthy()
})

test('a área dos pais só é oferecida quando o suporte está em leitura', () => {
  render(
    <SupportProfileSelector
      profiles={[]}
      actorName="Equipe"
      familyName="Responsável"
      mode="write"
    />,
  )
  expect(screen.queryByRole('link', { name: /Área dos pais/ })).toBeNull()
  expect(screen.getByText(/Desative a edição/)).toBeTruthy()
})
