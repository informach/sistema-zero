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
 * renovar o token: o proxy jÃ¡ renovou). O Members sÃ³ responde Ã  sessÃ£o do app Escola com vÃ­nculo de
 * equipe (`/members/school/*`). Mesma rÃ©gua das leituras do espaÃ§o: o corpo precisa ter a parte que
 * a tela usa; senÃ£o, `{ok:false, status: 502}` e a pÃ¡gina mostra o cartÃ£o de erro daquela parte.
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

/** O cartÃ£o de atÃ© 20 aulas da Jornada (P1, P4 e P7). Sem aula pedida, a lista vazia. */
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

/** As trilhas da formaÃ§Ã£o, com as aulas e o progresso da prÃ³pria conta (P9). */
export const readFormation = cache(() =>
  readMembers<SchoolFormationView>('/members/school/formation', (body) =>
    Array.isArray(body.courses),
  ),
)

/** Quantas pÃ¡ginas de certificados a P9 lÃª no mÃ¡ximo (o Members manda 100 por pÃ¡gina). */
export const CERTIFICATE_PAGES = 5

type CertificateCursor = { issuedAt: string; id: string }

const isCursor = (value: unknown): value is CertificateCursor =>
  isObject(value) && typeof value.issuedAt === 'string' && typeof value.id === 'string'

/**
 * Os certificados da prÃ³pria conta, para os da formaÃ§Ã£o (P9). RevisÃ£o da A3: segue o `nextCursor` do
 * Members atÃ© `CERTIFICATE_PAGES` pÃ¡ginas (a trilha certificada pode estar depois da primeira). Uma
 * pÃ¡gina que falha faz a leitura inteira falhar: a lista pela metade esconderia um certificado.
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
