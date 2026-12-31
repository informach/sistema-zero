import type { AccessDecision, GuardianCoverageResponse } from '@sistemazero/core/access-rights'
import type { Logger } from '@sistemazero/core/logging'
import type { DireitoNoJogo, Jogador, Responsavel } from '../domain/jogador'

/** Quem pergunta ao Members (P1-03): direito da sessão, cobertura do responsável e das casas. */
export interface LeitorDoDireito {
  lerDireito(ator: {
    userId: string
    profileId: string
    sessionId: string
  }): Promise<AccessDecision>
  lerCobertura(
    responsavel: { userId: string; sessionId: string },
    perfis: readonly string[],
  ): Promise<GuardianCoverageResponse>
  lerCasasCobertas(perfis: readonly string[]): Promise<readonly string[]>
}

/** A decisão vale pouco (o Members limita a 2 s): reaproveitar só dentro dela. */
const TETO_DO_CACHE_MS = 2_000
const MAXIMO_DE_SESSOES = 5_000
const TETO_DE_PERFIS = 20

interface Guardado {
  direito: DireitoNoJogo
  desde: number
  ate: number
}

/**
 * Direito positivo ao Arquipélago (P1-03, 01/12/2026), no lugar do degrau negativo da família.
 * A criança do Kids só joga com uma fonte atual (plano direto, jogo avulso, bolsa ou concessão
 * manual) decidida pelo Members para a SESSÃO dela; nunca por ausência de classificação. Members
 * fora, sem configuração ou sem resposta = indisponível (o jogo fecha). A equipe não é consultada.
 * O público adulto continua só pela política do jogo: não há fonte positiva para adultos na F1.
 */
export class DireitoAoJogo {
  private readonly consultas = new Map<string, Promise<Guardado | null>>()
  private readonly sessoes = new Map<string, Guardado>()

  constructor(
    private readonly deps: {
      leitor: LeitorDoDireito | null
      logger?: Logger
      agora?: () => number
    },
  ) {}

  private agora() {
    return (this.deps.agora ?? Date.now)()
  }

  /** O jogador com o direito lido (equipe e adulto seguem sem o campo). */
  async comDireito(jogador: Jogador): Promise<Jogador> {
    if (jogador.equipe || jogador.publico !== 'kids') return jogador
    return { ...jogador, direito: await this.daSessao(jogador) }
  }

  private async daSessao(jogador: Jogador): Promise<DireitoNoJogo> {
    const leitor = this.deps.leitor
    if (!leitor) return 'indisponivel'
    // Sem a sessão do Kids a prova não pode ser refeita: indisponível (entrar de novo), não "sem direito".
    if (!jogador.contaId || !jogador.sessaoId) return 'indisponivel'
    const chave = `${jogador.contaId}:${jogador.id}:${jogador.sessaoId}`.toLowerCase()
    const agora = this.agora()
    if (!Number.isFinite(agora)) return 'indisponivel'
    const guardado = this.sessoes.get(chave)
    if (guardado && agora >= guardado.desde && guardado.ate > agora) return guardado.direito
    this.sessoes.delete(chave)
    // Uma abertura pode pedir salvamento, tempo e pedidos ao mesmo tempo. Só a
    // primeira chama o Members. Quem espera confere o prazo original de novo.
    let consulta = this.consultas.get(chave)
    if (!consulta) {
      consulta = this.consultar(leitor, agora, {
        userId: jogador.contaId,
        profileId: jogador.id,
        sessionId: jogador.sessaoId,
      })
      if (this.consultas.size < MAXIMO_DE_SESSOES) this.consultas.set(chave, consulta)
    }
    try {
      const resposta = await consulta
      const fim = this.agora()
      if (
        !resposta ||
        !Number.isFinite(fim) ||
        fim < agora ||
        fim < resposta.desde ||
        fim >= resposta.ate
      )
        return 'indisponivel'
      if (this.consultas.get(chave) === consulta) {
        if (this.sessoes.size >= MAXIMO_DE_SESSOES) {
          const maisAntiga = this.sessoes.keys().next().value
          if (maisAntiga !== undefined) this.sessoes.delete(maisAntiga)
        }
        this.sessoes.set(chave, resposta)
      }
      return resposta.direito
    } finally {
      if (this.consultas.get(chave) === consulta) this.consultas.delete(chave)
    }
  }

  private async consultar(
    leitor: LeitorDoDireito,
    agora: number,
    ator: Parameters<LeitorDoDireito['lerDireito']>[0],
  ): Promise<Guardado | null> {
    let decisao: AccessDecision
    try {
      decisao = await leitor.lerDireito(ator)
    } catch (erro) {
      this.deps.logger?.warn('arquipelago.direito.indisponivel', {
        erro: erro instanceof Error ? erro.name : 'desconhecido',
      })
      return null
    }
    if (decisao.status === 'temporarily_unavailable') return null
    const direito: DireitoNoJogo = decisao.status === 'allowed' ? 'liberado' : 'negado'
    const ate =
      decisao.status === 'allowed'
        ? Math.min(Date.parse(decisao.validUntil), agora + TETO_DO_CACHE_MS)
        : agora + TETO_DO_CACHE_MS
    // O tempo de transporte também consome a janela. Cada chamada confere o fim ao receber.
    if (!Number.isFinite(ate)) return null
    return { direito, desde: agora, ate }
  }

  /**
   * Os perfis da conta com o jogo coberto, para o responsável (cartão do tempo livre e semana):
   * cada perfil exige o `read_progress` atual dele no Auth. `null` = indisponível (nada aparece).
   */
  async daFamilia(
    responsavel: Responsavel,
    perfis: readonly string[],
  ): Promise<ReadonlySet<string> | null> {
    if (responsavel.equipe) return new Set(perfis)
    const leitor = this.deps.leitor
    if (!leitor) return null
    if (perfis.length === 0) return new Set()
    if (!responsavel.sessaoId) return null
    try {
      const cobertos = new Set<string>()
      for (let inicio = 0; inicio < perfis.length; inicio += TETO_DE_PERFIS) {
        const resposta = await leitor.lerCobertura(
          { userId: responsavel.contaId, sessionId: responsavel.sessaoId },
          perfis.slice(inicio, inicio + TETO_DE_PERFIS),
        )
        for (const perfil of resposta.profiles) {
          if (perfil.state === 'unavailable') return null
          if (perfil.state === 'covered') cobertos.add(perfil.profileId)
        }
      }
      return cobertos
    } catch (erro) {
      this.deps.logger?.warn('arquipelago.direito.cobertura_indisponivel', {
        erro: erro instanceof Error ? erro.name : 'desconhecido',
      })
      return null
    }
  }

  /**
   * Se o perfil é da família deste responsável (16/12/2026, permissões por criança): o Members diz
   * `not_authorized` para perfil de outra conta; coberto ou não, o perfil é dela. `null` =
   * indisponível (sem Members, sem a sessão ou resposta estranha): nunca vale como "é da família".
   */
  async daConta(responsavel: Responsavel, perfilId: string): Promise<boolean | null> {
    const leitor = this.deps.leitor
    if (!leitor || !responsavel.sessaoId) return null
    try {
      const resposta = await leitor.lerCobertura(
        { userId: responsavel.contaId, sessionId: responsavel.sessaoId },
        [perfilId],
      )
      const id = perfilId.toLowerCase()
      const perfil = resposta.profiles.find((p) => p.profileId.toLowerCase() === id)
      if (!perfil || perfil.state === 'unavailable') return null
      return perfil.state !== 'not_authorized'
    } catch (erro) {
      this.deps.logger?.warn('arquipelago.direito.perfil_da_conta_indisponivel', {
        erro: erro instanceof Error ? erro.name : 'desconhecido',
      })
      return null
    }
  }

  /** A casa de um amigo só aparece se quem mora nela tem o jogo coberto agora (só licença). */
  async casasCobertas(perfis: readonly string[]): Promise<ReadonlySet<string> | null> {
    const leitor = this.deps.leitor
    if (!leitor) return null
    if (perfis.length === 0) return new Set()
    try {
      const cobertos = new Set<string>()
      for (let inicio = 0; inicio < perfis.length; inicio += TETO_DE_PERFIS)
        for (const perfil of await leitor.lerCasasCobertas(
          perfis.slice(inicio, inicio + TETO_DE_PERFIS),
        ))
          cobertos.add(perfil)
      return cobertos
    } catch (erro) {
      this.deps.logger?.warn('arquipelago.direito.casas_indisponiveis', {
        erro: erro instanceof Error ? erro.name : 'desconhecido',
      })
      return null
    }
  }
}
