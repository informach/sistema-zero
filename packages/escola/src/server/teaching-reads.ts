import 'server-only'
import {
  SCHOOL_TEACHING_LESSONS_MAX,
  type SchoolBandTracksView,
  type SchoolClassAgeBand,
  type SchoolFormationView,
  type SchoolLessonCardView,
  type SchoolLibraryView,
} from '@sistemazero/core/institutions'
import type { CertificateView } from '@sistemazero/member-shell/lib/types'
import { cache } from 'react'
import {
  isHelpItem,
  type SchoolWorkshopHelpConversationView,
  type SchoolWorkshopHelpItem,
} from '@/lib/school-workshop-help'
import type { SchoolRead } from './school-reads'
import { shell } from './shell-context'

/**
 * O que as telas do professor (A3) leem do Members, de Server Component (`gatewayFetchReadonly`, sem
 * renovar o token: o proxy já renovou). O Members só responde à sessão do app Escola com vínculo de
 * equipe (`/members/school/*`). Mesma régua das leituras do espaço: o corpo precisa ter a parte que
 * a tela usa; senão, `{ok:false, status: 502}` e a página mostra o cartão de erro daquela parte.
 */

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

async function readMembers<T>(
  path: string,
  shape: (body: Record<string, unknown>) => boolean,
  opts: { query?: Record<string, string | undefined>; body?: unknown } = {},
): Promise<SchoolRead<T>> {
  try {
    const res = await shell.gateway.gatewayFetchReadonly<T>(path, {
      ...(opts.query ? { query: opts.query } : {}),
      ...(opts.body === undefined ? {} : { method: 'POST', body: opts.body }),
    })
    if (res.status !== 200) return { ok: false, status: res.status }
    return isObject(res.body) && shape(res.body)
      ? { ok: true, data: res.body as T }
      : { ok: false, status: 502 }
  } catch {
    return { ok: false, status: 503 }
  }
}

/**
 * Trilhas por faixa (U3, prancha Esc-Trilhas): as trilhas publicadas de uma faixa, com as aulas de
 * cada curso, os desafios, o guia e o que a conta de quem lê já fez.
 */
export const readBandTracks = cache((band: SchoolClassAgeBand) =>
  readMembers<SchoolBandTracksView>(
    '/members/school/band-tracks',
    (body) =>
      body.band === band &&
      Array.isArray(body.tracks) &&
      Array.isArray(body.areas) &&
      (body.challenges === null || isObject(body.challenges)),
    { query: { band } },
  ),
)

/** O cartão de até 20 aulas de curso (P1, P7 e as Trilhas). Sem aula pedida, a lista vazia. */
export async function readLessonCards(
  lessonIds: readonly string[],
): Promise<SchoolRead<{ lessons: SchoolLessonCardView[] }>> {
  const ids = [...new Set(lessonIds)].slice(0, SCHOOL_TEACHING_LESSONS_MAX)
  if (!ids.length) return { ok: true, data: { lessons: [] } }
  return readMembers<{ lessons: SchoolLessonCardView[] }>(
    '/members/school/lessons',
    (body) => Array.isArray(body.lessons),
    {
      body: { lessonIds: ids },
    },
  )
}

/** A Biblioteca Escolar publicada e o resumo das atividades (P3 e P5). */
export const readLibrary = cache(() =>
  readMembers<SchoolLibraryView>(
    '/members/school/library',
    (body) => (body.library === null || isObject(body.library)) && Array.isArray(body.activities),
  ),
)

/** As trilhas da formação, com as aulas e o progresso da própria conta (P9). */
export const readFormation = cache(() =>
  readMembers<SchoolFormationView>('/members/school/formation', (body) =>
    Array.isArray(body.courses),
  ),
)

/** Quantas páginas de certificados a P9 lê no máximo (o Members manda 100 por página). */
export const CERTIFICATE_PAGES = 5

type CertificateCursor = { issuedAt: string; id: string }

const isCursor = (value: unknown): value is CertificateCursor =>
  isObject(value) && typeof value.issuedAt === 'string' && typeof value.id === 'string'

/**
 * Os certificados da própria conta, para os da formação (P9). Revisão da A3: segue o `nextCursor` do
 * Members até `CERTIFICATE_PAGES` páginas (a trilha certificada pode estar depois da primeira). Uma
 * página que falha faz a leitura inteira falhar: a lista pela metade esconderia um certificado.
 */
export const readOwnCertificates = cache(
  async (): Promise<SchoolRead<{ certificates: CertificateView[] }>> => {
    const certificates: CertificateView[] = []
    let after: CertificateCursor | null = null
    for (let page = 0; page < CERTIFICATE_PAGES; page++) {
      const query: Record<string, string> | undefined = after
        ? { afterIssuedAt: after.issuedAt, afterId: after.id }
        : undefined
      const read: SchoolRead<{ certificates: CertificateView[]; nextCursor?: unknown }> =
        await readMembers<{ certificates: CertificateView[]; nextCursor?: unknown }>(
          '/members/certificates',
          (body) => Array.isArray(body.certificates),
          query ? { query } : {},
        )
      if (!read.ok) return read
      certificates.push(...read.data.certificates)
      if (!isCursor(read.data.nextCursor)) break
      after = read.data.nextCursor
    }
    return { ok: true, data: { certificates } }
  },
)

/**
 * E-7: os pedidos de ajuda das crianças nas oficinas que a pessoa pode conduzir ou ajudar agora
 * (o Members decide pela delegação de agora). Até 50, os mais recentes primeiro.
 */
export const readWorkshopHelp = cache(() =>
  readMembers<{ conversations: SchoolWorkshopHelpItem[] }>(
    '/members/school/workshop-help',
    (body) => Array.isArray(body.conversations) && body.conversations.every(isHelpItem),
  ),
)

/** Uma conversa de ajuda com os recados (o Members recusa a que a pessoa não pode ver: 404). */
export function readWorkshopHelpConversation(id: string) {
  return readMembers<SchoolWorkshopHelpConversationView>(
    `/members/school/workshop-help/${encodeURIComponent(id)}`,
    (body) => isHelpItem(body.conversation) && Array.isArray(body.messages),
  )
}
