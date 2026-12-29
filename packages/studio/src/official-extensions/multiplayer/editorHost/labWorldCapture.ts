/**
 * A foto do mundo do Mundo 3D para o laboratório (Etapa 3.4). O compilador só publica regras do
 * Mundo 3D com o mapa conferido por um ambiente aprovado (`captureWorld3dCollisionMap`): aqui, um
 * quadro escondido com o MESMO documento da prévia para o projeto gravado, numa origem opaca, mais
 * o script confiável da foto. A montagem (o script confiável e o `mp` local sem partida) mora em
 * `../world3dCapture.ts`, a mesma do servidor online (o studio-runtime roda o documento).
 *
 * - Um mundo que só se monta com valores da partida, ou que chama `mp` de um arquivo JS extra, não
 *   fica pronto, e o laboratório explica pelo prazo.
 * - A foto não é a palavra final: cada uma das quatro telas confere a foto do próprio mundo contra
 *   o mapa publicado (`world3dRuntimeBridge.ts`) e recusa um mundo diferente.
 */
import type { World3dCollisionMapExport } from '../../world-3d/runtimeContract'
import { LAB_WORLD_CAPTURE_MESSAGE } from '../world3dCapture'
import { LabProblem } from './labInputs'

export {
  LAB_WORLD_CAPTURE_MESSAGE,
  worldCaptureScript,
  worldCaptureTransform,
} from '../world3dCapture'

export interface LabWorldCaptureOptions {
  /** O documento da prévia com o script confiável (`worldCaptureScript`), ou o motivo de não dar. */
  readonly document: string
  /** O artefato do compilador do Pro (MP-44): o quadro abre o endereço no lugar do documento. */
  readonly src?: string
  readonly token: string
  /** Põe o documento (ou o artefato) num quadro escondido; `remove` o tira. */
  readonly createFrame: (
    document: string,
    src?: string,
  ) => { readonly window: Window | null; remove(): void }
  readonly signal: AbortSignal
  /** Até quando esperar o mundo ficar pronto (o mesmo prazo da prévia do laboratório). */
  readonly deadlineMs: number
  readonly owner?: Pick<Window, 'addEventListener' | 'removeEventListener'>
}

/** A foto do mundo gravado, tirada no quadro escondido e conferida na forma. */
export function captureWorldPhoto(
  options: LabWorldCaptureOptions,
): Promise<World3dCollisionMapExport> {
  const owner = options.owner ?? window
  return new Promise((resolve, reject) => {
    const frame =
      options.src === undefined
        ? options.createFrame(options.document)
        : options.createFrame(options.document, options.src)
    let port: MessagePort | null = null
    let settled = false
    const finish = (error: unknown, photo?: World3dCollisionMapExport) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      owner.removeEventListener('message', onMessage as EventListener)
      options.signal.removeEventListener('abort', onAbort)
      port?.close()
      frame.remove()
      if (photo) resolve(photo)
      else reject(error)
    }
    const onMessage = (event: MessageEvent) => {
      // Só a primeira mensagem do quadro, com a porta: a criança roda depois e não a alcança.
      if (port || !frame.window || event.source !== frame.window) return
      const data = event.data as { type?: unknown; token?: unknown } | null
      if (!data || data.type !== LAB_WORLD_CAPTURE_MESSAGE || data.token !== options.token) return
      const received = event.ports[0]
      if (!received) return
      port = received
      owner.removeEventListener('message', onMessage as EventListener)
      port.onmessage = (reply) => {
        const answer = reply.data as {
          ok?: unknown
          code?: unknown
          map?: World3dCollisionMapExport
        } | null
        if (answer?.ok === true && answer.map && typeof answer.map === 'object')
          finish(null, answer.map)
        else if (answer?.code === 'webgl')
          finish(new LabProblem('world', 'Este navegador não conseguiu criar a cena 3D (WebGL).'))
        else finish(new LabProblem('failed', 'O motor do Mundo 3D não entregou a foto do mundo.'))
      }
    }
    const onAbort = () => finish(options.signal.reason)
    const timer = setTimeout(
      () =>
        // Sem WebGL a recusa já veio na hora: a espera vencida é do mundo que não se montou (ele
        // depende de valores da partida ou chama `mp` de um arquivo JS extra), não do navegador.
        finish(
          new LabProblem(
            'world-pending',
            `O mundo não ficou pronto para a foto do mapa em ${options.deadlineMs / 1000} s (exportCollisionMap sem resposta pronta).`,
          ),
        ),
      options.deadlineMs,
    )
    if (options.signal.aborted) return finish(options.signal.reason)
    owner.addEventListener('message', onMessage as EventListener)
    options.signal.addEventListener('abort', onAbort, { once: true })
  })
}

/**
 * O quadro escondido da foto: origem opaca (só `allow-scripts`), como as telas. ⚠️ Na tela e com
 * opacidade 0, nunca `display: none` ou fora da tela: o navegador para o `requestAnimationFrame`
 * de um quadro que não está desenhado (o mesmo cuidado do quadro dos testes da criança).
 */
export function createHiddenWorldFrame(
  document: string,
  src?: string,
): {
  readonly window: Window | null
  remove(): void
} {
  const frame = window.document.createElement('iframe')
  frame.title = 'Foto do mundo para a partida'
  frame.dataset.labWorldPhoto = ''
  frame.setAttribute('aria-hidden', 'true')
  frame.setAttribute('tabindex', '-1')
  frame.setAttribute('inert', '')
  frame.setAttribute('sandbox', 'allow-scripts')
  Object.assign(frame.style, {
    position: 'fixed',
    left: '0',
    top: '0',
    width: '640px',
    height: '480px',
    opacity: '0',
    pointerEvents: 'none',
    border: '0',
  })
  // O artefato do compilador do Pro abre pelo endereço (MP-44); o resto, pelo documento.
  if (src === undefined) frame.srcdoc = document
  else frame.src = src
  window.document.body.appendChild(frame)
  return {
    get window() {
      return frame.contentWindow
    },
    remove() {
      frame.remove()
    },
  }
}
