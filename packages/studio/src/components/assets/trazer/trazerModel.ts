import type { ProjectAsset } from '#core'
import { personalIdOf } from '../../../asset-library/personalSync'
import { normalizeSearchText } from '../../../core/searchText'
import type { StudioMoldaCreationSummary } from '../../../studio/molda-library'
import type { StudioPintaDrawingSummary } from '../../../studio/pinta-library'
import type { StudioTeamArtSummary } from '../../../studio/team-library'

/**
 * As regras puras das janelas "Trazer do Pinta / do Molda" do Construtor e do Inventor e da janela
 * "Trazer materiais" do Arquiteto em diante (16/12/2026, canvas "Trazer do Pinta e do Molda:
 * janelas por faixa"). Nada aqui fala com o host: só ordena, filtra e escreve os detalhes.
 */

export type TrazerFonte = 'pinta' | 'molda' | 'equipe'
export type TrazerOrdem = 'novos' | 'antigos' | 'nome'
export type TrazerVista = 'grade' | 'lista'

/** Os tipos das fichas. Pinta: personagem, cenário, peças, mapa. Molda: modelo, textura, céu. */
export type TrazerTipo =
  | 'personagem'
  | 'cenario'
  | 'pecas'
  | 'mapa'
  | 'modelo'
  | 'textura'
  | 'ceu'
  | 'desenho'

export const PINTA_TIPOS: readonly TrazerTipo[] = ['personagem', 'cenario', 'pecas', 'mapa']
export const MOLDA_TIPOS: readonly TrazerTipo[] = ['modelo', 'textura', 'ceu']

const PINTA_TIPO: Record<StudioPintaDrawingSummary['role'], TrazerTipo> = {
  sprite: 'personagem',
  background: 'cenario',
  tileset: 'pecas',
  tilemap: 'mapa',
}

const MOLDA_TIPO: Record<StudioMoldaCreationSummary['kind'], TrazerTipo> = {
  model: 'modelo',
  texture: 'textura',
  sky: 'ceu',
}

const EQUIPE_TIPO: Record<StudioTeamArtSummary['kind'], TrazerTipo> = {
  drawing: 'desenho',
  model: 'modelo',
  texture: 'textura',
  sky: 'ceu',
}

export const pintaTipo = (role: StudioPintaDrawingSummary['role']): TrazerTipo => PINTA_TIPO[role]
export const moldaTipo = (kind: StudioMoldaCreationSummary['kind']): TrazerTipo => MOLDA_TIPO[kind]
export const equipeTipo = (kind: StudioTeamArtSummary['kind']): TrazerTipo => EQUIPE_TIPO[kind]

/** O emoji do tipo, quando não há miniatura. */
export const TIPO_EMOJI: Record<TrazerTipo, string> = {
  personagem: '🧍',
  cenario: '🖼️',
  pecas: '🧩',
  mapa: '🗺️',
  modelo: '🧊',
  textura: '🧱',
  ceu: '🌤️',
  desenho: '🎨',
}

/** O nome que a criança lê: o hífen do nome do arquivo vira espaço ("dragao-verde" → "dragao verde"). */
export function nomeLegivel(nome: string): string {
  return nome.replace(/[-_]+/g, ' ').trim() || nome
}

/** Busca sem acento e sem caixa, em vários campos (nome, nome do jogo, quem fez). */
export function combinaComABusca(campos: readonly (string | undefined)[], busca: string): boolean {
  const q = normalizeSearchText(busca.trim())
  if (!q) return true
  const alvo = normalizeSearchText(campos.filter(Boolean).join(' ').replace(/[-_]+/g, ' '))
  return q.split(/\s+/).every((termo) => alvo.includes(termo))
}

/** Ordena uma cópia. Sem data (a equipe), "Mais novos" e "Mais antigos" mantêm a ordem que veio. */
export function ordenar<T extends { name: string; updatedAt?: number }>(
  itens: readonly T[],
  ordem: TrazerOrdem,
): T[] {
  const copia = [...itens]
  if (ordem === 'nome') {
    const collator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true })
    return copia.sort((a, b) => collator.compare(nomeLegivel(a.name), nomeLegivel(b.name)))
  }
  const sinal = ordem === 'novos' ? -1 : 1
  return copia.sort((a, b) => sinal * ((a.updatedAt ?? 0) - (b.updatedAt ?? 0)))
}

/** Quantos de cada tipo (para o número das fichas). */
export function contarTipos<T>(itens: readonly T[], tipoDe: (item: T) => TrazerTipo) {
  const contagem = new Map<TrazerTipo, number>()
  for (const item of itens) {
    const tipo = tipoDe(item)
    contagem.set(tipo, (contagem.get(tipo) ?? 0) + 1)
  }
  return contagem
}

/**
 * Onde o desenho está no jogo aberto:
 * - `fora`: ainda não entrou;
 * - `no-projeto`: entrou e não se sabe de mudança;
 * - `mudou`: entrou e o Pinta (ou o Molda) tem uma versão de depois.
 *
 * "Mudou" compara a data da galeria com a revisão gravada no material (`libRevision`, a data da
 * cópia na biblioteca pessoal). Sem a revisão, só "no projeto" (decisão dela: o selo e o
 * "Atualizar no jogo" aparecem só quando o desenho do projeto ainda é diferente).
 */
export type NoProjeto = 'fora' | 'no-projeto' | 'mudou'

export function noProjeto(
  item: { id: string; updatedAt?: number },
  assets: readonly ProjectAsset[],
): NoProjeto {
  const asset = assets.find((a) => personalIdOf(a) === item.id)
  if (!asset) return 'fora'
  if (
    typeof asset.libRevision === 'number' &&
    typeof item.updatedAt === 'number' &&
    item.updatedAt > asset.libRevision
  )
    return 'mudou'
  return 'no-projeto'
}

/** O material do projeto que veio deste desenho (para o nome de código e o tamanho). */
export function assetDoItem(
  id: string | undefined,
  assets: readonly ProjectAsset[],
): ProjectAsset | undefined {
  return id ? assets.find((a) => personalIdOf(a) === id) : undefined
}

export const UM_DIA_MS = 24 * 60 * 60 * 1000

/** "Novo no Pinta": ainda não está no jogo e mudou nas últimas 24 horas. */
export function novoNaGaleria(updatedAt: number | undefined, estado: NoProjeto, agora: number) {
  return (
    estado === 'fora' &&
    typeof updatedAt === 'number' &&
    updatedAt <= agora &&
    agora - updatedAt < UM_DIA_MS
  )
}

/** Bytes aproximados de um data URL (o base64 tem 4 caracteres a cada 3 bytes). */
export function bytesDoDataUrl(dataUrl: string): number {
  const virgula = dataUrl.indexOf(',')
  const corpo = virgula >= 0 ? dataUrl.slice(virgula + 1) : dataUrl
  if (!dataUrl.slice(0, Math.max(0, virgula)).includes(';base64'))
    return new TextEncoder().encode(decodeURIComponent(corpo)).length
  const sobra = corpo.endsWith('==') ? 2 : corpo.endsWith('=') ? 1 : 0
  return Math.max(0, Math.floor((corpo.length * 3) / 4) - sobra)
}

/** "6 KB", "41 KB", "3,1 MB" (o separador do português). */
export function tamanhoLegivel(bytes: number): string {
  // Abaixo de 1 KB diz "1 KB": "0 KB" pareceria que o arquivo está vazio.
  if (bytes < 1000) return '1 KB'
  if (bytes < 1_000_000) return `${Math.round(bytes / 1000)} KB`
  return `${(Math.round(bytes / 100_000) / 10).toLocaleString('pt-BR')} MB`
}

/** "hoje, 14:02", "ontem" ou "12/12" (a data curta da lista). */
export function dataCurta(ts: number, agora: number): string {
  const dia = new Date(ts)
  const hoje = new Date(agora)
  const mesmoDia = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  if (mesmoDia(dia, hoje)) {
    const hh = String(dia.getHours()).padStart(2, '0')
    const mm = String(dia.getMinutes()).padStart(2, '0')
    return `hoje, ${hh}:${mm}`
  }
  const ontem = new Date(agora)
  ontem.setDate(ontem.getDate() - 1)
  if (mesmoDia(dia, ontem)) return 'ontem'
  const dd = String(dia.getDate()).padStart(2, '0')
  const mes = String(dia.getMonth() + 1).padStart(2, '0')
  return dia.getFullYear() === hoje.getFullYear()
    ? `${dd}/${mes}`
    : `${dd}/${mes}/${dia.getFullYear()}`
}

/** O número que vem depois do tipo no cartão ("4 quadros", "1180 × 600", "24 peças", "40 × 22"). */
export function detalheDoDesenho(d: StudioPintaDrawingSummary): string | null {
  if (d.role === 'sprite' && d.frames) return d.frames === 1 ? '1 quadro' : `${d.frames} quadros`
  if (d.role === 'tileset' && d.tiles) return d.tiles === 1 ? '1 peça' : `${d.tiles} peças`
  if (d.role === 'tilemap' && d.cols && d.rows) return `${d.cols} × ${d.rows}`
  if (d.width && d.height) return `${d.width} × ${d.height}`
  return null
}

/** O tamanho na prévia ("64 × 64 por quadro", "1180 × 600", "40 × 22 peças"). */
export function tamanhoDoDesenho(d: StudioPintaDrawingSummary): string | null {
  if (d.role === 'tilemap' && d.cols && d.rows) return `${d.cols} × ${d.rows} peças`
  if (!d.width || !d.height) return null
  if (d.role === 'sprite' || d.role === 'tileset') return `${d.width} × ${d.height} cada`
  return `${d.width} × ${d.height}`
}

/** "USADO EM": qualquer jogo, só neste, ou em nenhum ainda (só o jogo aberto é conhecido). */
export type TrazerUso = 'qualquer' | 'este' | 'nenhum'

export function passaNoUso(estado: NoProjeto, uso: TrazerUso): boolean {
  if (uso === 'este') return estado !== 'fora'
  if (uso === 'nenhum') return estado === 'fora'
  return true
}

/**
 * Um cartão das janelas, venha de onde vier. `id` é o que o importador recebe; `libId` é o id que
 * a cópia ganha na biblioteca pessoal (o elo do "no projeto"). Na equipe, o `assetId` do host.
 */
export interface ItemTrazer {
  key: string
  fonte: TrazerFonte
  id: string
  libId: string | undefined
  name: string
  tipo: TrazerTipo
  updatedAt?: number
  thumb: string | null
  pixel: boolean
  detalhe: string | null
  tamanho: string | null
  projectName?: string
  byName?: string
  missionTitle?: string
}

export function itemDoDesenho(d: StudioPintaDrawingSummary): ItemTrazer {
  return {
    key: `pinta:${d.id}`,
    fonte: 'pinta',
    id: d.id,
    libId: d.id,
    name: d.name,
    tipo: pintaTipo(d.role),
    updatedAt: d.updatedAt,
    thumb: d.thumbDataUrl,
    pixel: d.style === 'pixel',
    detalhe: detalheDoDesenho(d),
    tamanho: tamanhoDoDesenho(d),
    ...(d.projectName ? { projectName: d.projectName } : {}),
  }
}

export function itemDaCriacao(c: StudioMoldaCreationSummary): ItemTrazer {
  return {
    key: `molda:${c.id}`,
    fonte: 'molda',
    id: c.id,
    libId: c.id,
    name: c.name,
    tipo: moldaTipo(c.kind),
    updatedAt: c.updatedAt,
    thumb: c.thumbDataUrl,
    pixel: false,
    detalhe: typeof c.bytes === 'number' ? tamanhoLegivel(c.bytes) : null,
    tamanho: typeof c.bytes === 'number' ? tamanhoLegivel(c.bytes) : null,
  }
}

export function itemDaEquipe(i: StudioTeamArtSummary): ItemTrazer {
  return {
    key: `equipe:${i.id}`,
    fonte: 'equipe',
    id: i.id,
    libId: i.assetId,
    name: i.name,
    tipo: equipeTipo(i.kind),
    thumb: i.thumbDataUrl,
    pixel: false,
    detalhe: null,
    tamanho: null,
    byName: i.byName,
    missionTitle: i.missionTitle,
  }
}

/** O estado do cartão no jogo aberto (a equipe sem `assetId` não sabe dizer: "fora"). */
export function estadoDoItem(item: ItemTrazer, assets: readonly ProjectAsset[]): NoProjeto {
  return item.libId ? noProjeto({ id: item.libId, updatedAt: item.updatedAt }, assets) : 'fora'
}

/** A soma que o orçamento de materiais conta (o `projectAssetBudgetChars` de cada um). */
export function tamanhoDoProjeto(
  assets: readonly ProjectAsset[],
  medir: (asset: ProjectAsset) => number,
): number {
  let total = 0
  for (const asset of assets) total += medir(asset)
  return total
}
