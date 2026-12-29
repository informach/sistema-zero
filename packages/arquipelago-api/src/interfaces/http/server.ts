import {
  CORPO_DA_OBRA_ESTENDIDA_MAX_BYTES,
  CORPO_DO_FANTASMA_MAX_BYTES,
} from '@sistemazero/arquipelago-contracts'
import {
  envelope,
  ForbiddenError,
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  UnauthorizedError,
} from '@sistemazero/core/http'
import type { Logger } from '@sistemazero/core/logging'
import { serializeError } from '@sistemazero/core/logging'
import { type AnyElysia, Elysia } from 'elysia'
import {
  AcessoBloqueadoError,
  AparenciaNaoCompradaError,
  ConflitoDoCadastroError,
  CriancaForaDaFamiliaError,
  DesafioBloqueadoError,
  DesafioComProblemasError,
  DesafioDesatualizadoError,
  DesafioMudouError,
  DesafioNaoEncontradoError,
  DesafiosDesligadosError,
  DireitoIndisponivelError,
  IrmaoNaoEncontradoError,
  ManifestoDesatualizadoError,
  ManifestoExcedeLimiteError,
  PlataformaIndisponivelError,
  RevisaoMudouError,
  SaldoInsuficienteError,
  SalvamentoGrandeDemaisError,
  SalvamentoIlegivelError,
  SemPermissaoDeEscritaError,
  SessaoTempoNaoPermitidaError,
  SomenteLeituraError,
  VisitasDesligadasError,
} from '../../application/erros'
import {
  ExclusaoEmConflitoError,
  ExclusaoNaoConfirmadaError,
  PropositoIndisponivelError,
  type ServicoDaExclusaoDaCrianca,
} from '../../application/exclusao-da-crianca'
import type { ServicoDaEquipe } from '../../application/servico-da-equipe'
import type { ServicoDaFamilia } from '../../application/servico-da-familia'
import type { ServicoDaGaleria } from '../../application/servico-da-galeria'
import {
  PeriodoDaMedicaoInvalidoError,
  type ServicoDaMedicao,
} from '../../application/servico-da-medicao'
import type { ServicoDaObraEstendida } from '../../application/servico-da-obra-estendida'
import type { ServicoDasCartas } from '../../application/servico-das-cartas'
import {
  BandejasDoTurnoInvalidasError,
  type ServicoDasProfissoes,
  TurnoNaoEncontradoError,
} from '../../application/servico-das-profissoes'
import type { ServicoDasRevisoesHumanas } from '../../application/servico-das-revisoes-humanas'
import type { ServicoDasRoupas } from '../../application/servico-das-roupas'
import type { ServicoDasVendas } from '../../application/servico-das-vendas'
import type { ServicoDasVisitas } from '../../application/servico-das-visitas'
import type { ServicoDasVisitasAdultas } from '../../application/servico-das-visitas-adultas'
import type { ServicoDasVisitasDeAmigos } from '../../application/servico-das-visitas-de-amigos'
import type { ServicoDoJogo } from '../../application/servico-do-jogo'
import type { ServicoDosDesafios } from '../../application/servico-dos-desafios'
import type { ServicoDosFantasmas } from '../../application/servico-dos-fantasmas'
import type { ServicoDosInsumos } from '../../application/servico-dos-insumos'
import type { ServicoDosMinijogos } from '../../application/servico-dos-minijogos'
import type { ServicoDosPedidos } from '../../application/servico-dos-pedidos'
import { RecordeDoFantasmaMudouError } from '../../domain/fantasmas.port'
import {
  CompraDesatualizadaError,
  CompraIncompativelError,
  CompraPendenteError,
  CompraSemEspacoError,
} from '../../domain/insumos.port'
import { AmbienteRecusadoError, ConferenciaIndisponivelError } from '../../domain/membros.port'
import {
  ObraEstendidaDesatualizadaError,
  ObraEstendidaIlegivelError,
  ObraSemSalvamentoError,
} from '../../domain/obra-estendida.port'
import { PedidoRecusadoError } from '../../domain/pedidos.port'
import {
  EventoTempoConflitanteError,
  SequenciaDeTempoInvalidaError,
} from '../../domain/tempo-erros'
import { VendaRecusadaError } from '../../domain/vendas.port'
import {
  SalvamentoDaVisitaNecessarioError,
  VisitaAdultaIndisponivelError,
} from '../../domain/visitas-adultas.port'
import {
  CasaDeAmigoIndisponivelError,
  LimiteDeCasasError,
  VisitasDeAmigosDesligadasError,
} from '../../domain/visitas-de-amigos.port'
import { exigirDireito, type PortaDoDireito } from './direito'
import { rotasDaEquipe } from './rotas-da-equipe'
import { rotasDaExclusaoDaCrianca } from './rotas-da-exclusao-da-crianca'
import { rotasDaFamilia } from './rotas-da-familia'
import { rotasDaGaleria } from './rotas-da-galeria'
import { rotasDaMedicao } from './rotas-da-medicao'
import { rotasDaObraEstendida } from './rotas-da-obra-estendida'
import { rotasDasProfissoes } from './rotas-das-profissoes'
import { rotasDasRevisoesHumanas } from './rotas-das-revisoes-humanas'
import { rotasDasRoupas } from './rotas-das-roupas'
import { rotasDasVendas } from './rotas-das-vendas'
import { rotasDasVisitas } from './rotas-das-visitas'
import { rotasDasVisitasAdultas } from './rotas-das-visitas-adultas'
import { rotasDasVisitasDeAmigos } from './rotas-das-visitas-de-amigos'
import { rotasDoCliente } from './rotas-do-cliente'
import { CorpoInvalidoError, rotasDoJogo } from './rotas-do-jogo'
import { rotasDosDesafios } from './rotas-dos-desafios'
import { rotasDosFantasmas } from './rotas-dos-fantasmas'
import { rotasDosInsumos } from './rotas-dos-insumos'
import { rotasDosMinijogos } from './rotas-dos-minijogos'
import { rotasDosPedidos } from './rotas-dos-pedidos'

export interface DependenciasHttp {
  /** Visitas de outras crianças (N08a); sem ele, as rotas não existem. */
  amigos?: ServicoDasVisitasDeAmigos
  visitasAdultas?: ServicoDasVisitasAdultas
  fantasmas?: ServicoDosFantasmas
  /** A obra estendida (E04 e B14); sem ela, as rotas não existem. */
  obraEstendida?: ServicoDaObraEstendida
  pedidos?: ServicoDosPedidos
  /** A banca da feira (A22); sem ele, as rotas não existem. */
  vendas?: ServicoDasVendas
  /** As roupas conquistadas (A21); sem ele, a rota não existe. */
  roupas?: ServicoDasRoupas
  insumos?: ServicoDosInsumos
  profissoes?: ServicoDasProfissoes
  minijogos?: ServicoDosMinijogos
  /** A revisão humana da Lenda (lacunas, 01/11/2026). */
  revisoes?: ServicoDasRevisoesHumanas
  medicao?: ServicoDaMedicao
  logger: Logger
  servico: ServicoDoJogo
  cartas: ServicoDasCartas
  equipe: ServicoDaEquipe
  desafios: ServicoDosDesafios
  /** A área dos pais (semana e permissões); ausente, as rotas da família não existem. */
  familia?: ServicoDaFamilia
  /** A galeria de aparências (29/10/2026); ausente, as rotas dela não existem. */
  galeria?: ServicoDaGaleria
  /** Recordes da família e visitas (fase3-12); ausente, as rotas dos irmãos não existem. */
  visitas?: ServicoDasVisitas
  cliente: { dir: string; servirMapas: boolean }
  /**
   * A porta do direito positivo ao jogo (P1-03), um `onBeforeHandle` antes de toda rota de quem
   * joga (ver `direito.ts`). A composição sempre a liga: sem Members, a criança não joga.
   */
  direito?: PortaDoDireito
  /** Exclusão definitiva do perfil da criança (lote 7); só com o Auth e o token interno. */
  exclusao?: ServicoDaExclusaoDaCrianca
  tokenInterno?: string
  maxRequestBodyBytes?: number
  readiness: () => Promise<void>
}

/**
 * Corpo da seção Jogo do Admin: dois projetos do Estúdio (inicial e gabarito, até 1,5 MB cada) e o
 * resto do desafio. As rotas do jogo continuam com o teto pequeno (`maxRequestBodyBytes`).
 */
export const CORPO_DA_EQUIPE = 4 * 1024 * 1024

/** Conferir um desafio leva o projeto do Estúdio da pessoa (até 1,5 milhão de caracteres). */
export const CORPO_DA_CONFERENCIA = 4 * 1024 * 1024
const CONFERIR = /^\/arquipelago\/desafios\/[^/]+\/(verificar|ambiente)$/

/** O teto do corpo pelo caminho: Admin e conferência levam projetos; o resto é pequeno. */
function tetoDoCaminho(caminho: string, tetoDoJogo: number): number {
  if (caminho.startsWith('/arquipelago/visitas-adultas/')) return 1024
  if (caminho === '/arquipelago/fantasmas') return CORPO_DO_FANTASMA_MAX_BYTES
  if (caminho === '/arquipelago/obra-estendida') return CORPO_DA_OBRA_ESTENDIDA_MAX_BYTES
  if (caminho.startsWith('/arquipelago/admin/')) return CORPO_DA_EQUIPE
  if (CONFERIR.test(caminho)) return CORPO_DA_CONFERENCIA
  return tetoDoJogo
}

/**
 * Borda HTTP do serviço do jogo. Tudo em `/arquipelago/*` chega pelo gateway (JWT lá; aqui a
 * prova de origem é o `x-internal-token`). Falha aqui só afeta a página do jogo.
 */
/**
 * O servidor do jogo. O tipo de volta é o `AnyElysia`: com um `.use` por área, o tipo inteiro das
 * rotas passou do teto de complexidade do tsc nos testes que o guardam, e ninguém usa as rotas
 * pelo tipo (os testes chamam `handle`).
 */
export function createServer(deps: DependenciasHttp): AnyElysia {
  const tetoDoJogo = deps.maxRequestBodyBytes ?? 96 * 1024
  const tetoDoServidor = Math.max(tetoDoJogo, CORPO_DA_EQUIPE, CORPO_DA_CONFERENCIA)
  return new Elysia({ serve: { maxRequestBodySize: tetoDoServidor } })
    .onRequest(({ request, set }) => {
      // O servidor aceita até o maior teto; cada caminho tem o seu (o jogo, o pequeno).
      const tamanho = Number(request.headers.get('content-length') ?? 0)
      if (tamanho > tetoDoCaminho(new URL(request.url).pathname, tetoDoJogo)) {
        set.status = 413
        return envelope('CORPO_GRANDE_DEMAIS', 'Requisição grande demais')
      }
    })
    .onError(({ error, set, code }) => {
      if (error instanceof CasaDeAmigoIndisponivelError) {
        set.status = 404
        return envelope('CASA_DE_AMIGO_INDISPONIVEL', error.message)
      }
      if (error instanceof VisitasDeAmigosDesligadasError) {
        set.status = 403
        return envelope('VISITAS_DE_AMIGOS_DESLIGADAS', error.message)
      }
      if (error instanceof LimiteDeCasasError) {
        set.status = 409
        return envelope('LIMITE_DE_CASAS', error.message)
      }
      if (error instanceof VisitaAdultaIndisponivelError) {
        set.status = 404
        return envelope('VISITA_ADULTA_INDISPONIVEL', error.message)
      }
      if (error instanceof SalvamentoDaVisitaNecessarioError) {
        set.status = 409
        return envelope('SALVAMENTO_NECESSARIO', error.message)
      }
      if (error instanceof RequestBodyTooLargeError) {
        set.status = 413
        return envelope('CORPO_GRANDE_DEMAIS', 'Requisição grande demais')
      }
      if (error instanceof RecordeDoFantasmaMudouError) {
        set.status = 409
        return envelope('RECORDE_DO_FANTASMA_MUDOU', error.message)
      }
      if (error instanceof ObraEstendidaDesatualizadaError) {
        set.status = 409
        return { ...envelope('OBRA_ESTENDIDA_DESATUALIZADA', error.message), atual: error.atual }
      }
      if (error instanceof ObraSemSalvamentoError) {
        set.status = 409
        return envelope('SALVAMENTO_NECESSARIO', error.message)
      }
      if (error instanceof ObraEstendidaIlegivelError) {
        // 409, não 5xx (disjuntor do gateway); o jogo não grava por cima.
        deps.logger.error('arquipelago.obra_estendida_ilegivel', {})
        set.status = 409
        return envelope('OBRA_ESTENDIDA_ILEGIVEL', error.message)
      }
      if (error instanceof PedidoRecusadoError) {
        set.status = 409
        return envelope(
          error.motivo === 'incompativel' ? 'PEDIDO_INCOMPATIVEL' : 'PEDIDO_BASE_RECUSADO',
          error.message,
        )
      }
      if (error instanceof VendaRecusadaError) {
        set.status = 409
        return envelope(
          error.motivo === 'incompativel'
            ? 'VENDA_INCOMPATIVEL'
            : error.motivo === 'repetida'
              ? 'VENDA_REPETIDA'
              : 'VENDA_BASE_RECUSADA',
          error.message,
        )
      }
      if (error instanceof CompraPendenteError) {
        set.status = 423
        return envelope('COMPRA_PENDENTE', error.message)
      }
      if (error instanceof CompraIncompativelError) {
        set.status = 409
        return envelope('COMPRA_INCOMPATIVEL', error.message)
      }
      if (error instanceof CompraDesatualizadaError) {
        set.status = 409
        return envelope(
          error.reservada ? 'COMPRA_DESATUALIZADA' : 'COMPRA_BASE_DESATUALIZADA',
          error.message,
        )
      }
      if (error instanceof CompraSemEspacoError) {
        set.status = 422
        return envelope(
          error.reservada ? 'COMPRA_SEM_ESPACO' : 'COMPRA_BASE_SEM_ESPACO',
          error.message,
        )
      }
      if (error instanceof TurnoNaoEncontradoError) {
        set.status = 404
        return envelope('TURNO_NAO_ENCONTRADO', 'Este turno não foi encontrado.')
      }
      if (error instanceof BandejasDoTurnoInvalidasError) {
        set.status = 422
        return envelope('TURNO_RESPOSTAS_INVALIDAS', 'Confira os seis pedidos deste turno.')
      }
      if (error instanceof SequenciaDeTempoInvalidaError) {
        set.status = 409
        return envelope('TEMPO_SEQUENCIA_INVALIDA', 'A sessão de tempo precisa ser retomada.')
      }
      if (error instanceof SessaoTempoNaoPermitidaError) {
        set.status = 403
        return envelope('TEMPO_NAO_PERMITIDO', error.message)
      }
      if (error instanceof EventoTempoConflitanteError) {
        set.status = 409
        return envelope('TEMPO_CONFLITANTE', 'Este registro de tempo não corresponde ao anterior.')
      }
      if (error instanceof SaldoInsuficienteError) {
        set.status = 409
        return {
          ...envelope('SALDO_INSUFICIENTE', error.message),
          preco: error.preco,
          saldo: error.saldo,
        }
      }
      if (error instanceof VisitasDesligadasError) {
        set.status = 403
        return envelope('VISITAS_DESLIGADAS', error.message)
      }
      if (error instanceof CriancaForaDaFamiliaError) {
        set.status = 404
        return envelope('CRIANCA_NAO_ENCONTRADA', error.message)
      }
      if (error instanceof IrmaoNaoEncontradoError) {
        set.status = 404
        return envelope('IRMAO_NAO_ENCONTRADO', error.message)
      }
      if (error instanceof AparenciaNaoCompradaError) {
        set.status = 422
        return envelope('APARENCIA_NAO_COMPRADA', error.message)
      }
      if (error instanceof AcessoBloqueadoError) {
        set.status = 403
        return { ...envelope('ACESSO_BLOQUEADO', error.message), motivo: error.motivo }
      }
      if (error instanceof DireitoIndisponivelError) {
        // 424, como a plataforma: a queda do Members não conta contra o jogo no disjuntor.
        set.status = 424
        return envelope('DIREITO_INDISPONIVEL', error.message)
      }
      if (error instanceof PlataformaIndisponivelError) {
        // 424, não 5xx: o disjuntor do gateway contaria a queda do Members contra o jogo inteiro.
        set.status = 424
        return envelope('PLATAFORMA_INDISPONIVEL', error.message)
      }
      if (error instanceof DesafiosDesligadosError) {
        set.status = 403
        return envelope('DESAFIOS_DESLIGADOS', error.message)
      }
      if (error instanceof DesafioMudouError) {
        set.status = 409
        return envelope('DESAFIO_MUDOU', error.message)
      }
      if (error instanceof DesafioBloqueadoError) {
        set.status = 403
        return { ...envelope('DESAFIO_BLOQUEADO', error.message), situacao: error.situacao }
      }
      if (error instanceof ConferenciaIndisponivelError) {
        // Nada foi guardado: a pessoa tenta de novo. Nunca 5xx (disjuntor do gateway).
        const resposta = {
          indisponivel: [424, 'CONFERENCIA_INDISPONIVEL'],
          ocupado: [429, 'CONFERENCIA_OCUPADA'],
          sincronizando: [409, 'CONFERENCIA_SINCRONIZANDO'],
          recusado: [400, 'PROJETO_RECUSADO'],
        } as const
        const [status, codigo] = resposta[error.motivo]
        set.status = status
        return envelope(codigo, error.message)
      }
      if (error instanceof AmbienteRecusadoError) {
        set.status = 403
        return envelope('AMBIENTE_RECUSADO', error.message)
      }
      if (error instanceof DesafioNaoEncontradoError) {
        set.status = 404
        return envelope('DESAFIO_NAO_ENCONTRADO', error.message)
      }
      if (error instanceof DesafioDesatualizadoError) {
        set.status = 409
        return { ...envelope('DESAFIO_DESATUALIZADO', error.message), atual: error.atual }
      }
      if (error instanceof ManifestoDesatualizadoError) {
        set.status = 409
        return envelope('MANIFESTO_DESATUALIZADO', error.message)
      }
      if (error instanceof ManifestoExcedeLimiteError) {
        set.status = 422
        return envelope('MANIFESTO_EXCEDE_LIMITE', error.message)
      }
      if (error instanceof ConflitoDoCadastroError) {
        set.status = 409
        return envelope(
          error.motivo === 'slug-em-uso' ? 'SLUG_EM_USO' : 'QUADRO_OCUPADO',
          error.message,
        )
      }
      if (error instanceof DesafioComProblemasError) {
        set.status = 422
        return { ...envelope('DESAFIO_COM_PROBLEMAS', error.message), problemas: error.problemas }
      }
      if (error instanceof SemPermissaoDeEscritaError) {
        set.status = 403
        return envelope('SEM_PERMISSAO', error.message)
      }
      if (error instanceof RevisaoMudouError) {
        set.status = 409
        return envelope('REVISAO_MUDOU', error.message)
      }
      if (error instanceof SomenteLeituraError) {
        set.status = 403
        return envelope('SOMENTE_LEITURA', error.message)
      }
      if (error instanceof SalvamentoGrandeDemaisError) {
        set.status = 413
        return envelope('SALVAMENTO_GRANDE_DEMAIS', error.message)
      }
      if (error instanceof SalvamentoIlegivelError) {
        // 409, não 5xx: o disjuntor do gateway contaria contra o serviço inteiro.
        deps.logger.error('arquipelago.salvamento_ilegivel', {})
        set.status = 409
        return envelope('SALVAMENTO_ILEGIVEL', error.message)
      }
      if (error instanceof ExclusaoNaoConfirmadaError || error instanceof ExclusaoEmConflitoError) {
        set.status = 409
        return envelope(error.code, error.message)
      }
      if (error instanceof PropositoIndisponivelError) {
        set.status = 503
        return envelope(error.code, error.message)
      }
      if (error instanceof UnauthorizedError) {
        set.status = 401
        return envelope('UNAUTHORIZED', error.message)
      }
      if (error instanceof ForbiddenError) {
        set.status = 403
        return envelope('FORBIDDEN', error.message)
      }
      if (
        error instanceof CorpoInvalidoError ||
        error instanceof InvalidJsonBodyError ||
        error instanceof PeriodoDaMedicaoInvalidoError ||
        code === 'VALIDATION' ||
        code === 'PARSE'
      ) {
        // Envelope fixo: nunca ecoar o que chegou.
        set.status = 400
        return envelope('VALIDATION_ERROR', 'Requisição inválida')
      }
      if (code === 'NOT_FOUND') {
        set.status = 404
        return envelope('NOT_FOUND', 'Rota não encontrada')
      }
      set.status = 500
      deps.logger.error('unhandled.error', { error: serializeError(error) })
      return envelope('INTERNAL_ERROR', 'Erro interno')
    })
    .onBeforeHandle(({ request, headers }) =>
      exigirDireito(new URL(request.url).pathname, headers, {
        porta: deps.direito,
        tokenInterno: deps.tokenInterno,
      }),
    )
    .use(rotasDoCliente({ ...deps.cliente, tokenInterno: deps.tokenInterno }))
    .use(
      rotasDoJogo({ servico: deps.servico, cartas: deps.cartas, tokenInterno: deps.tokenInterno }),
    )
    .use(rotasDaEquipe({ equipe: deps.equipe, tokenInterno: deps.tokenInterno }))
    .use(
      deps.exclusao && deps.tokenInterno
        ? rotasDaExclusaoDaCrianca({ exclusao: deps.exclusao, tokenInterno: deps.tokenInterno })
        : new Elysia(),
    )
    .use(
      deps.visitasAdultas
        ? rotasDasVisitasAdultas({ visitas: deps.visitasAdultas, tokenInterno: deps.tokenInterno })
        : new Elysia(),
    )
    .use(
      deps.amigos
        ? rotasDasVisitasDeAmigos({ amigos: deps.amigos, tokenInterno: deps.tokenInterno })
        : new Elysia(),
    )
    .use(
      deps.fantasmas
        ? rotasDosFantasmas({ fantasmas: deps.fantasmas, tokenInterno: deps.tokenInterno })
        : new Elysia(),
    )
    .use(
      deps.obraEstendida
        ? rotasDaObraEstendida({
            obraEstendida: deps.obraEstendida,
            tokenInterno: deps.tokenInterno,
          })
        : new Elysia(),
    )
    .use(
      deps.insumos
        ? rotasDosInsumos({ insumos: deps.insumos, tokenInterno: deps.tokenInterno })
        : new Elysia(),
    )
    .use(
      deps.pedidos
        ? rotasDosPedidos({ pedidos: deps.pedidos, tokenInterno: deps.tokenInterno })
        : new Elysia(),
    )
    .use(
      deps.vendas
        ? rotasDasVendas({ vendas: deps.vendas, tokenInterno: deps.tokenInterno })
        : new Elysia(),
    )
    .use(
      deps.roupas
        ? rotasDasRoupas({ roupas: deps.roupas, tokenInterno: deps.tokenInterno })
        : new Elysia(),
    )
    .use(
      deps.profissoes
        ? rotasDasProfissoes({ profissoes: deps.profissoes, tokenInterno: deps.tokenInterno })
        : new Elysia(),
    )
    .use(
      deps.medicao
        ? rotasDaMedicao({ medicao: deps.medicao, tokenInterno: deps.tokenInterno })
        : new Elysia(),
    )
    .use(
      deps.familia
        ? rotasDaFamilia({ familia: deps.familia, tokenInterno: deps.tokenInterno })
        : new Elysia(),
    )
    .use(
      deps.visitas
        ? rotasDasVisitas({ visitas: deps.visitas, tokenInterno: deps.tokenInterno })
        : new Elysia(),
    )
    .use(
      deps.galeria
        ? rotasDaGaleria({ galeria: deps.galeria, tokenInterno: deps.tokenInterno })
        : new Elysia(),
    )
    .use(rotasDosDesafios({ desafios: deps.desafios, tokenInterno: deps.tokenInterno }))
    .use(
      deps.minijogos
        ? rotasDosMinijogos({ minijogos: deps.minijogos, tokenInterno: deps.tokenInterno })
        : new Elysia(),
    )
    .use(
      deps.revisoes
        ? rotasDasRevisoesHumanas({ revisoes: deps.revisoes, tokenInterno: deps.tokenInterno })
        : new Elysia(),
    )
    .get('/healthz', () => ({ status: 'ok' }))
    .get('/readyz', async ({ set }) => {
      try {
        await deps.readiness()
        return { status: 'ready' }
      } catch {
        set.status = 503
        return { status: 'unavailable' }
      }
    })
}
