import { ACTIVITY_MATERIAL_CONFIRM_CONSUMER } from '@sistemazero/core/activity-library'
import {
  ACTIVITY_MANIFEST_COMMAND_MAX_BYTES,
  ACTIVITY_TRACK_IMPORT_MAX_BYTES,
} from '@sistemazero/core/activity-manifests'
import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
type Method = 'GET' | 'POST' | 'PATCH' | 'PUT'

/** Rascunho inteiro e revisão com todas as observações: mesmo valor do Members. */
export const ACTIVITY_LIBRARY_LARGE_BODY_BYTES = 1_048_576

/**
 * Bibliotecas de atividades (P1-10). A equipe lê a autoria; criar, editar, revisar, publicar e
 * retirar são da administração (o Members confere de novo papel e sessão própria regular). Os
 * caminhos têm `/admin/` e `/internal/`, então a política do Kids os bloqueia.
 * - `admin-bff` (HMAC, opcional): o BFF do Admin confirma o material depois de conferir o hash.
 * - `funnel` (HMAC): a venda pergunta o id da biblioteca publicada pelo slug.
 * A leitura infantil não tem rota aqui até o player (P1-11).
 */
export function activityLibraryGatewayRoutes(transforms: Route['transforms']): Route[] {
  const team = [...TEAM_ROLES],
    admin = [...TEAM_ADMIN_ROLES]
  const staffRoutes: [string, Method, string, string[], number, number][] = [
    [
      'track-import-preview',
      'POST',
      'activity-track-import/preview',
      team,
      20,
      ACTIVITY_TRACK_IMPORT_MAX_BYTES + 65_536,
    ],
    [
      'track-import-apply',
      'POST',
      'activity-track-import/apply',
      admin,
      10,
      ACTIVITY_TRACK_IMPORT_MAX_BYTES + 65_536,
    ],
    ['libraries', 'GET', 'activity-libraries', team, 120, 0],
    ['library-create', 'POST', 'activity-libraries', admin, 30, 8_192],
    ['library', 'GET', 'activity-libraries/:libraryId', team, 120, 0],
    ['library-update', 'PATCH', 'activity-libraries/:libraryId', admin, 30, 8_192],
    ['library-state', 'POST', 'activity-libraries/:libraryId/state', admin, 20, 4_096],
    ['library-activities', 'GET', 'activity-libraries/:libraryId/activities', team, 120, 0],
    ['library-manifest', 'GET', 'activity-libraries/:libraryId/manifest', team, 30, 0],
    ['activity-manifest', 'GET', 'library-activities/:activityId/manifest', team, 60, 0],
    [
      'manifest-preview',
      'POST',
      'activity-manifests/preview',
      team,
      30,
      ACTIVITY_MANIFEST_COMMAND_MAX_BYTES,
    ],
    [
      'manifest-apply',
      'POST',
      'activity-manifests/apply',
      admin,
      10,
      ACTIVITY_MANIFEST_COMMAND_MAX_BYTES,
    ],
    [
      'library-activity',
      'GET',
      'activity-libraries/:libraryId/activities/:activityId',
      team,
      120,
      0,
    ],
    ['materials', 'GET', 'activity-materials', team, 120, 0],
    ['material-reserve', 'POST', 'activity-materials/reserve', admin, 120, 8_192],
    ['draft-create', 'POST', 'activity-drafts', admin, 30, 4_096],
    ['draft', 'GET', 'activity-drafts/:draftId', team, 120, 0],
    [
      'draft-save',
      'PUT',
      'activity-drafts/:draftId',
      admin,
      120,
      ACTIVITY_LIBRARY_LARGE_BODY_BYTES,
    ],
    ['previews', 'GET', 'activity-drafts/:draftId/previews', team, 120, 0],
    ['preview-create', 'POST', 'activity-drafts/:draftId/previews', admin, 60, 4_096],
    ['publish', 'POST', 'activity-drafts/:draftId/publish', admin, 20, 4_096],
    ['preview', 'GET', 'activity-previews/:previewId', team, 120, 0],
    ['reviews', 'GET', 'activity-previews/:previewId/reviews', team, 120, 0],
    [
      'review-create',
      'POST',
      'activity-previews/:previewId/reviews',
      admin,
      30,
      ACTIVITY_LIBRARY_LARGE_BODY_BYTES,
    ],
    ['revisions', 'GET', 'library-activities/:activityId/revisions', team, 120, 0],
    // Medição agregada do Jogo de Treino (sem perfil): só leitura da equipe.
    ['measurements', 'GET', 'library-activities/:activityId/measurements', team, 120, 0],
    // Resultado agregado do simulado (sem perfil nem tentativa): só leitura da equipe. Lê até
    // 50 revisões × 2000 entregas, então o limite é menor que o das outras leituras.
    ['assessment-results', 'GET', 'library-activities/:activityId/assessment-results', team, 30, 0],
    ['withdraw', 'POST', 'activity-revisions/:revisionId/withdraw', admin, 20, 8_192],
  ]
  const internal = (id: string, path: string, consumer: string): Route => ({
    id: `members-activity-libraries-internal-${id}`,
    methods: ['POST'],
    pathPattern: `/members/internal/activity-libraries/${path}`,
    service: 'members',
    auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: [consumer] },
    transforms,
    maxBodyBytes: 4_096,
    rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
  })
  return [
    ...staffRoutes.map<Route>(([id, method, path, roles, limit, maxBodyBytes]) => ({
      id: `members-admin-activity-libraries-${id}`,
      methods: [method],
      pathPattern: `/members/admin/${path}`,
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles, statuses: ['active'] },
      transforms,
      rateLimit: { max: limit, windowMs: 60_000, by: 'principal' },
      ...(method === 'GET' ? {} : { maxBodyBytes, audit: {} }),
      // Um lote tem até 50 atividades. O retry de uma aplicação pertence ao comando
      // idempotente do Admin, não a uma segunda tentativa automática do proxy.
      ...(id.startsWith('manifest-') || id.startsWith('track-import-')
        ? { timeoutMs: 45_000, retries: 0 }
        : {}),
    })),
    internal('material-confirm', 'materials/confirm', ACTIVITY_MATERIAL_CONFIRM_CONSUMER),
    internal('published', 'published', 'funnel'),
  ]
}
