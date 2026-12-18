import type { AgeBand } from '../age-bands/vocabulary'

/**
 * Versões nomeadas DENTRO de uma criação (proposta "Pinta e Molda para o Construtor", 17/12/2026),
 * com a mesma regra das versões de blocos do Estúdio (`../studio/block-versions.ts`):
 *
 * - "Guardar versão" acrescenta no fim; passou dos tetos (quantidade ou tamanho do JSON somado),
 *   saem as mais antigas primeiro. Uma versão sozinha maior que o teto não é guardada (`null`).
 * - "Voltar a esta" guarda ANTES o estado de agora como uma versão nova ("Antes de voltar a …"),
 *   então nada se perde, e devolve o retrato escolhido para quem chamou trocar o documento.
 *
 * Aqui só a lista e os tetos. O retrato (`snapshot`) de cada versão passa pelo MESMO saneamento do
 * documento da ferramenta, feito por quem lê (Pinta: `sanitizePintaAsset`; Molda: `readDocument`).
 */
export interface NamedVersion<T> {
  id: string
  name: string
  createdAt: number
  snapshot: T
}

export interface NamedVersionLimits {
  /** Quantas versões no máximo. */
  max: number
  /** Tamanho máximo do nome. */
  nameMax: number
  /** Tamanho máximo do JSON de todas as versões somadas. */
  maxChars: number
}

/** O Pinta e o Molda do Construtor: até 12 versões, nome de até 60 letras, 4 milhões de caracteres. */
export const CREATION_VERSION_LIMITS: NamedVersionLimits = {
  max: 12,
  nameMax: 60,
  maxChars: 4 * 1024 * 1024,
}

export const NAMED_VERSION_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/

/** O nome da versão que "Voltar a esta" guarda antes de trocar. */
export function antesDeVoltarA(name: string, nameMax = CREATION_VERSION_LIMITS.nameMax): string {
  return `Antes de voltar a ${name}`.slice(0, nameMax)
}

/** O tamanho das versões como ficam no documento (JSON). */
export function namedVersionsChars(versions: readonly unknown[]): number {
  return JSON.stringify(versions).length
}

/**
 * Acrescenta uma versão no fim, tirando as mais antigas até caber nos tetos. `null` quando a versão
 * sozinha não cabe. `measure` conta o tamanho como fica no ARQUIVO (padrão: o JSON; o Molda passa
 * o seu, porque em memória os pixels são `Uint8Array` e no arquivo são base64).
 */
export function appendNamedVersion<V extends { id: string }>(
  versions: readonly V[],
  version: V,
  limits: Pick<NamedVersionLimits, 'max' | 'maxChars'>,
  measure: (versions: readonly V[]) => number = namedVersionsChars,
): V[] | null {
  if (measure([version]) > limits.maxChars) return null
  const next = [...versions, version]
  while (next.length > limits.max || measure(next) > limits.maxChars) next.shift()
  return next
}

/**
 * "Voltar a esta": guarda o retrato de agora como "Antes de voltar a …" e devolve a lista nova e o
 * retrato escolhido. `null` quando a versão não existe ou o retrato de agora não cabe.
 */
export function restoreNamedVersion<T>(
  versions: readonly NamedVersion<T>[],
  id: string,
  current: T,
  options: {
    now: number
    newId: string
    limits?: NamedVersionLimits
    measure?: (versions: readonly NamedVersion<T>[]) => number
  },
): { versions: NamedVersion<T>[]; snapshot: T } | null {
  const limits = options.limits ?? CREATION_VERSION_LIMITS
  const chosen = versions.find((version) => version.id === id)
  if (!chosen) return null
  const backup: NamedVersion<T> = {
    id: options.newId,
    name: antesDeVoltarA(chosen.name, limits.nameMax),
    createdAt: options.now,
    snapshot: current,
  }
  const next = appendNamedVersion(versions, backup, limits, options.measure)
  if (!next) return null
  return { versions: next, snapshot: chosen.snapshot }
}

/**
 * Rollout do formato novo (camadas com nome do Pinta e versões dentro do projeto nos dois editores),
 * em DOIS passos, como manda `pinta-format.ts` ("leitor antes do gravador"):
 *
 * - Passo A (`grava: false`): os leitores entendem o formato novo; nada grava o formato novo e a
 *   tela do Construtor fica desligada (o Construtor segue no editor comum).
 * - Passo B (`grava: true`): os gravadores e a tela do Construtor ligam.
 *
 * É um objeto (não uma constante solta) para os testes ligarem o passo B sem depender do valor
 * publicado. Fora dos testes, só um commit muda este valor.
 */
export const CONSTRUTOR_FORMATO = { grava: true }

/**
 * Rollout do formato do Inventor (proposta "Pinta e Molda para o Inventor", 17/12/2026): grupos de
 * camadas, plano, registro de hipóteses, créditos e conferências guardados DENTRO do projeto (Pinta:
 * carimbo `PINTA_VECTOR_SCHEMA` 2 e declaração de nuvem 3; Molda: `formatVersion` 4 e a marca
 * `noContact` das peças). Os mesmos dois passos do Construtor:
 *
 * - Passo A (`grava: false`): os leitores entendem o formato do Inventor; nada o grava e a tela do
 *   Inventor fica desligada (o Inventor segue nos editores completos).
 * - Passo B (`grava: true`): os gravadores e a tela do Inventor ligam. Só depois de A verificado.
 *
 * Objeto pelo mesmo motivo do `CONSTRUTOR_FORMATO`: os testes ligam o passo B.
 */
export const INVENTOR_FORMATO = { grava: true }

/**
 * Rollout do Arquiteto (proposta "Pinta e Molda para o Arquiteto", 17/12/2026): critérios,
 * comparações, decisões, pendências, referências, cores com nome, relações e previsões guardados
 * DENTRO do projeto (`creations/arquiteto-work.ts`; Pinta: carimbo `PINTA_VECTOR_SCHEMA` 3, envelope
 * 12 e declaração de nuvem 4; Molda: `formatVersion` 5). Os mesmos dois passos do Inventor:
 *
 * - Passo A (`grava: false`): os leitores entendem; nada grava e a tela do Arquiteto fica desligada.
 * - Passo B (`grava: true`): os gravadores e a tela do Arquiteto ligam.
 */
export const ARQUITETO_FORMATO = { grava: true }

/**
 * Rollout do Visionário (proposta "Pinta e Molda para o Visionário", 18/12/2026): Proposta, marcos,
 * testes com pessoas, licenças, limites, fase do desenho, intenções dos estados e, no Molda, a escala
 * e as cotas, guardados DENTRO do projeto (`creations/visionario-work.ts`; Pinta: carimbo
 * `PINTA_VECTOR_SCHEMA` 4, envelope 13 e declaração de nuvem 5; Molda: `formatVersion` 6). O
 * Visionário grava também o trabalho do Arquiteto por baixo. Os mesmos dois passos:
 *
 * - Passo A (`grava: false`): os leitores entendem; nada grava e a tela do Visionário fica desligada.
 * - Passo B (`grava: true`): os gravadores e a tela do Visionário ligam.
 */
export const VISIONARIO_FORMATO = { grava: false }

/**
 * A tela da faixa também dentro do bloco de aula (decisão de 17/12/2026: os blocos de aula de todas
 * as faixas usam a tela da faixa de quem estuda). Passo A (`liga: false`): o bloco segue como hoje (a
 * Faísca do Pinta já abria a tela dela); os leitores da aula já aceitam os formatos das faixas.
 * Passo B (`liga: true`): Pinta e Molda abrem a tela da faixa no bloco, com as ferramentas que a
 * professora liberou, e o "Pronto!" da faixa envia o bloco.
 */
export const FAIXA_NA_AULA = { liga: true }

/**
 * As telas de faixa do Pinta para desenho em PIXEL (personagem e cenário; mapas e peças seguem no
 * editor comum) e os campos de trabalho do Inventor e do Arquiteto também no pixel. Passo A
 * (`liga: false`): o pixel abre no editor comum e o leitor já aceita os campos. Passo B: ligam.
 */
export const FAIXA_NO_PIXEL = { liga: true }

/**
 * A faixa escolhe a tela do Pinta e do Molda, nunca o formato de leitura do arquivo.
 * O Arquiteto também edita plano e registro do Inventor. Sem um dos gravadores,
 * fica no editor comum. Cada ferramenta ainda restringe a tela por tipo e aula.
 */
export function creationEditorBand(band: AgeBand | null | undefined) {
  switch (band) {
    case 'faisca':
    case 'explorador':
      return band
    case 'construtor':
      return CONSTRUTOR_FORMATO.grava ? band : null
    case 'inventor':
      return INVENTOR_FORMATO.grava ? band : null
    case 'arquiteto':
      return ARQUITETO_FORMATO.grava && INVENTOR_FORMATO.grava ? band : null
    // O Visionário grava também o trabalho do Arquiteto e o do Inventor por baixo.
    case 'visionario':
      return VISIONARIO_FORMATO.grava && ARQUITETO_FORMATO.grava && INVENTOR_FORMATO.grava
        ? band
        : null
    default:
      return null
  }
}
