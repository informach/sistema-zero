import { ValidationError } from '@sistemazero/core/errors'
import {
  LearnerProfileActorSchema,
  ParentProfileActorSchema,
} from '@sistemazero/core/family-identity'
import { UnauthorizedError } from '@sistemazero/core/http'
import {
  ProjectStructureAnalysisLimitError,
  ProjectSymbolResolutionError,
} from '@sistemazero/core/learning'
import { safeEqual } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { GuardianCoverageService } from '../../../application/access-rights/guardian-coverage.service'
import type { LearnerAccessService } from '../../../application/access-rights/learner-access.service'
import {
  type ArquipelagoCourseActivityService,
  AULAS_CONCLUIDAS_MAXIMO_DE_PESSOAS,
} from '../../../application/arquipelago/arquipelago-course-activity.service'
import type { ArquipelagoObjectivesService } from '../../../application/arquipelago/arquipelago-objectives.service'
import type { ArquipelagoReadsService } from '../../../application/arquipelago/arquipelago-reads.service'
import type { ArquipelagoRoomService } from '../../../application/arquipelago/arquipelago-room.service'
import type { ArquipelagoRuntimeService } from '../../../application/arquipelago/arquipelago-runtime.service'
import type { StudioObjectiveRequestAuthority } from '../../../application/studio/python-mission-objective-references'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import {
  ProjectCheckBusyError,
  ProjectCheckRejectedError,
  ProjectCheckUnavailableError,
  StudioProjectSyncingError,
} from '../../../domain/learning/learning.errors'
import { StudioPythonProjectCheckUnavailableError } from '../../../domain/studio/python-project-check.errors'

/**
 * Rotas S2S para o serviço do jogo (Arquipélago): nunca roteadas pelo gateway nem expostas ao
 * navegador. Token PRÓPRIO, separado do das moedas (`x-arquipelago-token` com o
 * `ARQUIPELAGO_MEMBERS_TOKEN`): quem lê e confere não move moeda. Os formatos de resposta são os
 * de `arquipelago-contracts/src/membros.ts`, validados do lado do jogo.
 */
const Publico = z.enum(['kids', 'adult'])
const PerguntaDoJogador = z.object({
  userId: z.uuid(),
  accountId: z.uuid(),
  audience: Publico,
})
/** O quarto de um perfil (a visita de um irmão): de quem e em que público. */
const PerguntaDoQuarto = z.object({ userId: z.uuid(), audience: Publico })
/** P1-03: a sessão de estudo que o jogo recebeu da borda e a ação pedida. */
const PerguntaDoDireito = z.strictObject({
  actor: LearnerProfileActorSchema,
  action: z.enum(['start', 'continue', 'execute', 'read']).default('execute'),
})
/** P1-03: os perfis anfitriões das casas de amigos (até 20). */
const PerguntaDasCasas = z.strictObject({
  perfis: z
    .array(z.uuid())
    .min(1)
    .max(20)
    .refine((ids) => new Set(ids).size === ids.length),
})
/** P1-03: o responsável na própria sessão e os perfis do cartão (até 20). */
const PerguntaDaCobertura = z.strictObject({
  actor: ParentProfileActorSchema,
  perfis: z
    .array(z.uuid())
    .min(1)
    .max(20)
    .refine((ids) => new Set(ids).size === ids.length),
})

/**
 * Corpo de `/objetivos/*`: só a forma e os tamanhos. O sentido da regra, Python, Pro e os tetos
 * do desafio são conferidos no serviço (na análise viram `problemas`, nunca 400).
 */
const Projeto = z.custom<Record<string, unknown>>(
  (valor) => typeof valor === 'object' && valor !== null && !Array.isArray(valor),
)
const Objetivo = z.object({
  id: z.string().min(1).max(80),
  label: z.string().trim().min(1).max(200),
  hint: z.string().trim().max(300).optional(),
  optional: z.literal(true).optional(),
  programmingLanguage: z.string().max(40).optional(),
  /** Só Python (C02): sem estes dois, o `z.object` os descartaria em silêncio. */
  profileId: z.string().max(96).optional(),
  stdin: z.array(z.string().max(4096)).max(4).optional(),
  rule: z.record(z.string(), z.unknown()),
})
const PedidoDeAnalise = z.object({
  audience: Publico,
  projetoInicial: Projeto,
  gabarito: Projeto,
  objetivos: z.array(Objetivo).max(100),
})
/** `?usuarios=a,b&de=ISO&ate=ISO`: os tetos de pessoas e da janela são do serviço. */
const PerguntaDasAulas = z.object({
  usuarios: z
    .string()
    .transform((csv) => csv.split(',').map((id) => id.trim()))
    .pipe(z.array(z.uuid()).min(1).max(AULAS_CONCLUIDAS_MAXIMO_DE_PESSOAS)),
  de: z.iso.datetime({ offset: true }).transform((v) => new Date(v)),
  ate: z.iso.datetime({ offset: true }).transform((v) => new Date(v)),
})
const PedidoDeVerificacao = z.strictObject({
  requester: z.uuid(),
  accountId: z.uuid().nullable(),
  mission: z.strictObject({ id: z.uuid(), revision: z.number().int().positive() }),
  audience: Publico,
  objetivos: z.array(Objetivo).min(1).max(20),
  projetoInicial: Projeto,
  gabarito: Projeto,
  projeto: Projeto,
})

/** O que a verificação devolve como erro (o jogo lê o `code`; nada vira 5xx por causa do executor). */
/**
 * Corpo de `/ambiente` (C02b): quem joga e o projeto inicial vêm do serviço do jogo, que já
 * conferiu o desafio; o `pedido` é o do Estúdio, conferido no serviço contra o inicial.
 */
const PedidoDeAmbiente = z.object({
  requester: z.uuid(),
  accountId: z.uuid(),
  audience: Publico,
  projetoInicial: Projeto,
  pedido: Projeto,
})

function erroDaVerificacao(error: unknown): { status: number; code: string; message: string } {
  if (error instanceof ProjectCheckRejectedError)
    return { status: 400, code: 'PROJECT_CHECK_REJECTED', message: error.message }
  if (error instanceof ValidationError)
    return { status: 400, code: 'VALIDATION_ERROR', message: error.message }
  if (error instanceof StudioProjectSyncingError)
    return { status: 409, code: error.code, message: error.message }
  if (
    error instanceof ProjectCheckUnavailableError ||
    error instanceof ProjectStructureAnalysisLimitError ||
    error instanceof ProjectSymbolResolutionError ||
    error instanceof StudioPythonProjectCheckUnavailableError
  )
    return { status: 424, code: error.code, message: error.message }
  if (error instanceof ProjectCheckBusyError)
    return { status: 429, code: error.code, message: error.message }
  throw error
}

const PerguntaDasCompras = z
  .strictObject({
    audience: z.enum(['kids', 'adult']),
    de: z.iso.date(),
    ate: z.iso.date(),
  })
  .refine((p) => {
    const dias = (Date.parse(p.ate) - Date.parse(p.de)) / 86_400_000
    return dias >= 0 && dias < 90
  })

export function arquipelagoInternalRoutes(deps: {
  leituras: Pick<ArquipelagoReadsService, 'jogador' | 'curriculoDeBlocos'>
  objetivos: Pick<ArquipelagoObjectivesService, 'analisar' | 'verificar'>
  /** A hora das aulas concluídas (a "volta ao curso" da área dos pais); ausente, 424. */
  aulas?: Pick<ArquipelagoCourseActivityService, 'concluidas'>
  /** As compras do jogo somadas no período (a medição da equipe, A26); ausente, 424. */
  compras?: {
    resumoDasCompras(input: {
      audience: 'kids' | 'adult'
      de: string
      ate: string
    }): Promise<{ quantidade: number; pessoas: number; moedas: number }>
  }
  /** O saldo de moedas Zappy de quem joga (o cartão da galeria); ausente, 424. */
  saldo?: { getBalance(userId: string, audience: 'kids' | 'adult'): Promise<number> }
  /** O quarto de um perfil (a visita de um irmão no jogo); ausente, 424. */
  quartos?: Pick<ArquipelagoRoomService, 'quarto'> & Partial<Pick<ArquipelagoRoomService, 'casa'>>
  /** O ambiente Python de um desafio aberto no jogo (C02b); ausente, 424. */
  ambiente?: Pick<ArquipelagoRuntimeService, 'autorizar'>
  /**
   * P1-03: direito positivo ao jogo pela sessão de estudo (decisão atual, com o Auth) e a
   * cobertura de cada perfil para o cartão do responsável. Ausente, 424 (o jogo fecha).
   */
  direito?: {
    learner: Pick<LearnerAccessService, 'decide'>
    cobertura: Pick<GuardianCoverageService, 'coverage' | 'coveredProfiles'>
  }
  token?: string
}) {
  const objectiveAuthority = (request: Request): StudioObjectiveRequestAuthority => {
    const token = request.headers.get('x-arquipelago-token')
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(160_000)])
    return Object.freeze({
      signal,
      async assertCurrent(current: AbortSignal) {
        current.throwIfAborted()
        signal.throwIfAborted()
        if (!deps.token || !token || !safeEqual(token, deps.token))
          throw new UnauthorizedError('Chamada não autorizada')
      },
    })
  }
  return (
    new Elysia({ prefix: '/members/internal/arquipelago' })
      .onBeforeHandle(({ headers }) => {
        if (
          !deps.token ||
          !headers['x-arquipelago-token'] ||
          !safeEqual(headers['x-arquipelago-token'], deps.token)
        )
          throw new UnauthorizedError('Chamada não autorizada')
      })
      /**
       * P1-03: o direito ao jogo da criança, positivo e atual (`ResourceRef` arquipelago). A sessão
       * de estudo é provada de novo no Auth pelo Members; ids do pedido não são autoridade. A
       * resposta é a própria `AccessDecision` (negada e indisponível também são 200).
       */
      .post('/direito', async ({ body, set }) => {
        const pergunta = PerguntaDoDireito.safeParse(body)
        if (!pergunta.success) {
          set.status = 400
          return { error: { code: 'INVALID_BODY' } }
        }
        if (!deps.direito) {
          set.status = 424
          return { error: { code: 'DIREITO_INDISPONIVEL' } }
        }
        set.headers['cache-control'] = 'private, no-store'
        return deps.direito.learner.decide({
          actor: pergunta.data.actor,
          resource: { kind: 'arquipelago', worldRef: 'vagalume' },
          action: pergunta.data.action,
        })
      })
      /** Cobertura do jogo por perfil para o cartão do responsável (`read_progress` atual). */
      .post('/cobertura', async ({ body, set }) => {
        const pergunta = PerguntaDaCobertura.safeParse(body)
        if (!pergunta.success) {
          set.status = 400
          return { error: { code: 'INVALID_BODY' } }
        }
        if (!deps.direito) {
          set.status = 424
          return { error: { code: 'DIREITO_INDISPONIVEL' } }
        }
        set.headers['cache-control'] = 'private, no-store'
        return deps.direito.cobertura.coverage({
          actor: pergunta.data.actor,
          profileIds: pergunta.data.perfis,
          resource: { kind: 'arquipelago', worldRef: 'vagalume' },
          action: 'execute',
        })
      })
      /**
       * Casas visitáveis: só o fato de licença do jogo de cada perfil anfitrião (sem ator, sem
       * fonte nem prazo). Leitura indisponível = 503 e nenhuma casa aparece.
       */
      .post('/cobertura-das-casas', async ({ body, set }) => {
        const pergunta = PerguntaDasCasas.safeParse(body)
        if (!pergunta.success) {
          set.status = 400
          return { error: { code: 'INVALID_BODY' } }
        }
        if (!deps.direito) {
          set.status = 424
          return { error: { code: 'DIREITO_INDISPONIVEL' } }
        }
        const cobertos = await deps.direito.cobertura.coveredProfiles(
          pergunta.data.perfis,
          { kind: 'arquipelago', worldRef: 'vagalume' },
          'execute',
        )
        if (cobertos === null) {
          set.status = 503
          return { error: { code: 'DIREITO_INDISPONIVEL' } }
        }
        set.headers['cache-control'] = 'private, no-store'
        return { cobertos }
      })
      /** A régua (desde o T9, tudo aberto) e os blocos conquistados de quem joga. */
      .get('/jogador', async ({ query, set }) => {
        const pergunta = PerguntaDoJogador.safeParse(query)
        if (!pergunta.success) {
          set.status = 400
          return { error: { code: 'INVALID_QUERY' } }
        }
        return deps.leituras.jogador(pergunta.data)
      })
      /**
       * A hora das aulas concluídas destas pessoas entre `de` e `ate` (até 20 pessoas e 9 dias),
       * no formato `AulasConcluidasDosMembrosSchema`. Pedido fora dos limites: 400.
       */
      .get('/aulas-concluidas', async ({ query, set }) => {
        const pergunta = PerguntaDasAulas.safeParse(query)
        if (!pergunta.success) {
          set.status = 400
          return { error: { code: 'INVALID_QUERY' } }
        }
        if (!deps.aulas) {
          set.status = 424
          return { error: { code: 'AULAS_INDISPONIVEIS' } }
        }
        try {
          return await deps.aulas.concluidas(pergunta.data)
        } catch (error) {
          if (!(error instanceof ValidationError)) throw error
          set.status = 400
          return { error: { code: 'INVALID_QUERY' } }
        }
      })
      /**
       * O saldo de moedas Zappy de quem joga (29/10/2026, a galeria do Arquipélago), no formato
       * `SaldoDosMembrosSchema`. Só leitura: gastar é pela porta de moedas, com o token dela.
       */
      /**
       * As compras pagas com moedas no jogo, somadas entre `de` e `ate` (dias de São Paulo, até 90),
       * no formato `ComprasDosMembrosSchema`. Só agregados.
       */
      .get('/compras', async ({ query, set }) => {
        const pergunta = PerguntaDasCompras.safeParse(query)
        if (!pergunta.success) {
          set.status = 400
          return { error: { code: 'INVALID_QUERY' } }
        }
        if (!deps.compras) {
          set.status = 424
          return { error: { code: 'COMPRAS_INDISPONIVEIS' } }
        }
        return await deps.compras.resumoDasCompras(pergunta.data)
      })
      .get('/saldo', async ({ query, set }) => {
        const pergunta = PerguntaDoJogador.safeParse(query)
        if (!pergunta.success) {
          set.status = 400
          return { error: { code: 'INVALID_QUERY' } }
        }
        if (!deps.saldo) {
          set.status = 424
          return { error: { code: 'SALDO_INDISPONIVEL' } }
        }
        return { saldo: await deps.saldo.getBalance(pergunta.data.userId, pergunta.data.audience) }
      })
      /**
       * O quarto de um perfil (29/10/2026, a visita de um irmão no Arquipélago), no formato
       * `QuartoDosMembrosSchema`. Só leitura; quem pode ver é o serviço do jogo que decide.
       */
      .get('/casa', async ({ query, set }) => {
        const pergunta = PerguntaDoQuarto.safeParse(query)
        if (!pergunta.success) {
          set.status = 400
          return { error: { code: 'INVALID_QUERY' } }
        }
        const casa = await deps.quartos?.casa?.(pergunta.data.userId, pergunta.data.audience)
        if (!casa) {
          set.status = 424
          return { error: { code: 'CASA_INDISPONIVEL' } }
        }
        return casa
      })
      .get('/quarto', async ({ query, set }) => {
        const pergunta = PerguntaDoQuarto.safeParse(query)
        if (!pergunta.success) {
          set.status = 400
          return { error: { code: 'INVALID_QUERY' } }
        }
        if (!deps.quartos) {
          set.status = 424
          return { error: { code: 'QUARTO_INDISPONIVEL' } }
        }
        return {
          quarto: await deps.quartos.quarto(pergunta.data.userId, pergunta.data.audience),
        }
      })
      /** Cursos publicados (gravados) com os blocos que liberam e o posto de cada um. */
      .get('/curriculo-de-blocos', async ({ query, set }) => {
        const publico = Publico.safeParse(query.audience)
        if (!publico.success) {
          set.status = 400
          return { error: { code: 'INVALID_QUERY' } }
        }
        return deps.leituras.curriculoDeBlocos(publico.data)
      })
      /**
       * Confere um desafio com o verificador das aulas (`AnaliseDosMembrosSchema`): blocos do
       * gabarito, vista dos objetivos, problemas e o gabarito/inicial em cada objetivo.
       */
      .post('/objetivos/analisar', async ({ body, set, request }) => {
        const pedido = PedidoDeAnalise.safeParse(body)
        if (!pedido.success) {
          set.status = 400
          return { error: { code: 'INVALID_BODY' } }
        }
        set.headers['cache-control'] = 'private, no-store'
        return deps.objetivos.analisar(pedido.data, objectiveAuthority(request))
      })
      /**
       * Confere o projeto de quem joga (`VerificacaoDosMembrosSchema`), sem guardar nada.
       * 400 projeto inválido, 409 sincronizando, 424 executor fora, 429 executor ocupado.
       */
      .post('/objetivos/verificar', async ({ body, set, request }) => {
        const pedido = PedidoDeVerificacao.safeParse(body)
        if (!pedido.success) {
          set.status = 400
          return { error: { code: 'INVALID_BODY' } }
        }
        try {
          set.headers['cache-control'] = 'private, no-store'
          return await deps.objetivos.verificar(pedido.data, objectiveAuthority(request))
        } catch (error) {
          const { status, code, message } = erroDaVerificacao(error)
          set.status = status
          return { error: { code, message } }
        }
      })
      /**
       * A decisão de ambiente Python do Estúdio de desafio (C02b), no formato
       * `StudioArquipelagoRuntimeDecisionSchema`. 400 pedido malformado, 403 outro projeto,
       * ambiente ou público, 424 sem o serviço ou sem a política de runtime.
       */
      .post('/ambiente', async ({ body, set }) => {
        const pedido = PedidoDeAmbiente.safeParse(body)
        if (!pedido.success) {
          set.status = 400
          return { error: { code: 'INVALID_BODY' } }
        }
        if (!deps.ambiente) {
          set.status = 424
          return { error: { code: 'AMBIENTE_INDISPONIVEL' } }
        }
        try {
          return await deps.ambiente.autorizar(pedido.data)
        } catch (error) {
          if (error instanceof ValidationError) {
            set.status = 400
            return { error: { code: 'VALIDATION_ERROR', message: error.message } }
          }
          if (error instanceof AccessDeniedError) {
            set.status = 403
            return { error: { code: 'ACCESS_DENIED', message: error.message } }
          }
          throw error
        }
      })
  )
}
