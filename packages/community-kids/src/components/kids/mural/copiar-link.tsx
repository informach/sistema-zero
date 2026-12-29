'use client'

import { Botao } from '@sistemazero/member-shell/components/kids'
import { Check, Link as Elo } from 'lucide-react'
import { useState } from 'react'
import { useCrianca } from '../moldura/faixa'

/**
 * O endereço de um jogo, para mandar a alguém. Do Construtor em diante abre o compartilhar do
 * aparelho, quando ele tem um; fechar esse compartilhar não copia nada.
 */
export function CopiarLink({
  titulo,
  playUrl,
  cheio,
}: {
  titulo: string
  playUrl: string
  cheio?: boolean
}) {
  const crianca = useCrianca()
  const [estado, setEstado] = useState<'parado' | 'copiado' | 'falhou'>('parado')
  async function copiar() {
    const url = new URL(playUrl, window.location.origin).href
    if (!crianca && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: titulo, url })
        return
      } catch (causa) {
        if ((causa as Error).name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setEstado('copiado')
    } catch {
      setEstado('falhou')
    }
  }
  const [parado, copiado, falhou] = crianca
    ? ['Copiar o endereço', 'Endereço copiado', 'Não deu para copiar agora.']
    : ['Copiar link', 'Link copiado!', 'Não consegui copiar o link.']
  return (
    <>
      <Botao
        papel="outro"
        icone={estado === 'copiado' ? Check : Elo}
        cheio={cheio}
        onClick={() => void copiar()}
      >
        {estado === 'copiado' ? copiado : parado}
      </Botao>
      <span role="status" className={estado === 'falhou' ? 'w-full font-extrabold' : 'sr-only'}>
        {estado === 'falhou' ? falhou : estado === 'copiado' ? copiado : ''}
      </span>
    </>
  )
}
