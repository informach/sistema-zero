'use client'

import { useCallback, useLayoutEffect, useRef } from 'react'

/** O ACK pode ser histórico no servidor; só a instância que o pediu pode alterar esta tela. */
export function useLearningRequestInstance(scope: string, onSessionChange: () => void) {
  const instance = useRef<symbol | null>(null),
    onChange = useRef(onSessionChange)
  useLayoutEffect(() => {
    onChange.current = onSessionChange
  })
  useLayoutEffect(() => {
    instance.current = Symbol(scope)
    const invalidate = () => {
      instance.current = Symbol(scope)
      onChange.current()
    }
    window.addEventListener('sz:session-changed', invalidate)
    window.addEventListener('storage', invalidate)
    return () => {
      instance.current = null
      window.removeEventListener('sz:session-changed', invalidate)
      window.removeEventListener('storage', invalidate)
    }
  }, [scope])
  return useCallback(() => {
    const captured = instance.current
    return () => captured !== null && instance.current === captured
  }, [])
}
