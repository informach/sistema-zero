import { useEffect, useRef, useState } from 'react'
import { useMoldaApp } from '../appContext'
import { trazerDoArquivo } from './ler-arquivo'

export interface Chegada {
  quantos: number
  /** O primeiro que entrou, para o "Ver". */
  abrir: string | null
}

/**
 * As criações que o responsável mandou pela Família: ao abrir a galeria, cada arquivo entra pelo
 * mesmo caminho do "Trazer um arquivo" e só então é confirmado. O que falha fica para a próxima vez.
 * O adaptador pode mudar de identidade a cada desenho do host: a leitura é uma por montagem, e um
 * envio que já entrou não entra de novo, nem antes de a confirmação chegar.
 */
export function useEnviosDoAdulto(): { chegada: Chegada | null; esquecer: () => void } {
  const { adapter, gallery } = useMoldaApp()
  const [chegada, setChegada] = useState<Chegada | null>(null)
  const caixa = useRef(adapter.guardianInbox)
  caixa.current = adapter.guardianInbox
  const recebidos = useRef(new Set<string>())
  const temCaixa = adapter.guardianInbox !== undefined
  useEffect(() => {
    const inbox = caixa.current
    if (!temCaixa || !inbox) return
    let vale = true
    const receber = async () => {
      let quantos = 0
      let abrir: string | null = null
      for (const envio of await inbox.list()) {
        if (!vale) return
        if (recebidos.current.has(envio.id)) continue
        recebidos.current.add(envio.id)
        const antes = new Set(gallery.getState().assets.map((asset) => asset.id))
        const veio = await trazerDoArquivo(
          new File([envio.file], envio.name, { type: envio.file.type }),
          gallery,
        )
        if (!veio.ok) {
          recebidos.current.delete(envio.id)
          continue
        }
        abrir ??= gallery.getState().assets.find((asset) => !antes.has(asset.id))?.id ?? null
        // Sem a confirmação o arquivo volta na próxima abertura; a criação já entrou.
        await inbox.ack(envio.id).catch(() => undefined)
        quantos++
      }
      if (quantos && vale) setChegada({ quantos, abrir })
    }
    void receber().catch(() => undefined)
    return () => {
      vale = false
    }
  }, [temCaixa, gallery])
  return { chegada, esquecer: () => setChegada(null) }
}
