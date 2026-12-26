import {
  VILA_AVANCADO,
  VILA_INTERMEDIARIO,
  VILA_MISSOES,
} from '@sistemazero/core/activity-games/vila'
import { AGE_BAND_DEFINITIONS, type AgeBand } from '@sistemazero/core/age-bands'
import { desde } from '@sistemazero/member-shell/components/kids'
import type { JogoDeFinancas } from '../construtor/financeira-progress'
import type { TextoDoAdulto } from './adulto-do-mapa'
import type { NivelDoMapa } from './mapas'

const abertura = (faixa: AgeBand, paradas: number) =>
  `Para ${AGE_BAND_DEFINITIONS[faixa].ageLabel}. São ${paradas} paradas, com três rodadas em cada uma.`
const VOLTA = 'As estrelas ficam na conta. Ao sair no meio de um jogo, ele volta na mesma rodada.'

/** O assunto de uma parada dito para quem joga: "As condições de…", sem o verbo do plano de ensino. */
export const paraQueServe = (skill: string) =>
  skill.replace(/^Distinguir funções e condições: (.)/, (_, letra: string) => letra.toUpperCase())

const paraConversar = (pergunta: string | undefined) => pergunta && `Para conversar: ${pergunta}`

const TRES_DESAFIOS =
  'As estrelas abrem três desafios. Dentro do jogo dá para pedir uma pista, desfazer e recomeçar.'
const COM_CRIANCA = [
  'Peça à criança que mostre o que mudaria se tentasse outra opção. Depois, convide-a a explicar como conferiu o resultado.',
  TRES_DESAFIOS,
]
const COM_ADOLESCENTE = [
  'No diário, vale registrar uma previsão, mudar uma condição, guardar dois testes e comparar. A explicação pode ser mostrada, falada ou escrita.',
  'Boas perguntas: quais são as restrições? Existe outro jeito de cumprir o objetivo? O que seria preciso verificar fora desta simulação?',
  TRES_DESAFIOS,
]

/** "Para o adulto" de Educação financeira, do Construtor ao Visionário. */
export function adultoDasFinancas(faixa: AgeBand, jogos: readonly JogoDeFinancas[]): TextoDoAdulto {
  const adolescente = desde(faixa, 'arquiteto')
  return {
    abertura: abertura(faixa, jogos.length),
    acompanhar: adolescente ? COM_ADOLESCENTE : COM_CRIANCA,
    paradas: jogos.map(({ title, original, skill, objective, rounds }) => {
      const treina = skill ? paraQueServe(skill) : (objective ?? rounds[0]?.h)
      return {
        nome: title,
        treina: original && original !== title ? `${original}. ${treina}` : treina,
        emCasa: paraConversar(rounds[2]?.ask),
      }
    }),
    guardado: [
      VOLTA,
      desde(faixa, 'inventor') ? 'O texto livre do diário fica só nesta aba.' : null,
      'Os valores são fictícios.',
      adolescente ? null : 'As regras do país foram conferidas em dezembro de 2026.',
    ]
      .filter(Boolean)
      .join(' '),
  }
}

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
