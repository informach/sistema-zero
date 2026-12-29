'use client'

import { RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Lembrete } from '../avisos'
import { Botao } from '../botao'
import type { FerramentaDeCriar } from './assunto'
import { Dizer, JanelaDoZappy } from './partes'

const TITULO = 'Chegou uma versão nova!'

/**
 * Há uma criação da conta feita numa versão que esta página ainda não conhece. A janela não fecha: o
 * caminho é atualizar. Se a pessoa já atualizou nesta visita e o aviso continua, ele vira uma linha
 * no alto da galeria, e as outras criações abrem.
 */
export function VersaoNova({
  ferramenta,
  crianca,
}: {
  ferramenta: FerramentaDeCriar
  /** Até o Explorador. */
  crianca: boolean
}) {
  const chave = `sz-versao-nova:${ferramenta}`
  const [jaFoi, setJaFoi] = useState<boolean | null>(null)
  useEffect(() => {
    try {
      setJaFoi(window.sessionStorage.getItem(chave) === '1')
    } catch {
      setJaFoi(false)
    }
  }, [chave])
  if (jaFoi === null) return null
  const frase = `Seu trabalho está guardado. ${crianca ? 'Aperte para atualizar.' : 'Atualize para continuar.'}`
  const atualizar = (
    <Botao
      papel="seguir"
      grande={!jaFoi}
      icone={RefreshCw}
      onClick={() => {
        try {
          window.sessionStorage.setItem(chave, '1')
        } catch {
          // Sem armazenamento a janela volta a aparecer; atualizar continua valendo.
        }
        window.location.reload()
      }}
    >
      Atualizar
    </Botao>
  )
  return jaFoi ? (
    <Lembrete
      icone={RefreshCw}
      tom="mudou"
      ouvir={<Dizer frases={[TITULO, frase]} />}
      acoes={atualizar}
    >
      {`${TITULO} ${frase}`}
    </Lembrete>
  ) : (
    <JanelaDoZappy
      titulo={TITULO}
      frase={frase}
      jeito="happy"
      semX
      onFechar={() => {}}
      acoes={atualizar}
    />
  )
}
