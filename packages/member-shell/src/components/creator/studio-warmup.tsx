'use client'

import { useEffect } from 'react'

/**
 * Na tela Criar, quando o Estúdio é a primeira opção, antecipe só o JS da galeria.
 * Não consulte a rota dinâmica, nem abra projetos, sessões ou o editor. A entrada
 * em /estudio ainda confere o acesso atual no servidor.
 */
export function StudioWarmup() {
  useEffect(() => {
    const network = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string }
      }
    ).connection
    if (network?.saveData || ['slow-2g', '2g'].includes(network?.effectiveType ?? '')) return
    const warm = () => {
      if (document.visibilityState !== 'visible') return
      // Uma falha especulativa não deve impedir a navegação normal.
      void import('./studio-full-client').catch(() => {})
    }
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(warm)
      return () => window.cancelIdleCallback(id)
    }
    const timeout = window.setTimeout(warm, 800)
    return () => window.clearTimeout(timeout)
  }, [])
  return null
}
