'use client'

import { useEffect } from 'react'

/**
 * ⚠️ Esconde o menu do Kids. Só o resumo e a sondagem do Realizador ainda usam, até passarem à tela
 * do design system (o menu fica sempre à vista no computador). Tela nova não usa.
 */
export function useTelaCheia() {
  useEffect(() => {
    const raiz = document.documentElement
    raiz.setAttribute('data-faisca-tela-cheia', '')
    return () => raiz.removeAttribute('data-faisca-tela-cheia')
  }, [])
}
