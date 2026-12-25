import type { ActivityInvestigate } from '@sistemazero/core/activity-interactions'
import type { TreinoDaQuestao } from '../../../../../../packages/core/src/activity-games/jogos-de-matematica'

/**
 * Uma questão das provas do Visionário (15 a 17 anos, Ensino Médio), no padrão do canvas do
 * simulado do Visionário (https://claude.ai/artifact/Q4SV2Rc4w4FNisEGpLpxb8), o mesmo do Arquiteto
 * um degrau acima:
 * - enunciado curto (até 30 palavras; na 2ª fase, contexto e item juntos até 45), lido pelo Zappy;
 * - uma figura que NÃO entrega a resposta (só o que o enunciado já diz), descrita em texto (o Zappy
 *   lê a descrição entre o enunciado e as alternativas);
 * - de escolha (cinco alternativas, a certa distribuída, um porquê E um tipo por errada, cada um
 *   correspondendo a um engano real) ou de número (o teclado da tela; até 3 erros típicos);
 * - a correção traz SEMPRE dois caminhos: o "como pensar" começa pelo caso (desenho, tabela, caso
 *   pequeno) e o outro caminho é diferente dele (em símbolos quando a álgebra ajuda; senão outro
 *   raciocínio, com o rótulo: "pelo pior caso de cada cor", "bolinhas e tracinhos");
 * - um "E se…?": uma pergunta com uma mudança, e a resposta curta, para conferir se a ideia ficou.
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

/**
 * O que o engano indica (o guia pede separar a dificuldade de calcular, de ler e de compreender a
 * relação). Vai para o core como `question | relation | cases | test`.
 * - `pergunta`: respondeu outra pergunta ou parou antes (24 é a idade daqui a 12 anos);
 * - `relacao`: usou uma relação que não vale (somou os 20% e os −20%);
 * - `casos`: contou casos de menos ou de mais (esqueceu os que terminam em 0);
 * - `testar`: faltou testar no enunciado (com 8, as idades não fecham).
 */
export type TipoDeEngano = 'pergunta' | 'relacao' | 'casos' | 'testar'

/** O segundo caminho da correção. `rotulo` completa "Outro caminho: …" ("em símbolos"). */
export type OutroCaminho = Readonly<{ rotulo: string; texto: string }>

/** O "E se…?" da correção: a pergunta com uma mudança e a resposta curta, com o porquê. */
export type ESe = Readonly<{ pergunta: string; resposta: string }>

/**
 * "Antes da conta: quanto deve dar?" (opcional para a pessoa): três faixas da menor para a maior,
 * curtas (até 60 caracteres), e a faixa da certa. Só onde estimar faz sentido (ordem de grandeza,
 * mais ou menos que um valor, sinal); as faixas separam pelo menos um engano real da certa.
 */
export type Estimativa = Readonly<{
  faixas: readonly [string, string, string]
  certa: 0 | 1 | 2
}>

/**
 * O "Investigue" da correção: um valor da questão para mexer e ver a resposta mudar. Só os tipos do
 * core (`@sistemazero/core/activity-interactions`, `ActivityInvestigateSchema`): `linear-vs-factor`,
 * `fence-area`, `compound-doubling`, `sine-period` e `model-vs-data`.
 */
export type Investigue = ActivityInvestigate

type Base = Readonly<{
  /** O tema, em palavras do adulto (aparece no relatório). */
  tema: string
  /** A aula do curso do Visionário (1–42). O jogo do Básico que a correção abre sai da tabela
   * `JOGO_DA_AULA_DO_VISIONARIO` (core, `activity-games/visionario-basico.ts`). */
  aula: number
  /** O jogo que treina a mesma conta: o botão “Treinar” da correção leva a ele. */
  treino?: TreinoDaQuestao
  enunciado: string
  figura: FiguraDaQuestao
  /** Um caminho: pelo caso. */
  comoPensar: string
  outroCaminho: OutroCaminho
  eSe: ESe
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
    /** O tipo do engano de cada errada, pelo índice da alternativa. */
    tipos: Readonly<Partial<Record<0 | 1 | 2 | 3 | 4, TipoDeEngano>>>
    estimativa?: Estimativa
    investigue?: Investigue
  }>

export type ErroTipico = Readonly<{ valor: number; porque: string; tipo: TipoDeEngano }>

export type QuestaoDeNumero = Base &
  Readonly<{
    tipo: 'numero'
    /** A resposta: inteiro de 0 a 9999 (o teclado tem até 4 algarismos). */
    resposta: number
    /** Unidade mostrada ao lado do visor ("cm", "reais"), se houver. */
    unidade?: string
    /** Os erros típicos (1 a 3): o valor, o que ele indica e o tipo. */
    erros: readonly ErroTipico[]
  }>

/** Um item de número da 2ª fase (a ou b): vale 4 (a) ou 6 (b) pontos, corrigido na hora. */
export type ItemDeNumero = Readonly<{
  pergunta: string
  resposta: number
  unidade?: string
  erros: readonly ErroTipico[]
  comoPensar: string
  /** O segundo caminho, quando ajuda (no item c ele é obrigatório). */
  outroCaminho?: OutroCaminho
}>

/** O rótulo de uma parte do argumento do item c e a dica que aparece no campo vazio. */
export type ParteDoArgumento = Readonly<{ rotulo: string; dica: string }>

/**
 * O item c da 2ª fase: um argumento ou um limite em três partes, escrito, desenhado ou falado; a
 * pessoa revisa com os critérios e se dá uma nota. No Visionário
 * cada item c diz os rótulos das partes (no do modelo: "O que o modelo prevê", "Por que deixa de
 * valer", "O que eu mudaria"); a resposta-modelo segue a mesma ordem. Nada de prova formal extensa.
 */
export type ItemExplicado = Readonly<{
  pergunta: string
  /** Os rótulos (até 60) e as dicas (até 160) das três partes, na ordem da resposta-modelo. */
  partes: readonly [ParteDoArgumento, ParteDoArgumento, ParteDoArgumento]
  /** O Investigue da correção do item c (no do vídeo, `model-vs-data`). */
  investigue?: Investigue
  /** Um jeito de resolver, em três partes, mostrado depois de entregar (sem exigir letras). */
  respostaModelo: Readonly<{ afirmacao: string; porque: string; conferi: string }>
  /** Os quatro níveis da nota, em palavras do adulto. */
  rubrica: Readonly<{ dez: string; seis: string; dois: string; zero: string }>
  outroCaminho: OutroCaminho
  /** Duas respostas de exemplo para a pessoa comparar na correção: qual cumpre mais critérios. */
  comparar: Readonly<{
    respostas: readonly [string, string]
    /** 0 ou 1: a que cumpre mais critérios. */
    melhor: 0 | 1
    /** Por quê, nomeando o critério que falta na outra. */
    porque: string
  }>
}>

/** A questão da 2ª fase: um contexto com figura e os itens a, b e c (até 20 pontos). */
export type QuestaoEmItens = Readonly<{
  tipo: 'itens'
  tema: string
  aula: number
  /** O jogo que treina a mesma conta; os itens a, b e c levam o mesmo. */
  treino?: TreinoDaQuestao
  /** O contexto comum aos três itens. */
  enunciado: string
  figura: FiguraDaQuestao
  itens: readonly [ItemDeNumero, ItemDeNumero, ItemExplicado]
  /** O "E se…?" da questão, mostrado na correção do item c. */
  eSe: ESe
}>

export type QuestaoDaProva = QuestaoDeEscolha | QuestaoDeNumero | QuestaoEmItens

export type ProvaDoVisionario = Readonly<{
  /** Nome do arquivo de importação de hoje, sem `.json` (o novo sai com `.v2.json`). */
  arquivo: string
  titulo: string
  /** Depois de quais questões vem a pausa (1-based), na régua do core. */
  pausas: readonly number[]
  questoes: readonly QuestaoDaProva[]
}>

/** Os pontos dos itens da 2ª fase da OBMEP (a, b, c), na rubrica deste simulado. */
export const PONTOS_DOS_ITENS = [4, 6, 10] as const
/** As notas do item c (a do responsável e a que a pessoa se dá). */
export const NOTAS_DO_ITEM_C = [10, 6, 2, 0] as const
/** O tipo do engano no core. */
export const TIPO_NO_CORE: Readonly<
  Record<TipoDeEngano, 'question' | 'relation' | 'cases' | 'test'>
> = { pergunta: 'question', relacao: 'relation', casos: 'cases', testar: 'test' }
