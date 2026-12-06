import { isStudioProArtifact, type StudioProArtifact } from '@sistemazero/core/studio/pro-artifact'
import type {
  EditableStudioProject,
  PythonProjectDocument,
  StudioRuntimeEnvironment,
} from '@sistemazero/studio'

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

/** A recusa do BFF com o status (401, 403, 404 e 409 fecham a autoridade do ambiente). */
function refusal(reply: SchoolWallRuntimeReply): Error {
  return Object.assign(new Error(FAILED), { status: reply.status })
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
        request: async (requestSignal) => {
          const reply = await input.send(
            'ambiente',
            AbortSignal.any([requestSignal, AbortSignal.timeout(30_000)]),
          )
          if (reply.status !== 200) throw refusal(reply)
          return reply.body
        },
      })
    },
    async proBuild(_project, signal) {
      // O projeto do navegador não sobe: o BFF compila a versão do envio que ele mesmo leu.
      const reply = await input.send('pro', AbortSignal.any([signal, AbortSignal.timeout(60_000)]))
      const artifact = (reply.body as { artifact?: unknown } | null)?.artifact
      if (reply.status !== 200 || !isStudioProArtifact(artifact)) throw refusal(reply)
      return artifact
    },
  }
}
