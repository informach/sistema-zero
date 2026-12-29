import type { SZIRV2 } from '#ir'
import { cenaVivaExamples } from '../../official-extensions/cena-viva/examples'
import { unavailableJavaScriptStarterBlocksFromIR } from '../projectFromIR'

/**
 * Os jogos prontos para mudar, na Faísca (quatro) e no Explorador (seis): exemplos da Cena Viva que
 * já funcionam, cada um com uma escolha que muda o resultado. O exemplo é achado pelo NOME (os da
 * Cena Viva não têm id): renomear um exemplo tira o jogo daqui, e o teste confere os seis.
 */
interface Pronto {
  /** O nome do exemplo, do cartão e do jogo que nasce. */
  nome: string
  arte: string
  /** O que o jogo faz e a primeira mudança. */
  frase: string
  mudanca: string
  /** Na Faísca: a frase curta e o que o Ouvir conta. */
  faisca?: { frase: string; fala: string }
}

const PRONTOS: readonly Pronto[] = [
  {
    nome: 'Pula com a luz',
    arte: 'v-luz',
    frase: 'Com luz, o gato pula.',
    mudanca: 'Troque quem pula.',
    faisca: {
      frase: 'Com luz, o gato pula',
      fala: 'Pula com a luz. Toque no gato com a luz apagada e depois acesa. Ele só pula com luz!',
    },
  },
  {
    nome: 'Dança dos sinos',
    arte: 'c-sinos',
    frase: 'Cada toque faz um som.',
    mudanca: 'Troque a ordem da música.',
    faisca: {
      frase: 'Troque a ordem da música',
      fala: 'Dança dos sinos. O peixe dança e a estrela toca os sinos. Troque a ordem e ouça a música mudar.',
    },
  },
  {
    nome: 'Acende e apaga',
    arte: 'c-acende',
    frase: 'Toque e a luz acende.',
    mudanca: 'Mude quem acende a luz.',
    faisca: {
      frase: 'Toque e a luz acende',
      fala: 'Acende e apaga. Toque na lâmpada e a luz acende. Toque no gato e a luz apaga.',
    },
  },
  {
    nome: 'Monte seu céu',
    arte: 'c-estrelas',
    frase: 'O gato põe estrelas no céu.',
    mudanca: 'Mude quantas estrelas.',
    faisca: {
      frase: 'Mais estrelas ou menos',
      fala: 'Monte seu céu. O gato põe estrelas e o peixe tira. Quantas estrelas você quer?',
    },
  },
  {
    nome: 'Chame o amigo',
    arte: 'v-caminho',
    frase: 'Um chama e o outro vem.',
    mudanca: 'Troque o recado.',
  },
  {
    nome: 'Minha historinha',
    arte: 'c-gatopraia',
    frase: 'Uma cena com começo e fim.',
    mudanca: 'Mude o final.',
  },
]

export interface JogoPronto extends Pronto {
  ir: SZIRV2
}

/** Só os que cabem nos blocos que a criança já tem; sem repertório do host, todos. */
export function jogosProntos(
  faixa: 'faisca' | 'explorador',
  grantedBlockIds: readonly string[] | undefined,
): JogoPronto[] {
  const porNome = new Map(cenaVivaExamples.map((example) => [example.name, example.ir]))
  return PRONTOS.flatMap((pronto) => {
    const ir = porNome.get(pronto.nome)
    if (!ir || (faixa === 'faisca' && !pronto.faisca)) return []
    if (
      grantedBlockIds !== undefined &&
      unavailableJavaScriptStarterBlocksFromIR(ir, grantedBlockIds).length > 0
    )
      return []
    return [{ ...pronto, ir }]
  })
}
