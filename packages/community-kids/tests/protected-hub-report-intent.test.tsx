import { afterEach, expect, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useKidsSpaceReport } from '../src/components/kids/use-kids-space-report'

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
  cleanup()
})
function Form() {
  const { onReport, report } = useKidsSpaceReport()
  return (
    <>
      <button onClick={() => onReport('threads', '7d3a5b07-8cab-4508-873f-11c44088e137')}>
        Abrir
      </button>
      {report.reportOpen && (
        <>
          <input
            aria-label="Relato"
            readOnly={report.reportReasonLocked}
            value={report.reportReason}
            onChange={(e) => report.onReportReasonChange(e.target.value)}
          />
          <button onClick={() => report.onSubmitReport()} disabled={report.reportBusy}>
            Enviar
          </button>
          <button onClick={report.onCloseReport}>Fechar</button>
        </>
      )}
    </>
  )
}
test('resposta perdida mantém mesma chave e texto no retry; novo relato explícito tem outra intenção', async () => {
  const commands: unknown[] = []
  let fail = true
  globalThis.fetch = Object.assign(
    async (_url: RequestInfo | URL, init?: RequestInit) => {
      if (typeof init?.body !== 'string') throw new Error('Corpo ausente')
      commands.push(JSON.parse(init.body))
      return fail
        ? Response.json({ error: { message: 'Envio não confirmado' } }, { status: 503 })
        : Response.json({ received: true }, { status: 201 })
    },
    { preconnect: realFetch.preconnect },
  )
  render(<Form />)
  fireEvent.click(screen.getByText('Abrir'))
  fireEvent.change(screen.getByLabelText('Relato'), { target: { value: 'Relato privado' } })
  await act(async () => {
    fireEvent.click(screen.getByText('Enviar'))
  })
  expect(screen.getByLabelText('Relato').hasAttribute('readonly')).toBe(true)
  fireEvent.change(screen.getByLabelText('Relato'), { target: { value: 'Texto alterado' } })
  fail = false
  await act(async () => {
    fireEvent.click(screen.getByText('Enviar'))
  })
  expect(commands).toHaveLength(2)
  expect(commands[0]).toEqual(commands[1])
  expect(commands[0]).toMatchObject({ reason: 'Relato privado' })
  expect(screen.queryByLabelText('Relato')).toBeNull()
  fireEvent.click(screen.getByText('Abrir'))
  fireEvent.change(screen.getByLabelText('Relato'), { target: { value: 'Novo relato' } })
  await act(async () => {
    fireEvent.click(screen.getByText('Enviar'))
  })
  const a = commands[0],
    b = commands[2]
  if (
    !a ||
    !b ||
    typeof a !== 'object' ||
    typeof b !== 'object' ||
    !('operationId' in a) ||
    !('operationId' in b)
  )
    throw new Error('Intenção ausente')
  expect(typeof a.operationId).toBe('string')
  expect(typeof b.operationId).toBe('string')
  expect(a.operationId).not.toBe(b.operationId)
})
