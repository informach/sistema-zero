import type { MotivoDeBloqueio, PublicoJogo } from '@sistemazero/arquipelago-contracts'
import type { Jogador } from './jogador'

export type ModoDeAcesso = 'desligado' | 'lista' | 'aberto'

export interface PoliticaDeAcesso {
  modo: ModoDeAcesso
  publicos: ReadonlySet<PublicoJogo>
  /** Ids de perfil ou de conta (minúsculos). */
  lista: ReadonlySet<string>
}

export type Decisao =
  | { liberado: true; motivo: null }
  | { liberado: false; motivo: MotivoDeBloqueio }

/**
 * O motivo de quem não tem direito positivo ao jogo (P1-03; antes, o degrau da família). ⚠️ `MotivoDeBloqueio` é
 * contrato do jogo COMPILADO (o jogo valida a resposta com um `z.enum` estrito e tem uma frase por
 * motivo): um motivo novo derrubaria o jogo antigo aberto no navegador e pediria frase nova para a
 * criança. Reaproveita `publico-desligado` ("ainda não chegou nesta comunidade"), o único que não
 * promete "a equipe avisa quando chegar a sua vez". Um motivo próprio fica para quando a frase
 * for aprovada (ver o CLAUDE.md do pacote).
 */
export const MOTIVO_SEM_DIREITO: MotivoDeBloqueio = 'publico-desligado'

/**
 * Quem vê o jogo. Desligado vale para todos (pausar o jogo é imediato). Com o jogo ligado, a
 * equipe sempre entra para testar; os demais precisam do público ligado, do direito positivo ao
 * jogo quando lido (P1-03) e, no modo lista, do próprio id ou do id da conta da família na lista.
 */
export function decidirAcesso(politica: PoliticaDeAcesso, jogador: Jogador): Decisao {
  if (politica.modo === 'desligado') return { liberado: false, motivo: 'desligado' }
  if (jogador.equipe) return { liberado: true, motivo: null }
  if (!politica.publicos.has(jogador.publico))
    return { liberado: false, motivo: 'publico-desligado' }
  if (jogador.direito !== undefined && jogador.direito !== 'liberado')
    return { liberado: false, motivo: MOTIVO_SEM_DIREITO }
  if (politica.modo === 'lista') {
    const naLista =
      politica.lista.has(jogador.id) ||
      (jogador.contaId !== null && politica.lista.has(jogador.contaId))
    if (!naLista) return { liberado: false, motivo: 'fora-da-lista' }
  }
  return { liberado: true, motivo: null }
}

/**
 * Se alguma criança da conta vê o jogo: a mesma decisão de cada perfil, como se a criança abrisse
 * o jogo agora. A criança entra com o papel da conta, então a família da equipe conta como equipe.
 * Sem perfis, nenhuma criança vê (a área dos pais esconde o cartão do tempo livre). Com a
 * cobertura lida (P1-03), só a criança coberta vê; `null` (indisponível) = nenhuma.
 */
export function algumaCriancaVe(
  politica: PoliticaDeAcesso,
  familia: {
    contaId: string
    equipe: boolean
    perfis: readonly string[]
    cobertos?: ReadonlySet<string> | null
  },
): boolean {
  return familia.perfis.some(
    (id) =>
      decidirAcesso(politica, {
        id,
        publico: 'kids',
        contaId: familia.contaId,
        equipe: familia.equipe,
        somenteLeitura: false,
        ...(familia.cobertos === undefined
          ? {}
          : { direito: familia.cobertos?.has(id) ? 'liberado' : 'negado' }),
      }).liberado,
  )
}
