import { useEffect, useRef } from 'react'
import type { casaMoradaStore } from '../estado/morada'

type Loja = ReturnType<typeof casaMoradaStore>
export function useCicloMorada(
  store: Loja,
  state: Pick<ReturnType<Loja['getState']>, 'open' | 'editing' | 'dirty' | 'status' | 'house'>,
) {
  // Salvar sozinho (26/11/2026): 1 s depois do último gesto; esconder a aba grava na hora.
  const saveRef = useRef(store.getState().save)
  saveRef.current = store.getState().save
  // biome-ignore lint/correctness/useExhaustiveDependencies: a casa recomeça a contagem a cada gesto.
  useEffect(() => {
    if (!state.open || !state.editing || !state.dirty) return
    if (state.status === 'conflict' || state.status === 'saving' || state.status === 'error') return
    const timer = setTimeout(() => void saveRef.current(), 1000)
    return () => clearTimeout(timer)
  }, [state.open, state.editing, state.dirty, state.status, state.house])
  useEffect(() => {
    if (!state.open) return
    const flush = () => {
      if (store.getState().dirty) void saveRef.current()
    }
    const hidden = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [state.open, store])
  // Ctrl+Z desfaz, Ctrl+Shift+Z (ou Ctrl+Y) refaz.
  useEffect(() => {
    if (!state.open || !state.editing) return
    const key = (e: KeyboardEvent) => {
      const target = e.target
      if (target instanceof HTMLElement && target.matches('input,select,textarea')) return
      const mod = e.ctrlKey || e.metaKey
      if (mod && (e.key === 'z' || e.key === 'Z' || e.key === 'y')) {
        e.preventDefault()
        if (e.key === 'y' || e.shiftKey) store.getState().redo()
        else store.getState().undo()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [state.open, state.editing, store])
}
// Soltar após fechar a casa não pode instalar a peça na próxima visita.
export function acompanharArraste(
  confirmar: () => void,
  cancelar: () => void,
  alvo: EventTarget = window,
) {
  const ac = new AbortController()
  const encerrar = () => ac.abort()
  const finalizar = (acao: () => void) => {
    encerrar()
    acao()
  }
  alvo.addEventListener('pointerup', () => finalizar(confirmar), { signal: ac.signal })
  alvo.addEventListener('pointercancel', () => finalizar(cancelar), { signal: ac.signal })
  alvo.addEventListener('blur', () => finalizar(cancelar), { signal: ac.signal })
  return encerrar
}
