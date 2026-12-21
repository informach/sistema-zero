'use client'

import { ApoiosDaPagina } from '../apoios-da-pagina'

/**
 * O botão "Apoios" do cabeçalho das páginas da Faísca e das faixas com proposta visual. Desde
 * 12/12/2026 é o menu único (`ApoiosDaPagina`): as quatro opções (botões maiores, menos movimento,
 * palavras junto aos ícones e botão para ouvir), as mesmas de dentro das ferramentas. O nome fica
 * porque as telas da faixa já o importam.
 */
export function FaiscaApoios({ className }: { className?: string } = {}) {
  return <ApoiosDaPagina className={className} />
}
