import { expect, test } from 'bun:test'
import { prepareConfirmedAuthoringView } from '../src/authoring'
import { createAuthoringSession, prepareAuthoringSession } from '../src/authoring/session'
import { captureBridgeCodec, type SandboxBridge } from '../src/bridge'
import { authoringSessionFixture as fixture } from './support/authoring-session-fixture'

function deferredConnection() {
  let resolve: (connection: SandboxBridge) => void = () => {},
    reject: (error: unknown) => void = () => {}
  const promise = new Promise<SandboxBridge>((accept, refuse) => {
    resolve = accept
    reject = refuse
  })
  return { promise, resolve, reject }
}

test('codec e vista são preparados integralmente antes de devolver a API', async () => {
  const data = await fixture()
  try {
    const codec = captureBridgeCodec(data.context, data.rules, 'sandbox')
    expect(codec.context.playerSlot).toBe(1)
    expect(() =>
      captureBridgeCodec({ ...data.context, rulesHash: '0'.repeat(64) }, data.rules, 'sandbox'),
    ).toThrow()
    const view = prepareConfirmedAuthoringView(data.options)
    try {
      expect(view.api.myPlayer()).toBe(1)
      expect(view.api.playerCount()).toBe(4)
      expect(() =>
        prepareConfirmedAuthoringView({
          ...data.options,
          context: { ...data.context, rulesHash: '0'.repeat(64) },
        }),
      ).toThrow()
    } finally {
      view.dispose()
    }
  } finally {
    await data.close()
  }
})

test('API inicial e eventos existem antes da conexão, sem pedido antecipado nem início falso', async () => {
  const data = await fixture(),
    deferred = deferredConnection()
  const initial = {
    ...data.initial,
    publicState: { ...data.initial.publicState, players: [...data.initial.publicState.players] },
  }
  const session = prepareAuthoringSession({
    ...data.options,
    initial,
    connection: deferred.promise,
  })
  try {
    let starts = 0,
      changes = 0
    session.api.whenStarted(() => starts++)
    session.api.whenSharedChanged('counter', () => changes++)
    initial.publicState.players.length = 0
    expect(session.api.myPlayer()).toBe(1)
    expect(session.api.playerCount()).toBe(4)
    expect(session.api.sharedValue('counter')).toBe(0)
    expect(starts).toBe(0)
    expect(() => session.start()).toThrow()
    expect(await session.api.requestAction('update', [7, 1])).toBe(false)
    await expect(data.confirm()).rejects.toThrow('Nenhum comando foi encaminhado')
    deferred.resolve(data.connection)
    await session.ready
    expect(starts).toBe(0)
    session.start()
    session.start()
    expect(starts).toBe(1)
    expect(changes).toBe(0)
    // The rejected early request was not retained for replay on connection.
    await expect(data.confirm()).rejects.toThrow('Nenhum comando foi encaminhado')
    expect(await session.api.requestAction('update', [8, 1])).toBe(true)
    expect(session.api.sharedValue('counter')).toBe(0)
    await data.confirm()
    expect(session.api.sharedValue('counter')).toBe(8)
    expect(changes).toBe(1)
    expect(Object.keys(session.api).some((key) => /ready|dispose|context|bridge/.test(key))).toBe(
      false,
    )
  } finally {
    session.dispose()
    deferred.resolve(data.connection)
    await data.close()
  }
})

test('cancelamento recusa ready imediatamente e descarta a ponte que chega depois', async () => {
  const data = await fixture(),
    deferred = deferredConnection()
  const session = prepareAuthoringSession({ ...data.options, connection: deferred.promise })
  try {
    data.owner.abort()
    await expect(session.ready).rejects.toThrow()
    expect(() => session.api.myPlayer()).toThrow()
    expect(data.presentationCalls).toEqual([['dispose']])
    deferred.resolve(data.connection)
    expect(await data.host.closed).toBe('disposed')
    await expect(
      data.connection.bridge.sendAction({ action: 'update', values: [1, 1] }),
    ).rejects.toThrow()
    session.dispose()
    expect(data.presentationCalls).toEqual([['dispose']])
  } finally {
    deferred.resolve(data.connection)
    session.dispose()
    await data.close()
  }
})

test('hash inválido falha antes de expor a API e ainda libera uma conexão tardia', async () => {
  const data = await fixture(),
    deferred = deferredConnection()
  try {
    expect(() =>
      prepareAuthoringSession({
        ...data.options,
        context: { ...data.context, rulesHash: '0'.repeat(64) },
        connection: deferred.promise,
      }),
    ).toThrow()
    expect(data.presentationCalls).toEqual([['dispose']])
    deferred.resolve(data.connection)
    expect(await data.host.closed).toBe('disposed')
  } finally {
    deferred.resolve(data.connection)
    await data.close()
  }
})

test('erro real de abertura não inicia o jogo e reentrada do observador limpa uma vez', async () => {
  const data = await fixture(),
    deferred = deferredConnection()
  let reports = 0,
    starts = 0
  const failure = new Error('A ponte real não abriu')
  const session = prepareAuthoringSession({
    ...data.options,
    connection: deferred.promise,
    onError(error) {
      expect(error).toBe(failure)
      reports++
      data.owner.abort()
    },
  })
  try {
    session.api.whenStarted(() => starts++)
    deferred.reject(failure)
    await expect(session.ready).rejects.toThrow('A ponte real não abriu')
    expect(starts).toBe(0)
    expect(reports).toBe(1)
    expect(data.presentationCalls).toEqual([['dispose']])
    expect(() => session.start()).toThrow()
  } finally {
    session.dispose()
    await data.close()
  }
})

test('entrada conectada mantém assinatura síncrona e limpa aborto reentrante na assinatura', async () => {
  const data = await fixture()
  let subscribed = 0,
    stopped = 0
  try {
    const opening = createAuthoringSession({
      ...data.options,
      connection: {
        ...data.connection,
        bridge: {
          ...data.connection.bridge,
          subscribeState(listener) {
            subscribed++
            const stop = data.connection.bridge.subscribeState(listener)
            data.owner.abort()
            return () => {
              stopped++
              stop()
            }
          },
        },
      },
    })
    expect(subscribed).toBe(1)
    await expect(opening).rejects.toThrow()
    expect(stopped).toBe(1)
    expect(data.presentationCalls).toEqual([['dispose']])
    expect(await data.host.closed).toBe('disposed')
  } finally {
    await data.close()
  }
})
