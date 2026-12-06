import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'

/**
 * A2, telas G8 e G9 (happy-dom): a prévia da planilha (conferir e salvar) e os alunos com a
 * matrícula (abrir o acesso, mudar de turma, encerrar). O fetch é dublê.
 */
const pushes: string[] = []
const refreshes: number[] = []
// O `mock.module` de um arquivo vale no processo inteiro do `bun test`, e o registro do módulo
// guarda os nomes do primeiro dublê: um dublê sem `notFound` e `redirect` quebrava o arquivo
// seguinte que os importa. Por isso o dublê leva todos os nomes do módulo de verdade e é
// devolvido ao terminar (a receita do community-kids).
const previousNavigation = { ...(await import('next/navigation')) }
mock.module('next/navigation', () => ({
  ...previousNavigation,
  useRouter: () => ({
    refresh: () => refreshes.push(1),
    push: (href: string) => pushes.push(href),
    replace() {},
  }),
  usePathname: () => '/alunos',
}))
afterAll(() => {
  mock.module('next/navigation', () => previousNavigation)
})
const posts: Array<{ url: string; body: unknown }> = []
let replies: Array<{ status: number; body: unknown }> = []
const realFetch = globalThis.fetch
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  posts.push({ url: String(url), body: init?.body ? JSON.parse(String(init.body)) : null })
  const next = replies.shift() ?? { status: 200, body: {} }
  return Response.json(next.body, { status: next.status })
}) as typeof fetch
afterAll(() => {
  globalThis.fetch = realFetch
})

const { ImportarView } = await import('../src/components/screens/importar-screen')
const { AlunosView } = await import('../src/components/screens/alunos-screen')
const { importCounts, rowOutcome, SCHOOL_IMPORT_TEMPLATE } = await import(
  '../src/lib/school-import-view'
)
const { parseSchoolImportCsv } = await import('@sistemazero/core/institutions')
const data = await import('./fixtures/escola-data')

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

beforeEach(() => {
  posts.length = 0
  replies = []
  pushes.length = 0
  refreshes.length = 0
})

describe('A2: G8, importar alunos', () => {
  test('as contas e as frases da prévia; a planilha modelo é lida pela régua do core', () => {
    expect(importCounts(data.importBatch)).toEqual({ ready: 2, noEmail: 1, already: 0, fix: 2 })
    expect(rowOutcome(data.importBatch.rows[1]!).label).toBe('Perfil da escola')
    expect(rowOutcome(data.importBatch.rows[3]!).label).toBe('Turma não existe')
    const parsed = parseSchoolImportCsv(SCHOOL_IMPORT_TEMPLATE, { today: '2027-03-10' })
    expect(parsed.ok).toBe(true)
    if (parsed.ok) {
      expect(parsed.ignoredColumns).toEqual([])
      expect(parsed.rows.length).toBe(2)
    }
  })

  test('a prévia mostra o que pede atenção, troca para todas e salva', async () => {
    render(
      <ImportarView
        data={{
          hasYear: true,
          batch: data.importBatch,
          batchRead: true,
          ignored: ['Turno'],
          seats: null,
        }}
      />,
    )
    expect(screen.getByText('Colunas ignoradas: Turno.')).toBeTruthy()
    expect(screen.getByText('31/02/2016')).toBeTruthy()
    expect(screen.queryByText('Theo Almeida Costa') === null).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Todas · 4' }))
    expect(screen.getByText('Theo Almeida Costa')).toBeTruthy()
    expect(screen.getByText('Estuda com o crachá. A família assume pelo bilhete.')).toBeTruthy()
    replies = [{ status: 200, body: { batch: { status: 'aplicada' } } }]
    fireEvent.click(screen.getByRole('button', { name: 'Salvar 2 alunos' }))
    await flush()
    expect(posts[0]?.url).toBe(`/api/escola/planilhas/${data.importBatch.id}/salvar`)
    expect(refreshes.length).toBe(1)
  })

  test('mandar a planilha abre a prévia no endereço; a recusa aparece em texto', async () => {
    render(
      <ImportarView
        data={{ hasYear: true, batch: null, batchRead: true, ignored: [], seats: null }}
      />,
    )
    const input = screen.getByLabelText('Arquivo CSV da secretaria') as HTMLInputElement
    replies = [
      {
        status: 400,
        body: { error: { code: 'SCHOOL_INVALID', message: 'A planilha não tem a coluna turma.' } },
      },
    ]
    fireEvent.change(input, {
      target: { files: [new File(['nome;nascimento\n'], 'alunos.csv', { type: 'text/csv' })] },
    })
    await flush()
    await flush()
    expect(screen.getByRole('alert').textContent).toBe('A planilha não tem a coluna turma.')
    replies = [
      { status: 201, body: { batch: { id: data.importBatch.id }, ignoredColumns: ['Turno'] } },
    ]
    fireEvent.change(input, {
      target: {
        files: [new File(['nome;turma;nascimento\n'], 'alunos.csv', { type: 'text/csv' })],
      },
    })
    await flush()
    await flush()
    expect(posts.at(-1)).toEqual({
      url: '/api/escola/planilhas',
      body: { fileName: 'alunos.csv', csv: 'nome;turma;nascimento\n' },
    })
    expect(pushes).toEqual([`/alunos/importar?planilha=${data.importBatch.id}&ignoradas=Turno`])
  })

  test('sem ano letivo, o caminho é criar as turmas', () => {
    render(
      <ImportarView
        data={{ hasYear: false, batch: null, batchRead: true, ignored: [], seats: null }}
      />,
    )
    expect(screen.getByText('Crie o ano letivo e as turmas antes')).toBeTruthy()
  })
})

describe('A2: G9, alunos e famílias', () => {
  const base = {
    students: data.students,
    counts: { solicitada: 1, ativa: 3, arquivada: 1 },
    nextCursor: null,
    classes: data.classes,
    filter: 'abertas' as const,
    classId: null,
    selectedId: null,
  }

  test('a lista com a matrícula em texto e os filtros com as contagens', () => {
    render(<AlunosView data={base} />)
    expect(screen.getByText('4 alunos · 1 esperando o acesso')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Esperando o acesso · 1' }).getAttribute('href')).toBe(
      '/alunos?situacao=solicitada',
    )
    expect(screen.getAllByText('Ativa desde 02/02').length).toBe(3)
    expect(screen.getByText('Crachá: Bruno T.')).toBeTruthy()
    expect(
      screen.getByText('Escolha um aluno na lista para ver a matrícula e o que dá para fazer.'),
    ).toBeTruthy()
  })

  test('o aluno esperando o acesso: abrir o acesso', async () => {
    const bruno = data.students[1]!
    render(<AlunosView data={{ ...base, selectedId: bruno.registrationId }} />)
    expect(screen.getByRole('heading', { name: 'Bruno Tavares' })).toBeTruthy()
    replies = [{ status: 200, body: { student: {} } }]
    fireEvent.click(screen.getByRole('button', { name: 'Abrir o acesso' }))
    await flush()
    expect(posts[0]?.url).toBe(`/api/escola/matriculas/${bruno.enrollment?.id}/ativar`)
    expect(screen.getByText('O acesso de Bruno foi aberto.')).toBeTruthy()
  })

  test('o aluno ativo: reimprimir o crachá, mudar de turma e encerrar com confirmação', async () => {
    const theo = data.students[4]!
    render(<AlunosView data={{ ...base, selectedId: theo.registrationId }} />)
    expect(screen.getByText('Desligada (5º ano)')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Reimprimir crachá' }).getAttribute('href')).toBe(
      `/alunos/impressos?turma=${data.T5B}&alunos=${theo.enrollment?.id}`,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Mudar de turma' }))
    fireEvent.change(screen.getByLabelText('Nova turma de Theo'), { target: { value: data.T5A } })
    replies = [{ status: 200, body: { student: {} } }]
    fireEvent.click(screen.getByRole('button', { name: 'Mudar' }))
    await flush()
    expect(posts[0]).toEqual({
      url: `/api/escola/matriculas/${theo.enrollment?.id}/mudar`,
      body: { classId: data.T5A },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Encerrar matrícula' }))
    expect(screen.getByText('Encerrar a matrícula de Theo e liberar a vaga hoje?')).toBeTruthy()
    replies = [
      {
        status: 409,
        body: { error: { code: 'SCHOOL_CONFLICT', message: 'A matrícula já foi encerrada.' } },
      },
    ]
    fireEvent.click(screen.getByRole('button', { name: 'Sim, encerrar' }))
    await flush()
    expect(screen.getByRole('alert').textContent).toBe('A matrícula já foi encerrada.')
  })

  test('sem alunos e com a lista fora do ar', () => {
    const { unmount } = render(
      <AlunosView
        data={{ ...base, students: [], counts: { solicitada: 0, ativa: 0, arquivada: 0 } }}
      />,
    )
    expect(screen.getByText('Nenhum aluno ainda')).toBeTruthy()
    unmount()
    render(<AlunosView data={{ ...base, students: null, counts: null }} />)
    expect(screen.getByText('Os alunos não carregaram agora.')).toBeTruthy()
  })
})
