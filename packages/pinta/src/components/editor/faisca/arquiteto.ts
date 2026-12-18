/**
 * O Pinta do Arquiteto (17/12/2026, prancha 3 do canvas "Pinta e Molda para o Arquiteto"): os
 * dados e as contas da tela, sem React. O trilho (as ferramentas do Inventor e as novas), o
 * trabalho do Arquiteto no documento (`@sistemazero/core/creations/arquiteto-work`: critérios,
 * comparação, decisões, pendências, referências, cores com nome e variações), os contextos do
 * Conferir, as cores com nome que recolorem as formas, a continuidade dos estados e o estudo.
 *
 * ⭐ Toda mudança do trabalho devolve um desenho NOVO: a tela grava com UM commit (um desfazer).
 * Os textos do trabalho são da criança: nunca vão à voz da plataforma.
 */
import {
  ARQUITETO_VISTAS,
  ARQUITETO_WORK_LIMITS,
  type ArquitetoContexto,
  type ArquitetoCor,
  type ArquitetoCriterio,
  type ArquitetoNota,
  type ArquitetoPendencia,
  type ArquitetoReferenciaTipo,
  type ArquitetoSeta,
  type ArquitetoWork,
} from '@sistemazero/core/creations/arquiteto-work'
import { PINTA_VECTOR_TOOL_NAMES } from '@sistemazero/core/creator-tools/tool-names'
import type { VectorFrame } from '../../../core/project'
import { restoreVectorVersion, saveVectorVersion } from '../../../core/vectorVersions'
import { boundsUnion, round2, shapeBounds, translateShape } from '../../../vector/geometry'
import type { VectorShape } from '../../../vector/model'
import type { VectorTool } from '../vector/vectorTools'
import {
  CONTEXTO_CENARIO,
  CONTRASTE_MINIMO,
  comoDaltonismo,
  contraste,
  contrasteTexto,
  corNoContexto,
  luminancia,
} from './arquitetoContextos'
import { ARQUITETO_COPY as C } from './arquitetoCopy'
import { type DesenhoComCamadas, emTodosOsQuadros } from './camadas'
import { corPrincipal } from './inventor'

// ── O trilho ────────────────────────────────────────────────────────────────

export type ArquitetoTool =
  | 'escolher'
  | 'pontos'
  | 'lapis'
  | 'caneta'
  | 'linha'
  | 'formas'
  | 'texto'
  | 'balde'
  | 'degrade'
  | 'misturar'
  | 'apagar'
  | 'pegar'
  | 'mao'

/** As ferramentas novas desta faixa (marcadas até a primeira vez). */
export type FerramentaNova = 'pontos' | 'caneta' | 'texto' | 'degrade' | 'misturar'

export interface ArquitetoToolInfo {
  id: ArquitetoTool
  label: string
  /** A letra do dicionário comum (`PINTA_VECTOR_TOOL_NAMES`); `null` = sem atalho. */
  tecla: string | null
  /** A ferramenta do escopo vetorial (Degradê e Misturar agem na escolha: `select`). */
  vectorTool: VectorTool
  /** O id da curadoria da aula (`core/toolCuration.ts`). */
  curadoria: string
  nova: boolean
  tile: string
  ink: string
  d: string
}

function nomeDe(tool: keyof typeof PINTA_VECTOR_TOOL_NAMES) {
  return PINTA_VECTOR_TOOL_NAMES[tool]
}

function info(
  id: ArquitetoTool,
  vectorTool: VectorTool,
  tile: string,
  d: string,
  extra: Partial<Pick<ArquitetoToolInfo, 'label' | 'tecla' | 'curadoria' | 'nova' | 'ink'>> = {},
): ArquitetoToolInfo {
  const dicionario = vectorTool in PINTA_VECTOR_TOOL_NAMES ? nomeDe(vectorTool as never) : null
  return {
    id,
    vectorTool,
    tile,
    d,
    label: extra.label ?? dicionario?.nome ?? id,
    tecla: extra.tecla !== undefined ? extra.tecla : (dicionario?.tecla ?? null),
    curadoria: extra.curadoria ?? vectorTool,
    nova: extra.nova ?? false,
    ink: extra.ink ?? '#FFFFFF',
  }
}

/**
 * Na ordem do canvas: Escolher V, Pontos A, Lápis B, Caneta P, Linha L, Formas U, Texto T, Balde G,
 * Degradê, Misturar, Apagar E, Pegar cor I, Mão H. Nomes e letras do dicionário comum; Formas é o
 * grupo de arrastar (letra do Retângulo); Degradê e Misturar são ações na escolha, sem letra.
 */
export const ARQUITETO_TOOLS: readonly ArquitetoToolInfo[] = [
  info('escolher', 'select', '#1B5CF3', 'M5 3l13 8-6 1.5L9 19z'),
  info('pontos', 'reshape', '#0B7A3E', 'M5 19L12 5l7 14', { nova: true }),
  info('lapis', 'brush', '#6D3BF5', 'M4 20l1-5L16 4a2.1 2.1 0 0 1 3 3L8 18z'),
  info('caneta', 'pen', '#0B7A3E', 'M12 19l7-7-7-7-7 7z', { nova: true }),
  info('linha', 'line', '#6D3BF5', 'M5 19L19 5'),
  info('formas', 'rect', '#6D3BF5', 'M4 4h7v7H4zM17.5 14a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z', {
    label: C.tool.formas,
  }),
  info('texto', 'text', '#0B7A3E', 'M5 6V4h14v2M12 4v16M9 20h6', { nova: true }),
  info('balde', 'fill', '#0E7C86', 'M5 11l7-7 7 7-7 7z'),
  info('degrade', 'select', '#0B7A3E', 'M4 4h16v16H4zM4 20L20 4', {
    label: C.tool.degrade,
    tecla: null,
    curadoria: 'fill',
    nova: true,
  }),
  info(
    'misturar',
    'select',
    '#0B7A3E',
    'M9 15a6 6 0 1 1 0-12 6 6 0 0 1 0 12zM15 21a6 6 0 1 1 0-12 6 6 0 0 1 0 12z',
    { label: C.tool.misturar, tecla: null, curadoria: 'select', nova: true },
  ),
  info('apagar', 'eraser', '#C8246F', 'M7 20h10M5 15l9-9 5 5-9 9H7z'),
  info('pegar', 'picker', '#0E7C86', 'M14 4l6 6-9 9H5v-6z'),
  info(
    'mao',
    'pan',
    '#46536E',
    'M8 13V6a2 2 0 0 1 4 0v5M12 11V4a2 2 0 0 1 4 0v8M16 12V7a2 2 0 0 1 4 0v7a7 7 0 0 1-14 0v-2a2 2 0 0 1 4 0',
  ),
]

const FORMAS_DE_ARRASTAR: readonly VectorTool[] = ['rect', 'ellipse', 'polygon', 'star']

/** O instrumento do trilho de uma ferramenta do escopo (atalho de teclado). */
export function arquitetoToolFor(tool: VectorTool): ArquitetoTool | null {
  if (FORMAS_DE_ARRASTAR.includes(tool)) return 'formas'
  return ARQUITETO_TOOLS.find((item) => item.vectorTool === tool && item.tecla)?.id ?? null
}

/** Na aula: a ferramenta aparece só se a professora liberou (Formas: alguma forma). */
export function arquitetoLiberada(
  info: ArquitetoToolInfo,
  liberada: (toolId: string) => boolean,
): boolean {
  if (info.id === 'formas') return FORMAS_DE_ARRASTAR.some((id) => liberada(id))
  return liberada(info.curadoria)
}

/** As ferramentas novas já usadas (neste aparelho): o ponto verde some depois da primeira vez. */
export const CHAVE_USADAS = 'sz:pinta:arquiteto:usadas'

export function lerUsadas(): FerramentaNova[] {
  try {
    const raw = JSON.parse(localStorage.getItem(CHAVE_USADAS) ?? '[]') as unknown
    return Array.isArray(raw)
      ? raw.filter((item): item is FerramentaNova =>
          ['pontos', 'caneta', 'texto', 'degrade', 'misturar'].includes(item as string),
        )
      : []
  } catch {
    return []
  }
}

export function gravarUsadas(usadas: readonly FerramentaNova[]): void {
  try {
    localStorage.setItem(CHAVE_USADAS, JSON.stringify([...new Set(usadas)]))
  } catch {
    // Sem armazenamento: a marca volta na próxima vez, nada se perde do desenho.
  }
}

// ── O trabalho no documento ─────────────────────────────────────────────────

export function trabalhoDe(asset: { arquiteto?: ArquitetoWork }): ArquitetoWork {
  return asset.arquiteto ?? {}
}

/** O trabalho sem partes vazias (lista vazia e escolha nula não são escritas). */
function compacto(work: ArquitetoWork): ArquitetoWork {
  const out: Record<string, unknown> = {}
  for (const [chave, valor] of Object.entries(work)) {
    if (valor === undefined || valor === null) continue
    if (Array.isArray(valor) && valor.length === 0) continue
    out[chave] = valor
  }
  return out as ArquitetoWork
}

/**
 * O desenho com o trabalho novo (sem o campo quando nada sobra). Só lê e troca o campo `arquiteto`:
 * vale para o vetor e para o pixel do Visionário (18/12/2026), que usa as mesmas contas.
 */
export function comArquiteto<A extends { arquiteto?: ArquitetoWork }>(
  asset: A,
  work: ArquitetoWork,
): A {
  const limpo = compacto(work)
  const { arquiteto: _antes, ...resto } = asset
  return (Object.keys(limpo).length ? { ...resto, arquiteto: limpo } : resto) as A
}

/** Um id do trabalho (o padrão do núcleo: letras, números, `-` e `_`, até 40). */
export function novoIdDoArquiteto(prefixo: string): string {
  const aleatorio =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14)
  return `${prefixo}${aleatorio}`
}

/** Texto da criança aparado, sem controle e no teto; vazio = `''`. */
export function limpar(texto: string, max: number = ARQUITETO_WORK_LIMITS.texto): string {
  let espacado = ''
  for (const char of texto) {
    const code = char.charCodeAt(0)
    espacado += code < 32 || code === 127 ? ' ' : char
  }
  return espacado.replace(/\s+/g, ' ').trim().slice(0, max)
}

// ── Critérios ───────────────────────────────────────────────────────────────

export type EstadoDoCriterio = 'hipotese' | 'conferido' | 'mudou' | 'naoPassou'

/**
 * O estado na tela: o conferido com outra impressão (o desenho mudou depois) é "Mudou depois"; sem
 * a impressão de agora, também (melhor conferir de novo). O molde é o `inventorCheckState`.
 */
export function estadoDoCriterio(
  criterio: ArquitetoCriterio,
  impressao: string | null,
): EstadoDoCriterio {
  if (criterio.estado === 'hipotese') return 'hipotese'
  if (criterio.estado === 'naoPassou') return 'naoPassou'
  return impressao !== null && criterio.impressao === impressao ? 'conferido' : 'mudou'
}

/** Um critério novo (hipótese). `null` sem nome ou acima do teto. */
export function novoCriterio(
  work: ArquitetoWork,
  nome: string,
  contexto: ArquitetoContexto | null,
): { work: ArquitetoWork; criterio: ArquitetoCriterio } | null {
  const limpo = limpar(nome, ARQUITETO_WORK_LIMITS.nome)
  const lista = work.criterios ?? []
  if (!limpo || lista.length >= ARQUITETO_WORK_LIMITS.criterios) return null
  const criterio: ArquitetoCriterio = {
    id: novoIdDoArquiteto('k'),
    nome: limpo,
    contexto,
    estado: 'hipotese',
    evidencia: '',
    impressao: null,
  }
  return { work: { ...work, criterios: [...lista, criterio] }, criterio }
}

/** Marca o critério com o que a pessoa viu e a impressão de agora. */
export function marcarCriterio(
  work: ArquitetoWork,
  id: string,
  passou: boolean,
  evidencia: string,
  impressao: string,
): ArquitetoWork {
  return {
    ...work,
    criterios: (work.criterios ?? []).map((criterio) =>
      criterio.id === id
        ? {
            ...criterio,
            estado: passou ? 'conferido' : 'naoPassou',
            evidencia: limpar(evidencia),
            impressao,
          }
        : criterio,
    ),
  }
}

/** Quantos critérios conferidos mudaram depois. */
export function criteriosQueMudaram(work: ArquitetoWork, impressao: string | null): number {
  return (work.criterios ?? []).filter(
    (criterio) => estadoDoCriterio(criterio, impressao) === 'mudou',
  ).length
}

/**
 * "Usar no jogo" (o molde é o do Inventor: as conferências da tela marcadas). No Arquiteto as
 * conferências são os critérios da pessoa: o envio fica liberado com pelo menos um critério e todos
 * "Conferido" com a impressão de agora (nenhum "Não passou", "Hipótese" ou "Mudou depois").
 */
export type ProntoParaOJogo =
  | { pronto: true }
  | { pronto: false; motivo: 'semCriterios' }
  | { pronto: false; motivo: 'naoPassou'; nomes: string[] }
  | { pronto: false; motivo: 'faltam'; quantos: number }

export function prontoParaOJogo(work: ArquitetoWork, impressao: string | null): ProntoParaOJogo {
  const criterios = work.criterios ?? []
  if (criterios.length === 0) return { pronto: false, motivo: 'semCriterios' }
  const estados = criterios.map((criterio) => ({
    nome: criterio.nome,
    estado: estadoDoCriterio(criterio, impressao),
  }))
  const naoPassou = estados.filter((item) => item.estado === 'naoPassou')
  if (naoPassou.length > 0)
    return { pronto: false, motivo: 'naoPassou', nomes: naoPassou.map((item) => item.nome) }
  const faltam = estados.filter((item) => item.estado !== 'conferido').length
  return faltam > 0 ? { pronto: false, motivo: 'faltam', quantos: faltam } : { pronto: true }
}

// ── Contextos ───────────────────────────────────────────────────────────────

/** Os contextos que a tela mostra no palco (a tritanopia só com o apoio). */
export const CONTEXTOS_DO_PALCO: readonly ArquitetoContexto[] = [
  'dia',
  'noite',
  'icone',
  'semcor',
  'deuteranopia',
  'protanopia',
  'silhueta',
  'longe',
]

/** Os contextos que a tela mede sozinha (os outros a pessoa olha e julga). */
export const CONTEXTOS_MEDIDOS: readonly ArquitetoContexto[] = [
  'dia',
  'noite',
  'semcor',
  'deuteranopia',
  'protanopia',
  'tritanopia',
]

export type SeloDoContexto = 'passa' | 'naoPassa' | 'confira' | 'olhar'

export interface LeituraDoContexto {
  selo: SeloDoContexto
  nota: string
  /** A razão de contraste medida, quando houve. */
  razao: number | null
}

function mudarCor(cor: string, mapa: (hex: string) => string): string {
  return cor === 'none' ? cor : mapa(cor)
}

/** As formas recoloridas por uma função (fundo, degradê e contorno). Mesma lista se nada muda. */
export function recolorirFormas(
  shapes: readonly VectorShape[],
  mapa: (hex: string) => string,
): VectorFrame {
  let mudou = false
  const next = shapes.map((shape) => {
    if (shape.type === 'image') return shape
    const fill =
      typeof shape.fill === 'string'
        ? mudarCor(shape.fill, mapa)
        : { ...shape.fill, from: mapa(shape.fill.from), to: mapa(shape.fill.to) }
    const stroke = shape.stroke ? { ...shape.stroke, color: mapa(shape.stroke.color) } : null
    const igual =
      (typeof shape.fill === 'string'
        ? fill === shape.fill
        : typeof fill !== 'string' && fill.from === shape.fill.from && fill.to === shape.fill.to) &&
      (stroke === null || stroke.color === shape.stroke?.color)
    if (igual) return shape
    mudou = true
    return { ...shape, fill, stroke } as VectorShape
  })
  return (mudou ? next : shapes) as VectorFrame
}

/** O quadro como aparece no contexto (cinza, daltonismo, silhueta); os outros não mudam a cor. */
export function formasNoContexto(
  shapes: readonly VectorShape[],
  contexto: ArquitetoContexto,
): VectorFrame {
  const visiveis = shapes.filter((shape) => shape.hidden !== true)
  if (contexto === 'dia' || contexto === 'noite' || contexto === 'icone' || contexto === 'longe')
    return visiveis as VectorFrame
  return recolorirFormas(visiveis, (hex) => corNoContexto(hex, contexto))
}

/** As cores do quadro pela área (as cores cheias primeiro), sem repetir. */
function coresPorArea(shapes: readonly VectorShape[]): string[] {
  const areas = new Map<string, number>()
  for (const shape of shapes) {
    if (shape.hidden === true || shape.type === 'image') continue
    const fill = typeof shape.fill === 'string' && shape.fill !== 'none' ? shape.fill : null
    const cor = (fill ?? shape.stroke?.color ?? '').toLowerCase()
    if (!/^#[0-9a-f]{6}$/.test(cor)) continue
    const caixa = shapeBounds(shape)
    areas.set(cor, (areas.get(cor) ?? 0) + caixa.width * caixa.height * (fill ? 1 : 0.25))
  }
  return [...areas.entries()].sort((a, b) => b[1] - a[1]).map(([cor]) => cor)
}

/** A diferença de tom que ainda separa duas cores sem cor (a do canvas). */
export const DIFERENCA_DE_TOM = 0.06

function vistaDoMolda(contexto: ArquitetoContexto): contexto is (typeof ARQUITETO_VISTAS)[number] {
  return ARQUITETO_VISTAS.some((vista) => contexto === vista)
}

/** O que o contexto mostra do quadro: medido (céus, sem cor, daltonismo) ou para olhar. */
export function lerContexto(
  contexto: ArquitetoContexto,
  shapes: readonly VectorShape[],
): LeituraDoContexto {
  if (vistaDoMolda(contexto)) return { selo: 'olhar', nota: C.contexto[contexto], razao: null }
  if (contexto === 'icone') return { selo: 'olhar', nota: C.notaIcone, razao: null }
  if (contexto === 'silhueta') return { selo: 'olhar', nota: C.notaSilhueta, razao: null }
  if (contexto === 'longe') return { selo: 'olhar', nota: C.notaLonge, razao: null }
  const principal = corPrincipal(shapes)
  if (!principal) return { selo: 'olhar', nota: C.nada, razao: null }
  if (contexto === 'dia' || contexto === 'noite') {
    const razao = contraste(principal, CONTEXTO_CENARIO[contexto].ceu)
    return {
      selo: razao >= CONTRASTE_MINIMO ? 'passa' : 'naoPassa',
      nota: C.notaCeu(contexto === 'noite', contrasteTexto(razao)),
      razao,
    }
  }
  if (contexto === 'semcor') {
    const [a, b] = coresPorArea(shapes)
    if (!a || !b) return { selo: 'olhar', nota: C.notaSemCorUma, razao: null }
    const ok = Math.abs(luminancia(a) - luminancia(b)) > DIFERENCA_DE_TOM
    return {
      selo: ok ? 'passa' : 'confira',
      nota: ok ? C.notaSemCorOk : C.notaSemCorParecido,
      razao: null,
    }
  }
  const chao = CONTEXTO_CENARIO.dia.chao
  const razao = contraste(comoDaltonismo(principal, contexto), comoDaltonismo(chao, contexto))
  return {
    selo: razao >= CONTRASTE_MINIMO ? 'passa' : 'confira',
    nota: C.notaDaltonismo(C.contexto[contexto].toLowerCase(), contrasteTexto(razao)),
    razao,
  }
}

/** O que fazer com o toque em "Marcar como conferido" / "Não passou". */
export type Conferencia =
  | { tipo: 'ligar'; contexto: ArquitetoContexto }
  | { tipo: 'nada' }
  | { tipo: 'marcar'; passou: boolean; evidencia: string }

/**
 * A conferência de um critério. O contexto dele precisa estar LIGADO no palco (uma vista sozinha
 * não prova nada). Nos contextos medidos (céus, sem cor, daltonismo) a medida decide e vira a
 * evidência; nos de olhar (ícone, silhueta, de longe, sem contexto) quem decide é a pessoa
 * (`pedido`: `true` passou, `false` não passou).
 */
export function conferirCriterio(
  criterio: ArquitetoCriterio,
  shapes: readonly VectorShape[],
  ligados: readonly ArquitetoContexto[],
  pedido: boolean | null,
): Conferencia {
  const contexto = criterio.contexto
  // As vistas do Molda (`frente`, `lado`...) não existem no palco do Pinta: o critério é de olhar.
  if (contexto && !vistaDoMolda(contexto) && !ligados.includes(contexto))
    return { tipo: 'ligar', contexto }
  if (contexto && CONTEXTOS_MEDIDOS.includes(contexto)) {
    const leitura = lerContexto(contexto, shapes)
    if (leitura.selo === 'olhar') return { tipo: 'nada' }
    return {
      tipo: 'marcar',
      passou: pedido !== false && leitura.selo === 'passa',
      evidencia: leitura.nota,
    }
  }
  return {
    tipo: 'marcar',
    passou: pedido !== false,
    evidencia: contexto ? C.evidenciaOlhei(C.contexto[contexto]) : C.evidenciaSemContexto,
  }
}

// ── Cores com nome e variações ──────────────────────────────────────────────

/** As cores de agora: as de base com a variação escolhida por cima. */
export function coresEfetivas(work: ArquitetoWork): ArquitetoCor[] {
  const variacao = work.variacoes?.find((item) => item.id === work.variacao)
  return (work.cores ?? []).map((cor) => ({
    ...cor,
    cor: variacao?.cores[cor.id] ?? cor.cor,
  }))
}

/** Recolore o desenho inteiro (todos os quadros) trocando cada cor do mapa (minúsculas). */
export function recolorirDesenho<A extends DesenhoComCamadas>(
  asset: A,
  troca: ReadonlyMap<string, string>,
): A {
  if (troca.size === 0) return asset
  return emTodosOsQuadros(asset, (frame) =>
    recolorirFormas(frame, (hex) => troca.get(hex.toLowerCase()) ?? hex),
  )
}

/** O mapa de troca de uma paleta para outra (pelos ids; a primeira cor repetida vence). */
function trocaDePaletas(de: readonly ArquitetoCor[], para: readonly ArquitetoCor[]) {
  const troca = new Map<string, string>()
  for (const cor of de) {
    const alvo = para.find((item) => item.id === cor.id)
    const chave = cor.cor.toLowerCase()
    if (!alvo || troca.has(chave) || alvo.cor.toLowerCase() === chave) continue
    troca.set(chave, alvo.cor)
  }
  return troca
}

/** Uma cor com nome nova. `null` sem nome, cor inválida ou no teto. */
export function novaCorComNome<A extends DesenhoComCamadas>(
  asset: A,
  nome: string,
  hex: string,
): A | null {
  const work = trabalhoDe(asset)
  const limpo = limpar(nome, ARQUITETO_WORK_LIMITS.nome)
  const cor = hex.toLowerCase()
  if (!limpo || !/^#[0-9a-f]{6}$/.test(cor)) return null
  if ((work.cores ?? []).length >= ARQUITETO_WORK_LIMITS.cores) return null
  return comArquiteto(asset, {
    ...work,
    cores: [...(work.cores ?? []), { id: novoIdDoArquiteto('c'), nome: limpo, cor }],
  })
}

/**
 * Troca a cor com nome: as formas dela (em todos os quadros) mudam junto, no MESMO desenho novo
 * (um commit). Com uma variação escolhida, muda a cor da variação; senão, a de base.
 */
export function trocarCorComNome<A extends DesenhoComCamadas>(
  asset: A,
  corId: string,
  hex: string,
): A {
  const work = trabalhoDe(asset)
  const nova = hex.toLowerCase()
  const atual = coresEfetivas(work).find((cor) => cor.id === corId)
  if (!atual || !/^#[0-9a-f]{6}$/.test(nova) || atual.cor.toLowerCase() === nova) return asset
  const variacao = work.variacoes?.find((item) => item.id === work.variacao)
  const proximo: ArquitetoWork = variacao
    ? {
        ...work,
        variacoes: (work.variacoes ?? []).map((item) =>
          item.id === variacao.id ? { ...item, cores: { ...item.cores, [corId]: nova } } : item,
        ),
      }
    : {
        ...work,
        cores: (work.cores ?? []).map((cor) => (cor.id === corId ? { ...cor, cor: nova } : cor)),
      }
  const troca = new Map([[atual.cor.toLowerCase(), nova]])
  return comArquiteto(recolorirDesenho(asset, troca), proximo)
}

/** Escolhe a variação (ou a base, `null`): a paleta inteira troca nas formas, num desenho novo. */
export function escolherVariacao<A extends DesenhoComCamadas>(
  asset: A,
  variacaoId: string | null,
): A {
  const work = trabalhoDe(asset)
  if ((work.variacao ?? null) === variacaoId) return asset
  if (variacaoId !== null && !work.variacoes?.some((item) => item.id === variacaoId)) return asset
  const proximo: ArquitetoWork = { ...work, variacao: variacaoId }
  const troca = trocaDePaletas(coresEfetivas(work), coresEfetivas(proximo))
  return comArquiteto(recolorirDesenho(asset, troca), proximo)
}

/** Uma variação nova com as cores de agora, já escolhida (as formas não mudam). */
export function novaVariacao<A extends DesenhoComCamadas>(asset: A, nome: string): A | null {
  const work = trabalhoDe(asset)
  const limpo = limpar(nome, ARQUITETO_WORK_LIMITS.nome)
  const cores = coresEfetivas(work)
  if (!limpo || cores.length === 0) return null
  if ((work.variacoes ?? []).length >= ARQUITETO_WORK_LIMITS.variacoes) return null
  const id = novoIdDoArquiteto('v')
  return comArquiteto(asset, {
    ...work,
    variacoes: [
      ...(work.variacoes ?? []),
      { id, nome: limpo, cores: Object.fromEntries(cores.map((cor) => [cor.id, cor.cor])) },
    ],
    variacao: id,
  })
}

// ── Comparar ────────────────────────────────────────────────────────────────

/** O "B" da comparação: o desenho de agora (o A é a versão guardada). */
export const AGORA = 'agora'

export interface Placar {
  a: number
  b: number
  e: number
  faltam: number
  vencedora: 'A' | 'B' | null
}

export function placarDaComparacao(work: ArquitetoWork): Placar {
  const notas = work.comparacao?.notas ?? {}
  const placar = { a: 0, b: 0, e: 0, faltam: 0 }
  for (const criterio of work.criterios ?? []) {
    const nota = notas[criterio.id]
    if (nota === 'A') placar.a += 1
    else if (nota === 'B') placar.b += 1
    else if (nota === 'E') placar.e += 1
    else placar.faltam += 1
  }
  const vencedora = placar.a === placar.b ? null : placar.a > placar.b ? 'A' : 'B'
  return { ...placar, vencedora }
}

export function votar(work: ArquitetoWork, criterioId: string, nota: ArquitetoNota): ArquitetoWork {
  if (!work.comparacao) return work
  return {
    ...work,
    comparacao: { ...work.comparacao, notas: { ...work.comparacao.notas, [criterioId]: nota } },
  }
}

/**
 * "Fazer uma alternativa": guarda o desenho de agora como a versão A e abre a comparação (o B é
 * o desenho, que a pessoa muda à vontade). Um desenho novo; `null` quando a versão não cabe.
 */
export function fazerAlternativa<A extends DesenhoComCamadas>(
  asset: A,
  options: { now: number; id: string },
): A | null {
  const salvo = saveVectorVersion(asset, {
    name: C.nomeDaAlternativa,
    now: options.now,
    id: options.id,
    why: C.porqueDaAlternativa,
  })
  if (!salvo) return null
  const work = trabalhoDe(salvo)
  return comArquiteto(salvo, {
    ...work,
    comparacao: { a: options.id, b: AGORA, notas: {}, escolhida: null },
  })
}

/**
 * "Ficar com a A ou a B", num desenho novo (um commit): a B é o desenho de agora (fica); a A volta
 * pela versão (o desenho de agora fica em Versões, como "Antes de voltar a…"). A decisão entra no
 * diário com o critério que mais pesou.
 */
export function ficarCom<A extends DesenhoComCamadas>(
  asset: A,
  letra: 'A' | 'B',
  options: { now: number; newId: string; jogo: boolean },
): A | null {
  const work = trabalhoDe(asset)
  const comparacao = work.comparacao
  if (!comparacao) return null
  const base = letra === 'A' ? restoreVectorVersion(asset, comparacao.a, options) : asset
  if (!base) return null
  const criterio =
    (work.criterios ?? []).find((item) => comparacao.notas[item.id] === letra)?.id ?? ''
  const decisao = {
    id: novoIdDoArquiteto('d'),
    decidi: C.decidiFicar(letra),
    criterio,
    vi: C.viComparacao(options.jogo),
    aberto: C.abertoComparacao(letra),
    em: new Date(options.now).toISOString(),
  }
  const decisoes = [decisao, ...(work.decisoes ?? [])].slice(0, ARQUITETO_WORK_LIMITS.decisoes)
  return comArquiteto(base, {
    ...work,
    comparacao: { ...comparacao, escolhida: letra },
    decisoes,
  })
}

// ── Decisões, pendências e referências ──────────────────────────────────────

export function novaDecisao(
  work: ArquitetoWork,
  campos: { decidi: string; criterio: string; vi: string; aberto: string },
  em: string,
): ArquitetoWork | null {
  const decidi = limpar(campos.decidi)
  if (!decidi || !campos.criterio) return null
  if ((work.decisoes ?? []).length >= ARQUITETO_WORK_LIMITS.decisoes) return null
  return {
    ...work,
    decisoes: [
      {
        id: novoIdDoArquiteto('d'),
        decidi,
        criterio: campos.criterio,
        vi: limpar(campos.vi),
        aberto: limpar(campos.aberto),
        em,
      },
      ...(work.decisoes ?? []),
    ],
  }
}

export function novaPendencia(
  work: ArquitetoWork,
  texto: string,
  lado: ArquitetoPendencia['lado'],
): ArquitetoWork | null {
  const limpo = limpar(texto)
  if (!limpo || (work.pendencias ?? []).length >= ARQUITETO_WORK_LIMITS.pendencias) return null
  return {
    ...work,
    pendencias: [...(work.pendencias ?? []), { id: novoIdDoArquiteto('p'), texto: limpo, lado }],
  }
}

export function trocarLado(work: ArquitetoWork, id: string): ArquitetoWork {
  return {
    ...work,
    pendencias: (work.pendencias ?? []).map((item) =>
      item.id === id ? { ...item, lado: item.lado === 'minima' ? 'depois' : 'minima' } : item,
    ),
  }
}

/** As partes do plano do Inventor viram pendências da entrega mínima (sem repetir). */
export function pendenciasDoPlano(
  work: ArquitetoWork,
  partes: readonly { name: string }[],
): ArquitetoWork {
  let next = work
  const textos = new Set((work.pendencias ?? []).map((item) => item.texto.toLowerCase()))
  for (const parte of partes) {
    const texto = limpar(parte.name)
    if (!texto || textos.has(texto.toLowerCase())) continue
    const com = novaPendencia(next, texto, 'minima')
    if (!com) break
    next = com
    textos.add(texto.toLowerCase())
  }
  return next
}

export function novaReferencia(
  work: ArquitetoWork,
  nome: string,
  tipo: ArquitetoReferenciaTipo,
  como: string,
): ArquitetoWork | null {
  const limpo = limpar(nome, ARQUITETO_WORK_LIMITS.nome)
  if (!limpo || (work.referencias ?? []).length >= ARQUITETO_WORK_LIMITS.referencias) return null
  return {
    ...work,
    referencias: [
      ...(work.referencias ?? []),
      { id: novoIdDoArquiteto('r'), nome: limpo, tipo, como: limpar(como) },
    ],
  }
}

// ── Estados (continuidade) ──────────────────────────────────────────────────

/** O centro do que aparece de cada parte (grupo; forma solta pela posição na lista). */
function centros(frame: readonly VectorShape[]): Map<string, { x: number; y: number }> {
  const caixas = new Map<string, ReturnType<typeof shapeBounds>[]>()
  frame.forEach((shape, index) => {
    if (shape.hidden === true) return
    const chave = shape.groupId ?? `#${index}`
    const lista = caixas.get(chave) ?? []
    lista.push(shapeBounds(shape))
    caixas.set(chave, lista)
  })
  const out = new Map<string, { x: number; y: number }>()
  for (const [chave, lista] of caixas) {
    const caixa = boundsUnion(lista)
    if (caixa) out.set(chave, { x: caixa.x + caixa.width / 2, y: caixa.y + caixa.height / 2 })
  }
  return out
}

/**
 * Os saltos da animação: o índice `i` quando alguma parte anda mais de 1/8 do lado menor do quadro
 * do quadro `i` para o seguinte (o último volta ao primeiro). Uma pose só não tem salto.
 */
export function saltosDaAnimacao(
  frames: readonly (readonly VectorShape[])[],
  lado: number,
): number[] {
  if (frames.length < 2) return []
  const limite = lado / 8
  const out: number[] = []
  for (let i = 0; i < frames.length; i++) {
    const a = centros(frames[i] ?? [])
    const b = centros(frames[(i + 1) % frames.length] ?? [])
    for (const [chave, centro] of a) {
      const outro = b.get(chave)
      if (outro && Math.hypot(outro.x - centro.x, outro.y - centro.y) > limite) {
        out.push(i)
        break
      }
    }
  }
  return out
}

/**
 * "Suavizar o quadro N" (prancha 3): qual quadro suavizar. O que salta dos DOIS lados (chega com
 * salto e sai com salto) é o fora do lugar; sem ele, o quadro depois do primeiro salto. `null` sem
 * salto ou com menos de 3 quadros (com 2, o "meio do caminho" seria o outro quadro).
 */
export function quadroParaSuavizar(saltos: readonly number[], total: number): number | null {
  if (total < 3 || saltos.length === 0) return null
  const fora = saltos.find((i) => saltos.includes((i - 1 + total) % total))
  return fora ?? ((saltos[0] ?? 0) + 1) % total
}

/**
 * O quadro `indice` suavizado: cada parte que salta nele (as mesmas chaves de `saltosDaAnimacao`:
 * o grupo, ou a forma solta pela posição) vai para o meio do caminho entre o quadro anterior e o
 * seguinte; o resto do quadro não muda. Devolve os quadros novos (um commit), ou `null` quando não
 * há o que mover (menos de 3 quadros, ou a parte que salta não está nos vizinhos).
 */
export function suavizarQuadro(
  frames: readonly VectorFrame[],
  indice: number,
  lado: number,
): VectorFrame[] | null {
  const total = frames.length
  const atual = frames[indice]
  if (total < 3 || !atual) return null
  const antes = centros(frames[(indice - 1 + total) % total] ?? [])
  const depois = centros(frames[(indice + 1) % total] ?? [])
  const limite = lado / 8
  const mover = new Map<string, { dx: number; dy: number }>()
  for (const [chave, aqui] of centros(atual)) {
    const a = antes.get(chave)
    const b = depois.get(chave)
    if (!a || !b) continue
    const salta =
      Math.hypot(aqui.x - a.x, aqui.y - a.y) > limite ||
      Math.hypot(b.x - aqui.x, b.y - aqui.y) > limite
    if (!salta) continue
    const dx = round2((a.x + b.x) / 2 - aqui.x)
    const dy = round2((a.y + b.y) / 2 - aqui.y)
    if (dx !== 0 || dy !== 0) mover.set(chave, { dx, dy })
  }
  if (mover.size === 0) return null
  const novo = atual.map((shape, index) => {
    const passo = mover.get(shape.groupId ?? `#${index}`)
    return passo ? translateShape(shape, passo.dx, passo.dy) : shape
  })
  return frames.map((frame, i) => (i === indice ? novo : frame))
}

// ── As setas dos estados (no documento) ─────────────────────────────────────

/**
 * As setas que valem: as que ligam dois estados que ainda existem (seta cuja animação sumiu some;
 * desfazer a remoção do estado a traz de volta, porque ela nunca saiu do documento).
 */
export function setasValidas(
  setas: readonly ArquitetoSeta[],
  animacoes: readonly { id: string }[],
): ArquitetoSeta[] {
  const ids = new Set(animacoes.map((item) => item.id))
  return setas
    .filter((seta) => seta.de !== seta.para && ids.has(seta.de) && ids.has(seta.para))
    .slice(0, ARQUITETO_WORK_LIMITS.setas)
}

/** Uma seta nova no fim da lista. `null` sem as duas pontas, sem o "quando" ou no teto. */
export function novaSeta(
  setas: readonly ArquitetoSeta[],
  pedido: { de: string; para: string; quando: string },
  animacoes: readonly { id: string }[],
): ArquitetoSeta[] | null {
  const validas = setasValidas(setas, animacoes)
  const quando = limpar(pedido.quando, ARQUITETO_WORK_LIMITS.nome)
  const ids = new Set(animacoes.map((item) => item.id))
  if (
    !quando ||
    pedido.de === pedido.para ||
    !ids.has(pedido.de) ||
    !ids.has(pedido.para) ||
    validas.length >= ARQUITETO_WORK_LIMITS.setas
  )
    return null
  return [...validas, { id: novoIdDoArquiteto('s'), de: pedido.de, para: pedido.para, quando }]
}

/** O desenho com estas setas no trabalho (lista vazia tira o campo). Um commit. */
export function comSetas<A extends DesenhoComCamadas>(
  asset: A,
  setas: readonly ArquitetoSeta[],
): A {
  return comArquiteto(asset, { ...trabalhoDe(asset), setas: [...setas] })
}

/**
 * Até 18/12/2026 as setas moravam neste aparelho (`localStorage`), porque o formato não tinha
 * lugar para elas. Hoje moram no documento (`arquiteto.setas`); a chave antiga só é lida para levar
 * as setas de um desenho antigo ao documento no primeiro commit da criança, e depois é apagada.
 */
export const chaveDasSetas = (assetId: string) => `sz:pinta:arquiteto:setas:${assetId}`

interface SetaDoAparelho {
  de: string
  para: string
  quando: string
}

function ehListaDoAparelho(valor: unknown): valor is SetaDoAparelho[] {
  return (
    Array.isArray(valor) &&
    valor.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof (item as SetaDoAparelho).de === 'string' &&
        typeof (item as SetaDoAparelho).para === 'string' &&
        typeof (item as SetaDoAparelho).quando === 'string',
    )
  )
}

/** As setas antigas deste aparelho, já com id (lista vazia sem armazenamento ou com lixo). */
export function setasDoAparelho(assetId: string): ArquitetoSeta[] {
  try {
    const raw = JSON.parse(localStorage.getItem(chaveDasSetas(assetId)) ?? '[]') as unknown
    if (!ehListaDoAparelho(raw)) return []
    return raw
      .slice(0, ARQUITETO_WORK_LIMITS.setas)
      .map((seta) => ({
        id: novoIdDoArquiteto('s'),
        de: seta.de,
        para: seta.para,
        quando: limpar(seta.quando, ARQUITETO_WORK_LIMITS.nome),
      }))
      .filter((seta) => seta.quando !== '')
  } catch {
    return []
  }
}

/** Apaga a chave antiga (depois que as setas foram para o documento). */
export function apagarSetasDoAparelho(assetId: string): void {
  try {
    localStorage.removeItem(chaveDasSetas(assetId))
  } catch {
    // Sem armazenamento: não havia o que apagar.
  }
}

/**
 * O desenho com as setas antigas do aparelho, se o documento ainda não tem nenhuma (as do
 * documento sempre vencem). Só o personagem tem estados; o mesmo desenho quando nada muda.
 */
export function levarSetasDoAparelho<A extends DesenhoComCamadas>(
  asset: A,
  doAparelho: readonly ArquitetoSeta[],
): A {
  const desenho: DesenhoComCamadas = asset
  if (desenho.kind !== 'vector-sprite') return asset
  if ((trabalhoDe(desenho).setas?.length ?? 0) > 0) return asset
  const validas = setasValidas(doAparelho, desenho.animations)
  return validas.length ? comSetas(asset, validas) : asset
}

// ── O estudo ────────────────────────────────────────────────────────────────

/** "Experimentar num estudo": guarda o desenho de agora numa versão temporária. */
export function abrirEstudo<A extends DesenhoComCamadas>(
  asset: A,
  titulo: string,
  options: { now: number; id: string },
): A | null {
  return saveVectorVersion(asset, {
    name: C.antesDoEstudo(titulo),
    now: options.now,
    id: options.id,
    why: C.porqueDoEstudo,
  })
}

/**
 * "Voltar ao desenho": o desenho volta ao de antes do estudo; o estudo fica em Versões com o nome
 * dele, e a versão temporária sai. Um desenho novo (um commit); `null` se a temporária sumiu.
 */
export function sairDoEstudo<A extends DesenhoComCamadas>(
  asset: A,
  estudoId: string,
  titulo: string,
  options: { now: number; newId: string },
): A | null {
  const voltou = restoreVectorVersion(asset, estudoId, options)
  if (!voltou) return null
  const versions = (voltou.versions ?? [])
    .filter((versao) => versao.id !== estudoId)
    .map((versao) =>
      versao.id === options.newId ? { ...versao, name: C.nomeDoEstudo(titulo) } : versao,
    )
  const { versions: _antes, ...resto } = voltou
  return (versions.length ? { ...resto, versions } : resto) as A
}
