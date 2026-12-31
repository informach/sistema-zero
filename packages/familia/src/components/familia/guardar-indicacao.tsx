'use client'
import { useEffect } from 'react'

// Só um link explícito, já com a sessão do adulto. A pessoa pode sair antes de concluir o cadastro.
export function GuardarIndicacao({ code, viewerId }: { code: string | null; viewerId: string }) {
  useEffect(() => {
    if (!code) return
    let closed = false
    async function save() {
      const res = await fetch('/api/familia/indicacao', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', 'x-sz-viewer': viewerId },
        body: JSON.stringify({ code }),
      }).catch(() => null)
      return !res || res.status >= 500
    }
    void save().then(async (retry) => {
      if (retry && !closed) {
        await new Promise((resolve) => setTimeout(resolve, 1000))
        if (!closed) await save()
      }
    })
    return () => {
      closed = true
    }
  }, [code, viewerId])
  return null
}
