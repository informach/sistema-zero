/**
 * Uma questão das provas do Construtor (9 e 10 anos, 4º e 5º anos), no padrão do canvas do
 * simulado do Construtor:
 * - enunciado curto (até 30 palavras), lido pelo Zappy;
 * - uma figura que NÃO entrega a resposta (só o que o enunciado já diz);
 * - de escolha (cinco alternativas, a certa distribuída, um porquê por errada) ou de número
 *   (a criança escreve no teclado da tela; até 3 erros típicos, cada um com o porquê);
 * - o "como pensar" da correção, sem álgebra (desenho, tabela, conta conferida).
 */
import type { TreinoDaQuestao } from '../../../../../../packages/core/src/activity-games/jogos-de-matematica'

export type ValorDoDesenho =
  | number
  | string
  | boolean
  | readonly (number | string)[]
  | readonly (readonly number[])[]

type Base = Readonly<{
  /** O tema, em palavras do adulto (aparece no relatório). */
  tema: string
  /** A aula do curso do Construtor (1–25) que ensina o tema. */
  aula: number
  /** O jogo que treina o mesmo assunto, em qualquer nível; sem ele, vale o jogo do Básico da aula. */
  treino?: TreinoDaQuestao
  enunciado: string
  figura: Readonly<{
    desenho: string
    titulo: string
    /** A figura descrita em texto, para quem não a vê. */
    descricao: string
    valores: Readonly<Record<string, ValorDoDesenho>>
  }>
  comoPensar: string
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

export type QuestaoDaProva = QuestaoDeEscolha | QuestaoDeNumero

export type ProvaDoConstrutor = Readonly<{
  /** Nome do arquivo de importação de hoje, sem `.json` (o novo sai com `.v2.json`). */
  arquivo: string
  titulo: string
  /** Depois de quais questões vem a pausa (1-based). */
  pausas: readonly number[]
  questoes: readonly QuestaoDaProva[]
}>
