import type { SZIRV2 } from '#ir'
import { cenaVivaExamples } from '../../official-extensions/cena-viva/examples'
import { unavailableJavaScriptStarterBlocksFromIR } from '../projectFromIR'

/**
 * "Começar de um modelo" na Faísca (galeria do Estúdio da Faísca, 18/12/2026, quadro 4 do canvas):
 * quatro exemplos da Cena Viva que já existem, um por ideia do guia de perfis (5–6 anos), cada um
 * com "uma escolha que muda o resultado". O guia pede "uma produção parcialmente iniciada" e diz para
 * não exigir "planejar um jogo completo desde uma tela vazia".
 *
 * Decisão dela: aparecem só os modelos cujos blocos a criança já tem (`grantedBlockIds`, a mesma
 * conferência do começo da Cena Viva). "Pula com a luz" e "Dança dos sinos" cabem no pacote
 * essencial; "Acende e apaga" e "Monte seu céu" chegam quando ela ganha os blocos nos cursos.
 *
 * O exemplo é achado pelo NOME (os exemplos da Cena Viva não têm id). Renomear um exemplo em
 * `examples.ts`/`stateExamples.ts` tira o modelo daqui (o teste confere os quatro).
 */
export type FaiscaModelArt = 'luz' | 'pula' | 'sinos' | 'ceu'

export interface FaiscaModelEntry {
  /** O nome do exemplo e do jogo que nasce. */
  name: string
  /** A frase curta do cartão (a criança ouve, não precisa ler). */
  frase: string
  /** O que o "Ouvir" do cartão diz (fala fixa: vai à voz do Zappy). */
  fala: string
  arte: FaiscaModelArt
}

export const FAISCA_MODELS: readonly FaiscaModelEntry[] = [
  {
    name: 'Pula com a luz',
    frase: 'Com luz, o gato pula',
    fala: 'Pula com a luz. Toque no gato com a luz apagada e depois acesa. Ele só pula com luz!',
    arte: 'pula',
  },
  {
    name: 'Dança dos sinos',
    frase: 'Troque a ordem da música',
    fala: 'Dança dos sinos. O peixe dança e a estrela toca os sinos. Troque a ordem e ouça a música mudar.',
    arte: 'sinos',
  },
  {
    name: 'Acende e apaga',
    frase: 'Toque e a luz acende',
    fala: 'Acende e apaga. Toque na lâmpada e a luz acende. Toque no gato e a luz apaga.',
    arte: 'luz',
  },
  {
    name: 'Monte seu céu',
    frase: 'Mais estrelas ou menos',
    fala: 'Monte seu céu. O gato põe estrelas e o peixe tira. Quantas estrelas você quer?',
    arte: 'ceu',
  },
]

/** O que a janela pergunta e o Zappy diz. */
export const FAISCA_MODELS_TITLE = 'Começar de um modelo'
export const FAISCA_MODELS_SPEECH = 'Escolha um jogo pronto. Depois você muda uma coisa!'

export interface FaiscaModel extends FaiscaModelEntry {
  ir: SZIRV2
}

/** Os modelos com a IR pronta (o exemplo que sumiu fica de fora, sem quebrar a janela). */
export function faiscaModelsWithIR(): FaiscaModel[] {
  const byName = new Map(cenaVivaExamples.map((example) => [example.name, example]))
  const out: FaiscaModel[] = []
  for (const entry of FAISCA_MODELS) {
    const ir = byName.get(entry.name)?.ir
    if (ir) out.push({ ...entry, ir })
  }
  return out
}

/**
 * Os modelos que a criança pode abrir: todos sem repertório do host (`undefined`, o playground e o
 * adulto) e, com ele, só os que não usam bloco fora do repertório.
 */
export function faiscaModelsAvailable(
  grantedBlockIds: readonly string[] | undefined,
): FaiscaModel[] {
  const models = faiscaModelsWithIR()
  if (grantedBlockIds === undefined) return models
  return models.filter(
    (model) => unavailableJavaScriptStarterBlocksFromIR(model.ir, grantedBlockIds).length === 0,
  )
}
