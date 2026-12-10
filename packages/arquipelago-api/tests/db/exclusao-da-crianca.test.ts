import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { criarSalvamentoInicial } from '@sistemazero/arquipelago-contracts'
import {
  LEARNER_REMOVAL_GRACE_MS,
  type LearnerRemovalPurpose,
  learnerRemovalPeerReceiptHash,
  learnerRemovalPurposeHash,
} from '@sistemazero/core/account-removal/learner'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import {
  ExclusaoNaoConfirmadaError,
  ServicoDaExclusaoDaCrianca,
} from '../../src/application/exclusao-da-crianca'
import { criarFonteDoPropositoHttp } from '../../src/infrastructure/auth/proposito-da-exclusao-http'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleRepositorioDoJogo } from '../../src/infrastructure/persistence/drizzle/repositorio'
import { DrizzleRepositorioDaExclusaoDaCrianca } from '../../src/infrastructure/persistence/drizzle/repositorio-da-exclusao-da-crianca'

/**
 * Exclusão definitiva do perfil da criança, par do jogo (lote 7). Banco DESCARTÁVEL próprio
 * (`arquipelago_test`) num Postgres local (porta 5433, ou `TEST_DATABASE_URL`). Sem banco, pula.
 */
const NOME = 'arquipelago_test'
const BASE = process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5433/postgres'

async function prepararBanco(): Promise<string | null> {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL
  const admin = postgres(BASE, { max: 1, connect_timeout: 2, onnotice: () => {} })
  try {
    await admin`select 1`
    try {
      await admin.unsafe(`CREATE DATABASE ${NOME}`)
    } catch (erro) {
      if ((erro as { code?: string }).code !== '42P04') throw erro
    }
    const u = new URL(BASE)
    u.pathname = `/${NOME}`
    return u.toString()
  } catch {
    return null
  } finally {
    await admin.end({ timeout: 1 }).catch(() => {})
  }
}

const url = await prepararBanco()
if (!url) console.warn('[tests/db] Postgres indisponível: exclusão da criança no jogo PULADA.')

const pedidoEm = Date.parse('2026-12-01T12:00:00.000Z')
const agora = pedidoEm + LEARNER_REMOVAL_GRACE_MS + 60_000

describe.skipIf(!url)('par do jogo na exclusão da criança (Postgres real)', () => {
  let conexao: DbConnection
  let jogo: DrizzleRepositorioDoJogo
  beforeAll(async () => {
    conexao = createDbConnection(url as string, { max: 4 })
    await migrate(conexao.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'arquipelago_migrations',
    })
    jogo = new DrizzleRepositorioDoJogo(conexao.db)
  })
  afterAll(async () => {
    await conexao?.close()
  })

  const guardar = (jogadorId: string, contaId: string) =>
    jogo.gravarSalvamento({
      jogadorId,
      publico: 'kids',
      revisaoBase: 0,
      salvamento: criarSalvamentoInicial(new Date(agora - 86_400_000)),
      agora: new Date(agora - 86_400_000),
      contaId,
    })

  function registro(operationId: string, profileId: string, requestedBy: string) {
    return {
      operationId,
      target: { kind: 'learner_profile' as const, profileId },
      requestedBy,
      requestedAt: new Date(pedidoEm).toISOString(),
      eraseAfter: new Date(pedidoEm + LEARNER_REMOVAL_GRACE_MS).toISOString(),
    }
  }
  function par(requestedBy: string, confirmado = true) {
    const relogio = () => new Date(agora + 10)
    return new ServicoDaExclusaoDaCrianca(
      criarFonteDoPropositoHttp({
        baseUrl: 'http://auth.test',
        tokenInterno: 'token-de-teste-interno',
        fetchImpl: async (_url, init) => {
          const corpo = JSON.parse(String(init?.body)) as {
            operationId: string
            target: { kind: 'learner_profile'; profileId: string }
          }
          const valor = registro(corpo.operationId, corpo.target.profileId, requestedBy)
          const proposito: LearnerRemovalPurpose = {
            source: 'auth-learner-removal-purpose-v1',
            request: {
              purpose: 'learner_removal_purpose_v1',
              operationId: corpo.operationId,
              target: corpo.target,
            },
            confirmation: confirmado
              ? { record: valor, purposeHash: learnerRemovalPurposeHash(valor) }
              : null,
            checkedAt: new Date(agora).toISOString(),
            validUntil: new Date(agora + 2000).toISOString(),
          }
          return Response.json(proposito)
        },
      }),
      new DrizzleRepositorioDaExclusaoDaCrianca(conexao.db, relogio),
      relogio,
    )
  }
  function pedido(profileId: string, requestedBy: string) {
    const operationId = randomUUID()
    return {
      purpose: 'learner_removal_peer_v1' as const,
      namespace: 'arquipelago' as const,
      operationId,
      target: { kind: 'learner_profile' as const, profileId },
      expectedPurposeHash: learnerRemovalPurposeHash(registro(operationId, profileId, requestedBy)),
    }
  }
  const salvamentoDe = async (id: string) =>
    (await conexao.sql`select 1 from arquipelago.salvamentos where jogador_id=${id}`).length
  const vinculoDe = async (id: string) =>
    (await conexao.sql`select 1 from arquipelago.perfis_da_conta where jogador_id=${id}`).length

  test('some o jogo da criança; o irmão da mesma conta segue; repetir devolve o mesmo recibo', async () => {
    const conta = randomUUID(),
      crianca = randomUUID(),
      irmao = randomUUID()
    expect((await guardar(crianca, conta)).ok).toBe(true)
    expect((await guardar(irmao, conta)).ok).toBe(true)
    const entrada = pedido(crianca, conta)
    const recibo = await par(conta).apagar(entrada)
    expect(recibo).toMatchObject({
      namespace: 'arquipelago',
      policy: 'arquipelago-learner-v1',
      retained: {},
      deleted: { salvamentos: 1, perfis_da_conta: 1 },
    })
    expect(recibo.receiptHash).toBe(learnerRemovalPeerReceiptHash(recibo))
    expect(await salvamentoDe(crianca)).toBe(0)
    expect(await vinculoDe(crianca)).toBe(0)
    expect(await salvamentoDe(irmao)).toBe(1)
    expect(await vinculoDe(irmao)).toBe(1)
    expect(await par(conta).apagar(entrada)).toEqual(recibo)
  })

  test('perfil-padrão com o UUID de quem pediu: nada sai, vai tudo para a equipe', async () => {
    const conta = randomUUID()
    expect((await guardar(conta, conta)).ok).toBe(true)
    const recibo = await par(conta).apagar(pedido(conta, conta))
    expect(recibo.deleted).toEqual({})
    expect(recibo.retained).toMatchObject({ ambiguous_salvamentos: 1 })
    expect(await salvamentoDe(conta)).toBe(1)
  })

  test('sem confirmação no Auth nada é apagado', async () => {
    const conta = randomUUID(),
      crianca = randomUUID()
    expect((await guardar(crianca, conta)).ok).toBe(true)
    const erro = await par(conta, false)
      .apagar(pedido(crianca, conta))
      .catch((causa: unknown) => causa)
    expect(erro instanceof ExclusaoNaoConfirmadaError).toBe(true)
    expect(await salvamentoDe(crianca)).toBe(1)
  })
})
