import type { CSSProperties } from 'react'

/**
 * A proporção do desenho e a folga do encaixe, como variáveis de CSS na raiz da tela da faixa. No
 * celular em pé a folha da Faísca tem a altura do desenho na largura da tela
 * (`--pfx-proporcao`, `--pfx-folga`; bloco "A Faísca no celular" do `pinta.css`): sem isso o
 * cenário deitado ficava com faixas vazias em cima e embaixo. `folgaPx` é a margem total que o
 * encaixe do palco deixa (24 no vetor, 32 no pixel).
 */
export function proporcaoDaFolha(
  largura: number,
  altura: number,
  folgaPx: number,
): CSSProperties & Record<'--pfx-proporcao' | '--pfx-folga', string> {
  const proporcao = largura > 0 && altura > 0 ? largura / altura : 1
  return { '--pfx-proporcao': proporcao.toFixed(4), '--pfx-folga': `${folgaPx}px` }
}
