import type { AgeBand } from '../age-bands'

/**
 * ⚠️ Arquivo leve de propósito (só o tipo da faixa): as galerias das ferramentas o importam na
 * primeira tela, e o índice de `creator-tools` traz os esquemas Zod (o teto do pacote inicial do
 * Estúdio, `initialBundleBudget.test.ts`, reprovou 80 kB a mais).
 *
 * A apresentação de faixa da TELA INICIAL das ferramentas (a galeria/lista de criações antes do
 * editor): a Faísca (5–6) em blocos grandes, o Explorador (7–8) em cartões e o Construtor (9–10) numa
 * tabela de projetos; o Inventor (11–12) recebe a do Construtor. As demais faixas, e a falta de
 * faixa, ficam com a galeria comum (`null`).
 * ⚠️ Não confundir com `creatorBandLayout`, que troca o trilho e as barras do Pinta/Molda e continua
 * só Faísca e Explorador. Esta muda só a apresentação: abrir, renomear, apagar, duplicar e importar
 * seguem iguais em todas as faixas.
 */
export type CreatorBandVisual = 'faisca' | 'explorador' | 'construtor'
export function creatorBandVisual(band: AgeBand | null | undefined): CreatorBandVisual | null {
  // O Inventor (11–12) usa a galeria do Construtor: a tabela de projetos e o nível na faixa.
  if (band === 'inventor') return 'construtor'
  return band === 'faisca' || band === 'explorador' || band === 'construtor' ? band : null
}

/**
 * A galeria nas 7 faixas (lotes C3/C4 da proposta "Atividades, perfil, apoios e ferramentas nas
 * 7 faixas", 12/12/2026). Até o Inventor é a `creatorBandVisual` (Faísca, Explorador, Construtor);
 * do Arquiteto em diante a galeria de sempre ganha um desenho por faixa: o Arquiteto com um só
 * botão de começar, o Visionário em portfólio (miniatura larga) e o Realizador numa tabela com os
 * filtros na mesma linha. Sem faixa, `null` (os playgrounds e o Família seguem como sempre).
 */
export type CreatorGalleryLook = CreatorBandVisual | 'arquiteto' | 'visionario' | 'realizador'
export function creatorGalleryLook(band: AgeBand | null | undefined): CreatorGalleryLook | null {
  const visual = creatorBandVisual(band)
  if (visual) return visual
  return band === 'arquiteto' || band === 'visionario' || band === 'realizador' ? band : null
}

/**
 * A faixa Realizador abre o Pinta, o Molda e o Estúdio ORIGINAIS (decisão da dona, 18/12/2026:
 * "no perfil Realizador já é a ferramenta original"), no Kids e no Família. Os hosts não dão a
 * essas três a apresentação por faixa (trilho recolhido, ajuda da faixa, galeria por faixa, oferta
 * de extensões por faixa): o editor e a galeria ficam como antes das faixas. O Pensa fica de fora
 * (o quadro dele é outro). As outras faixas não mudam.
 */
export type CreatorOriginalTool = 'pinta' | 'molda' | 'studio' | 'pensa'
export function creatorToolIsOriginalForBand(
  tool: CreatorOriginalTool,
  band: AgeBand | null | undefined,
): boolean {
  return band === 'realizador' && tool !== 'pensa'
}
