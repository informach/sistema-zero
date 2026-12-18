/**
 * O trabalho do Arquiteto (13–14) guardado DENTRO do projeto, igual no Pinta (vetor e pixel) e no
 * Molda (canvas "Pinta e Molda para o Arquiteto", 17/12/2026). Mora num campo só, `arquiteto`, no
 * topo do asset do Pinta e do documento do Molda, ao lado do trabalho do Inventor
 * (`inventor-work.ts`: plano, registro, créditos e conferências, que o Arquiteto continua usando).
 *
 * Só pelo subpath `@sistemazero/core/creations/arquiteto-work` (fora do barril `creations`, que os
 * pacotes do studio-runtime importam). Puro, sem zod.
 *
 * ⚠️ Os textos são da criança: nunca vão à voz da plataforma (`renderPlatformListen`).
 * ⚠️ As impressões do conteúdo (`pintaContentFingerprint`, `moldaContentFingerprint`) ignoram este
 * campo: marcar um critério ou escrever uma decisão não muda o desenho nem o modelo.
 * ⚠️ Só grava com `ARQUITETO_FORMATO.grava` (passo B); os leitores aceitam já no passo A.
 *
 * TIPOS E TETOS AQUI SÃO O CONTRATO. O saneador (`sanitizeArquitetoWork`, nunca lança) e os testes
 * completam este arquivo.
 */

export const ARQUITETO_WORK_LIMITS = {
  /** Critérios que a pessoa usa para comparar e conferir. */
  criterios: 12,
  /** Decisões no diário. */
  decisoes: 60,
  /** Pendências somadas (mínima + depois). */
  pendencias: 30,
  /** Referências com "como informou". */
  referencias: 20,
  /** Cores com nome do projeto e variações (cada variação dá uma cor para cada nome). */
  cores: 16,
  variacoes: 6,
  /** Molda: relações entre peças e o registro de previsões. */
  relacoes: 30,
  previsoes: 30,
  /** Pinta: as setas entre estados (até 12 estados com 2 saídas). */
  setas: 24,
  /** Tamanho de cada texto livre. */
  texto: 160,
  nome: 60,
} as const

/**
 * Os contextos de uso do "Conferir": os do palco do Pinta e, desde 18/12/2026, as vistas do Molda
 * (`frente`, `lado`, `cima`, `perspectiva`: o critério conferido "de frente"). Valor novo entra no
 * FIM; um leitor antigo lê o critério com o contexto `null` (nunca perde o critério).
 */
export type ArquitetoContexto =
  | 'dia'
  | 'noite'
  | 'icone'
  | 'semcor'
  | 'deuteranopia'
  | 'protanopia'
  | 'tritanopia'
  | 'silhueta'
  | 'longe'
  | 'frente'
  | 'lado'
  | 'cima'
  | 'perspectiva'
export const ARQUITETO_CONTEXTOS: readonly ArquitetoContexto[] = [
  'dia',
  'noite',
  'icone',
  'semcor',
  'deuteranopia',
  'protanopia',
  'tritanopia',
  'silhueta',
  'longe',
  'frente',
  'lado',
  'cima',
  'perspectiva',
]
/** As vistas do Molda entre os contextos. */
export const ARQUITETO_VISTAS = [
  'frente',
  'lado',
  'cima',
  'perspectiva',
] as const satisfies readonly ArquitetoContexto[]

/** Estado de um critério conferido (o "Mudou depois" sai da impressão, como no Inventor). */
export type ArquitetoCriterioEstado = 'hipotese' | 'conferido' | 'naoPassou'

export interface ArquitetoCriterio {
  id: string
  nome: string
  /** O contexto que responde a este critério (Pinta), ou `null`. */
  contexto: ArquitetoContexto | null
  estado: ArquitetoCriterioEstado
  /** O que a pessoa viu ("Contraste de 3,5 : 1 no contexto noite"). */
  evidencia: string
  /** A impressão do conteúdo quando foi marcado (`v1:<hex>`); `null` em hipótese. */
  impressao: string | null
}

/** O voto de um critério numa comparação A|B. */
export type ArquitetoNota = 'A' | 'B' | 'E'

export interface ArquitetoComparacao {
  /** As duas versões comparadas (ids das versões nomeadas do projeto). */
  a: string
  b: string
  /** Critério → voto. */
  notas: Record<string, ArquitetoNota>
  /** A que ficou no desenho, ou `null` enquanto não escolheu. */
  escolhida: 'A' | 'B' | null
}

export interface ArquitetoDecisao {
  id: string
  decidi: string
  criterio: string
  vi: string
  aberto: string
  /** Quando foi escrita (ISO). */
  em: string
}

export interface ArquitetoPendencia {
  id: string
  texto: string
  lado: 'minima' | 'depois'
}

/** Os tipos de referência e crédito do Arquiteto (o do Inventor + a sugestão do Zappy). */
export type ArquitetoReferenciaTipo = 'mim' | 'reuso' | 'ajuda' | 'zappy'
export const ARQUITETO_REFERENCIA_TIPOS: readonly ArquitetoReferenciaTipo[] = [
  'mim',
  'reuso',
  'ajuda',
  'zappy',
]

export interface ArquitetoReferencia {
  id: string
  nome: string
  tipo: ArquitetoReferenciaTipo
  /** "Como informou a decisão." */
  como: string
}

/** Uma cor com nome do projeto ("Pele", "Capa", "Pedra"), `#rrggbb`. */
export interface ArquitetoCor {
  id: string
  nome: string
  cor: string
}

/** Uma variação: a mesma lista de nomes com outras cores (id da cor → `#rrggbb`). */
export interface ArquitetoVariacao {
  id: string
  nome: string
  cores: Record<string, string>
}

/** Molda: a relação que o modelo precisa manter. */
export type ArquitetoRelacaoTipo =
  | 'encostadas'
  | 'alinhadas'
  | 'mesmaAltura'
  | 'espelhadas'
  | 'apoiada'
export const ARQUITETO_RELACAO_TIPOS: readonly ArquitetoRelacaoTipo[] = [
  'encostadas',
  'alinhadas',
  'mesmaAltura',
  'espelhadas',
  'apoiada',
]

export interface ArquitetoRelacao {
  id: string
  tipo: ArquitetoRelacaoTipo
  /** Ids dos nós do documento (2 peças ou grupos). */
  pecas: [string, string]
}

/** Molda: uma previsão registrada ("Previ A, deu B. Girar, depois mover em X da peça."). */
export interface ArquitetoPrevisao {
  id: string
  texto: string
  acertou: boolean
  em: string
}

/**
 * Pinta: uma seta entre dois estados (animações) do personagem: "de parado para andando, quando
 * aperta a seta". `de` e `para` são ids de animação do desenho; `quando` é texto da criança.
 */
export interface ArquitetoSeta {
  id: string
  de: string
  para: string
  quando: string
}

export interface ArquitetoWork {
  criterios?: ArquitetoCriterio[]
  comparacao?: ArquitetoComparacao | null
  decisoes?: ArquitetoDecisao[]
  pendencias?: ArquitetoPendencia[]
  referencias?: ArquitetoReferencia[]
  cores?: ArquitetoCor[]
  variacoes?: ArquitetoVariacao[]
  /** A variação em uso (id), ou `null` = as cores de base. */
  variacao?: string | null
  relacoes?: ArquitetoRelacao[]
  previsoes?: ArquitetoPrevisao[]
  setas?: ArquitetoSeta[]
}

/** O nome do campo no asset do Pinta e no documento do Molda. */
export const ARQUITETO_WORK_KEY = 'arquiteto' as const

/* ------------------------------------------------------------------------------------------------
 * O saneador: nunca lança. O que não serve sai, o resto fica (o molde de `inventor-work.ts`).
 *
 * - Itens a mais saem (fica a ordem do arquivo); id inválido ou repetido derruba o item.
 * - Textos aparados (sem caractere de controle, espaços juntados) e cortados no teto.
 * - Enum que define o item (lado da pendência, tipo da referência, tipo da relação) fora do
 *   vocabulário derruba o item; o estado do critério fora do vocabulário volta a `hipotese` (melhor
 *   conferir de novo) e o contexto vira `null`.
 * - Decisão que cita critério inexistente fica com o critério vazio; voto de critério inexistente sai.
 * - Cores só `#rrggbb` (gravadas em minúsculas); variação só com cores que existem.
 * - Relação só com duas peças distintas; `escolhida` só 'A' ou 'B'.
 * ---------------------------------------------------------------------------------------------- */

/** Os ids do próprio trabalho (critério, decisão, cor…): o padrão do Inventor. */
const ID_PATTERN = /^[A-Za-z0-9_-]{1,40}$/
/** Ids de fora: versões nomeadas e nós do Molda (UUID), o padrão das versões e dos itens. */
const REF_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/
/** A impressão do conteúdo, como nas conferências do Inventor. */
const FINGERPRINT_PATTERN = /^v[12]:[a-f0-9]{64}$/
const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/
/** Data ISO como sai do `toISOString()`. */
const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/

const CRITERIO_ESTADOS: readonly ArquitetoCriterioEstado[] = ['hipotese', 'conferido', 'naoPassou']
const NOTAS: readonly ArquitetoNota[] = ['A', 'B', 'E']
const LADOS: readonly ArquitetoPendencia['lado'][] = ['minima', 'depois']

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Texto aparado, sem caractere de controle, no teto; vazio = `null`. */
function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  let spaced = ''
  for (const char of value) {
    const code = char.charCodeAt(0)
    spaced += code < 32 || code === 127 ? ' ' : char
  }
  const text = spaced.replace(/\s+/g, ' ').trim()
  return text ? text.slice(0, max) : null
}

/** `__proto__` cabe no padrão, mas como chave de `notas`/`cores` trocaria o protótipo: fica fora. */
const cleanId = (value: unknown): string | null =>
  typeof value === 'string' && ID_PATTERN.test(value) && value !== '__proto__' ? value : null

const cleanRefId = (value: unknown): string | null =>
  typeof value === 'string' && REF_ID_PATTERN.test(value) ? value : null

const oneOf = <T extends string>(value: unknown, list: readonly T[]): T | null =>
  typeof value === 'string' && (list as readonly string[]).includes(value) ? (value as T) : null

const cleanHex = (value: unknown): string | null =>
  typeof value === 'string' && HEX_PATTERN.test(value) ? value.toLowerCase() : null

const cleanIso = (value: unknown): string =>
  typeof value === 'string' && ISO_PATTERN.test(value) && Number.isFinite(Date.parse(value))
    ? value
    : ''

const texto = (value: unknown): string => cleanText(value, ARQUITETO_WORK_LIMITS.texto) ?? ''

/**
 * Percorre a lista até o teto, pulando o que não é objeto, o que `build` recusa (`null`) e o id
 * repetido (fica o primeiro). `build` recebe o id já conferido.
 */
function cleanList<T extends { id: string }>(
  raw: unknown,
  max: number,
  build: (item: Record<string, unknown>, id: string) => T | null,
): T[] {
  if (!Array.isArray(raw)) return []
  const out: T[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    if (out.length >= max) break
    if (!record(item)) continue
    const id = cleanId(item.id)
    if (!id || seen.has(id)) continue
    const built = build(item, id)
    if (!built) continue
    seen.add(id)
    out.push(built)
  }
  return out
}

function cleanCriterios(raw: unknown): ArquitetoCriterio[] {
  return cleanList(raw, ARQUITETO_WORK_LIMITS.criterios, (item, id) => {
    const nome = cleanText(item.nome, ARQUITETO_WORK_LIMITS.nome)
    if (!nome) return null
    const estado = oneOf(item.estado, CRITERIO_ESTADOS) ?? 'hipotese'
    const impressao =
      estado !== 'hipotese' &&
      typeof item.impressao === 'string' &&
      FINGERPRINT_PATTERN.test(item.impressao)
        ? item.impressao
        : null
    return {
      id,
      nome,
      contexto: oneOf(item.contexto, ARQUITETO_CONTEXTOS),
      estado,
      evidencia: texto(item.evidencia),
      impressao,
    }
  })
}

function cleanComparacao(raw: unknown, criterios: ReadonlySet<string>): ArquitetoComparacao | null {
  if (!record(raw)) return null
  const a = cleanRefId(raw.a)
  const b = cleanRefId(raw.b)
  if (!a || !b || a === b) return null
  const notas: Record<string, ArquitetoNota> = {}
  if (record(raw.notas)) {
    for (const [criterio, nota] of Object.entries(raw.notas)) {
      const valid = oneOf(nota, NOTAS)
      if (valid && criterios.has(criterio)) notas[criterio] = valid
    }
  }
  const escolhida = raw.escolhida === 'A' || raw.escolhida === 'B' ? raw.escolhida : null
  return { a, b, notas, escolhida }
}

function cleanDecisoes(raw: unknown, criterios: ReadonlySet<string>): ArquitetoDecisao[] {
  return cleanList(raw, ARQUITETO_WORK_LIMITS.decisoes, (item, id) => {
    const decidi = cleanText(item.decidi, ARQUITETO_WORK_LIMITS.texto)
    if (!decidi) return null
    const criterio =
      typeof item.criterio === 'string' && criterios.has(item.criterio) ? item.criterio : ''
    return {
      id,
      decidi,
      criterio,
      vi: texto(item.vi),
      aberto: texto(item.aberto),
      em: cleanIso(item.em),
    }
  })
}

function cleanPendencias(raw: unknown): ArquitetoPendencia[] {
  return cleanList(raw, ARQUITETO_WORK_LIMITS.pendencias, (item, id) => {
    const text = cleanText(item.texto, ARQUITETO_WORK_LIMITS.texto)
    const lado = oneOf(item.lado, LADOS)
    return text && lado ? { id, texto: text, lado } : null
  })
}

function cleanReferencias(raw: unknown): ArquitetoReferencia[] {
  return cleanList(raw, ARQUITETO_WORK_LIMITS.referencias, (item, id) => {
    const nome = cleanText(item.nome, ARQUITETO_WORK_LIMITS.nome)
    const tipo = oneOf(item.tipo, ARQUITETO_REFERENCIA_TIPOS)
    return nome && tipo ? { id, nome, tipo, como: texto(item.como) } : null
  })
}

function cleanCores(raw: unknown): ArquitetoCor[] {
  return cleanList(raw, ARQUITETO_WORK_LIMITS.cores, (item, id) => {
    const nome = cleanText(item.nome, ARQUITETO_WORK_LIMITS.nome)
    const cor = cleanHex(item.cor)
    return nome && cor ? { id, nome, cor } : null
  })
}

/** Variação sem nenhuma cor que exista sai. */
function cleanVariacoes(raw: unknown, cores: ReadonlySet<string>): ArquitetoVariacao[] {
  return cleanList(raw, ARQUITETO_WORK_LIMITS.variacoes, (item, id) => {
    const nome = cleanText(item.nome, ARQUITETO_WORK_LIMITS.nome)
    if (!nome || !record(item.cores)) return null
    const mapa: Record<string, string> = {}
    for (const [corId, value] of Object.entries(item.cores)) {
      const hex = cleanHex(value)
      if (hex && cores.has(corId)) mapa[corId] = hex
    }
    return Object.keys(mapa).length ? { id, nome, cores: mapa } : null
  })
}

function cleanRelacoes(raw: unknown): ArquitetoRelacao[] {
  return cleanList(raw, ARQUITETO_WORK_LIMITS.relacoes, (item, id) => {
    const tipo = oneOf(item.tipo, ARQUITETO_RELACAO_TIPOS)
    if (!tipo || !Array.isArray(item.pecas) || item.pecas.length !== 2) return null
    const a = cleanRefId(item.pecas[0])
    const b = cleanRefId(item.pecas[1])
    return a && b && a !== b ? { id, tipo, pecas: [a, b] } : null
  })
}

function cleanPrevisoes(raw: unknown): ArquitetoPrevisao[] {
  return cleanList(raw, ARQUITETO_WORK_LIMITS.previsoes, (item, id) => {
    const text = cleanText(item.texto, ARQUITETO_WORK_LIMITS.texto)
    return text ? { id, texto: text, acertou: item.acertou === true, em: cleanIso(item.em) } : null
  })
}

/** Seta com as duas pontas iguais sai (estado para ele mesmo não tem seta). */
function cleanSetas(raw: unknown): ArquitetoSeta[] {
  return cleanList(raw, ARQUITETO_WORK_LIMITS.setas, (item, id) => {
    const de = cleanRefId(item.de)
    const para = cleanRefId(item.para)
    if (!de || !para || de === para) return null
    return { id, de, para, quando: cleanText(item.quando, ARQUITETO_WORK_LIMITS.nome) ?? '' }
  })
}

/**
 * O trabalho do Arquiteto saneado. Nunca lança; só escreve os campos que sobraram (lista vazia e
 * comparação inválida não são escritas) e devolve `undefined` quando nada sobra, para o documento
 * sem trabalho do Arquiteto continuar igual.
 */
export function sanitizeArquitetoWork(raw: unknown): ArquitetoWork | undefined {
  try {
    if (!record(raw)) return undefined
    const work: ArquitetoWork = {}
    const criterios = cleanCriterios(raw.criterios)
    const criterioIds = new Set(criterios.map((criterio) => criterio.id))
    const comparacao = cleanComparacao(raw.comparacao, criterioIds)
    const decisoes = cleanDecisoes(raw.decisoes, criterioIds)
    const pendencias = cleanPendencias(raw.pendencias)
    const referencias = cleanReferencias(raw.referencias)
    const cores = cleanCores(raw.cores)
    const variacoes = cleanVariacoes(raw.variacoes, new Set(cores.map((cor) => cor.id)))
    const variacao =
      typeof raw.variacao === 'string' && variacoes.some((v) => v.id === raw.variacao)
        ? raw.variacao
        : null
    const relacoes = cleanRelacoes(raw.relacoes)
    const previsoes = cleanPrevisoes(raw.previsoes)
    const setas = cleanSetas(raw.setas)
    if (criterios.length) work.criterios = criterios
    if (comparacao) work.comparacao = comparacao
    if (decisoes.length) work.decisoes = decisoes
    if (pendencias.length) work.pendencias = pendencias
    if (referencias.length) work.referencias = referencias
    if (cores.length) work.cores = cores
    if (variacoes.length) work.variacoes = variacoes
    if (variacao) work.variacao = variacao
    if (relacoes.length) work.relacoes = relacoes
    if (previsoes.length) work.previsoes = previsoes
    if (setas.length) work.setas = setas
    return Object.keys(work).length ? work : undefined
  } catch {
    // Getter que lança, Proxy hostil: o arquivo segue sem o trabalho do Arquiteto.
    return undefined
  }
}

/**
 * O documento sem o campo `arquiteto` (para a impressão do conteúdo e para quem grava no passo A).
 * Sem o campo, devolve a MESMA referência.
 */
export function withoutArquitetoWork<T extends object>(doc: T): Omit<T, typeof ARQUITETO_WORK_KEY> {
  if (!Object.hasOwn(doc, ARQUITETO_WORK_KEY)) return doc
  const { [ARQUITETO_WORK_KEY]: _omitido, ...rest } = doc as T & { arquiteto?: unknown }
  return rest as Omit<T, typeof ARQUITETO_WORK_KEY>
}
