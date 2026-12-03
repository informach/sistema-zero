import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  CreateScholarshipProgramCommandSchema,
  ScholarshipProgramViewSchema,
  UpdateScholarshipProgramCommandSchema,
} from '@sistemazero/core/scholarships'

if (typeof document === 'undefined') GlobalRegistrator.register()
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { cleanup, fireEvent, render, screen, waitFor } = await import('@testing-library/react')
const { useCommunityRequests } = await import('../src/components/admin/community-page')
const { ProgramDialog } = await import('../src/app/admin/bolsas/scholarship-dialogs')
const { operationKeeper, programInput } = await import('../src/app/admin/bolsas/scholarship-model')

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})
const library = {
  id: 'a0000000-0000-4000-8000-000000000002',
  slug: 'matematica-criativa',
  title: 'Matemática criativa',
}
const base = {
  name: 'Bolsa de criação',
  criteria: 'Critérios educacionais do programa',
  eligibility: 'Famílias',
  periodMonths: 6,
  maxRenewals: 0,
}
const input = programInput({ ...base, preset: 'plan' })
const program = ScholarshipProgramViewSchema.parse({
  id: 'a0000000-0000-4000-8000-000000000001',
  owner: { kind: 'platform' },
  ...input,
  scope: { ...input.scope, benefits: { ...input.scope.benefits, familyProfileCapacity: 1 } },
  state: 'draft',
  version: 1,
  budgets: [],
  counts: { pending: 0, active: 0 },
  createdAt: '2027-01-10T15:00:00.000Z',
  updatedAt: '2027-01-10T15:00:00.000Z',
})

function Harness({ editing = false }: { editing?: boolean }) {
  const requests = useCommunityRequests('kids')
  return (
    <ProgramDialog
      program={editing ? program : null}
      send={requests.send}
      keep={operationKeeper()}
      onClose={() => {}}
      onDone={() => {}}
    />
  )
}

function fillNewProgram() {
  fireEvent.change(screen.getByLabelText('Nome que a família vê'), { target: { value: base.name } })
  fireEvent.change(screen.getByLabelText('Critérios educacionais'), {
    target: { value: base.criteria },
  })
  fireEvent.change(screen.getByLabelText('Quem pode receber'), {
    target: { value: base.eligibility },
  })
}

describe('P1-09: programa de bolsas no formulário real', () => {
  test('editar apenas o nome mantém a cobertura fora dos presets e não consulta catálogo', async () => {
    const sent: unknown[] = []
    globalThis.fetch = Object.assign(
      async (_path: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method !== 'PATCH') throw new Error('Consulta inesperada')
        sent.push(JSON.parse(String(init.body)))
        return Response.json({})
      },
      { preconnect: originalFetch.preconnect },
    )
    render(<Harness editing />)
    fireEvent.change(screen.getByLabelText('Nome que a família vê'), {
      target: { value: 'Nome atualizado' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(sent).toHaveLength(1))
    const body = UpdateScholarshipProgramCommandSchema.parse(sent[0]).program
    expect(body.name).toBe('Nome atualizado')
    expect(body.scope).toEqual(program.scope)
  })

  test('catálogo tem erro e retomada; uma biblioteca nova é selecionada pelo título e salva com id e slug', async () => {
    let fail = true
    const sent: unknown[] = []
    globalThis.fetch = Object.assign(
      async (_path: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === 'POST') {
          sent.push(JSON.parse(String(init.body)))
          return Response.json({})
        }
        return fail
          ? Response.json(
              { error: { code: 'UNAVAILABLE', message: 'Indisponível' } },
              { status: 503 },
            )
          : Response.json({ items: [library], nextCursor: null })
      },
      { preconnect: originalFetch.preconnect },
    )
    render(<Harness />)
    fillNewProgram()
    fireEvent.change(screen.getByLabelText('O que a bolsa cobre'), { target: { value: 'library' } })
    await screen.findByText('Não conseguimos consultar as bibliotecas publicadas.')
    fireEvent.click(screen.getByRole('button', { name: 'Criar programa' }))
    expect(sent).toEqual([])
    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await screen.findByRole('option', { name: library.title })
    fireEvent.change(screen.getByLabelText('Biblioteca publicada'), {
      target: { value: library.id },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Criar programa' }))
    await waitFor(() => expect(sent).toHaveLength(1))
    const body = CreateScholarshipProgramCommandSchema.parse(sent[0]).program
    expect(body.scope.libraryId).toBe(library.id)
    expect(body.scope.benefits.library).toBe(library.slug)
    expect(screen.queryByPlaceholderText('00000000-0000-4000-8000-000000000000')).toBe(null)
  })
})
