import type { DireitoAoJogo } from '../../application/direito-ao-jogo'
import { AcessoBloqueadoError, DireitoIndisponivelError } from '../../application/erros'
import { decidirAcesso, MOTIVO_SEM_DIREITO, type PoliticaDeAcesso } from '../../domain/acesso'
import type { Jogador } from '../../domain/jogador'
import { exigirGateway, lerJogador } from './identidade'

type Cabecalhos = Record<string, string | undefined>

/** O que a porta do direito precisa: o direito ao jogo e a política do jogo. */
export interface PortaDoDireito {
  direito: Pick<DireitoAoJogo, 'comDireito'>
  politica: PoliticaDeAcesso
}

/**
 * A porta do direito positivo ao jogo (P1-03, 01/12/2026; antes, o degrau negativo da família),
 * antes de toda rota de quem joga: a criança sem fonte atual recebe 403 `ACESSO_BLOQUEADO` (o
 * mesmo motivo de quem a política bloqueia) e, com Members/Auth fora, 424 `DIREITO_INDISPONIVEL`
 * (nunca libera). Uma porta só na borda: rota nova já nasce coberta.
 *
 * Não passam por ela: `/acesso` (responde liberado/motivo no `ServicoDoJogo`), o cliente
 * compilado, a seção Jogo do Admin, quem não é jogador (o responsável), a equipe e o público
 * adulto (sem fonte positiva na F1; segue só pela política). Sem a prova do gateway, ou com o jogo
 * já bloqueado pela política, a rota decide sozinha (sem gastar leitura no Members).
 */
export async function exigirDireito(
  caminho: string,
  headers: Cabecalhos,
  deps: { porta?: PortaDoDireito; tokenInterno?: string },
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
  const lido = await porta.direito.comDireito(jogador)
  if (lido.direito === 'indisponivel') throw new DireitoIndisponivelError()
  if (lido.direito === 'negado') throw new AcessoBloqueadoError(MOTIVO_SEM_DIREITO)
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
