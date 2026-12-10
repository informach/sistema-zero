import type { ConfirmedSnapshot } from '@sistemazero/core/multiplayer'
import { type BridgeIntent, createHostBridge, createSandboxBridge } from '../../src/bridge'
import { authoringFixture } from './authoring-fixture'

export async function authoringSessionFixture() {
  const data = await authoringFixture()
  const ports = new MessageChannel()
  const presentationCalls: unknown[] = []
  const inputs: BridgeIntent[] = []
  let queued: ConfirmedSnapshot | null = null
  const host = await createHostBridge({
    port: ports.port1,
    rules: data.rules,
    context: data.context,
    sink: {
      sendInput(intent) {
        inputs.push(intent)
      },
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
      bindPlayer(handle: number, player: number) {
        presentationCalls.push(['bind', handle, player])
      },
      usePlayerControls(handle: number) {
        presentationCalls.push(['controls', handle])
      },
      followPlayer(handle: number) {
        presentationCalls.push(['camera', handle])
      },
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
    inputs,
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
