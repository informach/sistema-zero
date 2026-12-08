import { isStudioProArtifact, type StudioProArtifact } from '@sistemazero/core/studio/pro-artifact'
import { STUDIO_RECORDED_VOICE_VIEWER_REFUSAL } from '@sistemazero/core/studio/recorded-voice'
import { STUDIO_UNRELEASED_EXTENSION_REFUSAL } from '@sistemazero/core/studio/unreleased-extensions'
import type {
  EditableStudioProject,
  PythonProjectDocument,
  StudioRuntimeEnvironment,
} from '@sistemazero/studio'
import {
  SCHOOL_WALL_RUNTIME_DEADLINES,
  SCHOOL_WALL_TIMEOUT_CODE,
  SCHOOL_WALL_TIMEOUT_TEXT,
} from './school-wall-runtime-limits'

/** A resposta do BFF do mural (o tablet ou o Escola) a um pedido do jogo. */
export interface SchoolWallRuntimeReply {
  status: number
  body: unknown
}

/** Quem pede ao BFF do mural: `ambiente` (Python) ou `pro`, sempre com o corpo vazio. */
export type SchoolWallRuntimeSend = (
  operation: 'ambiente' | 'pro',
  signal: AbortSignal,
) => Promise<SchoolWallRuntimeReply>

export interface SchoolWallRuntimeInput {
  postId: string
  /** A identidade da página: a sessão do crachá no tablet, a pessoa da equipe no Escola. */
  userId: string
  /** A versão do envio (a revisão e a impressão), que a decisão do Python precisa repetir. */
  version: { revision: number; contentFingerprint: string }
  send: SchoolWallRuntimeSend
}

export interface SchoolWallRuntimeHost {
  pythonRuntimeEnvironment(
    project: PythonProjectDocument,
    signal: AbortSignal,
  ): Promise<StudioRuntimeEnvironment>
  proBuild(project: EditableStudioProject, signal: AbortSignal): Promise<StudioProArtifact>
}

const FAILED = 'Não deu para abrir este jogo agora. Ele pode ter mudado ou saído do mural.'

/**
 * A recusa do BFF com o status (401, 403, 404 e 409 fecham a autoridade do ambiente). Revisão do
 * D2: o 504 tipado do prazo diz "demorou demais, tente de novo"; a extensão em construção diz a
 * regra (a frase do core, nunca a do corpo); o resto, a frase de sempre.
 */
function refusal(reply: SchoolWallRuntimeReply): Error {
  const raw = (reply.body as { error?: { code?: unknown } } | null)?.error?.code
  const code = typeof raw === 'string' ? raw : null
  const text =
    reply.status === 504 && code === SCHOOL_WALL_TIMEOUT_CODE
      ? SCHOOL_WALL_TIMEOUT_TEXT
      : reply.status === 409 && code === 'SCHOOL_WALL_UNRELEASED_EXTENSION'
        ? STUDIO_UNRELEASED_EXTENSION_REFUSAL
        : // Quem joga no mural só vê o jogo: a frase neutra, nunca "a sua voz".
          reply.status === 409 && code === 'SCHOOL_WALL_RECORDED_VOICE'
          ? STUDIO_RECORDED_VOICE_VIEWER_REFUSAL
          : FAILED
  return Object.assign(new Error(text), { status: reply.status })
}

/** O prazo da página acabou antes de o BFF responder. */
function late(): Error {
  return refusal({ status: 504, body: { error: { code: SCHOOL_WALL_TIMEOUT_CODE } } })
}

/**
 * Revisão do D2: a frase que a tela do mural mostra quando o jogo não abre. Só as frases do próprio
 * host passam (o prazo e a regra da extensão); qualquer outra falha fica com a frase da tela.
 */
export function schoolWallRuntimeFailureText(error: unknown): string | null {
  const message = error instanceof Error ? error.message : null
  return message === SCHOOL_WALL_TIMEOUT_TEXT ||
    message === STUDIO_UNRELEASED_EXTENSION_REFUSAL ||
    message === STUDIO_RECORDED_VOICE_VIEWER_REFUSAL
    ? message
    : null
}

/**
 * Revisão do D2: um pedido do jogo ao BFF do mural, com o prazo da página (acima do prazo da cadeia
 * do BFF, que sempre responde antes com o 504 tipado). Quando o prazo da página acaba, a tela diz
 * "demorou demais" mesmo que a resposta nunca chegue; quando o player fecha, nada é dito.
 */
export async function askSchoolWallRuntime(
  send: SchoolWallRuntimeSend,
  operation: 'ambiente' | 'pro',
  signal: AbortSignal,
): Promise<unknown> {
  signal.throwIfAborted()
  const deadline = new AbortController()
  let expire: () => void = () => {}
  const expired = new Promise<null>((resolve) => {
    expire = () => resolve(null)
  })
  const timer = setTimeout(() => {
    deadline.abort()
    expire()
  }, SCHOOL_WALL_RUNTIME_DEADLINES[operation].clientMs)
  const timedOut = () => deadline.signal.aborted && !signal.aborted
  try {
    const answer = await Promise.race([
      send(operation, AbortSignal.any([signal, deadline.signal])),
      expired,
    ])
    if (!answer || timedOut()) throw late()
    if (answer.status !== 200) throw refusal(answer)
    return answer.body
  } catch (cause) {
    if (timedOut()) throw late()
    throw cause
  } finally {
    clearTimeout(timer)
  }
}

/**
 * D2 (Sistema Zero Escola): o que o player do mural recebe para jogar Python e Pro, no mesmo quadro
 * isolado da aula. O host manda só o envio (no endereço) e nunca o projeto: o BFF lê e confere os
 * bytes da versão do envio, pede a decisão do Python ao Members ou compila o Pro. O player confere
 * a decisão contra o projeto que abriu e contra esta página (a sessão ou a pessoa).
 */
export function schoolWallRuntimeHost(input: SchoolWallRuntimeInput): SchoolWallRuntimeHost {
  return {
    async pythonRuntimeEnvironment(project, signal) {
      const { createSchoolWallPythonRuntimeEnvironment } = await import(
        '@sistemazero/studio/school-wall-runtime'
      )
      return createSchoolWallPythonRuntimeEnvironment({
        project,
        userId: input.userId,
        context: {
          postId: input.postId,
          revision: input.version.revision,
          contentFingerprint: input.version.contentFingerprint,
        },
        signal,
        request: (requestSignal) => askSchoolWallRuntime(input.send, 'ambiente', requestSignal),
      })
    },
    async proBuild(_project, signal) {
      // O projeto do navegador não sobe: o BFF compila a versão do envio que ele mesmo leu.
      const body = await askSchoolWallRuntime(input.send, 'pro', signal)
      const artifact = (body as { artifact?: unknown } | null)?.artifact
      if (!isStudioProArtifact(artifact)) throw refusal({ status: 502, body: null })
      return artifact
    },
  }
}
