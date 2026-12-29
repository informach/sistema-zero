/**
 * A fábrica do documento da prévia de UMA instância (aba "Meus testes", proposta aprovada em
 * 20/11/2026). Quem tem tudo o que o documento do jogo precisa (os motores das extensões, os
 * materiais, a fonte escolhida, as cenas 3D) é a prévia (`PreviewIframe`); quem roda um teste pede
 * a ela o MESMO documento, com o script da criança passado pelo leitor das variáveis e um script
 * confiável a mais (o piloto do teste). Assim o teste roda o jogo que a criança vê, sem uma segunda
 * receita do documento. Por instância, no molde do `editorHistory`: dois Estúdios na mesma página
 * não rodam o jogo um do outro.
 */
import type { LocalMultiplayerExecution } from '../official-extensions/multiplayer/bridge/localExecution'
import type { Game2dMultiplayerPreludeData } from '../official-extensions/multiplayer/preview/game2dBootstrap'

/** Parent-owned preparation of the exact saved snapshot. No session is saved in the project. */
export interface MultiplayerPreviewDocumentRequest {
  readonly signal: AbortSignal
  prepare(
    snapshot: unknown,
    signal: AbortSignal,
  ): Promise<{
    readonly execution: LocalMultiplayerExecution
    readonly declarationRules: unknown
    readonly appearance: Game2dMultiplayerPreludeData['appearance']
    readonly controls: Game2dMultiplayerPreludeData['controls']
    /** Dados do motor fora das regras (o mapa publicado do Mundo 3D). */
    readonly engineData?: unknown
  }>
}

export interface PreviewDocumentRequest {
  readonly multiplayer?: MultiplayerPreviewDocumentRequest
  /** O script da criança como vai ao documento (o leitor das variáveis entra aqui). */
  transformScript: (source: string) => string
  /** Scripts confiáveis a mais, depois dos motores (o piloto do teste). */
  trustedScripts: readonly string[]
  /** A origem que recebe as mensagens do jogo (o quadro do teste mora na página do editor). */
  parentOrigin: string
  /**
   * Liga o registro dos inspetores dos motores (`runtimeInspection`): o clique no sprite de um
   * grupo lê o grupo pelo inspetor oficial do Jogo 2D.
   */
  runtimeInspection?: boolean
  /** Host-owned nonce for objective observation; ordinary online/lab previews omit it.
   * Objective-checking entry points validate and supply their required scope. */
  checkScope?: string
  /**
   * A FOTO do mundo do Mundo 3D para o laboratório (MP-44): o documento do jogo sem partida, com
   * os `trustedScripts` da foto. No Clássico nada muda (o documento da prévia, com o `mp` local
   * no `transformScript`); no Pro, a árvore da foto (`buildProWorldCapture`).
   */
  readonly worldCapture?: true
}

/**
 * Como o quadro abre o jogo quando não é só o texto do documento (o jogo da partida do Pro, MP-50):
 * o NOME do quadro leva os dados da participação, que o carregador do build lê e apaga antes do
 * código da criança, e `src` é o endereço do artefato do compilador do servidor (sem `src`, o
 * quadro abre `document` como `srcdoc`).
 */
export interface PreviewFrameSource {
  readonly name: string
  readonly src?: string
}

/**
 * O documento pedido, ou por que não deu: `loading` quando a prévia não tem como montá-lo agora
 * (os materiais ou os motores ainda chegando, ou quem olha não pode rodar o jogo) e `unsaved`
 * quando o projeto não pôde ser gravado antes (a regra do Rodar: só roda o que está gravado).
 */
export type PreviewDocumentResult =
  | { document: string; execution?: LocalMultiplayerExecution; frame?: PreviewFrameSource }
  | { unavailable: 'loading' | 'unsaved' }

/**
 * Prepara como o Rodar (descarrega o que o editor ainda segura e grava o projeto) e monta o
 * documento com o projeto gravado. Assíncrona por causa da gravação.
 */
export type PreviewDocumentFactory = (
  request: PreviewDocumentRequest,
) => Promise<PreviewDocumentResult>

/**
 * Uma vaga por instância que a prévia montada ocupa e a aba "Meus testes" lê: a fábrica do
 * documento (JavaScript) ou o anfitrião dos testes (Python, `pythonTestHost.ts`).
 */
export interface PreviewSlot<Value> {
  /** A prévia montada entrega o valor; a devolução o retira. */
  register(value: Value): () => void
  get(): Value | null
  /**
   * Avisa a cada troca do valor. A prévia registra uma fábrica nova quando os materiais do
   * documento ficam prontos; o laboratório espera por esse aviso em vez de desistir.
   */
  subscribe(listener: () => void): () => void
}

export function createPreviewSlot<Value>(): PreviewSlot<Value> {
  let current: Value | null = null
  const listeners = new Set<() => void>()
  function notify() {
    for (const listener of [...listeners]) {
      try {
        listener()
      } catch (error) {
        console.error('[preview] um observador da prévia falhou', error)
      }
    }
  }
  return {
    register(value) {
      current = value
      notify()
      return () => {
        // Uma prévia nova (o largo virando estreito remonta os painéis) pode ter registrado antes
        // de a antiga sair: a saída da antiga não derruba a nova.
        if (current !== value) return
        current = null
        notify()
      }
    },
    get: () => current,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

export type PreviewDocumentSource = PreviewSlot<PreviewDocumentFactory>
