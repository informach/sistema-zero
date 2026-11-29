import type { DegrauDosMembros } from '@sistemazero/arquipelago-contracts'
import type { Logger } from '@sistemazero/core/logging'
import type { Jogador, Responsavel } from '../domain/jogador'

/** Quem lê o degrau da família no Members (`GET /members/internal/arquipelago/degrau`). */
export interface LeitorDoDegrau {
  lerDegrau(contaId: string): Promise<DegrauDosMembros>
}

/** O degrau muda quando a família compra ou cancela um plano: 1 minuto de cache basta. */
export const VALIDADE_DO_DEGRAU_MS = 60_000
/** Members fora: tenta de novo só depois disto (cada pedido do jogo não espera o prazo da leitura). */
export const VALIDADE_DA_FALHA_MS = 15_000
/** Teto de contas no cache do processo (a mais antiga sai primeiro). */
const MAXIMO_DE_CONTAS = 5_000

interface Guardado {
  valor: Promise<boolean>
  ate: number
}

/**
 * O degrau da família (29/11/2026, Famílias e Escolas, lote 12): o jogo fecha para a conta com
 * APENAS matrículas da instituição e/ou do plano pelo código (`planoCompleto: false` do Members).
 * Sempre pela CONTA: a criança do Kids herda o degrau da conta responsável.
 *
 * ⚠️ Falha ABERTA, de propósito: antes deste lote o jogo não dependia do Members para abrir, e a
 * trava é negativa (ninguém perde acesso). Members desligado, fora, lento, sem a rota (versão
 * anterior) ou com formato estranho = `true`, com aviso no log. A equipe nunca é consultada.
 */
export class DegrauDaFamilia {
  private readonly contas = new Map<string, Guardado>()

  constructor(
    private readonly deps: {
      leitor: LeitorDoDegrau | null
      logger?: Logger
      agora?: () => number
    },
  ) {}

  /** O jogador com o degrau lido (a equipe e quem não tem Members seguem sem o campo). */
  async comDegrau(jogador: Jogador): Promise<Jogador> {
    if (jogador.equipe || !this.deps.leitor) return jogador
    return { ...jogador, planoCompleto: await this.planoCompleto(jogador.contaId ?? jogador.id) }
  }

  /** O degrau da conta do responsável (o cartão do tempo livre na área dos pais). */
  async daConta(responsavel: Responsavel): Promise<boolean | undefined> {
    if (responsavel.equipe || !this.deps.leitor) return undefined
    return this.planoCompleto(responsavel.contaId)
  }

  planoCompleto(contaId: string): Promise<boolean> {
    const leitor = this.deps.leitor
    if (!leitor) return Promise.resolve(true)
    const agora = (this.deps.agora ?? Date.now)()
    const chave = contaId.toLowerCase()
    const guardado = this.contas.get(chave)
    if (guardado && guardado.ate > agora) return guardado.valor
    if (!guardado && this.contas.size >= MAXIMO_DE_CONTAS) {
      const maisAntiga = this.contas.keys().next().value
      if (maisAntiga !== undefined) this.contas.delete(maisAntiga)
    }
    const novo: Guardado = { valor: Promise.resolve(true), ate: agora + VALIDADE_DO_DEGRAU_MS }
    novo.valor = leitor.lerDegrau(chave).then(
      (degrau) => degrau.planoCompleto,
      (erro: unknown) => {
        novo.ate = (this.deps.agora ?? Date.now)() + VALIDADE_DA_FALHA_MS
        this.deps.logger?.warn('arquipelago.degrau.indisponivel', {
          erro: erro instanceof Error ? erro.name : 'desconhecido',
        })
        return true
      },
    )
    this.contas.delete(chave)
    this.contas.set(chave, novo)
    return novo.valor
  }
}
