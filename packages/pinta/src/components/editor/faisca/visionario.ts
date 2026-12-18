/**
 * O Pinta do Visionário (18/12/2026, prancha 3 do canvas "Pinta e Molda para o Visionário"): os
 * dados e as contas da tela, sem React. O Visionário é o Arquiteto com as partes dele por cima: o
 * trilho em grupos (com Polígono e Estrela novos), a fase (protótipo | arte final), a Proposta, os
 * testes com pessoas, o custo, a ficha da entrega e os estudos.
 *
 * O trabalho do Arquiteto (critérios, comparação, decisões, referências, cores com nome, setas)
 * continua no campo `arquiteto` (`./arquiteto`); o que é só do Visionário mora em `visionario`
 * (`@sistemazero/core/creations/visionario-work`), sempre saneado pelo núcleo (`comVisionario`).
 * Os critérios da Proposta da pessoa são os critérios do Arquiteto com o MESMO id (um critério só,
 * que a Comparação vota e os Contextos conferem).
 *
 * ⭐ Toda mudança devolve um desenho NOVO: a tela grava com UM commit (um desfazer).
 * ⚠️ Os textos do trabalho são da pessoa: nunca vão à voz da plataforma.
 */
import {
  ARQUITETO_WORK_LIMITS,
  type ArquitetoContexto,
  type ArquitetoWork,
} from '@sistemazero/core/creations/arquiteto-work'
import {
  sanitizeVisionarioWork,
  VISIONARIO_WORK_LIMITS,
  type VisionarioBate,
  type VisionarioItem,
  type VisionarioLicenca,
  type VisionarioMarco,
  type VisionarioPergunta,
  type VisionarioProposta,
  type VisionarioTeste,
  type VisionarioWork,
} from '@sistemazero/core/creations/visionario-work'
import { PINTA_VECTOR_TOOL_NAMES } from '@sistemazero/core/creator-tools/tool-names'
import type { PintaVectorVersionSnapshot } from '../../../core/project'
import { saveVectorVersion } from '../../../core/vectorVersions'
import { assetToJson } from '../../../export/assetJson'
import type { VectorShape } from '../../../vector/model'
import { fromEditablePath, smoothPath, toEditablePath } from '../../../vector/pathNodes'
import type { VectorTool } from '../vector/vectorTools'
import {
  ARQUITETO_TOOLS,
  type ArquitetoToolInfo,
  comArquiteto,
  limpar,
  novaDecisao,
  novoCriterio,
  novoIdDoArquiteto,
  trabalhoDe,
} from './arquiteto'
import { type DesenhoComCamadas, emTodosOsQuadros, quadrosDoDesenho } from './camadas'
import { VISIONARIO_COPY as V } from './visionarioCopy'

/** O desenho vetorial com o campo do Visionário (o tipo do asset pode ainda não o declarar). */
export type DesenhoDoVisionario = DesenhoComCamadas & { visionario?: VisionarioWork }

/**
 * Qualquer documento com o campo (vetor ou pixel): as contas que só mexem no `visionario` aceitam
 * os dois; as que mexem no `arquiteto`, nas versões ou nos quadros pedem o desenho vetorial.
 */
type ComCampoVisionario = { visionario?: VisionarioWork }

/**
 * O documento com o trabalho do Arquiteto e o do Visionário (vetor ou pixel, 18/12/2026): as contas
 * e os painéis que só leem e trocam esses dois campos aceitam qualquer um dos dois.
 */
export type DocumentoDaFaixa = { arquiteto?: ArquitetoWork; visionario?: VisionarioWork }

// ── O trilho em grupos ──────────────────────────────────────────────────────

export type VisionarioTool = ArquitetoToolInfo['id'] | 'poligono' | 'estrela'
export type GrupoDoTrilho = 'escolher' | 'desenhar' | 'cor' | 'combinar'

export interface VisionarioToolInfo extends Omit<ArquitetoToolInfo, 'id'> {
  id: VisionarioTool
  grupo: GrupoDoTrilho
}

/** As novidades desta faixa marcadas até a primeira vez (as duas ferramentas e o alinhar). */
export type NovidadeDoVisionario = 'poligono' | 'estrela' | 'alinhar'
export const NOVIDADES_DO_VISIONARIO: readonly NovidadeDoVisionario[] = [
  'poligono',
  'estrela',
  'alinhar',
]

function doArquiteto(id: ArquitetoToolInfo['id'], grupo: GrupoDoTrilho): VisionarioToolInfo {
  const base = ARQUITETO_TOOLS.find((item) => item.id === id)
  if (!base) throw new Error(`ferramenta do Arquiteto ausente: ${id}`)
  // As novidades do Arquiteto já são conhecidas aqui: só Polígono e Estrela são novas.
  return { ...base, grupo, nova: false }
}

function nova(
  id: 'poligono' | 'estrela',
  vectorTool: 'polygon' | 'star',
  d: string,
): VisionarioToolInfo {
  const nome = PINTA_VECTOR_TOOL_NAMES[vectorTool]
  return {
    id,
    vectorTool,
    grupo: 'desenhar',
    label: nome.nome,
    tecla: nome.tecla,
    curadoria: vectorTool,
    nova: true,
    tile: '#6D3BF5',
    ink: '#FFFFFF',
    d,
  }
}

/**
 * Todas as ferramentas, em grupos (a prancha 3): Escolher (Escolher V, Pontos A, Mão H), Desenhar
 * (Lápis B, Caneta P, Linha L, Formas U, Polígono Y, Estrela S, Texto T), Cor (Balde G, Degradê,
 * Pegar cor I) e Combinar (Misturar, Apagar E). Nomes e letras do dicionário comum
 * (`PINTA_VECTOR_TOOL_NAMES`); Degradê e Misturar agem na escolha e não têm letra.
 */
export const VISIONARIO_TOOLS: readonly VisionarioToolInfo[] = [
  doArquiteto('escolher', 'escolher'),
  doArquiteto('pontos', 'escolher'),
  doArquiteto('mao', 'escolher'),
  doArquiteto('lapis', 'desenhar'),
  doArquiteto('caneta', 'desenhar'),
  doArquiteto('linha', 'desenhar'),
  doArquiteto('formas', 'desenhar'),
  nova('poligono', 'polygon', 'M12 3l8 6-3 10H7L4 9z'),
  nova('estrela', 'star', 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z'),
  doArquiteto('texto', 'desenhar'),
  doArquiteto('balde', 'cor'),
  doArquiteto('degrade', 'cor'),
  doArquiteto('pegar', 'cor'),
  doArquiteto('misturar', 'combinar'),
  doArquiteto('apagar', 'combinar'),
]

export const GRUPOS_DO_TRILHO: readonly GrupoDoTrilho[] = [
  'escolher',
  'desenhar',
  'cor',
  'combinar',
]

/** No Visionário as Formas de arrastar são só o Retângulo e o Círculo (Polígono e Estrela têm a sua). */
export const FORMAS_DO_VISIONARIO: readonly VectorTool[] = ['rect', 'ellipse']

/** O instrumento do trilho de uma ferramenta do escopo (o atalho de teclado). */
export function visionarioToolFor(tool: VectorTool): VisionarioTool | null {
  if (FORMAS_DO_VISIONARIO.includes(tool)) return 'formas'
  if (tool === 'polygon') return 'poligono'
  if (tool === 'star') return 'estrela'
  return VISIONARIO_TOOLS.find((item) => item.vectorTool === tool && item.tecla)?.id ?? null
}

/** Na aula: a ferramenta aparece só se a professora liberou (Formas: o Retângulo ou o Círculo). */
export function visionarioLiberada(
  info: VisionarioToolInfo,
  liberada: (toolId: string) => boolean,
): boolean {
  if (info.id === 'formas') return FORMAS_DO_VISIONARIO.some((id) => liberada(id))
  return liberada(info.curadoria)
}

/** As novidades já vistas (neste aparelho): a marca some depois da primeira vez. */
export const CHAVE_USADAS_DO_VISIONARIO = 'sz:pinta:visionario:usadas'

export function lerUsadasDoVisionario(): NovidadeDoVisionario[] {
  try {
    const raw = JSON.parse(localStorage.getItem(CHAVE_USADAS_DO_VISIONARIO) ?? '[]') as unknown
    return Array.isArray(raw)
      ? raw.filter((item): item is NovidadeDoVisionario =>
          NOVIDADES_DO_VISIONARIO.includes(item as NovidadeDoVisionario),
        )
      : []
  } catch {
    return []
  }
}

export function gravarUsadasDoVisionario(usadas: readonly NovidadeDoVisionario[]): void {
  try {
    localStorage.setItem(CHAVE_USADAS_DO_VISIONARIO, JSON.stringify([...new Set(usadas)]))
  } catch {
    // Sem armazenamento: a marca volta na próxima vez, nada se perde do desenho.
  }
}

// ── O trabalho no documento ─────────────────────────────────────────────────

export function trabalhoDoVisionario(asset: { visionario?: VisionarioWork }): VisionarioWork {
  return asset.visionario ?? {}
}

/**
 * O desenho com uma parte do trabalho do Visionário trocada, saneado pelo núcleo
 * (`sanitizeVisionarioWork`). Parte `undefined` tira o campo; nada sobrando, o campo some.
 */
export function comVisionario<A extends object>(asset: A, parte: Partial<VisionarioWork>): A {
  const atual = trabalhoDoVisionario(asset as ComCampoVisionario)
  const limpo = sanitizeVisionarioWork({ ...atual, ...parte })
  const { visionario: _antes, ...resto } = asset as A & { visionario?: VisionarioWork }
  return (limpo ? { ...resto, visionario: limpo } : resto) as A
}

const idNovo = (prefixo: string) => novoIdDoArquiteto(prefixo)

// ── A Proposta ──────────────────────────────────────────────────────────────

export function propostaDe(work: VisionarioWork): VisionarioProposta {
  return work.proposta ?? { objetivo: '', publico: '', criterios: [], primeira: [], fora: [] }
}

/** Objetivo e público escritos pela pessoa (fora da aula). */
export function comObjetivoEPublico<A extends object>(
  asset: A,
  objetivo: string,
  publico: string,
): A {
  const proposta = propostaDe(trabalhoDoVisionario(asset as ComCampoVisionario))
  return comVisionario(asset, {
    proposta: {
      ...proposta,
      objetivo: limpar(objetivo, VISIONARIO_WORK_LIMITS.texto),
      publico: limpar(publico, VISIONARIO_WORK_LIMITS.texto),
    },
  })
}

/**
 * Um critério da pessoa na Proposta: o critério do Arquiteto (hipótese, para votar e conferir) e o
 * da Proposta (origem `meu`) com o MESMO id, num desenho só. `null` sem nome ou no teto.
 */
export function novoCriterioNaProposta<A extends DocumentoDaFaixa>(
  asset: A,
  nome: string,
  contexto: ArquitetoContexto | null = null,
): A | null {
  const proposta = propostaDe(trabalhoDoVisionario(asset as ComCampoVisionario))
  if (proposta.criterios.length >= VISIONARIO_WORK_LIMITS.criterios) return null
  const novo = novoCriterio(trabalhoDe(asset), nome, contexto)
  if (!novo) return null
  const comCriterio = comArquiteto(asset, novo.work)
  return comVisionario(comCriterio, {
    proposta: {
      ...proposta,
      criterios: [
        ...proposta.criterios,
        { id: novo.criterio.id, nome: novo.criterio.nome, origem: 'meu' },
      ],
    },
  })
}

/** O id do critério da parte da aula na posição `i` (o mesmo do Molda; não muda entre aberturas). */
export const idDaParte = (i: number) => `parte-${i}`

/**
 * Os critérios da PARTE da aula (`LessonBriefView.criterios`) dentro do documento, como no Molda:
 * na Proposta com origem `parte` e ids `parte-N` (primeiro, na ordem da aula), e no Arquiteto como
 * hipótese sem contexto com o MESMO id, para o Comparar votar, os Contextos conferirem e os testes
 * apontarem para eles. Os critérios da pessoa (`meu`) seguem depois; os do Arquiteto que já existem
 * ficam como estão (estado, evidência). A tela aplica isto ao gravar a Proposta ou um teste na aula
 * (o documento só ganha os critérios na primeira gravação). Na Proposta eles seguem só para ler.
 * Sem parte, ou com tudo já no documento, devolve o MESMO documento.
 */
export function comCriteriosDaParte<A extends DocumentoDaFaixa>(
  asset: A,
  parte: readonly string[] | undefined,
): A {
  if (!parte?.length) return asset
  const proposta = propostaDe(trabalhoDoVisionario(asset))
  const daParte = parte
    .map((nome, i) => ({
      id: idDaParte(i),
      nome: limpar(nome, VISIONARIO_WORK_LIMITS.nome),
      origem: 'parte' as const,
    }))
    .filter((criterio) => criterio.nome !== '')
  const ids = new Set(daParte.map((criterio) => criterio.id))
  const criterios = [
    ...daParte,
    ...proposta.criterios.filter((criterio) => criterio.origem === 'meu' && !ids.has(criterio.id)),
  ].slice(0, VISIONARIO_WORK_LIMITS.criterios)
  const mesmaProposta =
    criterios.length === proposta.criterios.length &&
    criterios.every((criterio, i) => {
      const antes = proposta.criterios[i]
      return (
        antes?.id === criterio.id &&
        antes.nome === criterio.nome &&
        antes.origem === criterio.origem
      )
    })
  const arquiteto = trabalhoDe(asset)
  const antigos = arquiteto.criterios ?? []
  const conhecidos = new Set(antigos.map((criterio) => criterio.id))
  const novos = criterios
    .filter((criterio) => criterio.origem === 'parte' && !conhecidos.has(criterio.id))
    .slice(0, Math.max(0, ARQUITETO_WORK_LIMITS.criterios - antigos.length))
    .map((criterio) => ({
      id: criterio.id,
      nome: criterio.nome.slice(0, ARQUITETO_WORK_LIMITS.nome),
      contexto: null,
      estado: 'hipotese' as const,
      evidencia: '',
      impressao: null,
    }))
  if (mesmaProposta && novos.length === 0) return asset
  const comNoArquiteto = novos.length
    ? comArquiteto(asset, { ...arquiteto, criterios: [...antigos, ...novos] })
    : asset
  return mesmaProposta
    ? comNoArquiteto
    : comVisionario(comNoArquiteto, { proposta: { ...proposta, criterios } })
}

/** Um item novo na primeira versão. `null` vazio ou no teto. */
export function novoItemDaVersao<A extends object>(asset: A, texto: string): A | null {
  const proposta = propostaDe(trabalhoDoVisionario(asset as ComCampoVisionario))
  const limpo = limpar(texto, VISIONARIO_WORK_LIMITS.texto)
  if (!limpo) return null
  if (proposta.primeira.length + proposta.fora.length >= VISIONARIO_WORK_LIMITS.versao) return null
  return comVisionario(asset, {
    proposta: { ...proposta, primeira: [...proposta.primeira, { id: idNovo('i'), texto: limpo }] },
  })
}

/** Leva o item de "primeira versão" para "fora desta versão" (ou o contrário). */
export function trocarItemDeLado<A extends object>(asset: A, itemId: string): A {
  const proposta = propostaDe(trabalhoDoVisionario(asset as ComCampoVisionario))
  const naPrimeira = proposta.primeira.find((item) => item.id === itemId)
  const foraDela = proposta.fora.find((item) => item.id === itemId)
  if (naPrimeira)
    return comVisionario(asset, {
      proposta: {
        ...proposta,
        primeira: proposta.primeira.filter((item) => item.id !== itemId),
        fora: [...proposta.fora, naPrimeira],
      },
    })
  if (foraDela)
    return comVisionario(asset, {
      proposta: {
        ...proposta,
        fora: proposta.fora.filter((item) => item.id !== itemId),
        primeira: [...proposta.primeira, foraDela],
      },
    })
  return asset
}

// ── Marcos ──────────────────────────────────────────────────────────────────

const encontros = (n: number) => Math.min(20, Math.max(1, Math.round(n)))

export function novoMarco<A extends object>(asset: A, nome: string, estimativa: number): A | null {
  const work = trabalhoDoVisionario(asset as ComCampoVisionario)
  const limpo = limpar(nome, VISIONARIO_WORK_LIMITS.nome)
  const marcos = work.marcos ?? []
  if (!limpo || marcos.length >= VISIONARIO_WORK_LIMITS.marcos) return null
  const marco: VisionarioMarco = {
    id: idNovo('m'),
    nome: limpo,
    estimativa: encontros(estimativa),
    real: null,
    estado: 'afazer',
    recado: '',
  }
  return comVisionario(asset, { marcos: [...marcos, marco] })
}

function trocarMarco<A extends object>(
  asset: A,
  id: string,
  muda: (marco: VisionarioMarco) => VisionarioMarco,
): A {
  const marcos = trabalhoDoVisionario(asset as ComCampoVisionario).marcos ?? []
  if (!marcos.some((marco) => marco.id === id)) return asset
  return comVisionario(asset, {
    marcos: marcos.map((marco) => (marco.id === id ? muda(marco) : marco)),
  })
}

/** A fazer → fazendo → feito (o real nasce igual à estimativa) → a fazer de novo. */
export function avancarMarco<A extends object>(asset: A, id: string): A {
  return trocarMarco(asset, id, (marco) =>
    marco.estado === 'afazer'
      ? { ...marco, estado: 'fazendo' }
      : marco.estado === 'fazendo'
        ? { ...marco, estado: 'feito', real: marco.real ?? marco.estimativa }
        : { ...marco, estado: 'afazer', real: null },
  )
}

/** O que o marco feito levou de verdade, um encontro a mais ou a menos. */
export function ajustarReal<A extends object>(asset: A, id: string, passo: 1 | -1): A {
  return trocarMarco(asset, id, (marco) =>
    marco.estado === 'feito'
      ? { ...marco, real: encontros((marco.real ?? marco.estimativa) + passo) }
      : marco,
  )
}

/** Renegociar: a estimativa nova e o recado para quem depende da entrega. `null` sem recado. */
export function renegociarMarco<A extends object>(
  asset: A,
  id: string,
  estimativa: number,
  recado: string,
): A | null {
  const limpo = limpar(recado, VISIONARIO_WORK_LIMITS.texto)
  if (!limpo) return null
  return trocarMarco(asset, id, (marco) => ({
    ...marco,
    estimativa: encontros(estimativa),
    recado: limpo,
  }))
}

// ── Testes com pessoas ──────────────────────────────────────────────────────

/** Quanto tempo o "Mostrar por 5 s" mostra o desenho (os testes encurtam). */
export const MOSTRAR_POR = { ms: 5000 }

export interface CamposDoTeste {
  quem: string
  pergunta: VisionarioPergunta
  texto: string
  entendeu: string
  bate: VisionarioBate | null
  barreira: string
  criterio: string
}

/** O rótulo de quem testou: curto, nunca o nome (a tela pede um rótulo; aqui só o teto). */
export function rotuloDeQuem(quem: string): string {
  return limpar(quem, VISIONARIO_WORK_LIMITS.quem) || 'Uma pessoa'
}

/** Um registro novo (sem dado pessoal). O consentimento é da tela; nunca vai ao documento. */
export function novoTeste<A extends object>(
  asset: A,
  campos: CamposDoTeste,
  em: string,
): { ok: true; asset: A } | { ok: false; motivo: 'incompleto' | 'cheio' } {
  const work = trabalhoDoVisionario(asset as ComCampoVisionario)
  const testes = work.testes ?? []
  const entendeu = limpar(campos.entendeu, VISIONARIO_WORK_LIMITS.texto)
  if (!entendeu || !campos.bate) return { ok: false, motivo: 'incompleto' }
  if (testes.length >= VISIONARIO_WORK_LIMITS.testes) return { ok: false, motivo: 'cheio' }
  const teste: VisionarioTeste = {
    id: idNovo('t'),
    quem: rotuloDeQuem(campos.quem),
    pergunta: campos.pergunta,
    texto: limpar(campos.texto, VISIONARIO_WORK_LIMITS.texto),
    entendeu,
    bate: campos.bate,
    barreira: limpar(campos.barreira, VISIONARIO_WORK_LIMITS.texto),
    criterio: campos.criterio,
    em,
  }
  return { ok: true, asset: comVisionario(asset, { testes: [...testes, teste] }) }
}

/**
 * "Virar decisão": os testes viram uma decisão no diário do Arquiteto (o critério do teste com
 * barreira, senão o primeiro da Proposta), num desenho só. `null` sem testes ou sem critério.
 */
export function decisaoDosTestes<A extends DocumentoDaFaixa>(
  asset: A,
  resumo: { entenderam: number; validos: number; barreiras: readonly string[] },
  em: string,
): A | null {
  const visionario = trabalhoDoVisionario(asset as ComCampoVisionario)
  const testes = visionario.testes ?? []
  const arquiteto: ArquitetoWork = trabalhoDe(asset)
  const ids = new Set((arquiteto.criterios ?? []).map((item) => item.id))
  const doTeste = testes.find((teste) => teste.barreira && ids.has(teste.criterio))?.criterio
  const criterio = doTeste ?? arquiteto.criterios?.[0]?.id ?? ''
  if (!testes.length || !criterio) return null
  const next = novaDecisao(
    arquiteto,
    {
      decidi: V.decidiDoTeste,
      criterio,
      vi: V.viDoTeste(resumo.entenderam, resumo.validos, resumo.barreiras.join(' ')),
      aberto: V.abertoDoTeste,
    },
    em,
  )
  return next ? comArquiteto(asset, next) : null
}

// ── Intenções ───────────────────────────────────────────────────────────────

/** A intenção guardada por chave (o id da animação; o id do desenho para a intenção do todo). */
export function comIntencao<A extends object>(asset: A, chave: string, texto: string): A {
  const intencoes = { ...(trabalhoDoVisionario(asset as ComCampoVisionario).intencoes ?? {}) }
  const limpo = limpar(texto, VISIONARIO_WORK_LIMITS.nome)
  if (limpo) intencoes[chave] = limpo
  else delete intencoes[chave]
  return comVisionario(asset, { intencoes })
}

// ── Licenças, "o que mudei", limites e aprender ─────────────────────────────

export function comLicenca<A extends object>(
  asset: A,
  refId: string,
  licenca: VisionarioLicenca,
): A {
  const licencas = { ...(trabalhoDoVisionario(asset as ComCampoVisionario).licencas ?? {}) }
  if (licencas[refId] === licenca) return asset
  licencas[refId] = licenca
  return comVisionario(asset, { licencas })
}

export function comMudei<A extends object>(asset: A, refId: string, texto: string): A {
  const mudei = { ...(trabalhoDoVisionario(asset as ComCampoVisionario).mudei ?? {}) }
  const limpo = limpar(texto, VISIONARIO_WORK_LIMITS.texto)
  if ((mudei[refId] ?? '') === limpo) return asset
  if (limpo) mudei[refId] = limpo
  else delete mudei[refId]
  return comVisionario(asset, { mudei })
}

function comItens<A extends object>(
  asset: A,
  campo: 'limites' | 'aprender',
  textos: readonly string[],
  max: number,
): A | null {
  const atuais = trabalhoDoVisionario(asset as ComCampoVisionario)[campo] ?? []
  const vistos = new Set(atuais.map((item) => item.texto.toLowerCase()))
  const novos: VisionarioItem[] = []
  for (const texto of textos) {
    const limpo = limpar(texto, VISIONARIO_WORK_LIMITS.texto)
    if (!limpo || vistos.has(limpo.toLowerCase())) continue
    if (atuais.length + novos.length >= max) break
    vistos.add(limpo.toLowerCase())
    novos.push({ id: idNovo(campo === 'limites' ? 'l' : 'a'), texto: limpo })
  }
  if (!novos.length) return null
  const lista = [...atuais, ...novos]
  return comVisionario(asset, campo === 'limites' ? { limites: lista } : { aprender: lista })
}

export const novoLimite = <A extends object>(asset: A, texto: string) =>
  comItens(asset, 'limites', [texto], VISIONARIO_WORK_LIMITS.limites)

export const novoAprender = <A extends object>(asset: A, texto: string) =>
  comItens(asset, 'aprender', [texto], VISIONARIO_WORK_LIMITS.aprender)

export function tirarLimite<A extends object>(asset: A, id: string): A {
  const limites = trabalhoDoVisionario(asset as ComCampoVisionario).limites ?? []
  return comVisionario(asset, { limites: limites.filter((item) => item.id !== id) })
}

/** "Trazer do que registrei": as barreiras dos testes e o que ficou fora da versão. */
export function limitesDoQueRegistrei<A extends object>(asset: A): A | null {
  const work = trabalhoDoVisionario(asset as ComCampoVisionario)
  const barreiras = (work.testes ?? []).map((teste) => teste.barreira).filter(Boolean)
  const fora = (work.proposta?.fora ?? []).map((item) => item.texto)
  return comItens(asset, 'limites', [...barreiras, ...fora], VISIONARIO_WORK_LIMITS.limites)
}

// ── Protótipo e arte final ──────────────────────────────────────────────────

export type FaseDoDesenho = 'prototipo' | 'arte'

/** Sem fase escrita, o desenho começa no protótipo (antes da arte). */
export function faseDe(work: VisionarioWork): FaseDoDesenho {
  return work.fase ?? 'prototipo'
}

/**
 * "Passar para a arte final": guarda o desenho de agora na versão "Protótipo" e grava a fase e a
 * versão, num desenho só (um commit). `null` quando a versão não cabe.
 */
export function passarParaArte<A extends DesenhoComCamadas>(
  asset: A,
  options: { now: number; id: string },
): A | null {
  const salvo = saveVectorVersion(asset, {
    name: V.nomeDoPrototipo,
    now: options.now,
    id: options.id,
    why: V.porqueDoPrototipo,
  })
  if (!salvo) return null
  return comVisionario(salvo, { fase: 'arte', prototipoVersao: options.id })
}

/** De volta ao protótipo: só a fase (o desenho não muda; a arte segue nele). */
export function voltarAoPrototipo<A extends object>(asset: A): A {
  return comVisionario(asset, { fase: 'prototipo' })
}

// ── Custo ───────────────────────────────────────────────────────────────────

/** Os pontos de uma forma (as âncoras editáveis; a linha tem 2; texto e figura, nenhum). */
export function pontosDaForma(shape: VectorShape): number {
  if (shape.type === 'line') return 2
  if (shape.type === 'text' || shape.type === 'image') return 0
  return toEditablePath(shape)?.nodes.length ?? 0
}

export interface CustoDoDesenho {
  formas: number
  pontos: number
}

/** Formas e pontos de TODOS os quadros (o que o arquivo carrega). */
export function custoDoDesenho(asset: DesenhoComCamadas): CustoDoDesenho {
  let formas = 0
  let pontos = 0
  for (const frame of quadrosDoDesenho(asset)) {
    for (const shape of frame) {
      formas += 1
      pontos += pontosDaForma(shape)
    }
  }
  return { formas, pontos }
}

/** O peso do `.pinta.json` deste desenho, em bytes (`null` se não deu para medir). */
export function pesoDoArquivo(asset: DesenhoComCamadas): number | null {
  try {
    return new TextEncoder().encode(assetToJson(asset)).byteLength
  } catch {
    return null
  }
}

/** O peso de um retrato de versão (para comparar A e B pela mesma régua). */
export function pesoDoRetrato(snapshot: PintaVectorVersionSnapshot): number {
  return new TextEncoder().encode(JSON.stringify(snapshot)).byteLength
}

/** "40 KB" a partir de bytes (uma casa abaixo de 10). */
export function kbEmTexto(bytes: number): string {
  const kb = bytes / 1024
  const texto =
    kb < 10 ? (Math.round(kb * 10) / 10).toString().replace('.', ',') : `${Math.round(kb)}`
  return `${texto} KB`
}

/**
 * A meta de peso da Proposta: o primeiro critério que fala em KB ("Até 40 KB por personagem").
 * Devolve o índice do critério e a meta em bytes; `null` sem meta.
 */
export function metaDePeso(nomes: readonly string[]): { indice: number; bytes: number } | null {
  for (const [indice, nome] of nomes.entries()) {
    const achado = /(\d+(?:[.,]\d+)?)\s*kb\b/i.exec(nome)
    if (!achado?.[1]) continue
    const kb = Number(achado[1].replace(',', '.'))
    if (Number.isFinite(kb) && kb > 0) return { indice, bytes: Math.round(kb * 1024) }
  }
  return null
}

/** O voto medido do peso: as duas na meta = empate; uma só na meta = ela; nenhuma = a mais leve. */
export function notaDoPeso(a: number, b: number, meta: number): 'A' | 'B' | 'E' {
  const aOk = a <= meta
  const bOk = b <= meta
  if (aOk && bOk) return 'E'
  if (aOk) return 'A'
  if (bOk) return 'B'
  return a === b ? 'E' : a < b ? 'A' : 'B'
}

/**
 * Simplificar curvas: a decimação do pincel (`smoothPath`, Ramer-Douglas-Peucker + Catmull-Rom)
 * em cada traço de todos os quadros. Retângulos, círculos, polígonos e textos não mudam. O MESMO
 * desenho quando não há o que simplificar.
 */
export function simplificarDesenho<A extends DesenhoComCamadas>(asset: A, epsilon = 1.5): A {
  return emTodosOsQuadros(asset, (frame) => {
    let mudou = false
    const next = frame.map((shape) => {
      if (shape.type !== 'path' || shape.locked === true) return shape
      const ep = toEditablePath(shape)
      const simples = ep ? smoothPath(ep, epsilon) : null
      if (!simples || simples.nodes.length >= (ep?.nodes.length ?? 0)) return shape
      const feito = fromEditablePath(shape, simples)
      if (feito === shape) return shape
      mudou = true
      return feito
    })
    return mudou ? next : frame
  })
}

/** Como usar: os estados do personagem em palavras ("Parado e Andando"). */
export function estadosEmPalavras(nomes: readonly string[]): string {
  if (nomes.length <= 1) return nomes[0] ?? ''
  return `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`
}

/** O teto de critérios que a tela ainda aceita (o do Arquiteto e o da Proposta). */
export function cabeCriterio(asset: DesenhoComCamadas): boolean {
  const proposta = propostaDe(trabalhoDoVisionario(asset as ComCampoVisionario))
  return (
    proposta.criterios.length < VISIONARIO_WORK_LIMITS.criterios &&
    (trabalhoDe(asset).criterios ?? []).length < ARQUITETO_WORK_LIMITS.criterios
  )
}
