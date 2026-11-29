import type { DegrauDaFamilia } from '../../application/degrau-da-familia'
import { AcessoBloqueadoError } from '../../application/erros'
import { decidirAcesso, MOTIVO_DO_DEGRAU, type PoliticaDeAcesso } from '../../domain/acesso'
import type { Jogador } from '../../domain/jogador'
import { exigirGateway, lerJogador } from './identidade'

type Cabecalhos = Record<string, string | undefined>

/** O que a porta do degrau precisa: o degrau da família e a política do jogo. */
export interface PortaDoDegrau {
  familia: Pick<DegrauDaFamilia, 'comDegrau'>
  politica: PoliticaDeAcesso
}

/**
 * A porta do degrau da família (29/11/2026, Famílias e Escolas, lote 12), antes de toda rota de
 * quem joga: a conta com APENAS matrículas da instituição e/ou do plano pelo código recebe 403
 * `ACESSO_BLOQUEADO` (o mesmo de quem a política bloqueia), em qualquer rota do jogo, e não só
 * na abertura. Uma porta só na borda, e não em cada serviço: rota nova já nasce coberta.
 *
 * Não passam por ela: `/acesso` (responde liberado/motivo, com o degrau, no `ServicoDoJogo`), o
 * cliente compilado, a seção Jogo do Admin, quem não é jogador (o responsável, sem cabeçalhos) e
 * a equipe. Sem a prova do gateway, ou com o jogo já bloqueado pela política, a rota decide
 * sozinha (sem gastar leitura no Members).
 */
export async function exigirDegrau(
  caminho: string,
  headers: Cabecalhos,
  deps: { porta?: PortaDoDegrau; tokenInterno?: string },
): Promise<void> {
  const porta = deps.porta
  // Sem a barra do fim: o Elysia casa `/acesso/` com `/acesso`, e a isenção tem de casar igual.
  const rota = caminho.replace(/\/+$/, '')
  if (!porta || !rota.startsWith('/arquipelago/')) return
  if (
    rota === '/arquipelago/acesso' ||
    rota === '/arquipelago/cliente' ||
    rota.startsWith('/arquipelago/cliente/') ||
    rota === '/arquipelago/admin' ||
    rota.startsWith('/arquipelago/admin/')
  )
    return
  const jogador = jogadorDoGateway(headers, deps.tokenInterno)
  if (!jogador || jogador.equipe || !decidirAcesso(porta.politica, jogador).liberado) return
  const lido = await porta.familia.comDegrau(jogador)
  if (lido.planoCompleto === false) throw new AcessoBloqueadoError(MOTIVO_DO_DEGRAU)
}

/** Quem joga, com a prova do gateway; qualquer recusa fica para a própria rota responder. */
function jogadorDoGateway(headers: Cabecalhos, tokenInterno: string | undefined): Jogador | null {
  try {
    exigirGateway(headers['x-internal-token'], tokenInterno)
    return lerJogador(headers)
  } catch {
    return null
  }
}
