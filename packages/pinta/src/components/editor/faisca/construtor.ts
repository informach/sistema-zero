/**
 * O que o Pinta do Construtor guarda fora do desenho e o que ele confere sozinho (proposta de
 * 17/12/2026, prancha 2 do canvas). Sem React.
 *
 * ⭐ Sem formato novo além das camadas e das versões: as "cores do projeto", o Plano, o "O que
 * muda" de cada animação e as conferências que a criança marca ficam NESTE APARELHO
 * (`localStorage`), como o `InventorPartes` do Estúdio. Perder isso não perde desenho.
 */
import { COPY } from '../../../core/copy'
import type { PintaVectorVersion, VectorFrame } from '../../../core/project'
import { boundsCenter, boundsUnion, shapeBounds } from '../../../vector/geometry'
import { type CamadaVista, type DesenhoComCamadas, quadrosDoDesenho } from './camadas'

/** As chaves de cada coisa guardada neste aparelho. */
export const CHAVES = {
  coresDoProjeto: (dono: string) => `sz:pinta:cores-projeto:${dono}`,
  plano: (assetId: string) => `sz:pinta:plano:${assetId}`,
  conferir: (assetId: string) => `sz:pinta:conferir:${assetId}`,
  oQueMuda: (assetId: string) => `sz:pinta:o-que-muda:${assetId}`,
} as const

/** Até quatro cores do projeto (o canvas). */
export const CORES_DO_PROJETO_MAX = 4

export function lerLocal<T>(chave: string, valido: (valor: unknown) => valor is T, padrao: T): T {
  try {
    if (typeof localStorage === 'undefined') return padrao
    const texto = localStorage.getItem(chave)
    if (texto === null) return padrao
    const valor: unknown = JSON.parse(texto)
    return valido(valor) ? valor : padrao
  } catch {
    return padrao
  }
}

export function gravarLocal(chave: string, valor: unknown): void {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    // Aparelho sem espaço ou sem armazenamento: a tela segue, só não lembra depois.
  }
}

const HEX = /^#[0-9a-fA-F]{6}$/

export function ehListaDeCores(valor: unknown): valor is string[] {
  return Array.isArray(valor) && valor.every((item) => typeof item === 'string' && HEX.test(item))
}

/** Guarda a cor no fim (sem repetir) e fica com as quatro mais novas. */
export function guardarCorDoProjeto(cores: readonly string[], cor: string): string[] {
  const hex = cor.toLowerCase()
  if (!HEX.test(hex)) return [...cores]
  if (cores.some((item) => item.toLowerCase() === hex)) return [...cores]
  return [...cores, hex].slice(-CORES_DO_PROJETO_MAX)
}

// ── Plano ───────────────────────────────────────────────────────────────────

export type EtapaDoPlano = 0 | 1 | 2
export interface ItemDoPlano {
  id: string
  nome: string
  etapa: EtapaDoPlano
}

export function ehPlano(valor: unknown): valor is ItemDoPlano[] {
  return (
    Array.isArray(valor) &&
    valor.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as ItemDoPlano).id === 'string' &&
        typeof (item as ItemDoPlano).nome === 'string' &&
        [0, 1, 2].includes((item as ItemDoPlano).etapa),
    )
  )
}

/**
 * O plano de agora: com as partes da missão do Pensa, uma linha por parte (a etapa guardada neste
 * aparelho, ou Fazer); sem elas, a lista que a criança criou.
 */
export function planoComPartes(
  guardado: readonly ItemDoPlano[],
  partes: readonly { id: string; name: string }[] | undefined,
): ItemDoPlano[] {
  if (!partes || partes.length === 0) return [...guardado]
  return partes.map((parte) => ({
    id: parte.id,
    nome: parte.name,
    etapa: guardado.find((item) => item.id === parte.id)?.etapa ?? 0,
  }))
}

/** Fazer → Fazendo → Feito → Fazer. */
export function proximaEtapa(etapa: EtapaDoPlano): EtapaDoPlano {
  return ((etapa + 1) % 3) as EtapaDoPlano
}

// ── Conferir ────────────────────────────────────────────────────────────────

export interface MarcasDaCrianca {
  cenario: boolean
  fora: boolean
}

export function ehMarcas(valor: unknown): valor is MarcasDaCrianca {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    typeof (valor as MarcasDaCrianca).cenario === 'boolean' &&
    typeof (valor as MarcasDaCrianca).fora === 'boolean'
  )
}

/** Mesmo dia do calendário, no horário do aparelho. */
export function mesmoDia(a: number, b: number): boolean {
  const da = new Date(a)
  const db = new Date(b)
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  )
}

export function versaoDeHoje(versions: readonly PintaVectorVersion[] | undefined, agora: number) {
  return (versions ?? []).some((version) => mesmoDia(version.createdAt, agora))
}

export function camadasComNome(camadas: readonly CamadaVista[]): boolean {
  return camadas.length > 0 && camadas.every((camada) => !camada.semNome)
}

function centroDoQuadro(frame: VectorFrame): { x: number; y: number } | null {
  const visiveis = frame.filter((shape) => shape.hidden !== true)
  if (visiveis.length === 0) return null
  return boundsCenter(boundsUnion(visiveis.map(shapeBounds)))
}

/**
 * "A animação volta ao começo sem pulo", a régua da ferramenta: em toda animação com dois ou mais
 * quadros, o centro do que aparece no ÚLTIMO quadro fica perto do centro do PRIMEIRO (até um
 * oitavo do lado menor do quadro). É o pulo que se vê ao repetir; mudanças pequenas no meio
 * (pernas, braços) não contam. Animação de um quadro só (uma pose) passa. O cenário não tem
 * animação: `null` (o item nem aparece).
 */
export function animacaoVoltaAoComeco(asset: DesenhoComCamadas): boolean | null {
  if (asset.kind !== 'vector-sprite') return null
  const limite = Math.min(asset.frameWidth, asset.frameHeight) / 8
  return asset.animations.every((animation) => {
    const frames = animation.frames as VectorFrame[]
    if (frames.length < 2) return true
    const primeiro = centroDoQuadro(frames[0] as VectorFrame)
    const ultimo = centroDoQuadro(frames[frames.length - 1] as VectorFrame)
    if (!primeiro || !ultimo) return primeiro === ultimo
    return Math.hypot(primeiro.x - ultimo.x, primeiro.y - ultimo.y) <= limite
  })
}

// ── Escolher ────────────────────────────────────────────────────────────────

/** O passo do Mover: um vinte avos do lado menor da folha (no canvas, 20 numa folha de 400). */
export function passoDeMover(folha: { width: number; height: number }): number {
  return Math.max(1, Math.round(Math.min(folha.width, folha.height) / 20))
}

/** Quantas formas o desenho tem em todos os quadros (para o teto da cópia). */
export function totalDeFormas(asset: DesenhoComCamadas): number {
  return quadrosDoDesenho(asset).reduce((soma, frame) => soma + frame.length, 0)
}

/** "hoje, 15:40", "ontem, 10:12" ou "15/12, 09:30". */
export function quando(createdAt: number, agora: number): string {
  const data = new Date(createdAt)
  const hora = `${String(data.getHours()).padStart(2, '0')}:${String(data.getMinutes()).padStart(2, '0')}`
  if (mesmoDia(createdAt, agora)) return COPY.construtor.hoje(hora)
  if (mesmoDia(createdAt, agora - 24 * 60 * 60 * 1000)) return COPY.construtor.ontem(hora)
  const dia = `${String(data.getDate()).padStart(2, '0')}/${String(data.getMonth() + 1).padStart(2, '0')}`
  return `${dia}, ${hora}`
}
