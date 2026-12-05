import 'server-only'
import {
  SCHOOL_TEACHING_LESSONS_MAX,
  type SchoolFormationView,
  type SchoolJourneyView,
  type SchoolLessonCardView,
  type SchoolLibraryView,
} from '@sistemazero/core/institutions'
import type { CertificateView } from '@sistemazero/member-shell/lib/types'
import { cache } from 'react'
import type { SchoolRead } from './school-reads'
import { shell } from './shell'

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

/** O mapa da Jornada: os postos e o posto pedido (sem dizer, o primeiro). P4. */
export const readJourney = cache((level?: string) =>
  readMembers<SchoolJourneyView>(
    '/members/school/journey',
    (body) => Array.isArray(body.stages) && (body.stage === null || isObject(body.stage)),
    level ? { query: { level } } : {},
  ),
)

/** O cartão de até 20 aulas da Jornada (P1, P4 e P7). Sem aula pedida, a lista vazia. */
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

/** Os certificados da própria conta (a primeira página), para os da formação (P9). */
export const readOwnCertificates = cache(() =>
  readMembers<{ certificates: CertificateView[] }>('/members/certificates', (body) =>
    Array.isArray(body.certificates),
  ),
)
