import { createLogger, type Logger } from '@sistemazero/core/logging'
import { DireitoAoJogo } from './application/direito-ao-jogo'
import { ServicoDaExclusaoDaCrianca } from './application/exclusao-da-crianca'
import { LeiturasDosMembros } from './application/leituras-dos-membros'
import { ServicoPatio } from './application/patio'
import { ServicoDaEquipe } from './application/servico-da-equipe'
import { ServicoDaFamilia } from './application/servico-da-familia'
import { ServicoDaGaleria } from './application/servico-da-galeria'
import { ServicoDaMedicao } from './application/servico-da-medicao'
import { ServicoDaObraEstendida } from './application/servico-da-obra-estendida'
import { ServicoDasCartas } from './application/servico-das-cartas'
import { ServicoDasProfissoes } from './application/servico-das-profissoes'
import { ServicoDasRevisoesHumanas } from './application/servico-das-revisoes-humanas'
import { ServicoDasRoupas } from './application/servico-das-roupas'
import { ServicoDasVendas } from './application/servico-das-vendas'
import { ServicoDasVisitas } from './application/servico-das-visitas'
import { ServicoDasVisitasAdultas } from './application/servico-das-visitas-adultas'
import { ServicoDasVisitasDeAmigos } from './application/servico-das-visitas-de-amigos'
import { ServicoDoJogo } from './application/servico-do-jogo'
import { ServicoDosDesafios } from './application/servico-dos-desafios'
import { ServicoDosFantasmas } from './application/servico-dos-fantasmas'
import { ServicoDosInsumos } from './application/servico-dos-insumos'
import { ServicoDosMinijogos } from './application/servico-dos-minijogos'
import { ServicoDosPedidos } from './application/servico-dos-pedidos'
import { criarFonteDoPropositoHttp } from './infrastructure/auth/proposito-da-exclusao-http'
import type { Env } from './infrastructure/config/env'
import repertorioPlanejado from './infrastructure/config/repertorio-planejado.json'
import { AvatarHttp } from './infrastructure/members/avatar-http'
import { MembrosHttp, TEMPO_DA_CONFERENCIA_MS } from './infrastructure/members/membros-http'
import { MoedasHttp } from './infrastructure/members/moedas-http'
import { PosseHttp } from './infrastructure/members/posse-http'
import { withSentryMirror } from './infrastructure/observability/sentry'
import { createDbConnection } from './infrastructure/persistence/drizzle/db'
import { DrizzlePatio } from './infrastructure/persistence/drizzle/patio'
import { DrizzleRepositorioDoJogo } from './infrastructure/persistence/drizzle/repositorio'
import { DrizzleRepositorioDaExclusaoDaCrianca } from './infrastructure/persistence/drizzle/repositorio-da-exclusao-da-crianca'
import { DrizzleRepositorioDaFamilia } from './infrastructure/persistence/drizzle/repositorio-da-familia'
import {
  DrizzleRepositorioDeDesafios,
  DrizzleRepositorioDoJogadorNosDesafios,
} from './infrastructure/persistence/drizzle/repositorio-de-desafios'
import { DrizzleRepositorioDosFantasmas } from './infrastructure/persistence/drizzle/repositorio-fantasmas'
import { DrizzleRepositorioDosInsumos } from './infrastructure/persistence/drizzle/repositorio-insumos'
import { DrizzleRepositorioDaMedicao } from './infrastructure/persistence/drizzle/repositorio-medicao'
import { DrizzleRepositorioDosMinijogos } from './infrastructure/persistence/drizzle/repositorio-minijogos'
import { DrizzleRepositorioDaObraEstendida } from './infrastructure/persistence/drizzle/repositorio-obra-estendida'
import { DrizzleRepositorioDosPedidos } from './infrastructure/persistence/drizzle/repositorio-pedidos'
import { DrizzleRepositorioDasProfissoes } from './infrastructure/persistence/drizzle/repositorio-profissoes'
import { DrizzleRepositorioDasRevisoesHumanas } from './infrastructure/persistence/drizzle/repositorio-revisoes-humanas'
import { RepositorioDeSessoesDeTempo } from './infrastructure/persistence/drizzle/repositorio-sessoes-tempo'
import { DrizzleRepositorioDasVendas } from './infrastructure/persistence/drizzle/repositorio-vendas'
import { DrizzleRepositorioDasVisitasAdultas } from './infrastructure/persistence/drizzle/repositorio-visitas-adultas'
import { DrizzleRepositorioDasVisitasDeAmigos } from './infrastructure/persistence/drizzle/repositorio-visitas-de-amigos'
import { createServer } from './interfaces/http/server'

export interface Application {
  logger: Logger
  start(): Promise<void>
  stop(): Promise<void>
}

export function createApplication(env: Env): Application {
  const logger = withSentryMirror(
    createLogger({ level: env.NODE_ENV === 'production' ? 'info' : 'debug' }),
  )
  const connection = createDbConnection(env.DATABASE_URL, { max: env.DATABASE_POOL_MAX })
  const politica = {
    modo: env.ARQUIPELAGO_MODO,
    publicos: new Set(env.ARQUIPELAGO_PUBLICOS),
    lista: new Set(env.ARQUIPELAGO_LISTA),
  }
  const posse =
    env.MEMBERS_URL && env.ARQUIPELAGO_COINS_TOKEN
      ? new PosseHttp({ url: env.MEMBERS_URL, token: env.ARQUIPELAGO_COINS_TOKEN })
      : null
  const galeria = new ServicoDaGaleria({ posse, politica })
  const membros =
    env.MEMBERS_URL && env.ARQUIPELAGO_MEMBERS_TOKEN
      ? new MembrosHttp({ url: env.MEMBERS_URL, token: env.ARQUIPELAGO_MEMBERS_TOKEN })
      : null
  // Direito positivo ao jogo (P1-03): sem Members, a criança do Kids não joga (nunca por ausência).
  const direito = new DireitoAoJogo({ leitor: membros, logger })
  const servico = new ServicoDoJogo(
    new DrizzleRepositorioDoJogo(connection.db),
    politica,
    undefined,
    new RepositorioDeSessoesDeTempo(connection.db),
    (jogador) => galeria.aparenciasPagas(jogador),
    direito,
    env.APP_ENV === 'staging' && env.ARQUIPELAGO_PATIO_PERFIS.length
      ? new ServicoPatio(new DrizzlePatio(connection.db), new Set(env.ARQUIPELAGO_PATIO_PERFIS))
      : undefined,
  )
  const leituras = new LeiturasDosMembros(membros)
  const cartas = new ServicoDasCartas(politica, leituras)
  const equipe = new ServicoDaEquipe(
    new DrizzleRepositorioDeDesafios(connection.db),
    membros,
    leituras,
    undefined,
    undefined,
    repertorioPlanejado.fontes,
  )
  const moedas =
    env.MEMBERS_URL && env.ARQUIPELAGO_COINS_TOKEN
      ? new MoedasHttp({ url: env.MEMBERS_URL, token: env.ARQUIPELAGO_COINS_TOKEN })
      : null
  const repositorioDasRevisoes = new DrizzleRepositorioDasRevisoesHumanas(connection.db)
  const desafios = new ServicoDosDesafios({
    minijogos: new DrizzleRepositorioDosMinijogos(connection.db),
    revisoes: repositorioDasRevisoes,
    politica,
    modo: env.ARQUIPELAGO_DESAFIOS,
    repo: new DrizzleRepositorioDoJogadorNosDesafios(connection.db),
    leituras,
    membros,
    moedas,
    logger,
  })
  const repositorioDaFamilia = new DrizzleRepositorioDaFamilia(connection.db)
  const familia = new ServicoDaFamilia({
    familia: repositorioDaFamilia,
    jogo: new DrizzleRepositorioDoJogo(connection.db),
    desafios: new DrizzleRepositorioDoJogadorNosDesafios(connection.db),
    politica,
    modoDosDesafios: env.ARQUIPELAGO_DESAFIOS,
    leituras,
    logger,
    direito,
  })
  // O andar de cima e o terreno de quem é visitado (lacunas, 01/11/2026), só para ver.
  const obrasEstendidas = new DrizzleRepositorioDaObraEstendida(connection.db)
  const visitas = new ServicoDasVisitas({
    familia: repositorioDaFamilia,
    politica,
    membros,
    obras: obrasEstendidas,
    logger,
  })
  const app = createServer({
    amigos: new ServicoDasVisitasDeAmigos({
      repo: new DrizzleRepositorioDasVisitasDeAmigos(connection.db),
      familia: repositorioDaFamilia,
      politica,
      membros,
      obras: obrasEstendidas,
      logger,
      direito,
    }),
    visitasAdultas: new ServicoDasVisitasAdultas({
      repo: new DrizzleRepositorioDasVisitasAdultas(connection.db),
      politica,
      membros,
      obras: obrasEstendidas,
      logger,
    }),
    fantasmas: new ServicoDosFantasmas({
      repo: new DrizzleRepositorioDosFantasmas(connection.db),
      politica,
      visitas,
    }),
    obraEstendida: new ServicoDaObraEstendida({
      repo: obrasEstendidas,
      politica,
    }),
    pedidos: new ServicoDosPedidos({
      repo: new DrizzleRepositorioDosPedidos(connection.db),
      moedas,
      leituras,
      politica,
      logger,
    }),
    roupas: new ServicoDasRoupas({
      jogo: new DrizzleRepositorioDoJogo(connection.db),
      avatar:
        env.MEMBERS_URL && env.ARQUIPELAGO_COINS_TOKEN
          ? new AvatarHttp({ url: env.MEMBERS_URL, token: env.ARQUIPELAGO_COINS_TOKEN })
          : null,
      politica,
      logger,
    }),
    vendas: new ServicoDasVendas({
      repo: new DrizzleRepositorioDasVendas(connection.db),
      moedas,
      leituras,
      politica,
      logger,
    }),
    insumos: new ServicoDosInsumos({
      repo: new DrizzleRepositorioDosInsumos(connection.db),
      debito: moedas,
      politica,
    }),
    profissoes: new ServicoDasProfissoes({
      repo: new DrizzleRepositorioDasProfissoes(connection.db),
      moedas,
      leituras,
      politica,
      logger,
    }),
    minijogos: new ServicoDosMinijogos(
      new DrizzleRepositorioDosMinijogos(connection.db),
      politica,
      (jogador, id, pedido) => desafios.ambiente(jogador, id, pedido),
    ),
    revisoes: new ServicoDasRevisoesHumanas({
      repo: repositorioDasRevisoes,
      minijogos: new DrizzleRepositorioDosMinijogos(connection.db),
    }),
    medicao: new ServicoDaMedicao(
      new DrizzleRepositorioDaMedicao(connection.db),
      undefined,
      leituras,
      logger,
    ),
    logger,
    servico,
    cartas,
    equipe,
    desafios,
    familia,
    galeria,
    visitas,
    cliente: { dir: env.ARQUIPELAGO_CLIENTE_DIR, servirMapas: env.ARQUIPELAGO_SERVIR_MAPAS },
    direito: { direito, politica },
    tokenInterno: env.INTERNAL_API_TOKEN,
    // Exclusão definitiva do perfil da criança (lote 7): o par do jogo. Sem Auth, a rota não existe.
    ...(env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
      ? {
          exclusao: new ServicoDaExclusaoDaCrianca(
            criarFonteDoPropositoHttp({
              baseUrl: env.AUTH_BASE_URL,
              tokenInterno: env.AUTH_INTERNAL_TOKEN,
            }),
            new DrizzleRepositorioDaExclusaoDaCrianca(connection.db),
            () => new Date(),
          ),
        }
      : {}),
    maxRequestBodyBytes: env.MAX_REQUEST_BODY_BYTES,
    readiness: async () => {
      await connection.sql`select 1`
    },
  })

  let server: ReturnType<typeof app.listen> | null = null
  return {
    logger,
    async start() {
      // The response can wait for the bounded project check. Keep the socket alive
      // through that window, as Members does, without allowing an unlimited timeout.
      server = app.listen({
        hostname: env.HOST,
        port: env.PORT,
        idleTimeout: Math.ceil(TEMPO_DA_CONFERENCIA_MS / 1000) + 10,
      })
      logger.info('app.started', {
        port: env.PORT,
        appEnv: env.APP_ENV ?? 'dev',
        modo: env.ARQUIPELAGO_MODO,
        publicos: env.ARQUIPELAGO_PUBLICOS,
        members: membros !== null,
        desafios: env.ARQUIPELAGO_DESAFIOS,
        moedas: moedas !== null,
      })
    },
    async stop() {
      await server?.stop()
      await connection.close()
    },
  }
}
