import type { NivelDeMatematica } from '../../../../../../packages/core/src/activity-games/jogos-de-matematica'
import type {
  ACTIVITY_CHOICE_ARROWS,
  ACTIVITY_CHOICE_SHAPES,
} from '../../../../../../packages/core/src/activity-interactions/question-schemas'

/**
 * Uma questão das provas do Explorador (7 e 8 anos), no padrão do canvas do simulado:
 * - enunciado curto (até 30 palavras), lido pelo Zappy;
 * - uma figura que NÃO entrega a resposta (só o que o enunciado já diz);
 * - cinco alternativas, a certa distribuída entre A e E;
 * - um porquê de uma frase para cada errada (o erro típico que ela indica);
 * - o "como pensar" da correção, sem álgebra (nada de x, C(n,k) ou ×  de fórmula).
 */
export type AlternativaDaProva =
  | string
  | Readonly<{ texto: string; forma: (typeof ACTIVITY_CHOICE_SHAPES)[number] }>
  | Readonly<{ texto: string; seta: (typeof ACTIVITY_CHOICE_ARROWS)[number] }>

export type ValorDoDesenho =
  | number
  | string
  | boolean
  | readonly (number | string)[]
  | readonly (readonly number[])[]

export type QuestaoDaProva = Readonly<{
  /** O tema, em palavras do adulto (aparece no relatório). */
  tema: string
  /** A aula do curso "Detetives dos números e das formas" (1–32) em que o assunto é ensinado. */
  aula: number
  /** O jogo do mapa que treina a mesma ideia (o "Treinar" da correção), com a rodada dela. */
  treino: Readonly<{ nivel: NivelDeMatematica; jogo: number; rodada: 1 | 2 | 3 }>
  enunciado: string
  figura: Readonly<{
    desenho: string
    titulo: string
    /** A figura descrita em texto, para quem não a vê. */
    descricao: string
    valores: Readonly<Record<string, ValorDoDesenho>>
  }>
  alternativas: readonly [
    AlternativaDaProva,
    AlternativaDaProva,
    AlternativaDaProva,
    AlternativaDaProva,
    AlternativaDaProva,
  ]
  /** 0–4 (A–E). */
  certa: 0 | 1 | 2 | 3 | 4
  /** O porquê de cada errada, pelo índice da alternativa. */
  porques: Readonly<Partial<Record<0 | 1 | 2 | 3 | 4, string>>>
  comoPensar: string
  /** Só no Canguru: os pontos da questão (3, 4 ou 5), que só o adulto vê. */
  pontos?: 3 | 4 | 5
}>

export type ProvaDoExplorador = Readonly<{
  /** Nome do arquivo de importação de hoje, sem `.json` (o novo sai com `.v2.json`). */
  arquivo: string
  titulo: string
  /** Depois de quais questões vem a pausa (1-based). */
  pausas: readonly number[]
  questoes: readonly QuestaoDaProva[]
}>
