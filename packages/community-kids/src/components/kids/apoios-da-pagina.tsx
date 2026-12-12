'use client'

import { ApoiosMenu } from '@sistemazero/ui/apoios-menu'
import { usePlatformSupports } from './platform-supports'

/**
 * O botão "Apoios" do cabeçalho das páginas (proposta de 12/12/2026): o mesmo `ApoiosMenu` das
 * ferramentas, com as quatro opções no desenho da faixa, guardadas no perfil e valendo na hora
 * (`PlatformSupports` põe os atributos no <html> e avisa as ferramentas abertas).
 */
export function ApoiosDaPagina({ className }: { className?: string }) {
  const { band, apoios, readOnly, save } = usePlatformSupports()
  return (
    <ApoiosMenu
      apoios={apoios}
      faixa={band}
      somenteLeitura={readOnly}
      className={className}
      onMudar={async (patch) => {
        try {
          await save(patch)
          return true
        } catch {
          return false
        }
      }}
    />
  )
}
