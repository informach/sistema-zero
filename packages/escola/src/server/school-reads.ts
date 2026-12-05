import 'server-only'
import type {
  InstitutionPersonView,
  SchoolActivitiesPageView,
  SchoolChargeSpaceView,
  SchoolClassView,
  SchoolContractSummaryView,
  SchoolDeviceView,
  SchoolImplantationView,
  SchoolImportBatchView,
  SchoolStudentsView,
  SchoolUnitView,
  SchoolYearView,
} from '@sistemazero/core/institutions'
import { cache } from 'react'
import { shell } from './shell'
import { schoolPath } from './space-bff'

/**
 * As leituras das páginas do Escola (A2), pelo espaço da escola no serviço das escolas, de Server
 * Component: `gatewayFetchReadonly` (não renova token; o proxy já renovou). Cada leitura diz se deu
 * certo e, se não, o status: a página mostra o estado de erro daquela parte, nunca um número
 * inventado. Deduplicadas pelo React no mesmo pedido.
 */

export type SchoolRead<T> = { ok: true; data: T } | { ok: false; status: number }

type Query = Record<string, string | number | undefined | null>

/**
 * Revisão da A2: o corpo do 200 precisa ter a parte que a tela usa (a régua de cada leitura).
 * Sem ela, a leitura falha com 502 (resposta que não é a do contrato) e a página mostra o cartão de
 * erro daquela parte, em vez de ler `undefined` e quebrar.
 */
type Shape = (body: Record<string, unknown>) => boolean

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const listOf =
  (key: string): Shape =>
  (body) =>
    Array.isArray(body[key])

async function readSpace<T>(
  institutionId: string,
  rest: string,
  shape: Shape,
  query?: Query,
): Promise<SchoolRead<T>> {
  try {
    const res = await shell.gateway.gatewayFetchReadonly<T>(schoolPath({ institutionId }, rest), {
      ...(query ? { query } : {}),
    })
    if (res.status !== 200) return { ok: false, status: res.status }
    return isObject(res.body) && shape(res.body)
      ? { ok: true, data: res.body as T }
      : { ok: false, status: 502 }
  } catch {
    return { ok: false, status: 503 }
  }
}

export const readUnit = cache((institutionId: string) =>
  readSpace<{ school: SchoolUnitView }>(
    institutionId,
    '',
    (body) =>
      isObject(body.school) &&
      isObject(body.school.institution) &&
      typeof body.school.institution.name === 'string',
  ),
)

export const readImplantation = cache((institutionId: string) =>
  readSpace<SchoolImplantationView>(institutionId, '/implantation', listOf('steps')),
)

/** O contrato em vigor (só a gestão; `contract: null` sem contrato em vigor). */
export const readContract = cache((institutionId: string) =>
  readSpace<{ contract: SchoolContractSummaryView | null }>(
    institutionId,
    '/contract',
    (body) => body.contract === null || isObject(body.contract),
  ),
)

/** As cobranças (só a gestão). */
export const readCharges = cache((institutionId: string) =>
  readSpace<{ charges: SchoolChargeSpaceView[] }>(institutionId, '/charges', listOf('charges')),
)

export const readYears = cache((institutionId: string) =>
  readSpace<{ years: SchoolYearView[] }>(institutionId, '/years', listOf('years')),
)

/** As turmas (de um ano letivo, ou de todos). */
export const readClasses = cache((institutionId: string, yearId?: string) =>
  readSpace<{ classes: SchoolClassView[] }>(
    institutionId,
    '/classes',
    listOf('classes'),
    yearId ? { yearId } : undefined,
  ),
)

/** As pessoas da escola (gestão e coordenação). */
export const readPeople = cache((institutionId: string) =>
  readSpace<{ people: InstitutionPersonView[] }>(institutionId, '/people', listOf('people')),
)

export const readStudents = cache(
  (institutionId: string, classId?: string, status?: string, cursor?: string, limit?: number) =>
    readSpace<SchoolStudentsView>(
      institutionId,
      '/students',
      (body) => Array.isArray(body.students) && isObject(body.counts),
      { classId, status, cursor, limit },
    ),
)

export const readDevices = cache((institutionId: string) =>
  readSpace<{ devices: SchoolDeviceView[] }>(institutionId, '/devices', listOf('devices')),
)

/** As atividades (abertas sem dizer), as mais novas primeiro. */
export const readActivities = cache(
  (institutionId: string, state = 'abertas', classId?: string, limit = 100) =>
    readSpace<SchoolActivitiesPageView>(institutionId, '/activities', listOf('items'), {
      state,
      classId,
      limit,
    }),
)

export const readImport = cache((institutionId: string, batchId: string) =>
  readSpace<{ batch: SchoolImportBatchView }>(
    institutionId,
    `/imports/${encodeURIComponent(batchId)}`,
    (body) => isObject(body.batch),
  ),
)

/** O ano letivo em andamento; sem ele, o planejado mais novo. */
export function currentYear(years: readonly SchoolYearView[]): SchoolYearView | null {
  return (
    years.find((year) => year.status === 'ativo') ??
    [...years]
      .filter((year) => year.status === 'planejado')
      .sort((a, b) => b.startsOn.localeCompare(a.startsOn))[0] ??
    null
  )
}
