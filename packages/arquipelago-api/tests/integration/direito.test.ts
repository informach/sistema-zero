import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AccessDecision } from '@sistemazero/core/access-rights'
import { createLogger } from '@sistemazero/core/logging'
import { DireitoAoJogo, type LeitorDoDireito } from '../../src/application/direito-ao-jogo'
import { LeiturasDosMembros } from '../../src/application/leituras-dos-membros'
import { ConferenciaDoMapa } from '../../src/application/mapa-das-ilhas'
import { ServicoDaEquipe } from '../../src/application/servico-da-equipe'
import { ServicoDasCartas } from '../../src/application/servico-das-cartas'
import { ServicoDoJogo } from '../../src/application/servico-do-jogo'
import type { PoliticaDeAcesso } from '../../src/domain/acesso'
import { createServer } from '../../src/interfaces/http/server'
import { DesafiosEmMemoria, desafiosDesligados } from '../fakes/desafios'
import { RepositorioEmMemoria } from '../fakes/memoria'

/**
 * Direito positivo ao jogo (P1-03, 01/12/2026; antes, o degrau da família): a criança só joga com
 * fonte atual decidida pelo Members para a sessão dela. `/acesso` responde o motivo; toda outra
 * rota de quem joga recebe 403 `ACESSO_BLOQUEADO` pela porta da borda. Members fora = 424, nunca
 * liberado. Equipe e público adulto não são consultados (o adulto segue só pela política).
 */
const TOKEN = 'token-interno-de-teste'
const PERFIL = '11111111-1111-4111-8111-111111111111'
const CONTA_SEM_FONTE = '22222222-2222-4222-8222-222222222222'
const CONTA_COM_FONTE = '66666666-6666-4666-8666-666666666666'
const ADULTO = '44444444-4444-4444-8444-444444444444'
const SESSAO = '77777777-7777-4777-8777-777777777777'
const AGORA = new Date('2026-11-29T15:00:00Z')

const dir = mkdtempSync(join(tmpdir(), 'arq-degrau-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

let repo: RepositorioEmMemoria
let politica: PoliticaDeAcesso
let app: ReturnType<typeof createServer>
let leituras: string[]
let direitoDe: (conta: string) => Promise<AccessDecision>

function montar() {
  const leitor: LeitorDoDireito = {
    lerDireito: async (ator) => {
      leituras.push(ator.userId)
      expect(ator).toEqual({ userId: ator.userId, profileId: PERFIL, sessionId: SESSAO })
      return direitoDe(ator.userId)
    },
    lerCobertura: async (responsavel, perfis) => ({
      profiles: perfis.map((profileId) =>
        responsavel.userId === CONTA_COM_FONTE
          ? { state: 'covered', profileId, sourceGrantIds: [profileId], validUntil: null }
          : { state: 'not_covered', profileId },
      ),
    }),
    lerCasasCobertas: async () => [],
  }
  const direito = new DireitoAoJogo({ leitor })
  app = createServer({
    logger: createLogger({ level: 'error' }),
    servico: new ServicoDoJogo(repo, politica, () => AGORA, undefined, undefined, direito),
    cartas: new ServicoDasCartas(politica, new LeiturasDosMembros(null)),
    equipe: new ServicoDaEquipe(
      new DesafiosEmMemoria(),
      null,
      new LeiturasDosMembros(null),
      new ConferenciaDoMapa(null, createLogger({ level: 'error' })),
      () => AGORA,
    ),
    desafios: desafiosDesligados(politica),
    cliente: { dir, servirMapas: false },
    direito: { direito, politica },
    tokenInterno: TOKEN,
    readiness: async () => {},
  })
}

beforeEach(() => {
  repo = new RepositorioEmMemoria()
  politica = { modo: 'aberto', publicos: new Set(['kids', 'adulto']), lista: new Set() }
  leituras = []
  direitoDe = async (conta) =>
    conta === CONTA_COM_FONTE
      ? {
          status: 'allowed',
          authority: 'license',
          sourceGrantIds: ['88888888-8888-4888-8888-888888888888'],
          actions: ['execute'],
          validUntil: new Date(Date.now() + 2_000).toISOString(),
          authorizationVersion: 1,
        }
      : { status: 'denied', reason: 'not_covered' }
  montar()
})

const crianca = (conta: string, papel = 'member') => ({
  'x-internal-token': TOKEN,
  'x-auth-user-id': PERFIL,
  'x-auth-account-id': conta,
  'x-auth-kids-context': 'student',
  'x-auth-kids-session-id': SESSAO,
  'x-auth-user-role': papel,
  'x-auth-user-status': 'active',
})
const responsavel = (conta: string) => ({
  'x-internal-token': TOKEN,
  'x-auth-user-id': conta,
  'x-auth-regular-session-id': SESSAO,
  'x-auth-session-auth-time': '1796300000',
  'x-auth-user-role': 'member',
  'x-auth-user-status': 'active',
})

async function chamar(metodo: string, caminho: string, headers: Record<string, string>) {
  const r = await app.handle(new Request(`http://local${caminho}`, { method: metodo, headers }))
  const texto = await r.text()
  let json: unknown = null
  try {
    json = JSON.parse(texto)
  } catch {}
  return { status: r.status, json }
}

describe('direito positivo ao jogo no Arquipélago (P1-03)', () => {
  test('sem fonte atual: /acesso fecha com o motivo do contrato, pela sessão da criança', async () => {
    const r = await chamar('GET', '/arquipelago/acesso', crianca(CONTA_SEM_FONTE))
    expect(r.status).toBe(200)
    expect(r.json).toMatchObject({ liberado: false, motivo: 'publico-desligado' })
    expect(leituras).toEqual([CONTA_SEM_FONTE])
    // Com a barra do fim, a porta não toma o lugar da resposta do /acesso.
    const comBarra = await chamar('GET', '/arquipelago/acesso/', crianca(CONTA_SEM_FONTE))
    expect(comBarra.status === 403).toBe(false)
  })

  test('as outras rotas de quem joga passam pela porta: 403 ACESSO_BLOQUEADO', async () => {
    for (const [metodo, caminho] of [
      ['GET', '/arquipelago/salvamento'],
      ['GET', '/arquipelago/cartas'],
      ['POST', '/arquipelago/tempo/sessao'],
    ] as const) {
      const r = await chamar(metodo, caminho, crianca(CONTA_SEM_FONTE))
      expect(r.status).toBe(403)
      expect(r.json).toMatchObject({
        error: { code: 'ACESSO_BLOQUEADO' },
        motivo: 'publico-desligado',
      })
    }
  })

  test('com fonte atual (compra, bolsa ou concessão manual) a criança joga', async () => {
    expect(
      (await chamar('GET', '/arquipelago/acesso', crianca(CONTA_COM_FONTE))).json,
    ).toMatchObject({ liberado: true, motivo: null })
    expect((await chamar('GET', '/arquipelago/salvamento', crianca(CONTA_COM_FONTE))).status).toBe(
      200,
    )
  })

  test('Members fora: 424 DIREITO_INDISPONIVEL, nunca liberado', async () => {
    direitoDe = async () => {
      throw new Error('fora do ar')
    }
    for (const caminho of ['/arquipelago/acesso', '/arquipelago/salvamento']) {
      const r = await chamar('GET', caminho, crianca(CONTA_COM_FONTE))
      expect(r.status).toBe(424)
      expect(r.json).toMatchObject({ error: { code: 'DIREITO_INDISPONIVEL' } })
    }
  })

  test('a equipe e o público adulto não são consultados', async () => {
    const r = await chamar('GET', '/arquipelago/acesso', crianca(CONTA_SEM_FONTE, 'staff'))
    expect(r.json).toMatchObject({ liberado: true })
    expect(
      (await chamar('GET', '/arquipelago/salvamento', crianca(CONTA_SEM_FONTE, 'staff'))).status,
    ).toBe(200)
    const adulto = await chamar('GET', '/arquipelago/acesso', {
      'x-internal-token': TOKEN,
      'x-auth-user-id': ADULTO,
      'x-auth-user-role': 'member',
      'x-auth-user-status': 'active',
    })
    expect(adulto.json).toMatchObject({ liberado: true })
    expect(leituras).toEqual([])
  })

  test('jogo desligado: o motivo é o da política, sem gastar leitura no Members', async () => {
    politica.modo = 'desligado'
    montar()
    const r = await chamar('GET', '/arquipelago/acesso', crianca(CONTA_SEM_FONTE))
    expect(r.json).toMatchObject({ liberado: false, motivo: 'desligado' })
    expect(
      (await chamar('GET', '/arquipelago/salvamento', crianca(CONTA_SEM_FONTE))).json,
    ).toMatchObject({ motivo: 'desligado' })
    expect(leituras).toEqual([])
  })

  test('cartão dos pais: só vê quem tem o jogo coberto, perfil a perfil', async () => {
    const fechado = await chamar(
      'GET',
      `/arquipelago/familia/limite?perfis=${PERFIL}`,
      responsavel(CONTA_SEM_FONTE),
    )
    expect(fechado.json).toMatchObject({ algumaCriancaVe: false })
    const aberto = await chamar(
      'GET',
      `/arquipelago/familia/limite?perfis=${PERFIL}`,
      responsavel(CONTA_COM_FONTE),
    )
    expect(aberto.json).toMatchObject({ algumaCriancaVe: true })
  })
})
