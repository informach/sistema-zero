import { describe, expect, test } from 'bun:test'
import {
  criarSalvamentoInicial,
  PERMISSOES_PADRAO,
  type PermissoesDaCrianca,
} from '@sistemazero/arquipelago-contracts'
import { createLogger } from '@sistemazero/core/logging'
import {
  AcessoBloqueadoError,
  DireitoIndisponivelError,
  IrmaoNaoEncontradoError,
} from '../../src/application/erros'
import { LeiturasDosMembros } from '../../src/application/leituras-dos-membros'
import { ServicoDaFamilia } from '../../src/application/servico-da-familia'
import { ServicoDasVisitasDeAmigos } from '../../src/application/servico-das-visitas-de-amigos'
import { ServicoDoJogo } from '../../src/application/servico-do-jogo'
import type { PoliticaDeAcesso } from '../../src/domain/acesso'
import type { RepositorioDaFamilia } from '../../src/domain/familia.port'
import type { Jogador, Responsavel } from '../../src/domain/jogador'
import {
  CasaDeAmigoIndisponivelError,
  type RepositorioDasVisitasDeAmigos,
  VisitasDeAmigosDesligadasError,
} from '../../src/domain/visitas-de-amigos.port'
import { exigirDireito } from '../../src/interfaces/http/direito'
import { FamiliaEmMemoria } from '../fakes/familia'
import { RepositorioEmMemoria } from '../fakes/memoria'

/**
 * Direito positivo ao jogo (P1-03; antes, o degrau da família): a porta casa o caminho sem a barra
 * do fim, e a criança sem fonte atual não "vê o jogo" na semana da família nem tem a casa
 * visitável por amigos.
 */
const TOKEN = 'token-interno-de-teste'
const LIA = '11111111-1111-4111-8111-111111111111'
const CONTA = '22222222-2222-4222-8222-222222222222'
const ANFITRIAO = '33333333-3333-4333-8333-333333333333'
const CONTA_ANFITRIA = '44444444-4444-4444-8444-444444444444'
const VISITANTE = '55555555-5555-4555-8555-555555555555'
const CONTA_VISITANTE = '66666666-6666-4666-8666-666666666666'
const AGORA = new Date('2026-11-29T15:00:00Z')
const politica: PoliticaDeAcesso = { modo: 'aberto', publicos: new Set(['kids']), lista: new Set() }
const logger = createLogger({ level: 'error' })

const responsavel = (contaId = CONTA): Responsavel => ({
  contaId,
  equipe: false,
  somenteLeitura: false,
})
const visitante: Jogador = {
  id: VISITANTE,
  publico: 'kids',
  contaId: CONTA_VISITANTE,
  equipe: false,
  somenteLeitura: false,
}

describe('a porta casa o caminho sem a barra do fim', () => {
  const crianca = {
    'x-internal-token': TOKEN,
    'x-auth-user-id': LIA,
    'x-auth-account-id': CONTA,
    'x-auth-kids-context': 'student',
    'x-auth-user-role': 'member',
    'x-auth-user-status': 'active',
  }
  const porta = {
    direito: { comDireito: async (j: Jogador) => ({ ...j, direito: 'negado' as const }) },
    politica,
  }
  const passar = (caminho: string) =>
    exigirDireito(caminho, crianca, { porta, tokenInterno: TOKEN }).then(
      () => 'passou',
      (erro: unknown) => (erro instanceof AcessoBloqueadoError ? 'bloqueou' : 'outro'),
    )

  test('as isenções valem com e sem a barra', async () => {
    expect(await passar('/arquipelago/acesso')).toBe('passou')
    expect(await passar('/arquipelago/acesso/')).toBe('passou')
    expect(await passar('/arquipelago/admin/desafios/')).toBe('passou')
    expect(await passar('/arquipelago/cliente/')).toBe('passou')
  })

  test('as outras rotas de quem joga bloqueiam com e sem a barra', async () => {
    expect(await passar('/arquipelago/salvamento')).toBe('bloqueou')
    expect(await passar('/arquipelago/salvamento/')).toBe('bloqueou')
    // Prefixo parecido não é isenção.
    expect(await passar('/arquipelago/acessorios')).toBe('bloqueou')
  })
})

describe('semana da família com o direito de cada perfil', () => {
  function montar(cobertos: ReadonlySet<string> | null | undefined) {
    const repo = new RepositorioEmMemoria()
    repo.contas.set(LIA, CONTA)
    return new ServicoDaFamilia({
      familia: new FamiliaEmMemoria(repo),
      jogo: repo,
      desafios: { conclusoes: async () => [] },
      politica,
      modoDosDesafios: 'desligado',
      leituras: new LeiturasDosMembros(null),
      logger,
      agora: () => AGORA,
      ...(cobertos === undefined
        ? {}
        : { direito: { daFamilia: async () => cobertos, daConta: async () => null } }),
    })
  }

  test('sem fonte confirmada: nenhuma criança vê o jogo', async () => {
    const semana = await montar(new Set()).semana(responsavel(), [LIA])
    expect(semana.algumaCriancaVe).toBe(false)
    expect(semana.criancas).toEqual([])
  })

  test('semana com cobertura indisponível recusa, sem declarar a família sem jogo', async () => {
    await expect(montar(null).semana(responsavel(), [LIA])).rejects.toBeInstanceOf(
      DireitoIndisponivelError,
    )
  })

  test('limite com cobertura indisponível recusa, sem declarar a família sem jogo', async () => {
    const game = new ServicoDoJogo(
      new RepositorioEmMemoria(),
      politica,
      () => AGORA,
      undefined,
      undefined,
      { comDireito: async (jogador) => jogador, daFamilia: async () => null },
    )
    await expect(game.lerLimiteDaFamilia(responsavel(), [LIA])).rejects.toBeInstanceOf(
      DireitoIndisponivelError,
    )
  })

  test('com fonte, ou sem Members configurado no teste: a semana de antes', async () => {
    for (const cobertos of [new Set([LIA]), undefined]) {
      const semana = await montar(cobertos).semana(responsavel(), [LIA])
      expect(semana.algumaCriancaVe).toBe(true)
      expect(semana.criancas.map((c) => c.perfilId)).toEqual([LIA])
    }
  })
})

describe('visitas de amigos com o direito do anfitrião', () => {
  const nunca = async (): Promise<never> => {
    throw new Error('não deveria ser chamado neste teste')
  }
  const repo: RepositorioDasVisitasDeAmigos = {
    convitesAtivos: async () => new Set<string>(),
    gerarConvite: async () => true,
    apagarConvite: nunca,
    conviteDoCodigo: nunca,
    aceitar: nunca,
    remover: nunca,
    casasDaConta: async () => [
      {
        id: 'casa-1',
        apelido: 'Casa da Bia',
        perfilAnfitriao: ANFITRIAO,
        contaAnfitria: CONTA_ANFITRIA,
        conviteAtivo: true,
      },
    ],
  }
  const familia = {
    perfisDaConta: async (contaId: string, perfis: readonly string[]) =>
      perfis.filter((id) => (id === ANFITRIAO ? contaId === CONTA_ANFITRIA : contaId === CONTA)),
    salvamentos: async () => new Map<string, unknown>([[ANFITRIAO, criarSalvamentoInicial(AGORA)]]),
    lerPermissoes: async () => ({ ...PERMISSOES_PADRAO, visitasDeOutrasCriancas: true }),
    lerPermissoesDasCriancas: async () => [] as PermissoesDaCrianca[],
  }
  const servico = (
    fechadas: ReadonlySet<string>,
    f: Pick<
      RepositorioDaFamilia,
      'perfisDaConta' | 'salvamentos' | 'lerPermissoes' | 'lerPermissoesDasCriancas'
    > = familia,
  ) =>
    new ServicoDasVisitasDeAmigos({
      repo,
      familia: f,
      politica,
      logger,
      agora: () => AGORA,
      direito: {
        casasCobertas: async (perfis: readonly string[]) =>
          new Set(perfis.filter((id) => !fechadas.has(id))),
      },
    })

  test('a casa da criança sem direito ao jogo não aparece nem abre', async () => {
    const s = servico(new Set([ANFITRIAO]))
    expect((await s.casas(visitante)).casas).toEqual([])
    let erro: unknown = null
    try {
      await s.casa(visitante, 'casa-1')
    } catch (e) {
      erro = e
    }
    expect(erro instanceof CasaDeAmigoIndisponivelError).toBe(true)
  })

  test('com direito ao jogo a casa continua visitável', async () => {
    const s = servico(new Set())
    expect((await s.casas(visitante)).casas).toEqual([{ id: 'casa-1', apelido: 'Casa da Bia' }])
    expect((await s.casa(visitante, 'casa-1')).id).toBe('casa-1')
  })

  test('o responsável não gera convite para a criança sem direito ao jogo', async () => {
    let erro: unknown = null
    try {
      await servico(new Set([LIA])).gerarConvite(responsavel(), LIA)
    } catch (e) {
      erro = e
    }
    expect(erro instanceof IrmaoNaoEncontradoError).toBe(true)
    expect((await servico(new Set()).gerarConvite(responsavel(), LIA)).perfilId).toBe(LIA)
  })

  test('por criança (16/12/2026): vale o não da que visita e o da que mora na casa', async () => {
    const desligada = (perfilId: string) => ({
      ...familia,
      lerPermissoesDasCriancas: async (_conta: string, perfis?: readonly string[]) =>
        [{ perfilId, ...PERMISSOES_PADRAO }].filter((c) => !perfis || perfis.includes(c.perfilId)),
    })
    // Quem mora desligou para si: a casa some, mesmo com a família dela ligada.
    expect((await servico(new Set(), desligada(ANFITRIAO)).casas(visitante)).casas).toEqual([])
    // Quem visita desligou para si: desligado para ela, e o convite dela não sai.
    expect((await servico(new Set(), desligada(visitante.id)).casas(visitante)).situacao).toBe(
      'desligado',
    )
    let erro: unknown = null
    try {
      await servico(new Set(), desligada(LIA)).gerarConvite(responsavel(), LIA)
    } catch (e) {
      erro = e
    }
    expect(erro instanceof VisitasDeAmigosDesligadasError).toBe(true)
  })
})
