'use client'

import { useState } from 'react'

/** "Copiar o Pix": o texto do Pix vai para a área de transferência, e o botão diz que copiou. */
export function CopyPixButton({ pix }: { pix: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  async function copy() {
    try {
      await navigator.clipboard.writeText(pix)
      setState('copied')
    } catch {
      setState('failed')
    }
  }
  return (
    <span className="escola-wrap">
      <button type="button" className="escola-link" onClick={copy}>
        {state === 'copied' ? 'Pix copiado' : 'Copiar o Pix'}
      </button>
      {state === 'failed' ? (
        <span className="escola-xs" role="alert">
          Não deu para copiar. Selecione o texto: <code>{pix}</code>
        </span>
      ) : null}
      {state === 'copied' ? (
        <span className="escola-sr" role="status">
          O Pix foi copiado.
        </span>
      ) : null}
    </span>
  )
}
