import { describe, expect, test } from 'bun:test'
import {
  EXPORTACOES_LISTA_MAX,
  ExportacoesListaSchema,
} from '@sistemazero/core/creations/exportacoes'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  type LearningStorageContext,
  ResolvedLearnerStorageScopeSchema,
} from '@sistemazero/core/learning-identity'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { CreationExportsService } from '../../src/application/creations/creation-exports.service'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type {
  CreationExportRepository,
  ExportacaoGuardada,
} from '../../src/domain/ports/creation-export-repository.port'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { creationExportsRoutes } from '../../src/interfaces/http/routes/creation-exports.routes'

/**
 * A imagem exportada das criações (o Meu acervo do Construtor, proposta visual de 11/12/2026): o
 * Pinta avisa que a criança baixou a imagem de um desenho e o acervo lê, numa consulta só, quais
 * desenhos têm imagem. A conta guarda o formato e a data, nunca o arquivo.
 */
const TOKEN = 'members-internal-token-0001'
const PERFIL = '3c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e'
const IRMAO = '4c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e'
const CONTA = '5c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e'
const SESSION = '6c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e'
const now = new Date('2026-12-11T15:00:00.000Z')

class InMemoryCreationExports implements CreationExportRepository {
  readonly rows = new Map<string, ExportacaoGuardada & { profileId: string }>()
  consultas = 0
  async registrar(input: Parameters<CreationExportRepository['registrar']>[0]) {
    if (input.context.kind !== 'learner_profile') throw new ForbiddenError()
    const profileId = input.context.scope.identity.profileId
    const linha = {
      profileId,
      ferramenta: input.ferramenta,
      itemId: input.itemId,
      formato: input.formato,
      exportadoEm: new Date(input.context.scope.checkedAt),
    }
    this.rows.set(`${profileId}|${input.ferramenta}|${input.itemId}`, linha)
    const { profileId: _perfil, ...guardada } = linha
    return guardada
  }
  async recentes(context: LearningStorageContext, ferramenta: 'pinta', limite: number) {
    if (context.kind !== 'learner_profile') throw new ForbiddenError()
    const profileId = context.scope.identity.profileId
    this.consultas += 1
    return [...this.rows.values()]
      .filter((row) => row.profileId === profileId && row.ferramenta === ferramenta)
      .sort((a, b) => b.exportadoEm.getTime() - a.exportadoEm.getTime())
      .slice(0, limite)
      .map(({ profileId: _perfil, ...guardada }) => guardada)
  }
}

function app(options: { source?: 'unavailable' | 'denied' | 'wrong_profile' } = {}) {
  const repo = new InMemoryCreationExports()
  let tick = 0
  const clock = () => new Date(now.getTime() + 1000 * tick)
  const service = new CreationExportsService({ exportacoes: repo })
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = result.status
      return result.body
    })
    .use(
      creationExportsRoutes({
        service,
        internalToken: TOKEN,
        clock,
        learner: {
          async resolve(request) {
            if (options.source === 'unavailable') throw new LearningIdentityUnavailableError()
            if (options.source === 'denied') throw new ForbiddenError()
            const actor = {
              ...request,
              profileId: options.source === 'wrong_profile' ? IRMAO : request.profileId,
            }
            // Frame de contrato sintético: a prova SQL do Auth é separada desta fronteira HTTP.
            return ResolvedLearnerStorageScopeSchema.parse({
              state: 'resolved',
              actor,
              identity: {
                kind: 'learner_profile',
                profileId: actor.profileId,
                creatorAccountSnapshotId: CONTA,
              },
              verifiedActor: {
                kind: 'learner',
                actorId: actor.userId,
                sessionId: actor.sessionId,
                effectiveProfileId: actor.profileId,
                familyId: CONTA,
                supportCaseId: null,
                authorizationVersion: 1,
              },
              authorizationVersion: 1,
              checkedAt: clock().toISOString(),
              validUntil: new Date(clock().getTime() + 2000).toISOString(),
            })
          },
        },
      }),
    )
  const call = async (
    method: string,
    path: string,
    headers: Record<string, string>,
    body?: unknown,
  ) => {
    const response = await server.handle(
      new Request(`http://members.test${path}`, {
        method,
        headers: { 'content-type': 'application/json', ...headers },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    )
    tick++
    return response
  }
  return { call, repo }
}

const crianca = (perfil = PERFIL) => ({
  'x-internal-token': TOKEN,
  'x-auth-user-id': perfil,
  'x-auth-account-id': CONTA,
  'x-auth-kids-context': 'student',
  'x-auth-user-status': 'active',
  'x-auth-kids-session-id': SESSION,
})

describe('a imagem que a criança baixou do Pinta', () => {
  for (const source of ['unavailable', 'denied', 'wrong_profile'] as const) {
    test(`fonte atual ${source} não lê nem grava marcadores`, async () => {
      const { call, repo } = app({ source })
      const expected = source === 'denied' ? 403 : 503
      expect(
        (
          await call('POST', '/members/creation-exports', crianca(), {
            ferramenta: 'pinta',
            itemId: 'gato-1',
            formato: 'png',
          })
        ).status,
      ).toBe(expected)
      expect(
        (await call('GET', '/members/creation-exports?ferramenta=pinta', crianca())).status,
      ).toBe(expected)
      expect(repo.rows.size).toBe(0)
      expect(repo.consultas).toBe(0)
    })
  }
  test('baixar guarda o formato e a data; baixar de novo troca, sem duplicar', async () => {
    const { call, repo } = app()
    const primeiro = await call('POST', '/members/creation-exports', crianca(), {
      ferramenta: 'pinta',
      itemId: 'gato-1',
      formato: 'png',
    })
    expect(primeiro.status).toBe(200)
    expect(primeiro.headers.get('cache-control')).toBe('private, no-store')
    expect(await primeiro.json()).toEqual({
      ferramenta: 'pinta',
      itemId: 'gato-1',
      formato: 'png',
      exportadoEm: now.toISOString(),
    })
    await call('POST', '/members/creation-exports', crianca(), {
      ferramenta: 'pinta',
      itemId: 'gato-1',
      formato: 'gif',
    })
    await call('POST', '/members/creation-exports', crianca(), {
      ferramenta: 'pinta',
      itemId: 'mapa-2',
      formato: 'folha',
    })
    await call('POST', '/members/creation-exports', crianca(IRMAO), {
      ferramenta: 'pinta',
      itemId: 'do-irmao',
      formato: 'png',
    })
    expect(repo.rows.size).toBe(3)

    const lista = await call('GET', '/members/creation-exports?ferramenta=pinta', crianca())
    expect(lista.status).toBe(200)
    const body = ExportacoesListaSchema.parse(await lista.json())
    // A mais recente primeiro, só as do próprio perfil, numa consulta só.
    expect(body.items.map((item) => [item.itemId, item.formato])).toEqual([
      ['mapa-2', 'folha'],
      ['gato-1', 'gif'],
    ])
    expect(repo.consultas).toBe(1)
    expect(EXPORTACOES_LISTA_MAX).toBe(100)
  })

  test('só a criança na própria sessão; corpo torto e ferramenta desconhecida não entram', async () => {
    const { call, repo } = app()
    const ok = { ferramenta: 'pinta', itemId: 'gato-1', formato: 'png' }
    const adulto = {
      'x-internal-token': TOKEN,
      'x-auth-user-id': CONTA,
      'x-auth-account-id': CONTA,
    }
    expect((await call('POST', '/members/creation-exports', adulto, ok)).status).toBe(403)
    const suporte = { ...crianca(), 'x-auth-impersonator-id': CONTA }
    expect((await call('GET', '/members/creation-exports?ferramenta=pinta', suporte)).status).toBe(
      403,
    )
    const semToken = { ...crianca(), 'x-internal-token': 'outro' }
    expect((await call('POST', '/members/creation-exports', semToken, ok)).status).toBe(401)
    for (const torto of [
      { ...ok, formato: 'jpg' },
      { ...ok, ferramenta: 'molda' },
      { ...ok, itemId: '../outro' },
    ])
      expect((await call('POST', '/members/creation-exports', crianca(), torto)).status).toBe(400)
    expect(
      (await call('GET', '/members/creation-exports?ferramenta=molda', crianca())).status,
    ).toBe(400)
    expect(repo.rows.size).toBe(0)
  })

  test('sem o serviço montado, responde indisponível', async () => {
    const server = new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = result.status
        return result.body
      })
      .use(creationExportsRoutes({ service: undefined, internalToken: TOKEN }))
    const res = await server.handle(
      new Request('http://members.test/members/creation-exports?ferramenta=pinta', {
        headers: crianca(),
      }),
    )
    expect(res.status).toBe(503)
  })
})
