'use client'
import { useMemo } from 'react'

/**
 * A adaptação da tela ao celular pode reconstruir a lista logo após a montagem.
 * O catálogo é JSON. Comparar também a ordem, as revisões, variantes e conclusões.
 * Só nesta montagem. Biblioteca, perfil e autorização continuam independentes.
 */
export function useEdicaoDoMapa(itens: readonly object[]) {
  return useMemo(() => JSON.stringify(itens), [itens])
}
