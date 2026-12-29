/**
 * O trabalho do Visionário (15–17) guardado DENTRO do projeto, igual no Pinta (vetor e pixel) e no
 * Molda (canvas "Pinta e Molda para o Visionário", 18/12/2026). Mora num campo só, `visionario`, no
 * topo do asset do Pinta e do documento do Molda, ao lado do trabalho do Arquiteto
 * (`arquiteto-work.ts`: critérios, comparação, decisões, referências, cores com nome, relações,
 * previsões e setas), que o Visionário continua usando por baixo.
 *
 * Só pelo subpath `@sistemazero/core/creations/visionario-work` (fora do barril `creations`, que os
 * pacotes do studio-runtime importam). Puro, sem zod.
 *
 * ⚠️ Os textos são da pessoa: nunca vão à voz da plataforma (`renderPlatformListen`).
 * ⚠️ As impressões do conteúdo ignoram este campo: escrever a Proposta ou um teste não muda o
 * desenho nem o modelo.
 * ⚠️ Só grava com `VISIONARIO_FORMATO.grava` (passo B); os leitores aceitam já no passo A.
 * ⚠️ Teste com pessoas: só um RÓTULO curto ("colega", "alguém de casa") e o resumo escrito por quem
 * testa. Nunca nome, foto, voz ou gravação; o consentimento é confirmado na tela e não é gravado.
 * ⚠️ As referências e os créditos moram no `arquiteto.referencias` (tipos `mim | reuso | ajuda |
 * zappy`). O Visionário só acrescenta a licença e "o que mudei" por id de referência; nenhum tipo
 * novo de referência (um cliente do Arquiteto que regravasse o desenho apagaria a referência).
 */

export const VISIONARIO_WORK_LIMITS = {
  /** Critérios da Proposta (os da parte da aula + os da pessoa). */
  criterios: 12,
  /** Itens da primeira versão e de "fora desta versão", somados. */
  versao: 30,
  marcos: 12,
  testes: 40,
  /** Limites conhecidos da entrega. */
  limites: 12,
  /** "O que eu quero aprender". */
  aprender: 12,
  /** Intenções dos estados (uma por animação). */
  intencoes: 24,
  /** Licenças e "o que mudei" (uma por referência do Arquiteto, que tem teto 20). */
  referencias: 20,
  /** Molda: cotas desenhadas no modelo. */
  cotas: 16,
  /** Rótulo de quem testou ("colega", "alguém de casa"). */
  quem: 40,
  texto: 160,
  nome: 60,
} as const

/** De onde veio o critério da Proposta: da parte da aula (só leitura) ou da própria pessoa. */
export type VisionarioCriterioOrigem = 'parte' | 'meu'

export interface VisionarioCriterio {
  id: string
  nome: string
  origem: VisionarioCriterioOrigem
}

export interface VisionarioItem {
  id: string
  texto: string
}

export interface VisionarioProposta {
  objetivo: string
  publico: string
  criterios: VisionarioCriterio[]
  /** O que entra na primeira versão. */
  primeira: VisionarioItem[]
  /** O que fica fora desta versão. */
  fora: VisionarioItem[]
}

export type VisionarioMarcoEstado = 'afazer' | 'fazendo' | 'feito'
export const VISIONARIO_MARCO_ESTADOS: readonly VisionarioMarcoEstado[] = [
  'afazer',
  'fazendo',
  'feito',
]

export interface VisionarioMarco {
  id: string
  nome: string
  /** Encontros estimados (1 a 20). */
  estimativa: number
  /** Encontros que levou de fato (1 a 20), ou `null` enquanto não terminou. */
  real: number | null
  estado: VisionarioMarcoEstado
  /** O recado da renegociação para quem depende da entrega ("" sem renegociar). */
  recado: string
}

/** Como a pessoa perguntou: aberta, tarefa ou uma pergunta que já dá a resposta. */
export type VisionarioPergunta = 'aberta' | 'tarefa' | 'induz'
export const VISIONARIO_PERGUNTAS: readonly VisionarioPergunta[] = ['aberta', 'tarefa', 'induz']

/** O que a pessoa entendeu bateu com a intenção? */
export type VisionarioBate = 'sim' | 'parcial' | 'nao'
export const VISIONARIO_BATE: readonly VisionarioBate[] = ['sim', 'parcial', 'nao']

export interface VisionarioTeste {
  id: string
  /** Um rótulo curto, nunca o nome de alguém. */
  quem: string
  pergunta: VisionarioPergunta
  /** A pergunta ou a tarefa como foi feita. */
  texto: string
  /** O que a pessoa entendeu, nas palavras de quem testou. */
  entendeu: string
  bate: VisionarioBate
  /** A barreira que apareceu ("" sem barreira). */
  barreira: string
  /** O critério da Proposta que o teste responde ("" sem critério). */
  criterio: string
  em: string
}

/** A licença de uma referência. */
export type VisionarioLicenca = 'minha' | 'livre' | 'referencia' | 'naosei'
export const VISIONARIO_LICENCAS: readonly VisionarioLicenca[] = [
  'minha',
  'livre',
  'referencia',
  'naosei',
]
/** Os nomes que a tela e a equipe leem. */
export const VISIONARIO_LICENCA_ROTULOS: Readonly<Record<VisionarioLicenca, string>> = {
  minha: 'Minha',
  livre: 'Livre com crédito',
  referencia: 'Só referência',
  naosei: 'Não sei',
}

/** A fase do desenho: protótipo (blocos e cinzas) ou arte final. */
export type VisionarioFase = 'prototipo' | 'arte'

/** Molda: quantos metros vale um bloco (a escala do projeto). */
export type VisionarioEscala = 0.5 | 0.8 | 1
export const VISIONARIO_ESCALAS: readonly VisionarioEscala[] = [0.5, 0.8, 1]
/** A escala de partida (decisão de 18/12/2026). */
export const VISIONARIO_ESCALA_PADRAO: VisionarioEscala = 1

/** Molda: uma cota entre dois pontos de peças (ids de nó e um canto da caixa). */
export interface VisionarioCota {
  id: string
  /** Peça medida (id do nó do documento). */
  peca: string
  /** O eixo medido. */
  eixo: 'x' | 'y' | 'z'
}

export interface VisionarioWork {
  proposta?: VisionarioProposta
  marcos?: VisionarioMarco[]
  testes?: VisionarioTeste[]
  /** Licença por id de referência do `arquiteto.referencias`. */
  licencas?: Record<string, VisionarioLicenca>
  /** "O que mudei" por id de referência (a sugestão de IA e a contribuição de colega). */
  mudei?: Record<string, string>
  limites?: VisionarioItem[]
  /** O próximo passo da entrega. */
  proximo?: string
  fase?: VisionarioFase
  /** A versão nomeada que guardou o protótipo. */
  prototipoVersao?: string
  /** Pinta: a intenção de cada estado, por id de animação. */
  intencoes?: Record<string, string>
  aprender?: VisionarioItem[]
  /** Molda: metros por bloco. */
  escala?: VisionarioEscala
  /** Molda: as cotas desenhadas. */
  cotas?: VisionarioCota[]
}

/** O nome do campo no asset do Pinta e no documento do Molda. */
export const VISIONARIO_WORK_KEY = 'visionario' as const

/* ------------------------------------------------------------------------------------------------
 * O saneador: nunca lança. As regras do Arquiteto: itens a mais saem, id inválido ou repetido
 * derruba o item, textos aparados e cortados, enum que define o item fora do vocabulário derruba o
 * item; o mapa por id de fora só aceita chaves no padrão e nunca `__proto__`.
 * ---------------------------------------------------------------------------------------------- */

const ID_PATTERN = /^[A-Za-z0-9_-]{1,40}$/
const REF_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/
const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/

const ORIGENS: readonly VisionarioCriterioOrigem[] = ['parte', 'meu']
const EIXOS: readonly VisionarioCota['eixo'][] = ['x', 'y', 'z']

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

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

const cleanId = (value: unknown): string | null =>
  typeof value === 'string' && ID_PATTERN.test(value) && value !== '__proto__' ? value : null

const cleanRefId = (value: unknown): string | null =>
  typeof value === 'string' && REF_ID_PATTERN.test(value) && value !== '__proto__' ? value : null

const oneOf = <T extends string>(value: unknown, list: readonly T[]): T | null =>
  typeof value === 'string' && (list as readonly string[]).includes(value) ? (value as T) : null

const cleanIso = (value: unknown): string =>
  typeof value === 'string' && ISO_PATTERN.test(value) && Number.isFinite(Date.parse(value))
    ? value
    : ''

const texto = (value: unknown): string => cleanText(value, VISIONARIO_WORK_LIMITS.texto) ?? ''

const encontros = (value: unknown): number | null =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 20 ? value : null

function cleanList<T extends { id: string }>(
  raw: unknown,
  max: number,
  build: (item: Record<string, unknown>, id: string) => T | null,
  seen: Set<string> = new Set(),
): T[] {
  if (!Array.isArray(raw)) return []
  const out: T[] = []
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

const cleanItens = (raw: unknown, max: number, seen?: Set<string>): VisionarioItem[] =>
  cleanList(
    raw,
    max,
    (item, id) => {
      const text = cleanText(item.texto, VISIONARIO_WORK_LIMITS.texto)
      return text ? { id, texto: text } : null
    },
    seen,
  )

function cleanProposta(raw: unknown): VisionarioProposta | null {
  if (!record(raw)) return null
  const criterios = cleanList(raw.criterios, VISIONARIO_WORK_LIMITS.criterios, (item, id) => {
    const nome = cleanText(item.nome, VISIONARIO_WORK_LIMITS.nome)
    const origem = oneOf(item.origem, ORIGENS)
    return nome && origem ? { id, nome, origem } : null
  })
  // Um item não pode estar dentro e fora da versão: os ids são um conjunto só.
  const ids = new Set<string>()
  const primeira = cleanItens(raw.primeira, VISIONARIO_WORK_LIMITS.versao, ids)
  const fora = cleanItens(raw.fora, VISIONARIO_WORK_LIMITS.versao - primeira.length, ids)
  const proposta: VisionarioProposta = {
    objetivo: texto(raw.objetivo),
    publico: texto(raw.publico),
    criterios,
    primeira,
    fora,
  }
  const vazia =
    !proposta.objetivo && !proposta.publico && !criterios.length && !primeira.length && !fora.length
  return vazia ? null : proposta
}

function cleanMarcos(raw: unknown): VisionarioMarco[] {
  return cleanList(raw, VISIONARIO_WORK_LIMITS.marcos, (item, id) => {
    const nome = cleanText(item.nome, VISIONARIO_WORK_LIMITS.nome)
    const estimativa = encontros(item.estimativa)
    const estado = oneOf(item.estado, VISIONARIO_MARCO_ESTADOS)
    if (!nome || estimativa === null || !estado) return null
    return { id, nome, estimativa, real: encontros(item.real), estado, recado: texto(item.recado) }
  })
}

function cleanTestes(raw: unknown, criterios: ReadonlySet<string>): VisionarioTeste[] {
  return cleanList(raw, VISIONARIO_WORK_LIMITS.testes, (item, id) => {
    const quem = cleanText(item.quem, VISIONARIO_WORK_LIMITS.quem)
    const entendeu = cleanText(item.entendeu, VISIONARIO_WORK_LIMITS.texto)
    const pergunta = oneOf(item.pergunta, VISIONARIO_PERGUNTAS)
    const bate = oneOf(item.bate, VISIONARIO_BATE)
    if (!quem || !entendeu || !pergunta || !bate) return null
    const criterio =
      typeof item.criterio === 'string' && criterios.has(item.criterio) ? item.criterio : ''
    return {
      id,
      quem,
      pergunta,
      texto: texto(item.texto),
      entendeu,
      bate,
      barreira: texto(item.barreira),
      criterio,
      em: cleanIso(item.em),
    }
  })
}

/** Mapa por id de fora (referência, animação), no teto, sem `__proto__`. */
function cleanMap<T>(
  raw: unknown,
  max: number,
  value: (v: unknown) => T | null,
): Record<string, T> {
  const out: Record<string, T> = {}
  if (!record(raw)) return out
  let count = 0
  for (const [key, v] of Object.entries(raw)) {
    if (count >= max) break
    const id = cleanRefId(key)
    const clean = value(v)
    if (!id || clean === null) continue
    out[id] = clean
    count += 1
  }
  return out
}

function cleanCotas(raw: unknown): VisionarioCota[] {
  return cleanList(raw, VISIONARIO_WORK_LIMITS.cotas, (item, id) => {
    const peca = cleanRefId(item.peca)
    const eixo = oneOf(item.eixo, EIXOS)
    return peca && eixo ? { id, peca, eixo } : null
  })
}

/**
 * O trabalho do Visionário saneado. Nunca lança; só escreve os campos que sobraram e devolve
 * `undefined` quando nada sobra, para o documento sem trabalho do Visionário continuar igual.
 */
export function sanitizeVisionarioWork(raw: unknown): VisionarioWork | undefined {
  try {
    if (!record(raw)) return undefined
    const work: VisionarioWork = {}
    const proposta = cleanProposta(raw.proposta)
    const criterioIds = new Set(proposta?.criterios.map((c) => c.id) ?? [])
    const marcos = cleanMarcos(raw.marcos)
    const testes = cleanTestes(raw.testes, criterioIds)
    const licencas = cleanMap(raw.licencas, VISIONARIO_WORK_LIMITS.referencias, (v) =>
      oneOf(v, VISIONARIO_LICENCAS),
    )
    const mudei = cleanMap(raw.mudei, VISIONARIO_WORK_LIMITS.referencias, (v) =>
      cleanText(v, VISIONARIO_WORK_LIMITS.texto),
    )
    const limites = cleanItens(raw.limites, VISIONARIO_WORK_LIMITS.limites)
    const proximo = cleanText(raw.proximo, VISIONARIO_WORK_LIMITS.texto)
    const fase = raw.fase === 'prototipo' || raw.fase === 'arte' ? raw.fase : null
    const prototipoVersao = cleanRefId(raw.prototipoVersao)
    const intencoes = cleanMap(raw.intencoes, VISIONARIO_WORK_LIMITS.intencoes, (v) =>
      cleanText(v, VISIONARIO_WORK_LIMITS.nome),
    )
    const aprender = cleanItens(raw.aprender, VISIONARIO_WORK_LIMITS.aprender)
    const escala = VISIONARIO_ESCALAS.find((e) => e === raw.escala) ?? null
    const cotas = cleanCotas(raw.cotas)
    if (proposta) work.proposta = proposta
    if (marcos.length) work.marcos = marcos
    if (testes.length) work.testes = testes
    if (Object.keys(licencas).length) work.licencas = licencas
    if (Object.keys(mudei).length) work.mudei = mudei
    if (limites.length) work.limites = limites
    if (proximo) work.proximo = proximo
    if (fase) work.fase = fase
    if (prototipoVersao) work.prototipoVersao = prototipoVersao
    if (Object.keys(intencoes).length) work.intencoes = intencoes
    if (aprender.length) work.aprender = aprender
    if (escala !== null) work.escala = escala
    if (cotas.length) work.cotas = cotas
    return Object.keys(work).length ? work : undefined
  } catch {
    // Getter que lança, Proxy hostil: o arquivo segue sem o trabalho do Visionário.
    return undefined
  }
}

/**
 * O documento sem o campo `visionario` (para a impressão do conteúdo e para quem grava no passo A).
 * Sem o campo, devolve a MESMA referência.
 */
export function withoutVisionarioWork<T extends object>(
  doc: T,
): Omit<T, typeof VISIONARIO_WORK_KEY> {
  if (!Object.hasOwn(doc, VISIONARIO_WORK_KEY)) return doc
  const { [VISIONARIO_WORK_KEY]: _omitido, ...rest } = doc as T & { visionario?: unknown }
  return rest as Omit<T, typeof VISIONARIO_WORK_KEY>
}

/* ------------------------------------------------------------------------------------------------
 * As contas comuns às duas telas (Pinta e Molda não se importam: as regras moram aqui).
 * ---------------------------------------------------------------------------------------------- */

/** Minúsculas, sem acento, só letras e números separados por espaço. */
function palavras(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

/** Palavras curtas e comuns que não contam como "dar a resposta". */
const VAZIAS = new Set([
  'para',
  'pela',
  'pelo',
  'como',
  'mais',
  'muito',
  'muita',
  'quando',
  'onde',
  'isso',
  'essa',
  'esse',
  'esta',
  'este',
  'dela',
  'dele',
  'elas',
  'eles',
  'voce',
  'seja',
  'sobre',
  'tudo',
  'todo',
  'toda',
  'jogo',
])

/**
 * As palavras da intenção que a pergunta repete ("guardiã", "lança"): com alguma delas, a pergunta
 * já dá a resposta e a pessoa só confirma. Palavras de até 3 letras e as comuns não contam. Devolve
 * as palavras como aparecem na intenção (sem repetir), na ordem dela; vazio = a pergunta é aberta.
 */
export function perguntaInduz(pergunta: string, intencao: string): string[] {
  const naPergunta = new Set(palavras(pergunta))
  const out: string[] = []
  const vistas = new Set<string>()
  for (const original of intencao.split(/\s+/)) {
    const [chave] = palavras(original)
    if (!chave || chave.length < 4 || VAZIAS.has(chave) || vistas.has(chave)) continue
    vistas.add(chave)
    if (naPergunta.has(chave)) out.push(original.replace(/[^\p{L}\p{N}-]/gu, ''))
  }
  return out
}

export interface VisionarioResumoDosTestes {
  /** Testes que contam (sem os de pergunta que induz). */
  validos: number
  entenderam: number
  emParte: number
  /** Testes de pergunta que induz, fora da conta. */
  induzidos: number
  /** As barreiras registradas, na ordem, sem repetir. */
  barreiras: string[]
}

/** O resumo dos testes com pessoas: a pergunta que induz fica fora da conta. */
export function resumoDosTestes(testes: readonly VisionarioTeste[]): VisionarioResumoDosTestes {
  const validos = testes.filter((t) => t.pergunta !== 'induz')
  const barreiras: string[] = []
  for (const t of testes)
    if (t.barreira && !barreiras.includes(t.barreira)) barreiras.push(t.barreira)
  return {
    validos: validos.length,
    entenderam: validos.filter((t) => t.bate === 'sim').length,
    emParte: validos.filter((t) => t.bate === 'parcial').length,
    induzidos: testes.length - validos.length,
    barreiras,
  }
}

/**
 * A diferença média, em encontros, entre o que os marcos terminados levaram e o que a pessoa
 * estimou (positivo = levou mais). `null` sem marco terminado com o real anotado.
 */
export function folgaDasEstimativas(marcos: readonly VisionarioMarco[]): number | null {
  const feitos = marcos.filter((m) => m.estado === 'feito' && m.real !== null)
  if (!feitos.length) return null
  const soma = feitos.reduce((total, m) => total + ((m.real ?? m.estimativa) - m.estimativa), 0)
  return Math.round((soma / feitos.length) * 10) / 10
}

/** Blocos do Molda em metros pela escala do projeto (sem arredondar: a tela formata). */
export function metrosDe(blocos: number, escala: VisionarioEscala): number {
  return blocos * escala
}

/** O que muda ao escalar um modelo por `fator`: comprimento ×k, área ×k², volume ×k³. */
export function crescerPor(fator: number): { comprimento: number; area: number; volume: number } {
  return { comprimento: fator, area: fator * fator, volume: fator * fator * fator }
}

/* ------------------------------------------------------------------------------------------------
 * Os marcos e o "O que eu quero aprender" (Pinta e Molda, 18/12/2026): funções puras sobre o
 * trabalho que devolvem o PEDAÇO novo (para o `comVisionario` do Pinta ou o
 * `patchSceneVisionarioWork` do Molda gravarem num commit só) ou `null` quando recusam (texto vazio,
 * teto, id inválido ou repetido, marco que não existe). O id vem de quem chama: o Pinta sorteia, o
 * Molda numera (`m1`, `a1`).
 * ---------------------------------------------------------------------------------------------- */

/** Encontros que a tela pede, no intervalo dos marcos (1 a 20, inteiro). */
export function visionarioEncontros(n: number): number {
  return Math.min(20, Math.max(1, Math.round(n)))
}

const idLivre = (id: string, lista: readonly { id: string }[]): boolean =>
  cleanId(id) !== null && !lista.some((item) => item.id === id)

/** Um marco novo (a fazer, sem real nem recado). `null` sem nome, no teto ou com id inválido/usado. */
export function visionarioNovoMarco(
  work: VisionarioWork,
  nome: string,
  estimativa: number,
  id: string,
): Pick<VisionarioWork, 'marcos'> | null {
  const marcos = work.marcos ?? []
  const limpo = cleanText(nome, VISIONARIO_WORK_LIMITS.nome)
  if (!limpo || marcos.length >= VISIONARIO_WORK_LIMITS.marcos || !idLivre(id, marcos)) return null
  const marco: VisionarioMarco = {
    id,
    nome: limpo,
    estimativa: visionarioEncontros(estimativa),
    real: null,
    estado: 'afazer',
    recado: '',
  }
  return { marcos: [...marcos, marco] }
}

function trocarMarco(
  work: VisionarioWork,
  id: string,
  muda: (marco: VisionarioMarco) => VisionarioMarco | null,
): Pick<VisionarioWork, 'marcos'> | null {
  const marcos = work.marcos ?? []
  const atual = marcos.find((marco) => marco.id === id)
  const novo = atual ? muda(atual) : null
  if (!novo) return null
  return { marcos: marcos.map((marco) => (marco.id === id ? novo : marco)) }
}

/**
 * A fazer → fazendo → feito (o real nasce igual à estimativa) → a fazer de novo (sem real).
 * `null` quando o marco não existe.
 */
export function visionarioAvancarMarco(
  work: VisionarioWork,
  id: string,
): Pick<VisionarioWork, 'marcos'> | null {
  return trocarMarco(work, id, (marco) =>
    marco.estado === 'afazer'
      ? { ...marco, estado: 'fazendo' }
      : marco.estado === 'fazendo'
        ? { ...marco, estado: 'feito', real: marco.real ?? marco.estimativa }
        : { ...marco, estado: 'afazer', real: null },
  )
}

/**
 * O que o marco FEITO levou de verdade, um encontro a mais ou a menos (preso entre 1 e 20).
 * `null` quando o marco não existe ou ainda não terminou.
 */
export function visionarioAjustarReal(
  work: VisionarioWork,
  id: string,
  passo: 1 | -1,
): Pick<VisionarioWork, 'marcos'> | null {
  return trocarMarco(work, id, (marco) =>
    marco.estado === 'feito'
      ? { ...marco, real: visionarioEncontros((marco.real ?? marco.estimativa) + passo) }
      : null,
  )
}

/**
 * Renegociar: a estimativa nova e o recado OBRIGATÓRIO para quem depende da entrega.
 * `null` sem recado ou quando o marco não existe.
 */
export function visionarioRenegociarMarco(
  work: VisionarioWork,
  id: string,
  estimativa: number,
  recado: string,
): Pick<VisionarioWork, 'marcos'> | null {
  const limpo = cleanText(recado, VISIONARIO_WORK_LIMITS.texto)
  if (!limpo) return null
  return trocarMarco(work, id, (marco) => ({
    ...marco,
    estimativa: visionarioEncontros(estimativa),
    recado: limpo,
  }))
}

/**
 * Uma coisa nova no "O que eu quero aprender". `null` vazia, repetida (sem diferença de
 * maiúsculas), no teto ou com id inválido/usado.
 */
export function visionarioNovoAprender(
  work: VisionarioWork,
  texto: string,
  id: string,
): Pick<VisionarioWork, 'aprender'> | null {
  const aprender = work.aprender ?? []
  const limpo = cleanText(texto, VISIONARIO_WORK_LIMITS.texto)
  if (!limpo) return null
  const chave = limpo.toLowerCase()
  if (aprender.some((item) => item.texto.toLowerCase() === chave)) return null
  if (aprender.length >= VISIONARIO_WORK_LIMITS.aprender || !idLivre(id, aprender)) return null
  return { aprender: [...aprender, { id, texto: limpo }] }
}

/** Tira uma coisa do "O que eu quero aprender". `null` quando ela não está na lista. */
export function visionarioSemAprender(
  work: VisionarioWork,
  id: string,
): Pick<VisionarioWork, 'aprender'> | null {
  const aprender = work.aprender ?? []
  if (!aprender.some((item) => item.id === id)) return null
  return { aprender: aprender.filter((item) => item.id !== id) }
}
