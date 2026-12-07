/**
 * A foto do mundo do Mundo 3D para o laboratório (Etapa 3.4). O compilador só publica regras do
 * Mundo 3D com o mapa conferido por um ambiente aprovado (`captureWorld3dCollisionMap`): aqui, um
 * quadro escondido com o MESMO documento da prévia para o projeto gravado, numa origem opaca, mais
 * um script confiável que roda depois do motor e antes do código da criança.
 *
 * - O script prende `exportCollisionMap` do motor antes do código da criança (as funções de quem
 *   hospeda não podem ser trocadas) e abre um canal próprio com o editor: a primeira mensagem do
 *   quadro entrega a porta, e só ela vale (o código da criança roda depois e não alcança o canal).
 * - O código da criança roda para montar o mundo, mas sem partida: na prévia individual todo
 *   `mp.*` encerra a execução (o runtime provisório do complemento), e o mundo nunca ficaria
 *   pronto. Por isso o script.js da criança enxerga um `mp` local (`worldCaptureTransform`) que
 *   aceita as chamadas e não faz nada: não há sala, rede nem jogador. O `mp` de verdade não pode
 *   ser trocado (ele não aceita escrita nem reconfiguração), então o nome é sombreado: num módulo,
 *   por uma constante no topo; num script clássico, por um escopo `with` que só responde `mp` (as
 *   declarações do topo continuam globais). Um mundo que só se monta com valores da partida, ou
 *   que chama `mp` de um arquivo JS extra, não fica pronto, e o laboratório explica pelo prazo.
 * - Sem WebGL o mundo não abre: o script avisa na hora, em vez de esperar o prazo.
 * - A foto não é a palavra final: cada uma das quatro telas confere a foto do próprio mundo contra
 *   o mapa publicado (`world3dRuntimeBridge.ts`) e recusa um mundo diferente.
 */
import type { World3dCollisionMapExport } from '../../world-3d/runtimeContract'
import { LabProblem } from './labInputs'

export const LAB_WORLD_CAPTURE_MESSAGE = 'sz-multiplayer-lab-world-photo'
/** O `mp` do quadro da foto: definido pelo script confiável, lido pelo código sombreado. */
const CAPTURE_MP = '__szLabWorldMp'
/** O escopo do `with` dos scripts clássicos: só o nome `mp` existe nele. */
const CAPTURE_SCOPE = '__szLabWorldScope'
/** A mesma regra da prévia (`preview/bootstrap.ts`): com `import`/`export`, o script é módulo. */
const MODULE_SCRIPT = /^\s*(?:import|export)\b/m

/** O script.js da criança no quadro da foto, com o `mp` local sem partida. */
export function worldCaptureTransform(source: string): string {
  // Num módulo, a constante do topo sombreia o global e as importações continuam no topo.
  if (MODULE_SCRIPT.test(source)) return `const mp = window.${CAPTURE_MP};\n${source}`
  return `with (window.${CAPTURE_SCOPE}) {\n${source}\n}`
}

/** O script confiável do quadro da foto (vai depois do motor e antes do código da criança). */
export function worldCaptureScript(token: string): string {
  return `(function () {
  var token = ${JSON.stringify(token)};
  var parentWindow = window.parent;
  var post = parentWindow.postMessage.bind(parentWindow);
  var channel = new MessageChannel();
  var port = channel.port1;
  var send = port.postMessage.bind(port);
  post({ type: ${JSON.stringify(LAB_WORLD_CAPTURE_MESSAGE)}, token: token }, '*', [channel.port2]);
  // Sem partida: toda chamada é aceita e não faz nada; o jogador desta foto é o 1.
  var quiet = function () { return undefined; };
  var rules = new Proxy({}, { get: function () { return quiet; } });
  var silent = new Proxy({}, {
    get: function (_target, key) {
      if (key === 'rules') return rules;
      if (key === 'myPlayer') return function () { return 1; };
      return quiet;
    }
  });
  Object.defineProperty(window, ${JSON.stringify(CAPTURE_MP)}, { value: silent, writable: false, configurable: false });
  var scope = new Proxy({}, {
    has: function (_target, key) { return key === 'mp'; },
    get: function (_target, key) { return key === 'mp' ? silent : undefined; }
  });
  Object.defineProperty(window, ${JSON.stringify(CAPTURE_SCOPE)}, { value: scope, writable: false, configurable: false });
  var probe = document.createElement('canvas');
  var gl = null;
  try { gl = probe.getContext('webgl2') || probe.getContext('webgl'); } catch (error) { gl = null; }
  if (!gl) { send({ ok: false, code: 'webgl' }); return; }
  try {
    var lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
  } catch (error) {}
  var api = window.SZWorld3D;
  var own = Object.getOwnPropertyDescriptor;
  var exportDescriptor = api ? own(api, 'exportCollisionMap') : undefined;
  if (!exportDescriptor || typeof exportDescriptor.value !== 'function') { send({ ok: false, code: 'engine' }); return; }
  var photograph = exportDescriptor.value.bind(api);
  var every = window.setInterval.bind(window);
  var stopEvery = window.clearInterval.bind(window);
  var stringify = JSON.stringify;
  var parse = JSON.parse;
  var timer = every(function () {
    var result;
    try { result = photograph(); } catch (error) { stopEvery(timer); send({ ok: false, code: 'engine' }); return; }
    if (!result || result.ok !== true) return;
    stopEvery(timer);
    send({ ok: true, map: parse(stringify(result.map)) });
  }, 100);
})();`
}

export interface LabWorldCaptureOptions {
  /** O documento da prévia com o script confiável (`worldCaptureScript`), ou o motivo de não dar. */
  readonly document: string
  readonly token: string
  /** Põe o documento num quadro escondido; `remove` o tira. */
  readonly createFrame: (document: string) => { readonly window: Window | null; remove(): void }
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
    const frame = options.createFrame(options.document)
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
export function createHiddenWorldFrame(document: string): {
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
  frame.srcdoc = document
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
