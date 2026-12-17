import { afterEach, expect, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'
import { SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import CursoIndisponivel from '../src/app/(app)/cursos/[slug]/not-found'

afterEach(cleanup)

function aviso(de: string) {
  return render(
    <SearchParamsContext.Provider value={new URLSearchParams({ de })}>
      <CursoIndisponivel />
    </SearchParamsContext.Provider>,
  )
}

test('o curso indisponível permite voltar às bibliotecas da trilha de origem', () => {
  const id = '10000000-0000-4000-8000-123456789abc'
  const page = aviso(`trilha-${id}`)
  expect(page.getByRole('heading').textContent).toBe('Esta parte não está disponível agora')
  expect(page.getByRole('link', { name: 'Voltar à trilha' }).getAttribute('href')).toBe(
    `/trilhas/${id}`,
  )
})

test('uma origem desconhecida não entra na mensagem nem no link de volta', () => {
  const page = aviso('https://fora.test')
  expect(page.container.textContent).not.toContain('fora.test')
  expect(page.getByRole('link').getAttribute('href')).toBe('/trilhas')
})
