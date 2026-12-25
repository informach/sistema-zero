import { AVATAR_CATALOG } from '@sistemazero/core/avatar'
import {
  AVATAR_TABS,
  type AvatarShopItem,
  type AvatarTabId,
  avatarKinds,
  avatarTab,
} from './avatar-pack'

/**
 * O "Meu personagem" do Kids: as quatorze partes do avatar em cinco grupos, com o nome que a
 * criança usa. Puro, para o teste: toda parte da loja está em UM grupo.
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

/** Na Faísca, quatro partes à vista; estas ficam em "Mais partes", cada uma com a sua figura. */
export const MAIS_PARTES_DA_FAISCA: readonly AvatarTabId[] = [
  'corpo',
  'acessorio_rosto',
  'calca',
  'roupa_inteira',
  'fantasia',
  'meias',
  'chapeu',
  'oculos',
  'luvas',
  'costas',
]

export function grupoDaParte(parte: AvatarTabId): GrupoDoPersonagem {
  return GRUPOS_DO_PERSONAGEM.find((g) => g.partes.includes(parte))?.id ?? 'roupa'
}

/** De cada parte: o nome curto, o convite em cima das peças, a pergunta da compra e o preço. */
export const PARTES_DO_PERSONAGEM: Readonly<
  Record<AvatarTabId, { nome: string; convite: string; quer: string; custa: string }>
> = {
  corpo: {
    nome: 'Cor da pele',
    convite: 'Escolha a cor da pele',
    quer: 'Quer esta cor?',
    custa: 'A cor custa',
  },
  rosto: {
    nome: 'Rosto',
    convite: 'Escolha um rosto',
    quer: 'Quer este rosto?',
    custa: 'O rosto custa',
  },
  acessorio_rosto: {
    nome: 'No rosto',
    convite: 'Escolha o que vai no rosto',
    quer: 'Quer este enfeite?',
    custa: 'O enfeite custa',
  },
  cabelo: {
    nome: 'Cabelo',
    convite: 'Escolha um cabelo',
    quer: 'Quer este cabelo?',
    custa: 'O cabelo custa',
  },
  chapeu: {
    nome: 'Chapéu',
    convite: 'Escolha um chapéu',
    quer: 'Quer este chapéu?',
    custa: 'O chapéu custa',
  },
  oculos: {
    nome: 'Óculos',
    convite: 'Escolha os óculos',
    quer: 'Quer estes óculos?',
    custa: 'Os óculos custam',
  },
  roupa_cima: {
    nome: 'Blusa',
    convite: 'Escolha uma blusa',
    quer: 'Quer esta blusa?',
    custa: 'A blusa custa',
  },
  roupa_inteira: {
    nome: 'Vestido',
    convite: 'Escolha vestido ou macacão',
    quer: 'Quer esta roupa?',
    custa: 'A roupa custa',
  },
  calca: {
    nome: 'Calça',
    convite: 'Escolha calça ou bermuda',
    quer: 'Quer esta calça?',
    custa: 'A calça custa',
  },
  calcado: {
    nome: 'Sapato',
    convite: 'Escolha um sapato',
    quer: 'Quer este sapato?',
    custa: 'O sapato custa',
  },
  meias: {
    nome: 'Meias',
    convite: 'Escolha as meias',
    quer: 'Quer estas meias?',
    custa: 'As meias custam',
  },
  luvas: {
    nome: 'Luvas',
    convite: 'Escolha as luvas',
    quer: 'Quer estas luvas?',
    custa: 'As luvas custam',
  },
  costas: {
    nome: 'Capa',
    convite: 'Escolha uma capa',
    quer: 'Quer esta capa?',
    custa: 'A capa custa',
  },
  fantasia: {
    nome: 'Fantasia',
    convite: 'Escolha uma fantasia',
    quer: 'Quer esta fantasia?',
    custa: 'A fantasia custa',
  },
}

/** De que parte é a peça, mesmo com outra parte aberta no painel. */
export function parteDaPeca(item: Pick<AvatarShopItem, 'id' | 'kind'>): AvatarTabId {
  if (item.kind === 'set') return 'fantasia'
  const grupo = AVATAR_CATALOG.parts[item.id]?.group
  return AVATAR_TABS.find((t) => grupo && t.groups.includes(grupo))?.id ?? 'roupa_cima'
}

/** A miniatura da parte: a peça com que o personagem nasce ou, sem ela, a primeira. */
export function miniaturaDaParte(parte: AvatarTabId): string | null {
  const { parts, sets, rules } = AVATAR_CATALOG
  const daPartida = parts[rules.default[parte] ?? '']?.thumb
  if (daPartida) return daPartida
  for (const id of avatarKinds(AVATAR_CATALOG, avatarTab(parte)).flatMap((tipo) => tipo.ids)) {
    const thumb = parts[sets[id]?.parts.find((p) => p.slot === 'fantasia')?.part ?? id]?.thumb
    if (thumb) return thumb
  }
  return null
}

/** O nome da peça sem repetir a parte: "Corpo azul" é "Azul" entre as cores da pele. */
export function nomeDaRoupa(item: Pick<AvatarShopItem, 'label'>): string {
  const nome = item.label.replace(/^Corpo /, '')
  return nome.charAt(0).toUpperCase() + nome.slice(1)
}

/** "Para usar a blusa, saiu o vestido." com os nomes do pack. */
export function fraseDoQueSaiu(escolhida: string, sairam: readonly string[]): string {
  const nome = (texto: string) => texto.charAt(0).toLowerCase() + texto.slice(1)
  const quais =
    sairam.length > 2 ? `${sairam.length} peças que não combinam` : sairam.map(nome).join(' e ')
  return `Para usar ${nome(escolhida)}, ${sairam.length > 1 ? 'saíram' : 'saiu'} ${quais}.`
}

/** A cor do chão do personagem no Kids. */
export const CHAO_DO_PERSONAGEM = '#ffdbe8'

/** O fundo da foto. Só o Explorador escolhe; nas outras faixas vale o primeiro. */
export const FUNDOS_DA_FOTO = [
  { hex: '#bfe0ff', nome: 'Azul' },
  { hex: '#ffd0e4', nome: 'Rosa' },
  { hex: '#c5efd8', nome: 'Verde' },
  { hex: '#fff0bd', nome: 'Amarelo' },
  { hex: '#d8ccff', nome: 'Roxo' },
] as const
