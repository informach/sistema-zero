import {
  VILA_AVANCADO,
  VILA_INTERMEDIARIO,
  VILA_MISSOES,
} from '@sistemazero/core/activity-games/vila'
import { abertura, paraConversar, VOLTA } from './adulto-das-financas'
import type { TextoDoAdulto } from './adulto-do-mapa'
import type { NivelDoMapa } from './mapas'

const VILA = { basico: VILA_MISSOES, intermediario: VILA_INTERMEDIARIO, avancado: VILA_AVANCADO }
const ESCOLHER_PISTA =
  'Na terceira rodada, a criança escolhe uma resposta e uma pista para explicar.'
const DA_VILA: Record<NivelDoMapa, readonly string[]> = {
  basico: [],
  intermediario: [ESCOLHER_PISTA],
  avancado: [
    ESCOLHER_PISTA,
    'Em “Mudar valor”, teste outros preços, quantidades ou saldos. Em “Comparar pistas”, revele dois casos lado a lado.',
  ],
}

/** "Para o adulto" da Vila das Moedas, no Explorador. */
export function adultoDaVila(nivel: NivelDoMapa): TextoDoAdulto {
  const missoes = VILA[nivel]
  return {
    abertura: `${abertura('explorador', missoes.length)} As moedas das histórias são de brincadeira.`,
    acompanhar: [
      'Peça à criança que mostre o que mudou. Se precisar, use as setas de “Ver como”.',
      'Quando aparecer “Quero prever”, convide a criança a comparar o palpite com o resultado. Um palpite diferente não tira estrelas.',
      'Nos casos com informações escondidas, deixe que investigue primeiro.',
      ...DA_VILA[nivel],
      'Leiam juntos os cartões com palavras novas. Não é preciso decorar as siglas.',
    ],
    paradas: missoes.map((missao) => ({
      nome: missao.title,
      treina: `${missao.source} ${missao.skill}`,
      emCasa: 'coach' in missao ? paraConversar(missao.coach) : undefined,
    })),
    guardado: `${VOLTA} Taxas e crescimentos são exemplos simplificados, sem recomendação de investimento.`,
  }
}
