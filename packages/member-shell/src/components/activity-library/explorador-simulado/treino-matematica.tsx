// `.tsx` por causa do export `./components/*` do pacote (como o `modelo.tsx`). Puro: sem React.
import {
  FAIXAS_COM_TREINO,
  type FaixaComTreino,
  JOGOS_DE_MATEMATICA,
  type TrainingGame,
} from '@sistemazero/core/activity-games/jogos-de-matematica'
import type { AgeBand } from '@sistemazero/core/age-bands'
import type { Correcao } from './modelo'
import { chaveDoJogo, type JogoDeComputacao, type NivelDoJogo } from './treino-computacao'

/**
 * "Treinar" na correção dos simulados de Matemática, do Construtor ao Realizador: o nível e o jogo
 * que a própria questão escreve (`trainingGame`, só depois da entrega). A prova de antes, sem o
 * destino, segue pelo jogo do Básico da aula.
 */
const DO_NIVEL: Readonly<Record<NivelDoJogo, string>> = {
  basico: '',
  intermediario: ' do Intermediário',
  avancado: ' do Avançado',
}

/** "jogo 07" (Básico) ou "jogo 07 do Intermediário" */
export const nomeDoJogo = ({ level, game }: TrainingGame) =>
  `jogo ${String(game).padStart(2, '0')}${DO_NIVEL[level]}`

/** O jogo escrito na questão, para o botão e o endereço; faixa ou jogo que não existe, null. */
export function jogoDoTreino(
  faixa: AgeBand | null,
  treino: TrainingGame | null | undefined,
): JogoDeComputacao | null {
  if (!treino || !(FAIXAS_COM_TREINO as readonly (string | null)[]).includes(faixa)) return null
  const titulo = JOGOS_DE_MATEMATICA[faixa as FaixaComTreino][treino.level][treino.game - 1]
  if (!titulo) return null
  const curto = nomeDoJogo(treino)
  return {
    chave: chaveDoJogo(treino.level, treino.game),
    nivel: treino.level,
    numero: treino.game,
    titulo: `${curto} · ${titulo}`,
    curto,
  }
}

/** Os níveis que a correção usa: o Básico (as questões sem destino) e os escritos nas questões. */
export function niveisDoTreino(correcao: readonly Correcao[]): NivelDoJogo[] {
  return [...new Set(correcao.map((c) => c.jogo?.nivel ?? 'basico'))]
}
