/** O que a galeria do Explorador sabe começar no Pinta (24/12/2026): os papéis, os tamanhos e os
 * prontos, com as palavras da criança. Sem React, para os testes lerem direto. */
import { CENA_VIVA_PALCO_2D } from '@sistemazero/core/cena-art/defaults'
import type { TemaDeNome } from '@sistemazero/ui/creator-gallery-band-nomes'
import type { PintaAsset, PintaAssetKind, PintaAssetStyle } from '../../../core/project'
import { BACKGROUND_SIZES, SPRITE_FRAME_SIZES, TILE_SIZES } from '../../../core/projectConfig'
import { findTemplate, type PintaTemplateId } from '../../../templates/catalog'
import { type CenaVivaModeloId, montarModeloDaCenaViva } from '../../../templates/cenaViva'

export type Papel = 'personagem' | 'lugar' | 'pecas' | 'fase'

const TIPOS: Readonly<Record<Papel, Readonly<Record<PintaAssetStyle, PintaAssetKind>>>> = {
  personagem: { vector: 'vector-sprite', pixel: 'pixel-sprite' },
  lugar: { vector: 'vector-background', pixel: 'pixel-background' },
  pecas: { vector: 'vector-tileset', pixel: 'tileset' },
  fase: { vector: 'tilemap', pixel: 'tilemap' },
}
export const tipoDoDesenho = (papel: Papel, estilo: PintaAssetStyle) => TIPOS[papel][estilo]

/** O papel de um desenho que já existe (o tema do nome e a lista da missão). */
export function papelDoDesenho(kind: string): Papel {
  if (kind.endsWith('sprite')) return 'personagem'
  if (kind.endsWith('background')) return 'lugar'
  return kind.endsWith('tileset') ? 'pecas' : 'fase'
}
export const TEMA_DO_PAPEL: Readonly<Record<Papel, TemaDeNome>> = {
  personagem: 'personagem',
  lugar: 'lugar',
  pecas: 'pecas',
  fase: 'fase',
}

export interface OpcaoDeTamanho {
  /** O tamanho como o `buildInput` lê ("32", "160x120"). */
  id: string
  titulo: string
  frase: string
  largura: number
  altura: number
}

const NOMES = ['Pequeno', 'Médio', 'Grande', 'Gigante']
const NOMES_F = ['Pequena', 'Média', 'Grande', 'Gigante']
/** O mapa do Explorador para no 64 × 48: os maiores pedem o "Do meu tamanho". */
const FASES = [
  { cols: 12, rows: 9 },
  { cols: 20, rows: 15 },
  { cols: 40, rows: 30 },
  { cols: 64, rows: 48 },
]

/** Os tamanhos de um tipo. `null` = o tamanho não se pergunta (as formas do personagem e do lugar). */
export function tamanhosDe(kind: PintaAssetKind): readonly OpcaoDeTamanho[] | null {
  const quadrado = (lado: number, i: number): OpcaoDeTamanho => ({
    id: String(lado),
    titulo: NOMES[i] ?? String(lado),
    frase: `${lado} quadradinhos`,
    largura: lado,
    altura: lado,
  })
  if (kind === 'pixel-sprite') return SPRITE_FRAME_SIZES.map(quadrado)
  if (kind === 'tileset' || kind === 'vector-tileset')
    return TILE_SIZES.map((lado, i) => ({
      ...quadrado(lado, i),
      titulo: NOMES_F[i] ?? String(lado),
      frase: kind === 'tileset' ? `${lado} quadradinhos` : `${lado} por ${lado}`,
    }))
  if (kind === 'pixel-background')
    return BACKGROUND_SIZES.map(({ width, height }, i) => ({
      id: `${width}x${height}`,
      titulo: NOMES[i] ?? '',
      frase: `${width} por ${height}`,
      largura: width,
      altura: height,
    }))
  if (kind === 'tilemap')
    return FASES.map(({ cols, rows }, i) => ({
      id: `${cols}x${rows}`,
      titulo: NOMES_F[i] ?? '',
      frase: `${cols} por ${rows} peças`,
      largura: cols,
      altura: rows,
    }))
  return null
}

/** O do meio já vem marcado. */
export const tamanhoInicial = (tamanhos: readonly OpcaoDeTamanho[]) =>
  tamanhos[1]?.id ?? tamanhos[0]?.id ?? ''

/** A folha das formas: o personagem no quadro grande e o lugar na proporção do palco. */
export const tamanhoDasFormas = (kind: PintaAssetKind) =>
  kind === 'vector-background'
    ? `${CENA_VIVA_PALCO_2D.width / 2}x${CENA_VIVA_PALCO_2D.height / 2}`
    : '128'

export interface ProntoDoPinta {
  id: string
  nome: string
  papel: Papel
  grupo: 'Personagens' | 'Com quadradinhos' | 'Lugares' | 'Peças e fases'
  /** Vários desenhos (a fase traz as peças dela) entram pelo catálogo. */
  modelo: PintaTemplateId | null
  montar: () => { assets: PintaAsset[]; primaryIndex: number }
}

const daCena = (id: CenaVivaModeloId, nome: string): ProntoDoPinta => ({
  id,
  nome,
  papel: 'personagem',
  grupo: 'Personagens',
  modelo: null,
  montar: () => ({ assets: [montarModeloDaCenaViva(id)], primaryIndex: 0 }),
})
const doCatalogo = (
  modelo: PintaTemplateId,
  nome: string,
  papel: Papel,
  grupo: ProntoDoPinta['grupo'],
): ProntoDoPinta => ({
  id: modelo,
  nome,
  papel,
  grupo,
  modelo,
  montar: () => findTemplate(modelo)?.build() ?? { assets: [], primaryIndex: 0 },
})

export const PRONTOS_DO_PINTA: readonly ProntoDoPinta[] = [
  daCena('gato', 'Gato'),
  daCena('peixe', 'Peixe'),
  daCena('estrela', 'Estrela'),
  doCatalogo('fantasminha', 'Fantasminha', 'personagem', 'Personagens'),
  doCatalogo('heroi', 'Herói corajoso', 'personagem', 'Com quadradinhos'),
  doCatalogo('slime', 'Slime saltitante', 'personagem', 'Com quadradinhos'),
  doCatalogo('moeda', 'Moeda girando', 'personagem', 'Com quadradinhos'),
  doCatalogo('nave', 'Nave espacial', 'personagem', 'Com quadradinhos'),
  doCatalogo('ceu-com-sol', 'Céu com sol', 'lugar', 'Lugares'),
  doCatalogo('fase-plataforma', 'Fase de plataforma', 'fase', 'Lugares'),
  doCatalogo('chao-de-grama', 'Chão de grama', 'pecas', 'Peças e fases'),
  doCatalogo('bosque-terrenos', 'Bosque', 'fase', 'Peças e fases'),
]
