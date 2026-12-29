'use client'

import { Apoios } from '@sistemazero/member-shell/components/kids'
import { usePlatformSupports } from '../platform-supports'

/**
 * O botão "Apoios" no fim do cabeçalho das páginas. A escolha fica no perfil e vale na hora: o
 * `PlatformSupports` põe os atributos no `<html>` e avisa as ferramentas abertas.
 */
export function ApoiosDaPagina() {
  const { band, apoios, readOnly, save } = usePlatformSupports()
  return (
    <Apoios apoios={apoios} faixa={band ?? 'construtor'} somenteLeitura={readOnly} onMudar={save} />
  )
}
