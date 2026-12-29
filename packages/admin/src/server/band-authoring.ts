import 'server-only'
import type {
  AgeBandSettingsView,
  BandCoverageView,
  CourseBandMarkingsView,
  LearningAreaView,
} from '@sistemazero/core/band-authoring'
import {
  type BandTrackMatrixView,
  BandTrackStartStatsSchema,
  type BandTrackView,
} from '@sistemazero/core/band-tracks'
import {
  CreatorToolPoliciesSchema,
  CreatorToolPolicyHistorySchema,
} from '@sistemazero/core/creator-tools'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { type GatewayResponse, gatewayFetch } from './gateway'

/**
 * Trilhas por faixa (U4): a autoria das faixas, das áreas, das trilhas e das marcações de cada curso
 * no Admin (`/members/admin/*` do Members, pelo gateway). A equipe lê; mudar é da administração (a
 * borda e o Members conferem o papel). Os parâmetros vão escapados no caminho.
 */
const seg = (value: string) => encodeURIComponent(value)

export function getAgeBands() {
  return gatewayFetch<{ bands: AgeBandSettingsView[]; areas: LearningAreaView[] }>(
    '/members/admin/age-bands',
  )
}
export function updateAgeBand(band: string, body: unknown) {
  return gatewayFetch<AgeBandSettingsView>(`/members/admin/age-bands/${seg(band)}`, {
    method: 'PATCH',
    body,
  })
}
export async function getBandTools() {
  const result = await gatewayFetch('/members/admin/age-band-tools')
  if (result.status >= 400) return result
  const parsed = CreatorToolPoliciesSchema.safeParse(result.body)
  return parsed.success
    ? { status: 200, body: parsed.data }
    : {
        status: 502,
        body: {
          error: {
            code: 'UPSTREAM_CONTRACT',
            message: 'Os recursos vieram fora do contrato. Tente atualizar a página.',
          },
        },
      }
}
export function updateBandTools(band: string, body: unknown) {
  return gatewayFetch(`/members/admin/age-bands/${seg(band)}/tools`, { method: 'PUT', body })
}
export async function getBandToolsHistory(band: string) {
  const result = await gatewayFetch(`/members/admin/age-bands/${seg(band)}/tools/history`)
  if (result.status >= 400) return result
  const parsed = CreatorToolPolicyHistorySchema.safeParse(result.body)
  return parsed.success
    ? { status: 200, body: parsed.data }
    : {
        status: 502,
        body: {
          error: {
            code: 'UPSTREAM_CONTRACT',
            message: 'O histórico veio fora do contrato. Tente novamente.',
          },
        },
      }
}
export function createLearningArea(body: unknown) {
  return gatewayFetch<LearningAreaView>('/members/admin/learning-areas', { method: 'POST', body })
}
export function updateLearningArea(slug: string, body: unknown) {
  return gatewayFetch<LearningAreaView>(`/members/admin/learning-areas/${seg(slug)}`, {
    method: 'PATCH',
    body,
  })
}
export function getCourseBandMarkings(courseId: string) {
  return gatewayFetch<CourseBandMarkingsView>(
    `/members/admin/courses/${seg(courseId)}/band-markings`,
  )
}
export function saveCourseBandMarkings(courseId: string, body: unknown) {
  return gatewayFetch<CourseBandMarkingsView>(
    `/members/admin/courses/${seg(courseId)}/band-markings`,
    { method: 'PUT', body },
  )
}
export function getBandTrackMatrix() {
  return gatewayFetch<BandTrackMatrixView>('/members/admin/band-tracks')
}
export function createBandTrack(body: unknown) {
  return gatewayFetch<BandTrackView>('/members/admin/band-tracks', { method: 'POST', body })
}
export function getBandTrack(id: string) {
  return gatewayFetch<BandTrackView>(`/members/admin/band-tracks/${seg(id)}`)
}
export function updateBandTrack(id: string, body: unknown) {
  return gatewayFetch<BandTrackView>(`/members/admin/band-tracks/${seg(id)}`, {
    method: 'PATCH',
    body,
  })
}
export function getBandCoverage(band: string) {
  return gatewayFetch<BandCoverageView>(`/members/admin/band-coverage/${seg(band)}`)
}

const UUID = new RegExp(IDENTITY_UUID_PATTERN)

/**
 * Quem já começou a trilha (lote FE): números com o piso de privacidade do Members. Id que não é
 * UUID nem chega ao gateway; a resposta passa pelo contrato estrito do core (um campo a mais, um
 * número quebrado ou a trilha errada viram 502, nunca chegam à tela).
 */
export async function getBandTrackStartStats(id: string): Promise<GatewayResponse<unknown>> {
  if (!UUID.test(id))
    return { status: 404, body: { error: { code: 'NOT_FOUND', message: 'Não encontrado.' } } }
  const result = await gatewayFetch<unknown>(`/members/admin/band-tracks/${seg(id)}/stats`)
  if (result.status >= 400) return result
  const parsed = BandTrackStartStatsSchema.safeParse(result.body)
  if (!parsed.success || parsed.data.trackId !== id.toLowerCase())
    return {
      status: 502,
      body: {
        error: {
          code: 'UPSTREAM_CONTRACT',
          message: 'Os números da trilha vieram fora do contrato.',
        },
      },
    }
  return { status: result.status, body: parsed.data }
}
