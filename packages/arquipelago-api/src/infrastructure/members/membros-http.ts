import {
  type AnaliseDosMembros,
  AnaliseDosMembrosSchema,
  type AulasConcluidasDosMembros,
  AulasConcluidasDosMembrosSchema,
  ComprasDosMembrosSchema,
  type CurriculoDeBlocos,
  CurriculoDeBlocosSchema,
  type JogadorDosMembros,
  JogadorDosMembrosSchema,
  type JornadaDosMembros,
  JornadaDosMembrosSchema,
  type QuartoDosMembros,
  QuartoDosMembrosSchema,
  type SaldoDosMembros,
  SaldoDosMembrosSchema,
  type VerificacaoDosMembros,
  VerificacaoDosMembrosSchema,
} from '@sistemazero/arquipelago-contracts'
import {
  type AccessDecision,
  AccessDecisionSchema,
  type GuardianCoverageResponse,
  GuardianCoverageResponseSchema,
} from '@sistemazero/core/access-rights'
import { StudioArquipelagoRuntimeDecisionSchema } from '@sistemazero/core/studio/runtime-authorization'
import { z } from 'zod'
import type { LeitorDoDireito } from '../../application/direito-ao-jogo'
import {
  AmbienteRecusadoError,
  ConferenciaIndisponivelError,
  MembrosIndisponiveisError,
  type PerguntaDoJogador,
  type PortaDosMembros,
  type PublicoDosMembros,
} from '../../domain/membros.port'

/** Uma leitura do Members nunca segura o jogo: passou disso, conta como indisponível. */
export const TEMPO_DA_LEITURA_MS = 5_000
/** Conferir roda o jogo no executor (o mesmo prazo das aulas, com folga). */
export const TEMPO_DA_CONFERENCIA_MS = 160_000
/** O direito vale para todo pedido do jogo: prazo curto, e a falha nunca libera (P1-03). */
export const TEMPO_DO_DIREITO_MS = 3_000
const CasasCobertasSchema = z.strictObject({ cobertos: z.array(z.uuid()).max(20) })

/** Adaptador HTTP das rotas internas `/members/internal/arquipelago/*` (nunca pelo gateway). */
export class MembrosHttp implements PortaDosMembros, LeitorDoDireito {
  constructor(private readonly config: { url: string; token: string; fetch?: typeof fetch }) {}

  async lerJornada(signal?: AbortSignal): Promise<JornadaDosMembros> {
    return validar(
      JornadaDosMembrosSchema,
      await this.ler('/members/internal/arquipelago/jornada', signal),
    )
  }

  async lerJogador(pergunta: PerguntaDoJogador, signal?: AbortSignal): Promise<JogadorDosMembros> {
    const q = new URLSearchParams({
      userId: pergunta.userId,
      accountId: pergunta.accountId,
      audience: pergunta.audience,
    })
    return validar(
      JogadorDosMembrosSchema,
      await this.ler(`/members/internal/arquipelago/jogador?${q}`, signal),
    )
  }

  /** P1-03: o direito ao jogo da sessão de estudo (o Members prova a sessão no Auth). */
  async lerDireito(ator: {
    userId: string
    profileId: string
    sessionId: string
  }): Promise<AccessDecision> {
    return validar(
      AccessDecisionSchema,
      await this.ler('/members/internal/arquipelago/direito', undefined, {
        corpo: { actor: ator, action: 'execute' },
        tempo: TEMPO_DO_DIREITO_MS,
      }),
    )
  }

  /** P1-03: a cobertura de jogo de cada perfil para o responsável (`read_progress` atual). */
  async lerCobertura(
    responsavel: { userId: string; sessionId: string },
    perfis: readonly string[],
  ): Promise<GuardianCoverageResponse> {
    return validar(
      GuardianCoverageResponseSchema,
      await this.ler('/members/internal/arquipelago/cobertura', undefined, {
        corpo: { actor: responsavel, perfis },
        tempo: TEMPO_DO_DIREITO_MS,
      }),
    )
  }

  /** P1-03: os anfitriões com o jogo coberto agora (só o fato de licença). */
  async lerCasasCobertas(perfis: readonly string[]): Promise<readonly string[]> {
    return validar(
      CasasCobertasSchema,
      await this.ler('/members/internal/arquipelago/cobertura-das-casas', undefined, {
        corpo: { perfis },
        tempo: TEMPO_DO_DIREITO_MS,
      }),
    ).cobertos
  }

  async lerCurriculo(
    audience: PublicoDosMembros,
    signal?: AbortSignal,
  ): Promise<CurriculoDeBlocos> {
    return validar(
      CurriculoDeBlocosSchema,
      await this.ler(
        `/members/internal/arquipelago/curriculo-de-blocos?audience=${audience}`,
        signal,
      ),
    )
  }

  async lerSaldo(pergunta: PerguntaDoJogador, signal?: AbortSignal): Promise<SaldoDosMembros> {
    const q = new URLSearchParams({
      userId: pergunta.userId,
      accountId: pergunta.accountId,
      audience: pergunta.audience,
    })
    return validar(
      SaldoDosMembrosSchema,
      await this.ler(`/members/internal/arquipelago/saldo?${q}`, signal),
    )
  }

  async lerQuarto(
    pergunta: { userId: string; audience: PublicoDosMembros },
    signal?: AbortSignal,
  ): Promise<QuartoDosMembros> {
    const q = new URLSearchParams({ userId: pergunta.userId, audience: pergunta.audience })
    return validar(
      QuartoDosMembrosSchema,
      await this.ler(`/members/internal/arquipelago/quarto?${q}`, signal),
    )
  }

  async lerCompras(pergunta: Parameters<PortaDosMembros['lerCompras']>[0]) {
    const q = new URLSearchParams(pergunta)
    return validar(
      ComprasDosMembrosSchema,
      await this.ler(`/members/internal/arquipelago/compras?${q}`),
    )
  }

  async lerAulasConcluidas(
    pergunta: { usuarios: string[]; de: Date; ate: Date },
    signal?: AbortSignal,
  ): Promise<AulasConcluidasDosMembros> {
    const q = new URLSearchParams({
      usuarios: pergunta.usuarios.join(','),
      de: pergunta.de.toISOString(),
      ate: pergunta.ate.toISOString(),
    })
    return validar(
      AulasConcluidasDosMembrosSchema,
      await this.ler(`/members/internal/arquipelago/aulas-concluidas?${q}`, signal),
    )
  }

  async analisarObjetivos(
    pedido: Parameters<PortaDosMembros['analisarObjetivos']>[0],
  ): Promise<AnaliseDosMembros> {
    return validar(
      AnaliseDosMembrosSchema,
      await this.ler('/members/internal/arquipelago/objetivos/analisar', undefined, {
        corpo: pedido,
        tempo: TEMPO_DA_CONFERENCIA_MS,
      }),
    )
  }

  async verificarObjetivos(
    pedido: Parameters<PortaDosMembros['verificarObjetivos']>[0],
  ): Promise<VerificacaoDosMembros> {
    return validar(
      VerificacaoDosMembrosSchema,
      await this.ler('/members/internal/arquipelago/objetivos/verificar', undefined, {
        corpo: pedido,
        tempo: TEMPO_DA_CONFERENCIA_MS,
        conferencia: true,
      }),
    )
  }

  /** A decisão volta conferida pelo contrato do Estúdio: o jogo nunca repassa outro formato. */
  async autorizarAmbiente(
    pedido: Parameters<PortaDosMembros['autorizarAmbiente']>[0],
  ): Promise<unknown> {
    return validar(
      StudioArquipelagoRuntimeDecisionSchema,
      await this.ler('/members/internal/arquipelago/ambiente', undefined, {
        corpo: pedido,
        ambiente: true,
      }),
    )
  }

  private async ler(
    caminho: string,
    signal?: AbortSignal,
    opcoes: { corpo?: unknown; tempo?: number; conferencia?: boolean; ambiente?: boolean } = {},
  ): Promise<unknown> {
    const tempo = AbortSignal.timeout(opcoes.tempo ?? TEMPO_DA_LEITURA_MS)
    let resposta: Response
    try {
      resposta = await (this.config.fetch ?? fetch)(new URL(caminho, this.config.url), {
        method: opcoes.corpo === undefined ? 'GET' : 'POST',
        headers: {
          'x-arquipelago-token': this.config.token,
          accept: 'application/json',
          ...(opcoes.corpo === undefined ? {} : { 'content-type': 'application/json' }),
        },
        ...(opcoes.corpo === undefined ? {} : { body: JSON.stringify(opcoes.corpo) }),
        signal: signal ? AbortSignal.any([signal, tempo]) : tempo,
      })
    } catch {
      throw new MembrosIndisponiveisError('rede')
    }
    if (opcoes.conferencia) {
      if (resposta.status === 424) throw new ConferenciaIndisponivelError('indisponivel')
      if (resposta.status === 429) throw new ConferenciaIndisponivelError('ocupado')
      if (resposta.status === 409) throw new ConferenciaIndisponivelError('sincronizando')
      if (resposta.status === 400 || resposta.status === 413)
        throw new ConferenciaIndisponivelError('recusado')
    }
    if (opcoes.ambiente && (resposta.status === 400 || resposta.status === 403)) {
      const corpo = (await resposta.json().catch(() => null)) as {
        error?: { message?: unknown }
      } | null
      const mensagem = corpo?.error?.message
      throw new AmbienteRecusadoError(
        typeof mensagem === 'string' && mensagem.length <= 300 ? mensagem : undefined,
      )
    }
    if (!resposta.ok) throw new MembrosIndisponiveisError('status', resposta.status)
    try {
      return await resposta.json()
    } catch {
      throw new MembrosIndisponiveisError('formato')
    }
  }
}

function validar<T>(
  schema: { safeParse(v: unknown): { success: true; data: T } | { success: false } },
  corpo: unknown,
): T {
  const lido = schema.safeParse(corpo)
  if (!lido.success) throw new MembrosIndisponiveisError('formato')
  return lido.data
}
