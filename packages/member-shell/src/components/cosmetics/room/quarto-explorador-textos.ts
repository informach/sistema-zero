import type { MoradaPiece } from '@sistemazero/core/morada'

/**
 * As frases e as cores do quarto do Explorador (7–8 anos, 24/12/2026). Puro, para o teste. O motivo
 * de um gesto recusado vem do core em frase de editor ("Ocupa o lugar de cama."); aqui ele vira a
 * frase curta da faixa.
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

/** Onde a peça na mão vai. */
export function ondeVai(onde: MoradaPiece['mount']): string {
  if (onde === 'wall') return 'Essa vai na parede. Toque no lugar.'
  if (onde === 'support') return 'Toque em cima de um móvel ou no chão.'
  if (onde === 'ceiling') return 'Essa vai no teto. Toque no lugar.'
  return 'Toque no lugar para pôr.'
}

/** As cinco cores que a criança escolhe para a peça. */
export const CORES_DA_PECA = [
  { hex: '#1b5cf3', nome: 'Azul' },
  { hex: '#c8246f', nome: 'Rosa' },
  { hex: '#0b7a54', nome: 'Verde' },
  { hex: '#ffc02e', nome: 'Amarelo' },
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
