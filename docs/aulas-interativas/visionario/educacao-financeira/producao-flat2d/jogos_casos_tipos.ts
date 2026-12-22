// Formato dos casos próprios dos jogos de finanças do Visionário (jogos_casos_basico.ts,
// jogos_casos_intermediario.ts e jogos_casos_avancado.ts), aplicados por jogos_dicas_20261222.ts.
// Só o que muda na rodada: o resto (mecânica, accepted, reason, fichas de conceito, desenho) continua.
export type Caso = {
  /** Jogo (1 a 48) e rodada (1 a 3). */
  g: number
  r: number
  /** O enunciado de antes, para o registro recusar rodar sobre outra rodada. */
  antes: string
  q: string
  /** Bilhetes: o fato i continua sendo da ficha i. */
  facts?: string[]
  /** Fichas em linhas: [rótulo, descrição] de cada ficha, com o desenho de antes. */
  cards?: [string, string][]
  /** Fichas em linhas: as duas perguntas, cada uma pedindo a mesma ficha de antes. */
  rows?: string[]
  /** Relatórios: as três frases, com o mesmo padrão de verdadeiras e falsas de antes. */
  items?: string[]
  /** Justificativa: pergunta, três alternativas (a certa na mesma posição) e o que se vê depois da montagem. */
  ask?: string
  proof?: string[]
  evidence?: string
  /** A lâmpada da justificativa: pista, nunca a alternativa certa. */
  cue?: string
  /** A dica da montagem, quando a de antes dava a resposta. */
  h?: string
  /** Previsão: pergunta e duas opções; pred é a opção que o gabarito guarda. */
  forecast?: [string, string, string]
  pred?: string
  /** O que o gabarito mostra depois de acertar. */
  detail?: string
  lesson?: string
}
