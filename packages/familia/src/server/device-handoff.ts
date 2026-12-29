import {
  type ParentLearnerDirectoryEntry,
  parentDirectoryProfileId,
} from '@sistemazero/core/family-identity/parent-directory'
import {
  documentMatchesParentSession,
  parentSessionOf,
} from '@sistemazero/member-shell/lib/parent-session'
import { requestedStudyDestination } from '@sistemazero/member-shell/lib/study-access'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import type { ParentDirectoryRead } from '@sistemazero/member-shell/server/parent-learner-directory'
import { NextResponse } from 'next/server'
import { z } from 'zod'

/**
 * "Abrir o Kids do filho" (proposta Família, 1.7): entregar ESTE aparelho à criança. O servidor
 * confere quem pede (o responsável na sessão regular do Família, com o documento da mesma sessão;
 * suporte e perfil nunca), confere a guarda da criança escolhida no diretório do Auth, ENCERRA a
 * sessão adulta (revoga no Auth e apaga os cookies) e só então devolve o endereço do Kids. O Kids
 * recebe só o UUID do perfil, que não é credencial: lá vale a autorização do aparelho ou o código
 * temporário. Nada de token, senha ou código na URL.
 *
 * Sem `'server-only'` de propósito: a fábrica é testada com dependências falsas; quem compõe com o
 * shell é a rota (`app/api/familia/entregar-aparelho/route.ts`).
 */
export type DeviceHandoffDeps = {
  getSession: () => Promise<SessionUser | null>
  readDirectory: () => Promise<ParentDirectoryRead<readonly ParentLearnerDirectoryEntry[]>>
  /** Revoga a sessão no Auth e apaga os cookies; `false` quando o Auth não confirmou. */
  endSession: () => Promise<boolean>
  kidsBaseUrl: () => URL | null
}

const BodySchema = z.strictObject({
  profileId: z.string().uuid().optional(),
  /** A aula do link que trouxe o responsável (`?aluno=`), aberta depois que a criança entra. */
  next: z.string().max(512).optional(),
})

function refuse(code: string, status: number, message?: string) {
  return NextResponse.json(
    { error: message ? { code, message } : { code } },
    { status, headers: { 'cache-control': 'private, no-store' } },
  )
}

/** O endereço de entrada da criança no Kids: só o perfil (opcional) e a aula interna. */
export function kidsEntryUrl(base: URL, profileId?: string, next?: string | null): string {
  const url = new URL('/login/aluno', base)
  if (profileId) url.searchParams.set('perfil', profileId)
  if (next) url.searchParams.set('next', next)
  return url.toString()
}

export function createDeviceHandoffRoute(deps: DeviceHandoffDeps) {
  return {
    POST: async (req: Request) => {
      const session = await deps.getSession()
      if (!session) return refuse('UNAUTHORIZED', 401)
      if (session.act) return refuse('IMPERSONATION_FORBIDDEN', 403)
      const parent = parentSessionOf(session)
      if (!parent) return refuse('PARENT_SESSION_REQUIRED', 403)
      if (!documentMatchesParentSession(req, parent)) return refuse('SESSION_CHANGED', 409)
      const body = BodySchema.safeParse(await req.json().catch(() => null))
      if (!body.success) return refuse('INVALID_INPUT', 400)
      const base = deps.kidsBaseUrl()
      // Sem o endereço do Kids a sessão adulta NÃO é encerrada: o responsável ficaria sem as duas.
      if (!base)
        return refuse(
          'KIDS_UNAVAILABLE',
          503,
          'O Sistema Zero Kids não está disponível por aqui agora.',
        )
      const { profileId } = body.data
      if (profileId) {
        const directory = await deps.readDirectory()
        if (directory.kind === 'unauthorized') return refuse('UNAUTHORIZED', 401)
        if (directory.kind !== 'ok') return refuse('SERVICE_UNAVAILABLE', 503)
        // Criança fora da guarda vigente: 404, sem dizer se o perfil existe.
        if (!directory.value.some((entry) => parentDirectoryProfileId(entry) === profileId))
          return refuse('PROFILE_NOT_FOUND', 404)
      }
      if (!(await deps.endSession()))
        return refuse(
          'SESSION_REVOKE_FAILED',
          503,
          'Não foi possível fechar a sua área neste aparelho. Tente novamente.',
        )
      return NextResponse.json(
        {
          ok: true,
          kidsUrl: kidsEntryUrl(base, profileId, requestedStudyDestination(body.data.next)),
        },
        { headers: { 'cache-control': 'private, no-store' } },
      )
    },
  }
}
