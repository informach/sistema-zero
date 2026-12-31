import { expect, mock, test } from 'bun:test'
import {
  causalCreationIndex,
  causalIndexCursor,
  ownCreationIndex,
} from '../src/lib/own-creation-index'
import { retryCreationList } from '../src/lib/retry-creation-list'

test('a fonte canônica substitui os metadados antigos, mesmo se eles ainda existirem', async () => {
  const native = mock(async () => ({
    status: 200,
    body: { items: [{ itemId: 'novo', name: 'Criação na geração atual' }], nextCursor: null },
  }))
  const result = await ownCreationIndex(
    async () => ({
      status: 200,
      body: {
        creationSource: 'canonical_subject',
        items: [{ itemId: 'velho', name: 'Não misturar' }],
      },
    }),
    native,
  )
  expect(native).toHaveBeenCalledTimes(1)
  expect(result.body).toEqual({
    items: [{ itemId: 'novo', name: 'Criação na geração atual' }],
    nextCursor: null,
  })
})
test('pausa ou falha canônica não volta ao índice antigo nem comprova coleção vazia', async () => {
  const native = mock(async () => ({ status: 503, body: null }))
  expect(
    (
      await ownCreationIndex(
        async () => ({ status: 200, body: { creationSource: 'migrating', items: [] } }),
        native,
      )
    ).status,
  ).toBe(503)
  expect(native).not.toHaveBeenCalled()
  expect(
    (
      await ownCreationIndex(
        async () => ({ status: 200, body: { creationSource: 'canonical_subject', items: [] } }),
        native,
      )
    ).status,
  ).toBe(503)
})
test('o índice legado permanece válido antes da virada de fonte', async () => {
  const native = mock(async () => {
    throw new Error('Fonte canônica ainda fechada')
  })
  const body = { items: [{ itemId: 'legado', name: 'Meu trabalho' }], nextCursor: 'outros' }
  expect((await ownCreationIndex(async () => ({ status: 200, body }), native)).body).toBe(body)
  expect(native).not.toHaveBeenCalled()
})

const pintaRefusal = {
  status: 409,
  body: {
    error: { code: 'PINTA_CAUSAL_CONFLICT', message: 'protocol-required' },
    reason: 'protocol-required',
  },
}
const gallery = (epoch = '1', nextCursor: string | null = null) => ({
  status: 200,
  body: {
    gallery: {
      epoch,
      requiredFormat: 1,
      nextCursor,
      entries: [
        {
          itemId: 'desenho',
          name: 'Meu desenho causal',
          kind: 'drawing',
          revision: 1,
          formatVersion: 1,
          layoutRevision: null,
          sha256: null,
          bytes: 10,
          itemUpdatedAt: '2026-12-10T12:00:00Z',
          coverage: 'unknown',
          thumb: 'data:image/jpeg;base64,AAAA',
        },
      ],
    },
  },
})

test('Pinta causal canônico e legado usam a galeria autorizada com prova de fonte', async () => {
  for (const source of ['legacy', 'canonical'] as const) {
    const native = async () => ({
      status: 409,
      body:
        source === 'canonical'
          ? { error: { code: 'PINTA_CAUSAL_CONFLICT' }, details: { reason: 'protocol-required' } }
          : { error: { code: 'CREATION_REOPEN_REQUIRED' }, details: { creationSource: 'legacy' } },
    })
    const causal = mock(async (selected: 'legacy' | 'canonical') => {
      expect(selected).toBe(source)
      return gallery('1', 'desenho')
    })
    const result = await ownCreationIndex(async () => pintaRefusal, native, { pinta: true, causal })
    expect(result.status).toBe(200)
    const body = result.body as {
      items: { name: string; bytes?: number; thumb?: string | null }[]
      nextCursor: string
    }
    expect(body.items[0]?.name).toBe('Meu desenho causal')
    // A miniatura guardada chega à galeria mínima (antes ela era descartada aqui).
    expect(body.items[0]?.thumb).toBe('data:image/jpeg;base64,AAAA')
    // O tamanho guardado chega ao acervo (o Inventor vê).
    expect(body.items[0]?.bytes).toBe(10)
    expect(causalIndexCursor(body.nextCursor)).toEqual({ source, epoch: '1', cursor: 'desenho' })
  }
})
test('falha na prova de fonte não tenta a porta causal nem usa o índice antigo', async () => {
  const causal = mock(async () => gallery())
  const result = await ownCreationIndex(
    async () => pintaRefusal,
    async () => ({ status: 503, body: null }),
    { pinta: true, causal },
  )
  expect(result.status).toBe(503)
  expect(causal).not.toHaveBeenCalled()
})
test('mudança de época reinicia a página e proíbe misturar inventários', async () => {
  const calls: unknown[] = []
  const result = await causalCreationIndex(
    'canonical',
    { source: 'canonical', epoch: '1', cursor: 'desenho' },
    async (_source, from) => {
      calls.push(from)
      return from ? { status: 409, body: { reason: 'epoch-changed' } } : gallery('2')
    },
  )
  expect(calls).toEqual([{ epoch: '1', cursor: 'desenho' }, null])
  expect((result.body as { restarted: boolean }).restarted).toBe(true)
  expect(
    (
      await causalCreationIndex(
        'canonical',
        { source: 'canonical', epoch: '1', cursor: 'desenho' },
        async () => gallery('2'),
      )
    ).status,
  ).toBe(503)
})
test('um cursor causal inválido não vira cursor de listagem comum', () => {
  expect(() => causalIndexCursor('pinta-causal.invalid')).toThrow()
})

test('adotar protocolo causal no meio da lista comum reinicia os itens', async () => {
  const causal = mock(async (_source: 'legacy' | 'canonical', from: unknown) => {
    expect(from).toBeNull()
    return gallery()
  })
  const result = await ownCreationIndex(
    async () => pintaRefusal,
    async () => ({
      status: 409,
      body: { error: { code: 'PINTA_CAUSAL_CONFLICT' }, details: { reason: 'protocol-required' } },
    }),
    { pinta: true, hadCursor: true, cursor: causalIndexCursor('cursor-comum-anterior'), causal },
  )
  expect((result.body as { restarted: boolean }).restarted).toBe(true)
})

test('a lista se recupera de uma interrupção sem repetir recusas, migrações ou respostas inválidas', async () => {
  const temporary = { status: 503, body: { error: { code: 'SERVICE_UNAVAILABLE' } } }
  const page = { status: 200, body: { items: [] } }
  let calls = 0
  expect(await retryCreationList(async () => (++calls === 1 ? temporary : page))).toEqual(page)
  expect(calls).toBe(2)
  for (const result of [
    page,
    { status: 503, body: null },
    { status: 503, body: { error: { code: 'CREATION_SOURCE_MIGRATING' } } },
    ...[401, 403, 404, 409, 429].map((status) => ({ status, body: null })),
  ]) {
    const read = mock(async () => result)
    expect(await retryCreationList(read)).toBe(result)
    expect(read).toHaveBeenCalledTimes(1)
  }
  const down = mock(async () => temporary)
  expect(await retryCreationList(down)).toEqual(temporary)
  expect(down).toHaveBeenCalledTimes(2)
})
