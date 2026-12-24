import type { AvatarTabId } from './avatar-pack'

/**
 * O "Meu personagem" do Explorador (7–8 anos, 24/12/2026): as quatorze partes do avatar em cinco
 * grupos com nome que a criança usa. Puro, para o teste: toda parte da loja está em UM grupo.
 */
export type GrupoDoPersonagem = 'rosto' | 'cabelo' | 'roupa' | 'sapato' | 'enfeite'

export const GRUPOS_DO_PERSONAGEM: readonly {
  id: GrupoDoPersonagem
  nome: string
  partes: readonly AvatarTabId[]
}[] = [
  { id: 'rosto', nome: 'Rosto', partes: ['rosto', 'corpo', 'acessorio_rosto'] },
  { id: 'cabelo', nome: 'Cabelo', partes: ['cabelo'] },
  {
    id: 'roupa',
    nome: 'Roupa',
    partes: ['roupa_cima', 'calca', 'roupa_inteira', 'fantasia'],
  },
  { id: 'sapato', nome: 'Sapato', partes: ['calcado', 'meias'] },
  { id: 'enfeite', nome: 'Enfeite', partes: ['chapeu', 'oculos', 'luvas', 'costas'] },
]

export function grupoDaParte(parte: AvatarTabId): GrupoDoPersonagem {
  return GRUPOS_DO_PERSONAGEM.find((g) => g.partes.includes(parte))?.id ?? 'roupa'
}

/** O nome curto de cada parte (os botões) e o convite (o título da grade). */
export const PARTES_DO_PERSONAGEM: Readonly<
  Record<AvatarTabId, { nome: string; convite: string }>
> = {
  corpo: { nome: 'Cor da pele', convite: 'Escolha a cor da pele' },
  rosto: { nome: 'Rosto', convite: 'Escolha um rosto' },
  acessorio_rosto: { nome: 'No rosto', convite: 'Escolha o que vai no rosto' },
  cabelo: { nome: 'Cabelo', convite: 'Escolha um cabelo' },
  chapeu: { nome: 'Chapéu', convite: 'Escolha um chapéu' },
  oculos: { nome: 'Óculos', convite: 'Escolha os óculos' },
  roupa_cima: { nome: 'Blusa', convite: 'Escolha uma roupa' },
  roupa_inteira: { nome: 'Vestido', convite: 'Escolha vestido ou macacão' },
  calca: { nome: 'Calça', convite: 'Escolha calça ou bermuda' },
  calcado: { nome: 'Sapato', convite: 'Escolha um sapato' },
  meias: { nome: 'Meias', convite: 'Escolha as meias' },
  luvas: { nome: 'Luvas', convite: 'Escolha as luvas' },
  costas: { nome: 'Capa', convite: 'Escolha uma capa' },
  fantasia: { nome: 'Fantasia', convite: 'Escolha uma fantasia' },
}

/** O fundo do personagem e da foto. */
export const FUNDOS_DA_FOTO = [
  { hex: '#bfe0ff', nome: 'Azul' },
  { hex: '#ffd0e4', nome: 'Rosa' },
  { hex: '#c5efd8', nome: 'Verde' },
  { hex: '#fff0bd', nome: 'Amarelo' },
  { hex: '#d8ccff', nome: 'Roxo' },
] as const
