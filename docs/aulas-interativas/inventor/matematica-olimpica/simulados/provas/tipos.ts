import type { TreinoDaQuestao } from '../../../../../../packages/core/src/activity-games/jogos-de-matematica'

/**
 * Uma questão das provas do Inventor (11 e 12 anos, 6º e 7º anos), no padrão do canvas do simulado
 * do Inventor:
 * - enunciado curto (até 30 palavras; na 2ª fase, contexto e item juntos até 45), lido pelo Zappy;
 * - uma figura que NÃO entrega a resposta (só o que o enunciado já diz), descrita em texto (o Zappy
 *   lê a descrição entre o enunciado e as alternativas);
 * - de escolha (cinco alternativas, a certa distribuída, um porquê por errada que corresponda a um
 *   engano real) ou de número (o teclado da tela; até 3 erros típicos, cada um com o porquê);
 * - o "como pensar" da correção começa pelo caso (desenho, tabela, caso pequeno); a mesma ideia
 *   "em símbolos" é opcional e vem ligada ao caminho, nunca no lugar dele.
 */
export type ValorDoDesenho =
  | number
  | string
  | boolean
  | readonly (number | string)[]
  | readonly (readonly number[])[]

export type FiguraDaQuestao = Readonly<{
  desenho: string
  titulo: string
  /** A figura descrita em texto, para quem não a vê (e lida pelo Zappy). */
  descricao: string
  valores: Readonly<Record<string, ValorDoDesenho>>
}>

type Base = Readonly<{
  /** O tema, em palavras do adulto (aparece no relatório). */
  tema: string
  /** A aula do curso do Inventor (1–32). O jogo do Básico que a correção abre sai da tabela
   * `JOGO_DA_AULA_DO_INVENTOR` (member-shell, `modelo-inventor.tsx`), se a questão não tem `treino`. */
  aula: number
  /** O jogo que o "Treinar" da correção abre: o nível, o jogo e o caso do mapa da mesma conta. */
  treino?: TreinoDaQuestao
  enunciado: string
  figura: FiguraDaQuestao
  comoPensar: string
  /** A mesma ideia em símbolos, ligada ao caminho ("80 × 0,85 = 68"), só quando ajuda. */
  simbolos?: string
  /** Só no Canguru: os pontos da questão (3, 4 ou 5), que só o adulto vê. */
  pontos?: 3 | 4 | 5
}>

export type QuestaoDeEscolha = Base &
  Readonly<{
    tipo?: 'escolha'
    alternativas: readonly [string, string, string, string, string]
    /** 0–4 (A–E). */
    certa: 0 | 1 | 2 | 3 | 4
    /** O porquê de cada errada, pelo índice da alternativa. */
    porques: Readonly<Partial<Record<0 | 1 | 2 | 3 | 4, string>>>
  }>

export type QuestaoDeNumero = Base &
  Readonly<{
    tipo: 'numero'
    /** A resposta: inteiro de 0 a 9999 (o teclado tem até 4 algarismos). */
    resposta: number
    /** Unidade mostrada ao lado do visor ("cm", "reais"), se houver. */
    unidade?: string
    /** Os erros típicos (1 a 3): o valor e o que ele indica. */
    erros: readonly Readonly<{ valor: number; porque: string }>[]
  }>

/** Um item de número da 2ª fase (a ou b): vale 4 (a) ou 6 (b) pontos, corrigido na hora. */
export type ItemDeNumero = Readonly<{
  pergunta: string
  resposta: number
  unidade?: string
  erros: readonly Readonly<{ valor: number; porque: string }>[]
  comoPensar: string
  simbolos?: string
}>

/** O item c da 2ª fase: explicado escrevendo, desenhando ou falando; o responsável dá a nota. */
export type ItemExplicado = Readonly<{
  pergunta: string
  /** Um jeito de resolver, mostrado depois de entregar (sem exigir letras). */
  respostaModelo: string
  /** Os quatro níveis da nota, em palavras do adulto. */
  rubrica: Readonly<{ dez: string; seis: string; dois: string; zero: string }>
  simbolos?: string
}>

/** A questão da 2ª fase: um contexto com figura e os itens a, b e c (até 20 pontos). */
export type QuestaoEmItens = Readonly<{
  tipo: 'itens'
  tema: string
  aula: number
  /** O destino do "Treinar", o mesmo nos três itens. */
  treino?: TreinoDaQuestao
  /** O contexto comum aos três itens. */
  enunciado: string
  figura: FiguraDaQuestao
  itens: readonly [ItemDeNumero, ItemDeNumero, ItemExplicado]
}>

export type QuestaoDaProva = QuestaoDeEscolha | QuestaoDeNumero | QuestaoEmItens

export type ProvaDoInventor = Readonly<{
  /** Nome do arquivo de importação de hoje, sem `.json` (o novo sai com `.v2.json`). */
  arquivo: string
  titulo: string
  /** Depois de quais questões vem a pausa (1-based), na régua do core. */
  pausas: readonly number[]
  questoes: readonly QuestaoDaProva[]
}>

/** Os pontos dos itens da 2ª fase da OBMEP (a, b, c), na rubrica deste simulado. */
export const PONTOS_DOS_ITENS = [4, 6, 10] as const
/** As notas que o responsável pode dar ao item c. */
export const NOTAS_DO_ITEM_C = [10, 6, 2, 0] as const
