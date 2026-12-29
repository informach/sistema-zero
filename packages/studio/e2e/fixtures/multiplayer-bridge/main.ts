import { parseConfirmedSnapshotShape, validateRules } from '@sistemazero/core/multiplayer'
import {
  CLASSIC_SHELL_LOAD,
  CLASSIC_SHELL_LOADED,
  CLASSIC_SHELL_READY,
} from '@sistemazero/core/studio/classic-shell'
import { captureBridgeContext, type HostBridge } from '@sistemazero/multiplayer-client/bridge'
import {
  bindLoadedClassicShellMultiplayerFrame,
  bindLoadedMultiplayerFrame,
} from '../../../src/official-extensions/multiplayer/bridge/window'

interface Run {
  frame: HTMLIFrameElement
  controller: AbortController
  host?: HostBridge
  ready?: Promise<boolean>
  inputs: number
  actions: number
  leaves: number
  closed: boolean
  nonce: string
  trace: string[]
}
let current: Run | undefined
const runs: Run[] = []
let attacks = 0
type Proof = {
  state: string
  inputs: number
  actions: number
  leaves: number
  closed: number
  frames: number
  attacks: number
  trace: readonly string[]
}
interface Probe {
  open(options?: {
    wrongNonce?: boolean
    wrongParent?: boolean
    poisonGlobals?: boolean
    spoofEvents?: boolean
    shell?: boolean
    preparedSdk?: boolean
    poisonPortMethods?: boolean
  }): Promise<boolean>
  close(): Promise<void>
  attack(): Promise<void>
  proof(): Proof
  tryOldState(): boolean
  navigateChild(): void
}
declare global {
  interface Window {
    __mp21Probe?: Probe
  }
}
const raw: unknown = await fetch('/data.json').then((response) => response.json())
if (
  !raw ||
  typeof raw !== 'object' ||
  !('context' in raw) ||
  !('rules' in raw) ||
  !('snapshot' in raw)
)
  throw new Error('Fixture sem dados')
const checkedRules = validateRules(raw.rules)
const checkedSnapshot = parseConfirmedSnapshotShape(raw.snapshot)
if (!checkedRules.ok || !checkedSnapshot.ok) throw new Error('Fixture fora do contrato')
const payload = {
  context: captureBridgeContext(raw.context),
  rules: checkedRules.value,
  snapshot: checkedSnapshot.value,
}
const bootstrap = await fetch('/bootstrap.js').then((response) => response.text())
const shellUrl: string = (await fetch('/shell.json').then((response) => response.json())).url
let shellSequence = 0
function json(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}
const container = document.getElementById('frames')
if (!container) throw new Error('Falta a área das telas')

async function close() {
  const run = current
  current = undefined
  if (!run) return
  run.controller.abort()
  if (run.host) await run.host.close()
  await run.ready
  run.frame.remove()
}
window.__mp21Probe = {
  close,
  async open(options = {}) {
    await close()
    const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('')
    const context = { ...payload.context, nonce }
    const childContext = { ...context, nonce: options.wrongNonce ? '0'.repeat(32) : nonce }
    const config = {
      context: childContext,
      rules: payload.rules,
      initial: payload.snapshot,
      preparedSdk: options.preparedSdk === true,
      poisonPortMethods: options.poisonPortMethods === true,
      parentOrigin: options.wrongParent
        ? 'https://wrong.invalid'
        : options.shell
          ? new URL(shellUrl).origin
          : location.origin,
      poisonGlobals: options.poisonGlobals === true,
      spoofEvents: options.spoofEvents === true,
    }
    const frame = document.createElement('iframe')
    frame.title = options.shell ? 'Casca da prévia' : 'Jogador 1'
    frame.style.border = '0'
    frame.style.width = '320px'
    frame.style.height = '180px'
    if (!options.shell) frame.sandbox.add('allow-scripts')
    const run: Run = {
      frame,
      controller: new AbortController(),
      inputs: 0,
      actions: 0,
      leaves: 0,
      closed: false,
      nonce,
      trace: [],
    }
    runs.push(run)
    current = run
    frame.addEventListener('load', () => run.trace.push('native-frame-load'))
    const observe = (event: MessageEvent) => {
      if (
        event.isTrusted &&
        event.source === frame.contentWindow &&
        event.origin === (options.shell ? new URL(shellUrl).origin : 'null') &&
        event.data === 'probe:hello'
      )
        run.trace.push('probe:hello')
    }
    window.addEventListener('message', observe)
    run.controller.signal.addEventListener(
      'abort',
      () => window.removeEventListener('message', observe),
      { once: true },
    )
    const loaded = new Promise<void>((resolve, reject) => {
      const abort = () => {
        frame.removeEventListener('load', load)
        reject(new Error('Execução encerrada'))
      }
      const load = () => {
        run.controller.signal.removeEventListener('abort', abort)
        resolve()
      }
      run.controller.signal.addEventListener('abort', abort, { once: true })
      frame.addEventListener('load', load, { once: true })
    })
    const authorScript = options.preparedSdk
      ? `<script nonce="approved">
var ownPlayer = mp.myPlayer(), playerTotal = mp.playerCount(), authorStarts = 0;
document.body.dataset.earlyPlayer = String(ownPlayer);
document.body.dataset.earlyPlayers = String(playerTotal);
document.getElementById('sdk-early-pixel').setAttribute('data-state', ownPlayer === 1 && playerTotal === 4 ? 'good' : 'bad');
mp.whenStarted(function () {
  authorStarts++;
  document.body.dataset.authorStarts = String(authorStarts);
  document.getElementById('sdk-start-pixel').setAttribute('data-state', authorStarts === 1 ? 'good' : 'bad');
});
mp.requestAction('collect', [10, 0, 1, 0]).then(function (forwarded) {
  document.body.dataset.earlyForwarded = String(forwarded);
  document.getElementById('sdk-forward-pixel').setAttribute('data-state', forwarded === false ? 'good' : 'bad');
});
</script>`
      : ''
    const gameDocument = `<!doctype html><html lang="pt-BR"><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-approved'; style-src 'nonce-approved'; connect-src 'none'"><title>Jogador 1</title><style nonce="approved">body{margin:0;padding:40px 0 0}.probe{position:fixed;top:0;width:32px;height:32px;background:rgb(250,204,21)}#state-pixel{left:0}#capture-pixel{left:32px}#forward-pixel{left:64px}#sdk-early-pixel{left:96px}#sdk-forward-pixel{left:128px}#sdk-start-pixel{left:160px}.probe[data-state=good]{background:rgb(0,128,0)}#capture-pixel[data-state=good]{background:rgb(0,116,253)}#forward-pixel[data-state=good]{background:rgb(138,90,225)}.probe[data-state=bad]{background:rgb(255,0,0)}</style></head><body><span class="probe" id="state-pixel" role="img" aria-label="Estado privado"></span><span class="probe" id="capture-pixel" data-state="good" role="img" aria-label="Porta protegida"></span><span class="probe" id="forward-pixel" role="img" aria-label="Pedido encaminhado"></span><span class="probe" id="sdk-early-pixel" role="img" aria-label="API antes do programa"></span><span class="probe" id="sdk-forward-pixel" role="img" aria-label="Pedido anterior à conexão recusado"></span><span class="probe" id="sdk-start-pixel" role="img" aria-label="Início confirmado uma vez"></span><p id="state">Esperando estado</p><p id="stolen">0</p><script id="configuration" type="application/json">${json(config)}</script><script nonce="approved">${bootstrap.replace(/<\/script/gi, '<\\/script')}</script>${authorScript}</body></html>`
    function waitShell(type: string): Promise<MessageEvent<unknown>> {
      return new Promise((resolve, reject) => {
        const detach = () => {
          window.removeEventListener('message', receive)
          run.controller.signal.removeEventListener('abort', abort)
        }
        const abort = () => {
          detach()
          reject(new Error('Execução encerrada'))
        }
        const receive = (event: MessageEvent) => {
          if (
            !event.isTrusted ||
            event.source !== frame.contentWindow ||
            event.origin !== new URL(shellUrl).origin ||
            event.data?.type !== type
          )
            return
          detach()
          run.trace.push(type)
          resolve(event)
        }
        window.addEventListener('message', receive)
        run.controller.signal.addEventListener('abort', abort, { once: true })
      })
    }
    const shellReady = options.shell ? waitShell(CLASSIC_SHELL_READY) : undefined
    void shellReady?.catch(() => {})
    if (options.shell) frame.src = shellUrl
    else frame.srcdoc = gameDocument
    container.append(frame)
    run.ready = (async () => {
      try {
        await loaded
        run.trace.push('native-frame-load-awaited')
        let shellLoaded: MessageEvent<unknown> | undefined
        const seq = ++shellSequence
        if (options.shell) {
          const ready = await shellReady
          const data = ready?.data
          if (
            !data ||
            typeof data !== 'object' ||
            !('multiplayer' in data) ||
            !data.multiplayer ||
            typeof data.multiplayer !== 'object' ||
            !('version' in data.multiplayer) ||
            data.multiplayer.version !== 1
          )
            throw new Error('Casca sem suporte')
          const pendingLoad = waitShell(CLASSIC_SHELL_LOADED)
          frame.contentWindow?.postMessage(
            {
              type: CLASSIC_SHELL_LOAD,
              document: gameDocument,
              seq,
              multiplayer: { version: 1, nonce },
            },
            new URL(shellUrl).origin,
          )
          shellLoaded = await pendingLoad
        }
        const binding = {
          frame,
          owner: window,
          context,
          rules: payload.rules,
          signal: run.controller.signal,
          sink: {
            sendInput: () => {
              run.inputs++
            },
            sendAction: async () => {
              run.actions++
            },
            leave: async () => {
              run.leaves++
            },
          },
        }
        const host = shellLoaded
          ? await bindLoadedClassicShellMultiplayerFrame({
              ...binding,
              shellUrl,
              seq,
              loaded: shellLoaded,
            })
          : await bindLoadedMultiplayerFrame(binding)
        run.host = host
        run.trace.push('bound')
        void host.closed.then((reason) => {
          run.trace.push(`closed:${reason}`)
          run.closed = true
        })
        return host.pushState(payload.snapshot)
      } catch {
        run.closed = true
        return false
      }
    })()
    return run.ready
  },
  async attack() {
    const targetRun = current
    if (!targetRun) throw new Error('Não há execução')
    const attacker = document.createElement('iframe')
    attacker.title = 'Quadro hostil de teste'
    attacker.sandbox.add('allow-scripts')
    const source = targetRun.nonce
    const completed = new Promise<void>((resolve) => {
      const receive = (event: MessageEvent) => {
        if (event.source !== attacker.contentWindow || event.data !== 'probe:attacked') return
        attacks++
        window.removeEventListener('message', receive)
        resolve()
      }
      window.addEventListener('message', receive)
    })
    attacker.srcdoc = `<script>parent.postMessage(${json({ type: 'sz:multiplayer:ready', version: 1, nonce: source })},'*');parent.postMessage(${json({ type: 'sz-shell:multiplayer', seq: shellSequence, message: { type: 'sz:multiplayer:ready', version: 1, nonce: source } })},'*');parent.postMessage('probe:attacked','*')</script>`
    container.append(attacker)
    await completed
    attacker.remove()
    const pong = new Promise<void>((resolve) => {
      const receive = (event: MessageEvent) => {
        if (event.source !== targetRun.frame.contentWindow || event.data !== 'probe:pong') return
        window.removeEventListener('message', receive)
        resolve()
      }
      window.addEventListener('message', receive)
    })
    targetRun.frame.contentWindow?.postMessage('probe:ping', '*')
    await pong
  },
  proof() {
    return {
      state: !current ? 'closed' : current.closed ? 'failed' : current.host ? 'ready' : 'opening',
      inputs: runs.reduce((n, run) => n + run.inputs, 0),
      actions: runs.reduce((n, run) => n + run.actions, 0),
      leaves: runs.reduce((n, run) => n + run.leaves, 0),
      closed: runs.filter((run) => run.closed).length,
      frames: document.querySelectorAll('iframe').length,
      attacks,
      trace: current?.trace ?? runs.at(-1)?.trace ?? [],
    }
  },
  tryOldState() {
    return runs[0]?.host?.pushState(payload.snapshot) ?? false
  },
  navigateChild() {
    current?.frame.contentWindow?.postMessage('probe:navigate', new URL(shellUrl).origin)
  },
}
document.body.dataset.ready = 'true'
