import type { SZIRV2 } from '#ir'
import { cenaVivaExamples } from '../../official-extensions/cena-viva/examples'
import { unavailableJavaScriptStarterBlocksFromIR } from '../projectFromIR'

/**
 * "Mudar um pronto" no Explorador (7 e 8 anos, proposta de 24/12/2026): seis exemplos da Cena Viva
 * que já funcionam, cada um com o que faz e a PRIMEIRA mudança. Aparecem só os que cabem nos blocos
 * da criança (`grantedBlockIds`). O exemplo é achado pelo nome, como na Faísca (`faiscaModels.ts`):
 * renomear um exemplo tira o modelo daqui, e o teste confere os seis.
 */
export interface ExploradorModelEntry {
  /** O nome do exemplo e o título do cartão. */
  name: string
  frase: string
  mudanca: string
  figura: string
}

const FIGURAS = '/ilustra/explorador'

export const EXPLORADOR_MODELS: readonly ExploradorModelEntry[] = [
  {
    name: 'Pula com a luz',
    frase: 'Com luz, o gato pula.',
    mudanca: 'Troque quem pula.',
    figura: `${FIGURAS}/v-luz.svg`,
  },
  {
    name: 'Dança dos sinos',
    frase: 'Cada toque faz um som.',
    mudanca: 'Troque a ordem da música.',
    figura: `${FIGURAS}/c-sinos.svg`,
  },
  {
    name: 'Acende e apaga',
    frase: 'Toque e a luz acende.',
    mudanca: 'Mude quem acende a luz.',
    figura: `${FIGURAS}/c-acende.svg`,
  },
  {
    name: 'Monte seu céu',
    frase: 'O gato põe estrelas no céu.',
    mudanca: 'Mude quantas estrelas.',
    figura: `${FIGURAS}/c-estrelas.svg`,
  },
  {
    name: 'Chame o amigo',
    frase: 'Um chama e o outro vem.',
    mudanca: 'Troque o recado.',
    figura: `${FIGURAS}/v-caminho.svg`,
  },
  {
    name: 'Minha historinha',
    frase: 'Uma cena com começo e fim.',
    mudanca: 'Mude o final.',
    figura: `${FIGURAS}/c-gatopraia.svg`,
  },
]

export interface ExploradorModel extends ExploradorModelEntry {
  ir: SZIRV2
}

export function exploradorModelsAvailable(
  grantedBlockIds: readonly string[] | undefined,
): ExploradorModel[] {
  const byName = new Map(cenaVivaExamples.map((example) => [example.name, example.ir]))
  return EXPLORADOR_MODELS.flatMap((entry) => {
    const ir = byName.get(entry.name)
    if (!ir) return []
    if (
      grantedBlockIds !== undefined &&
      unavailableJavaScriptStarterBlocksFromIR(ir, grantedBlockIds).length > 0
    )
      return []
    return [{ ...entry, ir }]
  })
}
