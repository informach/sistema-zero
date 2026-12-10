import { expect, test } from 'bun:test'
import {
  isPensaCheckpointWrite,
  PENSA_SOURCE_PAUSE_RETRIES,
  sendPensaWithSourcePause,
} from '../src/lib/pensa-restore-pending'

/**
 * Virada, lote V2: na pausa da fonte das criações, a cópia e a restauração do jogo recebem 503
 * `CREATION_SOURCE_MIGRATING` com `retry-after`. O pedido pendente volta sozinho depois da espera,
 * pelo mesmo envio (o mesmo corpo, com o mesmo `requestId`). A pausa não lê nem grava a marca da
 * restauração deste aparelho: ela só nasce da resposta que confirma.
 */
const PROJECT = '11111111-1111-4111-8111-111111111111'
const CHECKPOINT = '22222222-2222-4222-8222-222222222222'
const COPY = `/projects/${PROJECT}/checkpoints`
const RESTORE = `${COPY}/${CHECKPOINT}/restore`

function migrating(retryAfter?: string) {
  return new Response(
    JSON.stringify({ error: { code: 'CREATION_SOURCE_MIGRATING', message: 'Pausa.' } }),
    {
      status: 503,
      headers: {
        'content-type': 'application/json',
        ...(retryAfter === undefined ? {} : { 'retry-after': retryAfter }),
      },
    },
  )
}
function ok() {
  return new Response(JSON.stringify({ project: { id: PROJECT } }), { status: 200 })
}

test('só a cópia e a restauração esperam a pausa', () => {
  expect(isPensaCheckpointWrite(COPY, 'POST')).toBe(true)
  expect(isPensaCheckpointWrite(RESTORE, 'POST')).toBe(true)
  expect(isPensaCheckpointWrite(COPY, 'GET')).toBe(false)
  expect(isPensaCheckpointWrite(`/projects/${PROJECT}`, 'POST')).toBe(false)
  expect(isPensaCheckpointWrite(`/projects/${PROJECT}/checkpoints/x/restore`, 'POST')).toBe(false)
})

test('a restauração na pausa espera o retry-after e manda o mesmo pedido de novo', async () => {
  const waits: number[] = []
  const sent: string[] = []
  const body = JSON.stringify({ requestId: CHECKPOINT })
  const responses = [migrating('7'), ok()]
  const response = await sendPensaWithSourcePause(
    RESTORE,
    'POST',
    async () => {
      sent.push(body)
      return responses.shift() as Response
    },
    async (ms) => {
      waits.push(ms)
    },
  )
  expect(response.status).toBe(200)
  expect(waits).toEqual([7000])
  expect(sent).toEqual([body, body])
})

test('sem retry-after espera 30 s; um retry-after enorme fica em 30 s; zero vira 1 s', async () => {
  for (const [header, wait] of [
    [undefined, 30_000],
    ['3600', 30_000],
    ['0', 1000],
  ] as const) {
    const waits: number[] = []
    const responses = [migrating(header), ok()]
    await sendPensaWithSourcePause(
      COPY,
      'POST',
      async () => responses.shift() as Response,
      async (ms) => {
        waits.push(ms)
      },
    )
    expect({ header, waits }).toEqual({ header, waits: [wait] })
  }
})

test('depois das tentativas, a recusa chega com o corpo intacto; outro 503 e outra rota não esperam', async () => {
  let sent = 0
  const final = await sendPensaWithSourcePause(
    COPY,
    'POST',
    async () => {
      sent += 1
      return migrating('1')
    },
    async () => {},
  )
  expect(sent).toBe(PENSA_SOURCE_PAUSE_RETRIES + 1)
  expect(final.status).toBe(503)
  expect(await final.json()).toMatchObject({ error: { code: 'CREATION_SOURCE_MIGRATING' } })
  for (const [path, response] of [
    [COPY, new Response(JSON.stringify({ error: { code: 'OTHER' } }), { status: 503 })],
    [`/projects/${PROJECT}`, migrating('1')],
  ] as const) {
    let calls = 0
    const result = await sendPensaWithSourcePause(
      path,
      'POST',
      async () => {
        calls += 1
        return response
      },
      async () => {
        throw new Error('não espera')
      },
    )
    expect({ path, calls, status: result.status }).toEqual({ path, calls: 1, status: 503 })
  }
})
