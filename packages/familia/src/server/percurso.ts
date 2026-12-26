import 'server-only'
import { CourseNextStepsResponseSchema } from '@sistemazero/core/learning-identity'
import type { LiveCatalogView } from '@sistemazero/core/live'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import {
  type PublicOwnCertificateList,
  PublicOwnCertificateListSchema,
} from '@sistemazero/member-shell/lib/certificate-state'
import { studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import type {
  CourseCollectionPreviewEntry,
  MyCourseView,
} from '@sistemazero/member-shell/lib/types'
import { readAdultScoreboard } from '@/lib/adult-scoreboard'
import type { CertificadosDados } from '@/lib/aprender-certificados'
import {
  conquistasDoPercurso,
  cursosDoPercurso,
  type PercursoDados,
  type RitmoDoPercurso,
} from '@/lib/aprender-percurso'
import { FALHOU, lido, type Read } from '@/lib/home-data'
import { readFrameChildren } from '@/server/family-children'
import { homeRequest } from '@/server/home'
import { listParentCourses } from '@/server/members'
import { isTeamAccount } from '@/server/own-account'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

/**
 * As leituras das abas de Aprender do lote 4 que são da própria pessoa (Mesa da família): Seu
 * percurso, Meus certificados e Oficinas ao vivo. Tudo em paralelo e em melhor esforço: cada parte
 * é um `Read<T>` e a que falha vira "Não deu para ler agora" na tela, nunca zero. As regras puras e
 * os tipos ficam em `lib/aprender-*.ts`; a página só monta o componente.
 */

type Reply<T> = { status: number; body?: T | null }
const ok200 = <T>(reply: Reply<T> | null): T | null =>
  reply?.status === 200 ? (reply.body ?? null) : null

async function ler<R, T>(call: () => Promise<R>, pick: (result: R) => Read<T>): Promise<Read<T>> {
  try {
    return pick(await call())
  } catch {
    return FALHOU
  }
}

/** O corpo JSON de uma resposta 2xx de rota BFF; `null` no resto. */
async function corpoDaRota(call: () => Response | Promise<Response>): Promise<unknown> {
  const response = await Promise.resolve()
    .then(call)
    .catch(() => null)
  if (!response?.ok) return null
  return response.json().catch(() => null)
}

export type Previa = { kind: 'previa'; courses: CourseCollectionPreviewEntry[] }
export type PreviaOuDados<T> = Previa | { kind: 'ok'; dados: T }

/**
 * A coleção dos cursos da pessoa, lida primeiro: a prévia da equipe não lê mais nada de ninguém.
 * Sem a coleção, a página não tem o que mostrar (o erro da página de sempre).
 */
async function colecao(): Promise<Previa | MyCourseView[]> {
  const collection = await shell.members.listMyCourses()
  if (collection.status !== 200)
    throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  if (collection.body?.viewMode === 'content_preview')
    return { kind: 'previa', courses: collection.body.courses }
  const study = studyCoursesOf(collection.body)
  if (!study) throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  return study
}

/** Os cursos para responsáveis (a outra vitrine); `null` quando a leitura falha. */
async function cursosParaResponsaveis(): Promise<MyCourseView[] | null> {
  const reply = await listParentCourses().catch(() => null)
  return studyCoursesOf(ok200(reply)) ?? null
}

/** Seu percurso: a semana, os cursos, "Onde parei", as conquistas e o ranking do mês. */
export async function readPercurso(): Promise<PreviaOuDados<PercursoDados>> {
  const meus = await colecao()
  if (!Array.isArray(meus)) return meus
  const sessao = getSession().catch(() => null)
  const [session, gamification, paraResponsaveis, anotacoes, ranking] = await Promise.all([
    sessao,
    shell.members.getGamificationReadonly().catch(() => null),
    cursosParaResponsaveis(),
    ler(
      () => shell.members.listCourseNextStepsReadonly(),
      (reply) => {
        const parsed = CourseNextStepsResponseSchema.safeParse(ok200(reply))
        return parsed.success ? lido(parsed.data.nextSteps) : FALHOU
      },
    ),
    sessao.then((user) =>
      isTeamAccount(user) ? null : shell.members.getRankingReadonly({ limit: 1 }).catch(() => null),
    ),
  ])
  const gami = ok200(gamification)
  const streak = gami?.streak
  const ritmo: Read<RitmoDoPercurso> = streak
    ? lido({
        weekDays:
          Array.isArray(streak.weekDays) &&
          streak.weekDays.length === 7 &&
          streak.weekDays.every((day) => typeof day === 'boolean')
            ? streak.weekDays
            : null,
        onVacation: streak.onVacation === true,
        vacationUntil: streak.vacationUntil ?? null,
      })
    : FALHOU
  const board = readAdultScoreboard(
    ranking ? { status: ranking.status, body: ranking.body ?? null } : null,
  )
  return {
    kind: 'ok',
    dados: {
      ritmo,
      cursos: lido(
        cursosDoPercurso([...meus, ...(paraResponsaveis ?? [])], paraResponsaveis === null),
      ),
      anotacoes,
      conquistas:
        gami && Array.isArray(gami.badges) ? lido(conquistasDoPercurso(gami.badges)) : FALHOU,
      ranking: isTeamAccount(session)
        ? lido({ equipe: true as const })
        : board.state === 'ok'
          ? lido({ foraDoPlano: false, xpDoMes: board.data.me?.xp ?? null })
          : board.state === 'not-in-plan'
            ? lido({ foraDoPlano: true, xpDoMes: null })
            : board.state === 'classification-required'
              ? lido({ pendente: true as const })
              : FALHOU,
      readOnly: Boolean(session && isReadonlyImpersonation(session)),
    },
  }
}

/** A rota BFF chamada aqui mesmo, com os cabeçalhos do documento (a sessão e a recusa são dela). */
async function rotas() {
  return (await import('@/server/shell')).shell.routes
}

/** Meus certificados: a primeira página e os cursos que ainda vão gerar certificado. */
export async function readCertificados(): Promise<CertificadosDados> {
  const session = await getSession().catch(() => null)
  const [request, routes] = await Promise.all([homeRequest(session), rotas()])
  const [lista, meus, paraResponsaveis] = await Promise.all([
    ler(
      () =>
        corpoDaRota(() =>
          routes.certificateOwnList.GET(
            new Request(new URL('/api/certificates', request.url), { headers: request.headers }),
          ),
        ),
      (body): Read<PublicOwnCertificateList> => {
        const parsed = PublicOwnCertificateListSchema.safeParse(body)
        return parsed.success ? lido(parsed.data) : FALHOU
      },
    ),
    shell.members.listMyCourses().catch(() => null),
    cursosParaResponsaveis(),
  ])
  const estudo = studyCoursesOf(ok200(meus))
  const previa = ok200(meus)?.viewMode === 'content_preview'
  return {
    lista,
    // A prévia da equipe não tem cursos em andamento (a parte some); a falha diz que falhou.
    emAndamento: previa
      ? null
      : estudo
        ? lido(cursosDoPercurso([...estudo, ...(paraResponsaveis ?? [])]).emAndamento)
        : FALHOU,
  }
}

/** Oficinas ao vivo: a agenda das vagas do PRÓPRIO adulto, e se a família tem crianças. */
export async function readOficinas(): Promise<{
  agenda: Read<LiveCatalogView>
  temCrianca: boolean
}> {
  const session = await getSession().catch(() => null)
  const [request, routes, frame] = await Promise.all([
    homeRequest(session),
    rotas(),
    readFrameChildren(session, { includeBands: false }).catch(() => null),
  ])
  const agenda = await ler(
    () =>
      corpoDaRota(() =>
        routes.live(
          new Request(new URL('/api/live/catalog', request.url), { headers: request.headers }),
          { params: Promise.resolve({ path: ['catalog'] }) },
        ),
      ),
    (body): Read<LiveCatalogView> => {
      const view = body as Partial<LiveCatalogView> | null
      return view &&
        Array.isArray(view.sessions) &&
        Array.isArray(view.cohorts) &&
        Array.isArray(view.enrollments)
        ? lido({ ...(view as LiveCatalogView), courses: view.courses ?? [] })
        : FALHOU
    },
  )
  return { agenda, temCrianca: frame?.temCrianca ?? false }
}
