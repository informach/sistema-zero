import { describe, expect, test } from 'bun:test'
import {
  EXPORTACOES_LISTA_MAX,
  ExportacoesListaSchema,
} from '@sistemazero/core/creations/exportacoes'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { CreationExportsService } from '../../src/application/creations/creation-exports.service'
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
const now = new Date('2026-12-11T15:00:00.000Z')

class InMemoryCreationExports implements CreationExportRepository {
  readonly rows = new Map<string, ExportacaoGuardada & { profileId: string }>()
  consultas = 0
  async registrar(input: Parameters<CreationExportRepository['registrar']>[0]) {
    const linha = {
      profileId: input.profileId,
      ferramenta: input.ferramenta,
      itemId: input.itemId,
      formato: input.formato,
      exportadoEm: input.agora,
    }
    this.rows.set(`${input.profileId}|${input.ferramenta}|${input.itemId}`, linha)
    const { profileId: _perfil, ...guardada } = linha
    return guardada
  }
  async recentes(profileId: string, ferramenta: 'pinta', limite: number) {
    this.consultas += 1
    return [...this.rows.values()]
      .filter((row) => row.profileId === profileId && row.ferramenta === ferramenta)
      .sort((a, b) => b.exportadoEm.getTime() - a.exportadoEm.getTime())
      .slice(0, limite)
      .map(({ profileId: _perfil, ...guardada }) => guardada)
  }
}

function app() {
  const repo = new InMemoryCreationExports()
  let tick = 0
  const service = new CreationExportsService({
    exportacoes: repo,
    clock: () => new Date(now.getTime() + 1000 * tick++),
  })
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = result.status
      return result.body
    })
    .use(creationExportsRoutes({ service, internalToken: TOKEN }))
  const call = (method: string, path: string, headers: Record<string, string>, body?: unknown) =>
    server.handle(
      new Request(`http://members.test${path}`, {
        method,
        headers: { 'content-type': 'application/json', ...headers },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    )
  return { call, repo }
}

const crianca = (perfil = PERFIL) => ({
  'x-internal-token': TOKEN,
  'x-auth-user-id': perfil,
  'x-auth-account-id': CONTA,
  'x-auth-kids-context': 'student',
})

describe('a imagem que a criança baixou do Pinta', () => {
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
