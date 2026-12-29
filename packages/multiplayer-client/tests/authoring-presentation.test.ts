import { expect, test } from 'bun:test'
import type { ConfirmedSnapshot } from '@sistemazero/core/multiplayer'
import { createAuthoringSession, prepareAuthoringSession } from '../src/authoring'
import { prepareConfirmedAuthoringView } from '../src/authoring/state'
import { authoringSessionFixture as fixture } from './support/authoring-session-fixture'

test('a apresentação confirmada precede os eventos e não consegue alterar a vista das consultas', async () => {
  const data = await fixture()
  const order: string[] = []
  const session = await createAuthoringSession({
    ...data.options,
    onConfirmed(snapshot) {
      order.push(`pose:${snapshot.publicState.tick}`)
      Object.defineProperty(snapshot.publicState, 'globals', { value: [] })
    },
  })
  try {
    expect(order).toEqual([`pose:${data.initial.publicState.tick}`])
    expect(session.api.sharedValue('counter')).toBe(0)
    session.api.whenSharedChanged('counter', () =>
      order.push(`evento:${session.api.sharedValue('counter')}`),
    )
    session.start()
    expect(await session.api.requestAction('update', [7, 1])).toBe(true)
    await data.confirm()
    expect(order.slice(-2)).toEqual([`pose:${data.initial.publicState.tick + 1}`, 'evento:7'])
    expect(session.api.sharedValue('counter')).toBe(7)
    expect('onConfirmed' in session.api).toBe(false)
  } finally {
    session.dispose()
    await data.close()
  }
})

test('confirmação de outra sala, geração antiga e equivoco não alcançam a apresentação', async () => {
  const data = await fixture()
  const received: ConfirmedSnapshot[] = []
  const view = prepareConfirmedAuthoringView({
    ...data.options,
    onConfirmed: (snapshot) => received.push(snapshot),
  })
  try {
    const next = data.command('update', [2, 1])
    expect(view.accept(next)).toBe(true)
    expect(view.accept(data.initial)).toBe(false)
    expect(() => view.accept({ ...next, simulationId: crypto.randomUUID() })).toThrow()
    const equivocation = {
      ...next,
      publicState: {
        ...next.publicState,
        globals: next.publicState.globals.map((field) =>
          field.fieldId === 'counter' ? { ...field, value: 8 } : field,
        ),
      },
    }
    expect(() => view.accept(equivocation)).toThrow()
    expect(received).toHaveLength(2)
  } finally {
    view.dispose()
    await data.close()
  }
})

test('entrada pertence ao executor, respeita admissão e termina com a porta real', async () => {
  const data = await fixture()
  let open: (connection: typeof data.connection) => void = () => {}
  const session = prepareAuthoringSession({
    ...data.options,
    connection: new Promise((resolve) => {
      open = resolve
    }),
  })
  try {
    expect(session.sendInput({ action: 'move', values: [1, 0] })).toBe(false)
    expect('sendInput' in session.api).toBe(false)
    open(data.connection)
    await session.ready
    expect(session.sendInput({ action: 'missing', values: [] })).toBe(false)
    expect(session.sendInput({ action: 'move', values: [9, 0] })).toBe(false)
    expect(session.sendInput({ action: 'move', values: [1, 0] })).toBe(true)
    // The action acknowledgement is an ordered barrier on the same real MessageChannel.
    expect(await session.api.requestAction('update', [1, 0])).toBe(true)
    expect(data.inputs).toEqual([{ action: 'move', values: [1, 0] }])
    data.owner.abort()
    expect(session.sendInput({ action: 'move', values: [1, 0] })).toBe(false)
  } finally {
    session.dispose()
    await data.close()
  }
})

test('uma falha da apresentação encerra a execução antes de avisar o programa', async () => {
  const data = await fixture()
  const session = await createAuthoringSession({
    ...data.options,
    onConfirmed(snapshot) {
      if (snapshot.publicState.tick > data.initial.publicState.tick)
        throw new Error('apresentação recusada')
    },
  })
  try {
    let changes = 0
    session.api.whenSharedChanged('counter', () => changes++)
    session.start()
    expect(data.host.pushState(data.command('update', [3, 1]))).toBe(true)
    expect(await data.host.closed).toBe('disposed')
    expect(changes).toBe(0)
    expect(data.errors).toHaveLength(1)
    expect(() => session.api.myPlayer()).toThrow()
    expect(await data.host.closed).toBe('disposed')
  } finally {
    session.dispose()
    await data.close()
  }
})
