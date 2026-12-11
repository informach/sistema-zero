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
