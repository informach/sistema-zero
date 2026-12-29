/**
 * As contas PURAS do Molda do Visionário (18/12/2026, canvas "Pinta e Molda para o Visionário"): a
 * única API das contas da tela (o hook e as partes só chamam daqui). Metros pela escala do projeto,
 * medidas pelo uso contra a Guardiã, o que cresce ao escalar, o pivô no mundo, as cotas, o custo, a
 * meta escrita na Proposta e a Proposta da parte da aula. Nada de React, nada de palco.
 *
 * As regras comuns ao Pinta e ao Molda (metros, crescer, testes) moram no núcleo
 * (`@sistemazero/core/creations/visionario-work`); aqui só o que depende do documento do Molda.
 */
import {
  ARQUITETO_WORK_LIMITS,
  type ArquitetoCriterio,
} from '@sistemazero/core/creations/arquiteto-work'
import {
  crescerPor,
  metrosDe,
  VISIONARIO_ESCALA_PADRAO,
  VISIONARIO_ESCALAS,
  VISIONARIO_WORK_LIMITS,
  type VisionarioCota,
  type VisionarioCriterio,
  type VisionarioEscala,
  type VisionarioProposta,
  type VisionarioWork,
} from '@sistemazero/core/creations/visionario-work'
import type { LessonBriefView } from '@sistemazero/core/learning/lesson-brief'
import type {
  InventorVistaId,
  VisionarioProjecaoId,
  VisionarioTarefaId,
  VisionarioTestarId,
  VisionarioVistaCartaoId,
} from '../../../../core/faiscaSceneCopy'
import type { Vec3 } from '../../../../core/model'
import type { Bounds } from '../../../../model/transform'
import { patchSceneArquitetoWork } from '../../../../scene/arquitetoFormat'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { indexSceneDocument } from '../../../../scene/documentIndex'
import { transformPoint } from '../../../../scene/matrix'
import { sceneNodePivot } from '../../../../scene/pivot'
import { scenePieceBounds } from '../../../../scene/placement'
import { patchSceneVisionarioWork } from '../../../../scene/visionarioFormat'
import { ARQUITETO_BLOCK, arquitetoBounds } from './arquitetoScene'

export const VISIONARIO_TAREFAS: readonly VisionarioTarefaId[] = [
  'montar',
  'escala',
  'vistas',
  'pintar',
  'animar',
  'testar',
]
export const VISIONARIO_TESTAR: readonly VisionarioTestarId[] = ['pessoas', 'custo', 'coerencia']
export const VISIONARIO_PROJECOES: readonly VisionarioProjecaoId[] = ['iso', 'conica']
export const VISIONARIO_VISTAS_CARTAO: readonly VisionarioVistaCartaoId[] = [
  'iso',
  'conica',
  'frente',
  'lado',
  'cima',
]
/** Escalar o modelo inteiro: ×1 (só olhar), ×1,5 e ×2. */
export const VISIONARIO_FATORES = [1, 1.5, 2] as const
export type VisionarioFator = (typeof VISIONARIO_FATORES)[number]
export const VISIONARIO_EIXOS = ['x', 'y', 'z'] as const
/** Um bloco = 2 unidades do palco (a casa da mesa). */
export const VISIONARIO_BLOCK = ARQUITETO_BLOCK
/** As cotas ficam um pouco para fora da peça (meio bloco de folga não esconde a medida). */
const COTA_FOLGA = 0.3

/** A escala do projeto (metros por bloco), ou a de partida. */
export function visionarioEscalaDe(work: VisionarioWork | undefined): VisionarioEscala {
  const escala = work?.escala
  return VISIONARIO_ESCALAS.find((e) => e === escala) ?? VISIONARIO_ESCALA_PADRAO
}

/** Número com duas casas, vírgula e o sinal de menos ("−0,40"); o zero nunca leva sinal. */
export function visionarioNumero(valor: number, casas = 2): string {
  const r = Number(valor.toFixed(casas))
  const v = Object.is(r, -0) || r === 0 ? 0 : r
  return `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(casas).replace('.', ',')}`
}

/** Uma medida em metros ("1,60 m", "−0,40 m"); `m²` e `m³` para área e volume. */
export function visionarioMetros(valor: number, unidade: 'm' | 'm²' | 'm³' = 'm'): string {
  return `${visionarioNumero(valor)} ${unidade}`
}

/** Unidades do palco em metros (2 unidades = 1 bloco = `escala` metros). */
export function visionarioUnidadesEmMetros(unidades: number, escala: VisionarioEscala): number {
  return metrosDe(unidades / VISIONARIO_BLOCK, escala)
}

/** Os números do referencial do Arquiteto (em blocos) em metros; o giro segue em graus. */
export function visionarioNumerosEmMetros(
  numeros: { x: number; y: number; z: number; giro: number } | null,
  escala: VisionarioEscala,
): string[] | null {
  if (!numeros) return null
  return [
    visionarioMetros(metrosDe(numeros.x, escala)),
    visionarioMetros(metrosDe(numeros.y, escala)),
    visionarioMetros(metrosDe(numeros.z, escala)),
    `${numeros.giro}°`,
  ]
}

/** A Guardiã ao lado tem 2 blocos: a altura dela em metros na escala do projeto. */
export function visionarioGuardiaMetros(escala: VisionarioEscala): number {
  return metrosDe(2, escala)
}

export interface VisionarioDimensoes {
  altura: number
  largura: number
  fundo: number
}

const dimensoes = (b: Bounds, escala: VisionarioEscala): VisionarioDimensoes => ({
  altura: visionarioUnidadesEmMetros(b.max[1] - b.min[1], escala),
  largura: visionarioUnidadesEmMetros(b.max[0] - b.min[0], escala),
  fundo: visionarioUnidadesEmMetros(b.max[2] - b.min[2], escala),
})

const pecasDe = (doc: MoldaSceneDocument) =>
  doc.nodes.filter((node) => node.kind === 'mesh').map((node) => node.id)

/** Os limites do modelo inteiro (só as peças), ou `null` sem nada. */
export function visionarioModeloBounds(doc: MoldaSceneDocument): Bounds | null {
  return arquitetoBounds(doc, pecasDe(doc))
}

/** As medidas pelo uso: a Guardiã, a escolhida (se houver) e o modelo inteiro, em metros. */
export function visionarioMedidas(
  doc: MoldaSceneDocument,
  pieceId: string | null,
  escala: VisionarioEscala,
): {
  guardia: number
  escolhida: VisionarioDimensoes | null
  modelo: VisionarioDimensoes | null
} {
  const escolhida = pieceId ? arquitetoBounds(doc, [pieceId]) : null
  const modelo = visionarioModeloBounds(doc)
  return {
    guardia: visionarioGuardiaMetros(escala),
    escolhida: escolhida ? dimensoes(escolhida, escala) : null,
    modelo: modelo ? dimensoes(modelo, escala) : null,
  }
}

/** A Guardiã passa por uma abertura dessa altura? A diferença em metros (positiva = folga). */
export function visionarioFolga(
  alturaMetros: number,
  escala: VisionarioEscala,
): { tipo: 'folga' | 'raspando' | 'naoPassa'; metros: number } {
  const dif = alturaMetros - visionarioGuardiaMetros(escala)
  if (Math.abs(dif) < 0.005) return { tipo: 'raspando', metros: 0 }
  return dif > 0 ? { tipo: 'folga', metros: dif } : { tipo: 'naoPassa', metros: -dif }
}

/**
 * O que muda ao escalar o modelo inteiro por `fator`: a largura (comprimento ×k), a área da frente
 * (largura × altura, ×k²) e o volume das peças (a soma das caixas de cada peça, ×k³), em metros na
 * escala do projeto. `null` sem peça. Os triângulos não mudam.
 */
export function visionarioCrescer(
  doc: MoldaSceneDocument,
  escala: VisionarioEscala,
  fator: number,
): {
  vezes: { comprimento: number; area: number; volume: number }
  comprimento: number
  area: number
  volume: number
} | null {
  const modelo = visionarioModeloBounds(doc)
  if (!modelo) return null
  const d = dimensoes(modelo, escala)
  let volume = 0
  try {
    for (const peca of scenePieceBounds(doc)) {
      const p = dimensoes(peca.bounds, escala)
      volume += p.altura * p.largura * p.fundo
    }
  } catch {
    volume = d.altura * d.largura * d.fundo
  }
  const vezes = crescerPor(fator)
  return {
    vezes,
    comprimento: d.largura * vezes.comprimento,
    area: d.largura * d.altura * vezes.area,
    volume: volume * vezes.volume,
  }
}

/** Os ids de cima do modelo (o que escalar o modelo inteiro move junto). */
export function visionarioRaizes(doc: MoldaSceneDocument): string[] {
  return doc.nodes.filter((node) => node.parentId === null).map((node) => node.id)
}

/** O pivô da peça no mundo (o ponto vermelho do palco), ou `null`. */
export function visionarioPivoMundo(doc: MoldaSceneDocument, id: string): Vec3 | null {
  const node = doc.nodes.find((entry) => entry.id === id)
  if (node?.kind !== 'mesh') return null
  try {
    const world = indexSceneDocument(doc).scene.worldMatrices.get(id)
    return world ? transformPoint(world, sceneNodePivot(node)) : null
  } catch {
    return null
  }
}

/** Um ponto do mundo em metros, com o zero no centro da mesa (o referencial do mundo). */
export function visionarioPontoEmMetros(
  ponto: Vec3,
  escala: VisionarioEscala,
): [string, string, string] {
  return [
    visionarioMetros(visionarioUnidadesEmMetros(ponto[0], escala)),
    visionarioMetros(visionarioUnidadesEmMetros(ponto[1], escala)),
    visionarioMetros(visionarioUnidadesEmMetros(ponto[2], escala)),
  ]
}

export interface VisionarioCotaNaTela {
  cota: VisionarioCota
  from: Vec3
  to: Vec3
  metros: number
  rotulo: string
}

/**
 * A linha de uma cota: a largura na frente da base, a altura no canto da frente à direita e o fundo
 * no canto de baixo à direita, um pouco para fora da peça. `null` quando a peça saiu do modelo.
 */
export function visionarioCotaLinha(
  doc: MoldaSceneDocument,
  cota: VisionarioCota,
  escala: VisionarioEscala,
): VisionarioCotaNaTela | null {
  const b = arquitetoBounds(doc, [cota.peca])
  if (!b) return null
  const [x0, y0, z0] = b.min
  const [x1, y1, z1] = b.max
  const f = COTA_FOLGA
  const [from, to]: [Vec3, Vec3] =
    cota.eixo === 'x'
      ? [
          [x0, y0, z1 + f],
          [x1, y0, z1 + f],
        ]
      : cota.eixo === 'y'
        ? [
            [x1 + f, y0, z1],
            [x1 + f, y1, z1],
          ]
        : [
            [x1 + f, y0, z0],
            [x1 + f, y0, z1],
          ]
  const eixo = cota.eixo === 'x' ? 0 : cota.eixo === 'y' ? 1 : 2
  const metros = visionarioUnidadesEmMetros(b.max[eixo] - b.min[eixo], escala)
  return { cota, from, to, metros, rotulo: visionarioMetros(metros) }
}

/** As cotas que ainda têm peça, desenhadas. */
export function visionarioCotas(
  doc: MoldaSceneDocument,
  cotas: readonly VisionarioCota[],
  escala: VisionarioEscala,
): VisionarioCotaNaTela[] {
  return cotas.flatMap((cota) => {
    const linha = visionarioCotaLinha(doc, cota, escala)
    return linha ? [linha] : []
  })
}

/** O custo do modelo no jogo: triângulos (espelhos incluídos) e peças. */
export function visionarioCusto(doc: MoldaSceneDocument): { triangulos: number; pecas: number } {
  let triangulos = 0
  try {
    triangulos = indexSceneDocument(doc).triangleCount
  } catch {
    triangulos = 0
  }
  return { triangulos, pecas: pecasDe(doc).length }
}

const numeroEscrito = (texto: string) => Number(texto.replace(/[.\s]/g, ''))

/**
 * A meta de custo escrita num critério da Proposta ("até 600 triângulos", "até 200 KB"). A primeira
 * de cada tipo vale; sem número, `null`.
 */
export function visionarioMetas(criterios: readonly string[]): {
  triangulos: number | null
  kb: number | null
} {
  let triangulos: number | null = null
  let kb: number | null = null
  for (const texto of criterios) {
    const t = /(\d[\d.\s]*\d|\d)\s*tri[âa]ngulos/i.exec(texto)
    if (t && triangulos === null) triangulos = numeroEscrito(t[1]!)
    const k = /(\d[\d.\s]*\d|\d)\s*kb\b/i.exec(texto)
    if (k && kb === null) kb = numeroEscrito(k[1]!)
  }
  return { triangulos, kb }
}

/** O id do critério da parte da aula na posição `i` (os da aula não mudam de id entre aberturas). */
export const visionarioIdDaParte = (i: number) => `parte-${i}`

/**
 * A Proposta como a tela mostra e grava. Na aula, com a Proposta da parte: o objetivo, o público e
 * os critérios dela (origem `parte`, só para ler) e, depois, os critérios da pessoa (`meu`) que já
 * estão no documento. Fora da aula (ou sem a Proposta da parte), a do documento.
 *
 * Um critério é UM só nas duas listas (como no Pinta): os critérios do Arquiteto que ainda não estão
 * na Proposta (o "Outro critério" das Decisões, um documento da faixa de antes) entram nela como da
 * pessoa, com o MESMO id. Sem parte e sem critério de fora, devolve a mesma Proposta.
 */
export function visionarioPropostaNaTela(
  proposta: VisionarioProposta | undefined,
  parte: LessonBriefView | undefined,
  doArquiteto: readonly { id: string; nome: string }[] = [],
): VisionarioProposta {
  const base: VisionarioProposta = proposta ?? {
    objetivo: '',
    publico: '',
    criterios: [],
    primeira: [],
    fora: [],
  }
  const daParte: VisionarioCriterio[] = parte
    ? parte.criterios.map((nome, i) => ({
        id: visionarioIdDaParte(i),
        nome: nome.slice(0, VISIONARIO_WORK_LIMITS.nome),
        origem: 'parte',
      }))
    : []
  const criterios = parte
    ? [
        ...daParte,
        ...base.criterios.filter((c) => c.origem === 'meu' && !daParte.some((p) => p.id === c.id)),
      ]
    : base.criterios
  const ids = new Set(criterios.map((c) => c.id))
  const deFora: VisionarioCriterio[] = doArquiteto
    .filter((c) => !ids.has(c.id))
    .map((c) => ({ id: c.id, nome: c.nome.slice(0, VISIONARIO_WORK_LIMITS.nome), origem: 'meu' }))
  if (!parte && !deFora.length) return base
  return {
    ...base,
    ...(parte
      ? {
          objetivo: parte.objetivo.slice(0, VISIONARIO_WORK_LIMITS.texto),
          publico: parte.publico.slice(0, VISIONARIO_WORK_LIMITS.texto),
        }
      : {}),
    criterios: [...criterios, ...deFora].slice(0, VISIONARIO_WORK_LIMITS.criterios),
  }
}

/**
 * Grava a Proposta e garante cada critério dela como critério do Arquiteto com o MESMO id (hipótese,
 * sem vista), no MESMO documento: as Alternativas votam nele, as Decisões apontam para ele e os
 * testes também. Os critérios do Arquiteto que já existem ficam como estão (estado, evidência). Os
 * da parte da aula (`parte-N`) entram também, para poderem ser votados.
 */
export function visionarioComProposta(
  doc: MoldaSceneDocument,
  proposta: VisionarioProposta,
): MoldaSceneDocument {
  const antigos = doc.arquiteto?.criterios ?? []
  const ids = new Set(antigos.map((c) => c.id))
  const novos: ArquitetoCriterio[] = proposta.criterios
    .filter((c) => !ids.has(c.id))
    .map((c) => ({
      id: c.id,
      nome: c.nome.slice(0, ARQUITETO_WORK_LIMITS.nome),
      contexto: null,
      estado: 'hipotese',
      evidencia: '',
      impressao: null,
    }))
  const comArquiteto = novos.length
    ? patchSceneArquitetoWork(doc, { criterios: [...antigos, ...novos] })
    : doc
  return patchSceneVisionarioWork(comArquiteto, { proposta })
}

/** Quantos critérios o Arquiteto teria depois de gravar esta Proposta (o teto dele é 12). */
export function visionarioCriteriosDepois(
  doc: MoldaSceneDocument,
  proposta: VisionarioProposta,
): number {
  const ids = new Set((doc.arquiteto?.criterios ?? []).map((c) => c.id))
  for (const c of proposta.criterios) ids.add(c.id)
  return ids.size
}

/**
 * Tira um critério da pessoa das DUAS listas (a Proposta e o Arquiteto), num documento só. Os da
 * parte da aula não saem.
 */
export function visionarioSemCriterio(
  doc: MoldaSceneDocument,
  proposta: VisionarioProposta,
  id: string,
): MoldaSceneDocument {
  if (!proposta.criterios.some((c) => c.id === id && c.origem === 'meu')) return doc
  const semNoArquiteto = patchSceneArquitetoWork(doc, {
    criterios: (doc.arquiteto?.criterios ?? []).filter((c) => c.id !== id),
  })
  return patchSceneVisionarioWork(semNoArquiteto, {
    proposta: { ...proposta, criterios: proposta.criterios.filter((c) => c.id !== id) },
  })
}

/** Qual cartão de vista vale agora: a perspectiva vira a projeção escolhida; as 4 vistas, nenhum. */
export function visionarioCartaoAtual(
  vista: InventorVistaId,
  projecao: VisionarioProjecaoId,
): VisionarioVistaCartaoId | null {
  if (vista === 'quatro') return null
  if (vista === 'perspectiva') return projecao
  return vista
}

/** Um id novo que não repete os de uma lista (o mesmo jeito do Arquiteto: prefixo + número). */
export function visionarioNovoId(prefixo: string, existentes: readonly { id: string }[]): string {
  const usados = new Set(existentes.map((entry) => entry.id))
  for (let i = existentes.length + 1; ; i++) {
    const id = `${prefixo}${i}`
    if (!usados.has(id)) return id
  }
}

/** Texto aparado, num espaço só e no teto (o saneador do núcleo confere de novo). */
export function visionarioLimpar(
  texto: string,
  max: number = VISIONARIO_WORK_LIMITS.texto,
): string {
  return texto.replace(/\s+/g, ' ').trim().slice(0, max)
}
