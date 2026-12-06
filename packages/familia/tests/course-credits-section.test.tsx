import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { FamilyAccountCourseCreditsView } from '@sistemazero/core/commerce/family-order'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { CourseCreditsSection } from '../src/components/familia/account/course-credits-section'

/**
 * "Crédito dos seus cursos avulsos" na Conta › Compras: a lista vem do BFF, autorizar pede
 * confirmação e manda a conta da página (`x-sz-viewer`) com só o curso escolhido.
 */
const originalFetch = globalThis.fetch
const viewer = '33333333-aaaa-4333-8333-333333333333'
const course = {
  sourcePaymentId: '55555555-aaaa-4555-8555-555555555555',
  name: 'Transformando o vilão em aliado',
  accessEndsAt: null,
  authorized: false,
}
type Call = { path: string; method: string; viewer: string | null; body: unknown }
let calls: Call[] = []

function install(listBody: FamilyAccountCourseCreditsView | null, changeStatus = 200) {
  calls = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers)
      calls.push({
        path: String(input),
        method: init?.method ?? 'GET',
        viewer: headers.get('x-sz-viewer'),
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
      })
      if (!listBody)
        return Response.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
      if (String(input).endsWith('/autorizar')) {
        if (changeStatus !== 200)
          return Response.json(
            { error: { code: 'NOT_ALLOWED', message: 'O crédito deste curso já foi usado.' } },
            { status: changeStatus },
          )
        return Response.json({ ...listBody, courses: [{ ...course, authorized: true }] })
      }
      if (String(input).endsWith('/deixar-de-autorizar')) return Response.json(listBody)
      return Response.json(listBody)
    }),
    { preconnect: originalFetch.preconnect },
  )
}

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('crédito do curso na Conta', () => {
  test('autoriza depois de confirmar, só com o curso pedido, e oferece desfazer', async () => {
    install({ otherAdult: true, courses: [course] })
    render(<CourseCreditsSection viewerId={viewer} />)
    expect(await screen.findByText('Crédito dos seus cursos avulsos')).toBeTruthy()
    expect(screen.getByText('Sem autorização para novos pedidos')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Autorizar' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/primeira cobrança da assinatura/)).toBeTruthy()
    expect(calls.filter((call) => call.method === 'POST')).toHaveLength(0)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Autorizar' }))
    await waitFor(() =>
      expect(screen.queryByText('Autorizado para o outro adulto') !== null).toBe(true),
    )
    expect(calls.find((call) => call.method === 'POST')).toEqual({
      path: '/api/familia/conta/creditos-de-curso/autorizar',
      method: 'POST',
      viewer,
      body: { sourcePaymentId: course.sourcePaymentId },
    })
    expect(screen.getByRole('button', { name: 'Deixar de autorizar' })).toBeTruthy()
  })

  test('sem o outro adulto confirmado: os cursos aparecem, sem botão', async () => {
    install({ otherAdult: false, courses: [course] })
    render(<CourseCreditsSection viewerId={viewer} />)
    expect(await screen.findByText(/Quando o outro adulto estiver confirmado/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Autorizar' }) === null).toBe(true)
  })

  test('sem curso avulso a seção não aparece; leitura que falha mostra o aviso', async () => {
    install({ otherAdult: true, courses: [] })
    const { container, unmount } = render(<CourseCreditsSection viewerId={viewer} />)
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(container.textContent).toBe('')
    unmount()
    install(null)
    render(<CourseCreditsSection viewerId={viewer} />)
    expect(await screen.findByText('Não conseguimos conferir os seus cursos agora.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
  })
})
