import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DegrauDosMembros } from '@sistemazero/arquipelago-contracts'
import { createLogger } from '@sistemazero/core/logging'
import { DegrauDaFamilia, type LeitorDoDegrau } from '../../src/application/degrau-da-familia'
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
 * Degrau da família (29/11/2026, Famílias e Escolas, lote 12): a conta com APENAS matrículas da
 * instituição e/ou do plano pelo código não abre o jogo. `/acesso` responde o motivo; toda outra
 * rota de quem joga recebe 403 `ACESSO_BLOQUEADO` pela porta da borda. A criança herda a conta.
 */
const TOKEN = 'token-interno-de-teste'
const PERFIL = '11111111-1111-4111-8111-111111111111'
const CONTA_CODIGO = '22222222-2222-4222-8222-222222222222'
const CONTA_COMPLETA = '66666666-6666-4666-8666-666666666666'
const ADULTO_INSTITUICAO = '44444444-4444-4444-8444-444444444444'
const AGORA = new Date('2026-11-29T15:00:00Z')

const dir = mkdtempSync(join(tmpdir(), 'arq-degrau-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

let repo: RepositorioEmMemoria
let politica: PoliticaDeAcesso
let app: ReturnType<typeof createServer>
let leituras: string[]
let degrauDe: (conta: string) => Promise<DegrauDosMembros>

function montar() {
  const leitor: LeitorDoDegrau = {
    lerDegrau: async (conta) => {
      leituras.push(conta)
      return degrauDe(conta)
    },
  }
  const degrau = new DegrauDaFamilia({ leitor })
  app = createServer({
    logger: createLogger({ level: 'error' }),
    servico: new ServicoDoJogo(repo, politica, () => AGORA, undefined, undefined, degrau),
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
    degrau: { familia: degrau, politica },
    tokenInterno: TOKEN,
    readiness: async () => {},
  })
}

beforeEach(() => {
  repo = new RepositorioEmMemoria()
  politica = { modo: 'aberto', publicos: new Set(['kids', 'adulto']), lista: new Set() }
  leituras = []
  degrauDe = async (conta) =>
    conta === CONTA_CODIGO
      ? { degrau: 'plano-pelo-codigo', planoCompleto: false }
      : conta === ADULTO_INSTITUICAO
        ? { degrau: 'instituicao', planoCompleto: false }
        : { degrau: 'completo', planoCompleto: true }
  montar()
})

const crianca = (conta: string, papel = 'member') => ({
  'x-internal-token': TOKEN,
  'x-auth-user-id': PERFIL,
  'x-auth-account-id': conta,
  'x-auth-kids-context': 'student',
  'x-auth-user-role': papel,
  'x-auth-user-status': 'active',
})
const responsavel = (conta: string) => ({
  'x-internal-token': TOKEN,
  'x-auth-user-id': conta,
  'x-auth-kids-context': 'parent',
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

describe('degrau da família no Arquipélago (lote 12)', () => {
  test('só o plano pelo código: /acesso fecha com o motivo do contrato, pela conta', async () => {
    const r = await chamar('GET', '/arquipelago/acesso', crianca(CONTA_CODIGO))
    expect(r.status).toBe(200)
    expect(r.json).toMatchObject({ liberado: false, motivo: 'publico-desligado' })
    expect(leituras).toEqual([CONTA_CODIGO])
    // Com a barra do fim, a porta não toma o lugar da resposta do /acesso.
    const comBarra = await chamar('GET', '/arquipelago/acesso/', crianca(CONTA_CODIGO))
    expect(comBarra.status === 403).toBe(false)
  })

  test('as outras rotas de quem joga passam pela porta: 403 ACESSO_BLOQUEADO', async () => {
    for (const [metodo, caminho] of [
      ['GET', '/arquipelago/salvamento'],
      ['GET', '/arquipelago/cartas'],
      ['POST', '/arquipelago/tempo/sessao'],
    ] as const) {
      const r = await chamar(metodo, caminho, crianca(CONTA_CODIGO))
      expect(r.status).toBe(403)
      expect(r.json).toMatchObject({
        error: { code: 'ACESSO_BLOQUEADO' },
        motivo: 'publico-desligado',
      })
    }
    // Uma leitura por conta no minuto (cache), não uma por pedido.
    expect(leituras).toEqual([CONTA_CODIGO])
  })

  test('só a instituição fecha também o adulto (a conta é a própria pessoa)', async () => {
    const r = await chamar('GET', '/arquipelago/acesso', {
      'x-internal-token': TOKEN,
      'x-auth-user-id': ADULTO_INSTITUICAO,
      'x-auth-user-role': 'member',
      'x-auth-user-status': 'active',
    })
    expect(r.json).toMatchObject({ liberado: false, motivo: 'publico-desligado' })
  })

  test('degrau completo abre como antes', async () => {
    expect(
      (await chamar('GET', '/arquipelago/acesso', crianca(CONTA_COMPLETA))).json,
    ).toMatchObject({ liberado: true, motivo: null })
    expect((await chamar('GET', '/arquipelago/salvamento', crianca(CONTA_COMPLETA))).status).toBe(
      200,
    )
  })

  test('a equipe nunca é consultada e entra', async () => {
    const r = await chamar('GET', '/arquipelago/acesso', crianca(CONTA_CODIGO, 'staff'))
    expect(r.json).toMatchObject({ liberado: true })
    expect(
      (await chamar('GET', '/arquipelago/salvamento', crianca(CONTA_CODIGO, 'staff'))).status,
    ).toBe(200)
    expect(leituras).toEqual([])
  })

  test('Members fora: falha aberta (a trava é negativa) e não pergunta de novo a cada pedido', async () => {
    degrauDe = async () => {
      throw new Error('fora do ar')
    }
    expect((await chamar('GET', '/arquipelago/acesso', crianca(CONTA_CODIGO))).json).toMatchObject({
      liberado: true,
    })
    expect((await chamar('GET', '/arquipelago/salvamento', crianca(CONTA_CODIGO))).status).toBe(200)
    expect(leituras).toEqual([CONTA_CODIGO])
  })

  test('jogo desligado: o motivo é o da política, sem gastar leitura no Members', async () => {
    politica.modo = 'desligado'
    montar()
    const r = await chamar('GET', '/arquipelago/acesso', crianca(CONTA_CODIGO))
    expect(r.json).toMatchObject({ liberado: false, motivo: 'desligado' })
    expect(
      (await chamar('GET', '/arquipelago/salvamento', crianca(CONTA_CODIGO))).json,
    ).toMatchObject({ motivo: 'desligado' })
    expect(leituras).toEqual([])
  })

  test('cartão dos pais: nenhuma criança vê o jogo com a conta sem o degrau completo', async () => {
    const fechado = await chamar(
      'GET',
      `/arquipelago/familia/limite?perfis=${PERFIL}`,
      responsavel(CONTA_CODIGO),
    )
    expect(fechado.json).toMatchObject({ algumaCriancaVe: false })
    const aberto = await chamar(
      'GET',
      `/arquipelago/familia/limite?perfis=${PERFIL}`,
      responsavel(CONTA_COMPLETA),
    )
    expect(aberto.json).toMatchObject({ algumaCriancaVe: true })
  })
})
