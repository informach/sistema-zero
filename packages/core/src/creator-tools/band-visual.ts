import type { AgeBand } from '../age-bands'

/**
 * ⚠️ Arquivo leve de propósito (só o tipo da faixa): é importado na primeira tela das ferramentas, e o
 * índice de `creator-tools` traz os esquemas Zod (o teto do pacote inicial do Estúdio,
 * `initialBundleBudget.test.ts`, reprovou 80 kB a mais).
 *
 * O jeito da atividade e do quadro até o Inventor, que recebe o do Construtor. Do Arquiteto em
 * diante, e sem faixa, é `null`. A galeria das ferramentas tem as regras dela em
 * `ui/src/kids/galeria/assunto.ts`.
 * ⚠️ Não confundir com `creatorBandLayout`, que troca o trilho e as barras do Pinta e do Molda e
 * continua só Faísca e Explorador.
 */
export type CreatorBandVisual = 'faisca' | 'explorador' | 'construtor'
export function creatorBandVisual(band: AgeBand | null | undefined): CreatorBandVisual | null {
  if (band === 'inventor') return 'construtor'
  return band === 'faisca' || band === 'explorador' || band === 'construtor' ? band : null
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
