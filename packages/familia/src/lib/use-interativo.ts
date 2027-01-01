'use client'

import { useSyncExternalStore } from 'react'

const assinar = () => () => {}
const navegador = () => true
const servidor = () => false

/** Só habilita ações que dependem de JS depois de hidratar o próprio componente.
 * Não guarda nem repete envios. Em navegação interna a ação já nasce pronta. */
export function useInterativo() {
  return useSyncExternalStore(assinar, navegador, servidor)
}
