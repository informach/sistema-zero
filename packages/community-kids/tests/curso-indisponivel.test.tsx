import { afterEach, expect, test } from 'bun:test'
import { cleanup } from '@testing-library/react'
import { SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import CursoIndisponivel from '../src/app/(app)/cursos/[slug]/not-found'
import { renderNaFaixa } from './support/plataforma'

afterEach(cleanup)

/** 403 e 404 dão o mesmo recado, e o caminho de volta vem só da lista de origens conhecidas. */
const aviso = (de: string) =>
  renderNaFaixa('construtor')(
    <SearchParamsContext.Provider value={new URLSearchParams({ de })}>
      <CursoIndisponivel />
    </SearchParamsContext.Provider>,
  )

test('o curso que não abre volta para a trilha de origem', () => {
  const id = '10000000-0000-4000-8000-123456789abc'
  const page = aviso(`trilha-${id}`)
  expect(page.getByRole('heading', { level: 1 }).textContent).toBe('Este curso não abre agora')
  const voltas = page.getAllByRole('link', { name: 'Voltar para a trilha' })
  expect(voltas.map((link) => link.getAttribute('href'))).toEqual(
    voltas.map(() => `/trilhas/${id}`),
  )
})

test('uma origem desconhecida não entra na mensagem nem nos links', () => {
  const page = aviso('https://fora.test')
  expect(page.container.innerHTML).not.toContain('fora.test')
  const links = page.getAllByRole('link').map((link) => link.getAttribute('href'))
  expect(new Set(links)).toEqual(new Set(['/trilhas']))
})
