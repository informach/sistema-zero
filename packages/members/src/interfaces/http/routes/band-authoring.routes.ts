import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import type { BandAuthoringService } from '../../../application/band-authoring/band-authoring.service'
import type { BandTrackService } from '../../../application/band-tracks/band-track.service'
import type { LearnerTracksService } from '../../../application/band-tracks/learner-tracks.service'
import type { ToolAccessService } from '../../../application/creator-tools/tool-access.service'
import { assertInternalCaller, resolveCourseSession, resolveUserId } from '../auth'
import { ownPersonaReadActor } from '../own-persona-actor'
import { editorialActor, type Headers } from './editorial.routes'

export interface BandAuthoringRoutesDeps {
  bands: BandAuthoringService
  /** Trilhas por faixa (T6): a autoria das trilhas. */
  tracks: BandTrackService
  /** Trilhas por faixa (T6b): o que quem aprende vê. */
  learnerTracks: LearnerTracksService
  /** Trilhas por faixa (T8): as ferramentas que cada faixa libera. */
  tools: ToolAccessService
  internalToken: string | undefined
  requireAdminEnabled: boolean
}

const Uuid = t.String({ format: 'uuid' })
/** Corpo validado no serviço pelo schema estrito do Core (campo estranho = 400). */
const Body = t.Unknown()

/**
 * Trilhas por faixa (T5): a autoria das faixas, das áreas e das marcações de cada curso (só a
 * sessão própria da equipe, como a Publicação) e a leitura das faixas e áreas para as telas.
 */
export function bandAuthoringRoutes(deps: BandAuthoringRoutesDeps) {
  const actor = (headers: Headers) => editorialActor(headers, deps.requireAdminEnabled)
  return (
    new Elysia({ name: 'band-authoring' })
      .onRequest(({ set }) => {
        set.headers['cache-control'] = 'private, no-store'
      })
      .onTransform(({ headers }) => {
        if (!deps.internalToken?.trim())
          throw new UnauthorizedError('Origem interna não configurada.')
        assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      })
      .get('/members/admin/age-bands', async ({ headers }) => {
        actor(headers)
        const [bands, areas] = await Promise.all([deps.bands.bands(), deps.bands.areas()])
        return { bands, areas }
      })
      .patch(
        '/members/admin/age-bands/:band',
        ({ headers, params, body }) =>
          deps.bands.updateBand({ userId: actor(headers).userId }, params.band, body),
        { params: t.Object({ band: t.String({ maxLength: 20 }) }), body: Body },
      )
      // Trilhas por faixa (T8): Faixas › Recursos das ferramentas.
      .get('/members/admin/age-band-tools', async ({ headers }) => {
        actor(headers)
        return { bands: await deps.tools.policies() }
      })
      .put(
        '/members/admin/age-bands/:band/tools',
        ({ headers, params, body }) =>
          deps.tools.updatePolicy({ userId: actor(headers).userId }, params.band, body),
        { params: t.Object({ band: t.String({ maxLength: 20 }) }), body: Body },
      )
      .get(
        '/members/admin/age-bands/:band/tools/history',
        ({ headers, params }) => {
          actor(headers)
          return deps.tools.policyHistory(params.band)
        },
        { params: t.Object({ band: t.String({ maxLength: 20 }) }) },
      )
      .post(
        '/members/admin/learning-areas',
        ({ headers, body, set }) => {
          const who = actor(headers)
          set.status = 201
          return deps.bands.createArea({ userId: who.userId }, body)
        },
        { body: Body },
      )
      .patch(
        '/members/admin/learning-areas/:slug',
        ({ headers, params, body }) =>
          deps.bands.updateArea({ userId: actor(headers).userId }, params.slug, body),
        { params: t.Object({ slug: t.String({ maxLength: 40 }) }), body: Body },
      )
      .get(
        '/members/admin/courses/:id/band-markings',
        ({ headers, params }) => {
          actor(headers)
          return deps.bands.courseMarkings(params.id)
        },
        { params: t.Object({ id: Uuid }) },
      )
      .put(
        '/members/admin/courses/:id/band-markings',
        ({ headers, params, body }) => {
          actor(headers)
          return deps.bands.updateCourseMarkings(params.id, body)
        },
        { params: t.Object({ id: Uuid }), body: Body },
      )
      // Trilhas por faixa (T6): a matriz, uma trilha, criar e mudar (publicar é mudar o estado).
      .get('/members/admin/band-tracks', ({ headers }) => {
        actor(headers)
        return deps.tracks.matrix()
      })
      .post(
        '/members/admin/band-tracks',
        ({ headers, body, set }) => {
          const who = actor(headers)
          set.status = 201
          return deps.tracks.create({ userId: who.userId, role: who.role }, body)
        },
        { body: Body },
      )
      .get(
        '/members/admin/band-tracks/:id',
        ({ headers, params }) => {
          actor(headers)
          return deps.tracks.get(params.id.toLowerCase())
        },
        { params: t.Object({ id: Uuid }) },
      )
      .patch(
        '/members/admin/band-tracks/:id',
        ({ headers, params, body }) => {
          const who = actor(headers)
          return deps.tracks.update(
            { userId: who.userId, role: who.role },
            params.id.toLowerCase(),
            body,
          )
        },
        { params: t.Object({ id: Uuid }), body: Body },
      )
      // Quem já começou a trilha (lote FE): só leitura da equipe, com o piso de privacidade; só os
      // itens que são curso contam.
      .get(
        '/members/admin/band-tracks/:id/stats',
        ({ headers, params }) => {
          actor(headers)
          return deps.tracks.stats(params.id.toLowerCase())
        },
        { params: t.Object({ id: Uuid }) },
      )
      // Trilhas por faixa (T6c): a cobertura da BNCC pelas trilhas publicadas de uma faixa.
      .get(
        '/members/admin/band-coverage/:band',
        ({ headers, params }) => {
          actor(headers)
          return deps.tracks.coverage(params.band)
        },
        { params: t.Object({ band: t.String({ maxLength: 20 }) }) },
      )
      // Trilhas por faixa (T6b): as trilhas de quem está na sessão (a criança pelo perfil; o adulto
      // pela conta) e uma trilha que aparece para ela.
      // A sessão própria (`ownPersonaActor` recusa responsável, crachá e atendimento em nome de
      // outra pessoa); a autoridade confere a sessão no serviço. Só leitura: aceita também a
      // sessão de suporte na área da criança (`ownPersonaReadActor`, 09/12/2026).
      .get('/members/band-tracks', ({ headers }) => {
        resolveUserId(headers)
        return deps.learnerTracks.forLearner(
          ownPersonaReadActor(headers),
          resolveCourseSession(headers),
        )
      })
      .get(
        '/members/band-tracks/:id',
        ({ headers, params }) => {
          resolveUserId(headers)
          return deps.learnerTracks.track(
            ownPersonaReadActor(headers),
            resolveCourseSession(headers),
            params.id,
          )
        },
        { params: t.Object({ id: Uuid }) },
      )
      // As faixas como as telas mostram (nome, cor, frase, as ferramentas em vigor) e as áreas em
      // uso. Qualquer sessão com conta lê: não há dado de pessoa.
      .get('/members/age-bands', async ({ headers }) => {
        resolveUserId(headers)
        const [bands, areas, tools] = await Promise.all([
          deps.bands.bands(),
          deps.bands.areas(),
          deps.tools.policies(),
        ])
        const toolsOf = new Map(tools.map((item) => [item.band, item.capabilities]))
        return {
          bands: bands.map((band) => ({ ...band, capabilities: toolsOf.get(band.band) ?? [] })),
          areas: areas.filter((area) => !area.archived),
        }
      })
  )
}
