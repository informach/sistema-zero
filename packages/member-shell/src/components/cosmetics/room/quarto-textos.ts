import type { MoradaPiece } from '@sistemazero/core/morada'

/**
 * As frases e as cores do quarto do Kids, nas sete faixas. Puro, para o teste. O motivo de um gesto
 * recusado vem do core em frase de editor ("Ocupa o lugar de cama."); aqui ele vira a frase curta.
 */
export function fraseDoQuarto(motivo: string): string {
  const ocupa = /^(?:Ocupa o lugar de|Encosta em) (.+)\.$/.exec(motivo)
  if (ocupa) return `Aqui não cabe. No lugar já tem: ${ocupa[1]}.`
  if (motivo.startsWith('Fora do quarto')) return 'Aqui é fora do quarto. Traga para dentro.'
  if (motivo === 'Não cabe aqui em cima.') return 'Aqui em cima não cabe. Tente outro lugar.'
  if (motivo.startsWith('A peça precisa caber')) return 'Aqui não cabe. Tente outro lugar.'
  if (motivo.startsWith('Uma peça não cabe'))
    return 'Uma peça não cabe onde está. Mude o lugar dela.'
  if (motivo.startsWith('Não achei lugar no chão'))
    return 'Não achei lugar no chão. Arraste a peça.'
  if (motivo.startsWith('Desbloqueado')) return 'Agora é seu!'
  if (motivo.startsWith('Não consegui comprar'))
    return 'Não deu agora. Suas moedas continuam com você.'
  return motivo
}

/** O nome para a criança: sem as marcas do catálogo ("(pacote)", "verde_agua"). */
export function nomeDaPeca(rotulo: string): string {
  return rotulo
    .replace(/,? ?pacote(?=\))/, '')
    .replace(/ ?\(\)/, '')
    .replaceAll('_', ' ')
}

/** No painel, a criança já vê o nome completo da peça de apoio na lista abaixo. */
export function lugarDaPeca(apoio: string): string {
  const nome = apoio.toLowerCase()
  const tipo = nome.split(' ')[0] ?? ''
  if (['mesa', 'estante', 'prateleira', 'escrivaninha', 'cômoda', 'bancada'].includes(tipo))
    return `Está em cima da ${tipo}.`
  if (['baú', 'armário', 'balcão', 'aparador'].includes(tipo)) return `Está em cima do ${tipo}.`
  return `Está em cima de ${nome}.`
}

/** Onde a peça na mão vai. */
export function ondeVai(onde: MoradaPiece['mount']): string {
  if (onde === 'wall') return 'Essa vai na parede. Toque no lugar.'
  if (onde === 'support') return 'Toque em cima de um móvel ou no chão.'
  if (onde === 'ceiling') return 'Essa vai no teto. Toque no lugar.'
  return 'Toque no lugar para pôr.'
}

const ACENTOS: Readonly<Record<string, string>> = {
  aco: 'aço',
  agua: 'água',
  carvao: 'carvão',
  colchao: 'colchão',
  latao: 'latão',
  lencol: 'lençol',
  limao: 'limão',
  louca: 'louça',
  media: 'média',
  medio: 'médio',
  pessego: 'pêssego',
  petroleo: 'petróleo',
  plastico: 'plástico',
  salmao: 'salmão',
}
const PARTES: Readonly<Record<string, string>> = {
  borda: 'Acabamento',
  cumeeira: 'Alto do telhado',
  face_a: 'Parede por dentro',
  face_b: 'Parede por fora',
  telha: 'Telhado',
}
/** O nome de uma parte da peça, a partir do nome da cor ou do material no modelo. */
export function nomeDaParte(id: string): string {
  if (PARTES[id]) return PARTES[id]
  if (id.startsWith('estampa')) return 'Estampa'
  const nome = id
    .split('_')
    .map((palavra) => ACENTOS[palavra] ?? palavra)
    .join(' ')
  return nome.charAt(0).toUpperCase() + nome.slice(1)
}

/** As cinco cores que a criança escolhe para a peça. */
export const CORES_DA_PECA = [
  { hex: '#1b5cf3', nome: 'Azul' },
  { hex: '#c8246f', nome: 'Rosa' },
  { hex: '#0b7a54', nome: 'Verde' },
  { hex: '#ffc02e', nome: 'Amarelo', clara: true },
  { hex: '#6d3bf5', nome: 'Roxo' },
] as const

const DE_MATERIAL = /^(madeira|cromo|metal|aco|prata|ouro|dourado|latao|cobre|ferro|vidro|preto)/
const NEUTRAS = /^(branco|porcelana|creme|bege|areia|cinza|grafite|marfim|gelo)/

/**
 * Os nomes de cor que mudam juntos quando a criança pinta a peça: a primeira cor viva dela e os
 * outros tons da mesma cor (rosa_bebe e rosa_claro). Sem cor viva, a clara. A madeira e o metal
 * nunca mudam. Vazio: a peça não troca de cor.
 */
export function coresQueMudam(cores: readonly string[]): string[] {
  const possiveis = cores.filter((cor) => !DE_MATERIAL.test(cor))
  const primeira = possiveis.find((cor) => !NEUTRAS.test(cor)) ?? possiveis[0]
  if (!primeira) return []
  const familia = primeira.split('_')[0] ?? primeira
  return possiveis.filter((cor) => cor.split('_')[0] === familia)
}
