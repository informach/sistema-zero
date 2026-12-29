/** O que dá para desenhar no Pinta: o papel no jogo, o jeito e o tamanho. Sem React. */
import { CENA_VIVA_PALCO_2D } from '@sistemazero/core/cena-art/defaults'
import {
  BACKGROUND_SIZES,
  type PintaAssetKind,
  type PintaAssetRole,
  type PintaAssetStyle,
  SPRITE_FRAME_SIZES,
  TILE_SIZES,
  VECTOR_SIZES,
  VECTOR_SPRITE_SIZES,
} from '../../core/project'
import type { NewAssetInput } from '../../state/galleryStore'
import { customSizeSpecFor } from './customSize'

/** É também o tema das sugestões de nome. */
export type Papel = 'personagem' | 'lugar' | 'pecas' | 'fase'

const TIPOS: Readonly<Record<Papel, Readonly<Record<PintaAssetStyle, PintaAssetKind>>>> = {
  personagem: { vector: 'vector-sprite', pixel: 'pixel-sprite' },
  lugar: { vector: 'vector-background', pixel: 'pixel-background' },
  pecas: { vector: 'vector-tileset', pixel: 'tileset' },
  fase: { vector: 'tilemap', pixel: 'tilemap' },
}
export const tipoDoDesenho = (papel: Papel, estilo: PintaAssetStyle): PintaAssetKind =>
  TIPOS[papel][estilo]

export function papelDoDesenho(kind: PintaAssetKind): Papel {
  if (kind.endsWith('sprite')) return 'personagem'
  if (kind.endsWith('background')) return 'lugar'
  return kind.endsWith('tileset') ? 'pecas' : 'fase'
}

/** O papel que a missão do Pensa pede. */
export const PAPEL_DO_PEDIDO: Readonly<Record<PintaAssetRole, Papel>> = {
  sprite: 'personagem',
  background: 'lugar',
  tileset: 'pecas',
  tilemap: 'fase',
}

export interface Medida {
  largura: number
  altura: number
}
export interface Tamanho extends Medida {
  nome: string
}

const quadrado = (lado: number): Medida => ({ largura: lado, altura: lado })
const retangulo = ({ width, height }: { width: number; height: number }): Medida => ({
  largura: width,
  altura: height,
})
const FASES: readonly Medida[] = [
  { largura: 12, altura: 9 },
  { largura: 20, altura: 15 },
  { largura: 40, altura: 30 },
  { largura: 64, altura: 48 },
  { largura: 128, altura: 96 },
  { largura: 256, altura: 192 },
]
const MEDIDAS: Readonly<Record<PintaAssetKind, readonly Medida[]>> = {
  'pixel-sprite': SPRITE_FRAME_SIZES.map(quadrado),
  'vector-sprite': VECTOR_SPRITE_SIZES.map(quadrado),
  'pixel-background': BACKGROUND_SIZES.map(retangulo),
  'vector-background': VECTOR_SIZES.map(retangulo),
  tileset: TILE_SIZES.map(quadrado),
  'vector-tileset': TILE_SIZES.map(quadrado),
  tilemap: FASES,
  'map-set': [],
}
const NOMES = ['Pequeno', 'Médio', 'Grande', 'Gigante']
const NOMES_DELA = ['Pequena', 'Média', 'Grande', 'Gigante']
const NOMES_DO_MAPA = ['Pequeno', 'Médio', 'Grande', 'Bem grande', 'Gigante', 'Enorme']

/** O lugar tem a proporção do palco do Estúdio; o personagem, o maior quadro. */
const PALCO: Medida = {
  largura: CENA_VIVA_PALCO_2D.width / 2,
  altura: CENA_VIVA_PALCO_2D.height / 2,
}
const PERSONAGEM_DE_FORMAS = quadrado(128)
export const medidaDasFormas = (papel: Papel): Medida =>
  papel === 'lugar' ? PALCO : PERSONAGEM_DE_FORMAS

/**
 * Os tamanhos de um tipo, do menor ao maior. Até o Explorador a lista vem vazia quando o tamanho não
 * muda nada para a criança (as formas), e a fase para no 64 × 48.
 */
export function tamanhosDe(kind: PintaAssetKind, jovem: boolean): readonly Tamanho[] {
  if (!jovem && /^vector-(sprite|background)$/.test(kind)) return []
  const papel = papelDoDesenho(kind)
  const nomes = jovem
    ? papel === 'fase'
      ? NOMES_DO_MAPA
      : NOMES
    : papel === 'pecas' || papel === 'fase'
      ? NOMES_DELA
      : NOMES
  const medidas = jovem ? MEDIDAS[kind] : MEDIDAS[kind].slice(0, nomes.length)
  return medidas.map((medida, i) => ({ ...medida, nome: nomes[i] ?? '' }))
}

/** De quanto em quanto a medida anda no "Do meu tamanho". */
export const passoDaMedida = (kind: PintaAssetKind): number =>
  kind === 'tilemap' ? 4 : kind === 'pixel-background' ? 20 : 8

/** A folha da Faísca: a proporção do palco e uma área perto da que o responsável escolheu. */
export function folhaDaFaisca(preferida: { width: number; height: number } | undefined): Medida {
  const limites = customSizeSpecFor('vector-background')
  if (!preferida || !limites) return PALCO
  const serve = (valor: number) =>
    Number.isInteger(valor) && valor >= limites.min && valor <= limites.max
  if (!serve(preferida.width) || !serve(preferida.height)) return PALCO
  // 59 × 30 é a menor folha inteira com essa proporção.
  const largura = CENA_VIVA_PALCO_2D.width / 20
  const altura = CENA_VIVA_PALCO_2D.height / 20
  const vezes = Math.round(Math.sqrt((preferida.width * preferida.height) / (largura * altura)))
  const cabem = Math.max(1, Math.min(vezes, Math.floor(limites.max / largura)))
  return { largura: largura * cabem, altura: altura * cabem }
}

/** O pedido que a galeria grava. As fábricas conferem os limites por conta própria. */
export function paraGravar(
  kind: PintaAssetKind,
  name: string,
  { largura, altura }: Medida,
  tilesetId: string,
): NewAssetInput {
  switch (kind) {
    case 'pixel-sprite':
    case 'vector-sprite':
      return { kind, name, frameSize: largura, frameWidth: largura, frameHeight: altura }
    case 'pixel-background':
    case 'vector-background':
      return { kind, name, width: largura, height: altura }
    case 'tileset':
    case 'vector-tileset':
      return { kind, name, tileSize: largura }
    case 'tilemap':
      return { kind, name, tilesetId, cols: largura, rows: altura }
    case 'map-set':
      throw new Error('O conjunto nasce de um pedaço do mapa.')
  }
}
