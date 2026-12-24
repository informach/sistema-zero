/**
 * ⭐ A Cena Viva no bloco de previsão (Explorador, proposta visual de 11/12/2026, prancha P5 "Aula ·
 * prever"): o autor escolhe a cena `cena-viva` e monta o palco PARADO no momento antes da previsão
 * (o cenário, quem está em cena e em que casa, e o placar de estrelas, se a pergunta usa).
 *
 * Por que a lista das cenas de previsão continua fechada: cada id de `predictionScene` é uma
 * demonstração DESENHADA no member-shell (antes e depois do teste), e o core, o members e o admin só
 * aceitam o id que tem desenho; uma cena sem desenho mostraria à criança a demonstração de outra
 * pergunta. A Cena Viva entra como UM id a mais, o primeiro que não é de um curso: ela é da extensão
 * do Estúdio que a Faísca e o Explorador usam, e o palco vem do bloco (`predictionStage`), não do
 * código. O palco daqui é o de ANTES. O depois é a figura da resposta certa: com uma figura nossa
 * (`resultadoEmMovimento`, no member-shell), ela aparece rodando; sem ela, o palco fica como está.
 *
 * O vocabulário é o do palco da Cena Viva (`studio/src/official-extensions/cena-viva`): 6 casas de
 * largura e 4 de altura (coluna 0 à esquerda, linha 0 em cima), as artes prontas (`art.ts`, o
 * member-shell confere a paridade) e o placar de 0 a 3 estrelas. O palco não tem gabarito: viaja
 * inteiro para a criança, copiado campo a campo.
 *
 * ⚠️ Módulo FOLHA: o `manifest-quiz.ts` o reexporta pelo `@sistemazero/core/learning`.
 */
export const CENA_VIVA_PREDICTION_SCENE = 'cena-viva'
export type CenaVivaPredictionScene = typeof CENA_VIVA_PREDICTION_SCENE

/** O nome da opção no construtor de quiz do admin. */
export const CENA_VIVA_PREDICTION_SCENE_NAME = 'Cena Viva: o palco parado antes de rodar'

export const CENA_VIVA_PREVISAO_COLUNAS = 6
export const CENA_VIVA_PREVISAO_LINHAS = 4
/** Quantos personagens cabem no palco da previsão (o palco do Estúdio aceita mais; a pergunta, não). */
export const CENA_VIVA_PREVISAO_MAX_ELENCO = 6
export const CENA_VIVA_PREVISAO_MAX_ESTRELAS = 3

/** Os cenários prontos da Cena Viva (sem o `pronta:` que o projeto guarda). */
export const CENA_VIVA_PREVISAO_CENARIOS = ['praia', 'floresta', 'noite', 'lagoa'] as const
/** Os personagens prontos da Cena Viva. */
export const CENA_VIVA_PREVISAO_PERSONAGENS = [
  'gato',
  'peixe',
  'estrela',
  'lampada',
  'sapo',
  'cachorro',
  'passaro',
  'robo',
  'foguete',
] as const

export type CenaVivaPrevisaoCenario = (typeof CENA_VIVA_PREVISAO_CENARIOS)[number]
export type CenaVivaPrevisaoPersonagem = (typeof CENA_VIVA_PREVISAO_PERSONAGENS)[number]

export interface CenaVivaPrevisaoAtor {
  quem: CenaVivaPrevisaoPersonagem
  /** 0 a 5, da esquerda para a direita. */
  coluna: number
  /** 0 a 3, de cima para baixo. */
  linha: number
}

/** O palco parado da Cena Viva no momento antes da previsão. */
export interface CenaVivaPredictionStage {
  cenario: CenaVivaPrevisaoCenario
  /** Quem está em cena: um de cada personagem, cada um numa casa. */
  elenco: CenaVivaPrevisaoAtor[]
  /** O placar de estrelas (0 a 3). Ausente: a pergunta não usa estrelas e o placar não aparece. */
  estrelas?: number
  /** A luz está apagada: a cena escurece e a lâmpada aparece apagada. Ausente: acesa. */
  escuro?: true
}

/** O palco com que a escolha da Cena Viva nasce no admin: a praia e o gato na casa do começo. */
export function cenaVivaPredictionStageInicial(): CenaVivaPredictionStage {
  // A casa do começo de uma criação nova (`stageGrid.ts`, `CENA_STARTER_CELL`).
  return { cenario: 'praia', elenco: [{ quem: 'gato', coluna: 1, linha: 2 }] }
}

const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const inteiro = (v: unknown, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max
const soAsChaves = (v: Record<string, unknown>, chaves: readonly string[]) =>
  Object.keys(v).every((chave) => chaves.includes(chave))

/**
 * O palco é válido? Chave estranha, personagem repetido ou duas figuras na mesma casa reprovam (o
 * palco do Estúdio também não deixa).
 */
export function isCenaVivaPredictionStage(v: unknown): v is CenaVivaPredictionStage {
  if (!record(v) || !soAsChaves(v, ['cenario', 'elenco', 'estrelas', 'escuro'])) return false
  if (v.escuro !== undefined && v.escuro !== true) return false
  if (!(CENA_VIVA_PREVISAO_CENARIOS as readonly unknown[]).includes(v.cenario)) return false
  if (v.estrelas !== undefined && !inteiro(v.estrelas, CENA_VIVA_PREVISAO_MAX_ESTRELAS))
    return false
  if (
    !Array.isArray(v.elenco) ||
    v.elenco.length < 1 ||
    v.elenco.length > CENA_VIVA_PREVISAO_MAX_ELENCO
  )
    return false
  const quem = new Set<unknown>()
  const casas = new Set<string>()
  for (const ator of v.elenco) {
    if (
      !record(ator) ||
      !soAsChaves(ator, ['quem', 'coluna', 'linha']) ||
      !(CENA_VIVA_PREVISAO_PERSONAGENS as readonly unknown[]).includes(ator.quem) ||
      !inteiro(ator.coluna, CENA_VIVA_PREVISAO_COLUNAS - 1) ||
      !inteiro(ator.linha, CENA_VIVA_PREVISAO_LINHAS - 1) ||
      quem.has(ator.quem) ||
      casas.has(`${ator.coluna},${ator.linha}`)
    )
      return false
    quem.add(ator.quem)
    casas.add(`${ator.coluna},${ator.linha}`)
  }
  return true
}

/** Cópia campo a campo (a projeção para a criança e a importação não levam chave a mais). */
export function copiaDoPalcoDaPrevisao(stage: CenaVivaPredictionStage): CenaVivaPredictionStage {
  return {
    cenario: stage.cenario,
    elenco: stage.elenco.map(({ quem, coluna, linha }) => ({ quem, coluna, linha })),
    ...(stage.estrelas !== undefined ? { estrelas: stage.estrelas } : {}),
    ...(stage.escuro ? { escuro: true as const } : {}),
  }
}
