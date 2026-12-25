import { useEffect, useRef, useState } from 'react'
import { isTilesetKind } from '../../core/project'
import { usePintaApp } from '../appContext'
import { trazerDoArquivo } from './ler-arquivo'

export interface Chegada {
  quantos: number
  /** O primeiro que entrou e não é um conjunto de peças, para o "Ver". */
  abrir: string | null
}

/**
 * Os desenhos que o responsável mandou pela Família: com a galeria lida, cada arquivo entra pelo
 * mesmo caminho do "Trazer um arquivo" e só então é confirmado. O que falha fica para a próxima vez,
 * sem assustar a criança. O adaptador pode mudar de identidade a cada desenho do host: a leitura é
 * uma por montagem.
 */
export function useEnviosDoAdulto(pronta: boolean): {
  chegada: Chegada | null
  esquecer: () => void
} {
  const { adapter, gallery, persistence } = usePintaApp()
  const [chegada, setChegada] = useState<Chegada | null>(null)
  const caixa = useRef(adapter.guardianInbox)
  caixa.current = adapter.guardianInbox
  const recebidos = useRef(new Set<string>())
  const temCaixa = adapter.guardianInbox !== undefined
  useEffect(() => {
    const inbox = caixa.current
    if (!pronta || !temCaixa || !inbox) return
    let vale = true
    const receber = async () => {
      const antes = new Set(gallery.getState().assets.map((asset) => asset.id))
      let quantos = 0
      for (const envio of await inbox.list()) {
        if (!vale) return
        if (recebidos.current.has(envio.id)) continue
        recebidos.current.add(envio.id)
        try {
          // Os bytes, e não o Blob, viram o File: o nome (que diz se é .zip) vale sempre.
          const file = new File([await envio.file.arrayBuffer()], envio.name, {
            type: envio.file.type,
          })
          const veio = await trazerDoArquivo(file, gallery, persistence)
          if (!veio.ok) throw new Error(veio.motivo)
          // Sem a confirmação o arquivo volta na próxima abertura; o desenho já entrou.
          await inbox.ack(envio.id).catch(() => undefined)
          quantos++
        } catch (erro) {
          recebidos.current.delete(envio.id)
          console.warn('[pinta] o desenho do responsável não entrou', envio.id, erro)
        }
      }
      if (!quantos || !vale) return
      const novo = gallery
        .getState()
        .assets.find((asset) => !antes.has(asset.id) && !isTilesetKind(asset))
      setChegada({ quantos, abrir: novo?.id ?? null })
    }
    void receber().catch((erro) =>
      console.warn('[pinta] não deu para ler os desenhos do responsável', erro),
    )
    return () => {
      vale = false
    }
  }, [pronta, temCaixa, gallery, persistence])
  return { chegada, esquecer: () => setChegada(null) }
}
