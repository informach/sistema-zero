import 'server-only'
import type {
  AgeBandSettingsView,
  BandCoverageView,
  CourseBandMarkingsView,
  LearningAreaView,
} from '@sistemazero/core/band-authoring'
import type { BandTrackMatrixView, BandTrackView } from '@sistemazero/core/band-tracks'
import type { CreatorCapability } from '@sistemazero/core/creator-tools'
import { gatewayFetch } from './gateway'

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
export function getBandTools() {
  return gatewayFetch<{ bands: { band: string; capabilities: CreatorCapability[] }[] }>(
    '/members/admin/age-band-tools',
  )
}
export function updateBandTools(band: string, body: unknown) {
  return gatewayFetch(`/members/admin/age-bands/${seg(band)}/tools`, { method: 'PUT', body })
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
