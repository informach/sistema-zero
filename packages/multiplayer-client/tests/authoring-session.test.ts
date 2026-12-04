import { expect, test } from 'bun:test'
import { type ConfirmedSnapshot, MULTIPLAYER_OPERATIONS } from '@sistemazero/core/multiplayer'
import { createAuthoringSession } from '../src/authoring/session'
import { createHostBridge, createSandboxBridge } from '../src/bridge'
import { authoringFixture } from './support/authoring-fixture'

async function fixture() {
  const data = await authoringFixture()
  const ports = new MessageChannel()
  const presentationCalls: unknown[] = []
  let queued: ConfirmedSnapshot | null = null
  const host = await createHostBridge({
    port: ports.port1,
    rules: data.rules,
    context: data.context,
    sink: {
      sendInput() {},
      async sendAction(intent) {
        queued = data.command(intent.action, intent.values)
      },
      async leave() {},
    },
  })
  const connection = await createSandboxBridge({
    port: ports.port2,
    rules: data.rules,
    context: data.context,
  })
  const owner = new AbortController()
  const errors: unknown[] = []
  const options = {
    connection,
    rules: data.rules,
    declarationRules: data.rules,
    context: data.context,
    initial: data.initial,
    signal: owner.signal,
    onError: (error: unknown) => errors.push(error),
    // This unit verifies delegation only. Native engine binding is a separate integration gate.
    presentation: {
      bindPlayer: (handle: number, player: number) =>
        presentationCalls.push(['bind', handle, player]),
      usePlayerControls: (handle: number) => presentationCalls.push(['controls', handle]),
      followPlayer: (handle: number) => presentationCalls.push(['camera', handle]),
      dispose: () => presentationCalls.push(['dispose']),
    },
  }
  const apply = (snapshot: ConfirmedSnapshot) =>
    new Promise<void>((resolve, reject) => {
      const stop = connection.bridge.subscribeState(() => {
        stop()
        resolve()
      })
      if (!host.pushState(snapshot)) {
        stop()
        reject(new Error('Confirmação real recusada'))
      }
    })
  return {
    ...data,
    options,
    host,
    connection,
    owner,
    errors,
    presentationCalls,
    apply,
    async confirm() {
      const snapshot = queued
      queued = null
      if (!snapshot) throw new Error('Nenhum comando foi encaminhado')
      await apply(snapshot)
    },
    async close() {
      owner.abort()
      await host.close()
      connection.dispose()
      data.dispose()
    },
  }
}

test('fachada usa confirmação real, aliases e callbacks de início explícitos', async () => {
  const data = await fixture()
  const session = await createAuthoringSession(data.options)
  try {
    let starts = 0
    session.api.whenStarted(() => starts++)
    expect(starts).toBe(0)
    session.start()
    session.start()
    expect(starts).toBe(1)
    expect(session.api.myPlayer()).toBe(1)
    expect(session.api.playerCount()).toBe(4)
    expect(session.api.my_player).toBe(session.api.myPlayer)
    expect(session.api.when_shared_changed).toBe(session.api.whenSharedChanged)
    expect(session.api.submitTurn).toBe(session.api.requestAction)
    for (const name of Object.keys(MULTIPLAYER_OPERATIONS))
      expect(typeof (session.api[name] ?? session.api.rules[name]), name).toBe('function')
    expect(Object.isFrozen(session.api)).toBe(true)
    expect(
      Object.keys(session.api).some((key) =>
        /accept|context|nonce|snapshot|dispose|bridge/.test(key),
      ),
    ).toBe(false)
    expect(() => session.api.sharedValue('secret-clock')).toThrow()
    const players: number[] = []
    session.api.forEachPlayer((player) => players.push(player))
    expect(players).toEqual([1, 2, 3, 4])
  } finally {
    session.dispose()
    await data.close()
  }
})

test('encaminhar não confirma valor nem evento; a confirmação chega pela porta real uma vez', async () => {
  const data = await fixture()
  const session = await createAuthoringSession(data.options)
  try {
    let changes = 0
    session.api.whenSharedChanged('counter', () => changes++)
    session.start()
    expect(await session.api.requestAction('update', [7, 1])).toBe(true)
    expect(session.api.sharedValue('counter')).toBe(0)
    expect(changes).toBe(0)
    await data.confirm()
    expect(session.api.sharedValue('counter')).toBe(7)
    expect(changes).toBe(1)
    expect(await session.api.requestAction('missing', [])).toBe(false)
    expect(await session.api.requestAction('update', [999, 0])).toBe(false)
    expect(data.errors).toEqual([])
  } finally {
    session.dispose()
    await data.close()
  }
})

test('os vínculos são locais e delegados; descartar revoga regras, consultas e referências', async () => {
  const data = await fixture()
  const session = await createAuthoringSession(data.options)
  try {
    session.api.bindPlayer(12, 2)
    session.api.usePlayerControls(12)
    session.api.followPlayer(12)
    expect(() => session.api.bindPlayer(12, 5)).toThrow()
    expect(data.presentationCalls).toEqual([
      ['bind', 12, 2],
      ['controls', 12],
      ['camera', 12],
    ])
    session.dispose()
    session.dispose()
    expect(await data.host.closed).toBe('disposed')
    expect(data.presentationCalls.at(-1)).toEqual(['dispose'])
    expect(
      data.presentationCalls.filter((call) => JSON.stringify(call) === '["dispose"]'),
    ).toHaveLength(1)
    expect(() => session.api.myPlayer()).toThrow()
    expect(() => session.api.rules.myPlayer()).toThrow()
    expect(() => session.api.followPlayer(12)).toThrow()
  } finally {
    session.dispose()
    await data.close()
  }
})

test('estado confirmado durante a abertura não se perde antes da vista ficar pronta', async () => {
  const data = await fixture()
  const opening = createAuthoringSession(data.options)
  try {
    await data.apply(data.command('update', [4, 1]))
    const session = await opening
    try {
      expect(session.api.sharedValue('counter')).toBe(4)
      let events = 0
      session.api.whenSharedChanged('counter', () => events++)
      session.start()
      expect(events).toBe(1)
    } finally {
      session.dispose()
    }
  } finally {
    await data.close()
  }
})

test('cancelar enquanto abre não deixa callbacks nem porta ativa', async () => {
  const data = await fixture()
  try {
    const opening = createAuthoringSession(data.options)
    data.owner.abort()
    await expect(opening).rejects.toThrow()
    expect(await data.host.closed).toBe('disposed')
    expect(data.presentationCalls).toEqual([['dispose']])
    expect(data.connection.bridge.sendInput({ action: 'move', values: [1, 0] })).toBe(false)
  } finally {
    await data.close()
  }
})

test('recusar a preparação também libera a capacidade e os vínculos já entregues ao executor', async () => {
  const data = await fixture()
  try {
    await expect(
      createAuthoringSession({ ...data.options, context: { ...data.context, nonce: 'inválido' } }),
    ).rejects.toThrow()
    expect(data.connection.bridge.sendInput({ action: 'move', values: [1, 0] })).toBe(false)
    expect(data.presentationCalls).toEqual([['dispose']])
    expect(await data.host.closed).toBe('disposed')
  } finally {
    await data.close()
  }
})
