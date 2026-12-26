import { type AvisoDaGaleria, PacoteSendoFeito } from '@sistemazero/ui/kids/galeria'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { MoldaAssetSummary } from '../../core/assetSummary'
import { COPY } from '../../core/copy'
import { triggerDownload } from '../../export/download'
import { GALLERY_ZIP_FILE_NAME, GalleryZipError, zipGalleryBlob } from '../../export/zip'
import { useGallery, useMoldaApp } from '../appContext'

/** Junta a galeria inteira num arquivo, com a conta no pé da tela e o "Parar". */
export function useBaixarTudo(
  assets: readonly MoldaAssetSummary[],
  avisar: (aviso: AvisoDaGaleria) => void,
): { baixar: () => Promise<void>; andamento: ReactNode } {
  const { persistence, scene } = useMoldaApp()
  // A lista da oficina nova não respondeu: um pacote sem as criações dela, dito pronto, seria o único
  // arquivo da criança mentindo para ela. Nesse caso o pedido é recusado.
  const sceneUnavailable = useGallery((state) => state.sceneUnavailable)
  const [feitas, setFeitas] = useState<number | null>(null)
  const parar = useRef<AbortController | null>(null)
  /** O "Tentar de novo" do aviso usa a lista de agora, e não a de quando falhou. */
  const deNovo = useRef<() => void>(() => {})
  useEffect(() => () => parar.current?.abort(), [])

  const contar = (texto: string, falha = false) =>
    avisar({
      texto,
      fala: texto,
      falha,
      ...(falha ? { acao: { nome: 'Tentar de novo', aoTocar: () => deNovo.current() } } : {}),
    })
  async function baixar(): Promise<void> {
    if (!assets.length || parar.current) return
    if (sceneUnavailable) return contar(COPY.gallery.downloadFailed, true)
    const pedido = new AbortController()
    parar.current = pedido
    setFeitas(0)
    try {
      // Só o "Baixar tudo" lê o conteúdo: a lista e a busca vivem dos resumos.
      const content = await persistence.loadAll()
      let faltaram = 0
      const scenes = assets
        .filter((asset) => asset.formatVersion === 2)
        .map((asset) => ({
          name: asset.name,
          async read() {
            const json = await scene.readProject(asset.id)
            if (json === null) faltaram++
            return json
          },
        }))
      const blob = await zipGalleryBlob(content, {
        signal: pedido.signal,
        scenes,
        onProgress: ({ processed }) => setFeitas(processed),
      })
      if (!triggerDownload(blob, GALLERY_ZIP_FILE_NAME)) contar(COPY.gallery.downloadFailed, true)
      // A criação que não pôde ser lida é contada: o pacote parece completo e não é.
      else if (faltaram) contar(COPY.gallery.downloadSkippedScene(faltaram), true)
      else contar(COPY.gallery.downloadReady)
    } catch (erro) {
      if (erro instanceof GalleryZipError && erro.code === 'aborted')
        contar(COPY.gallery.downloadCancelled)
      else contar(COPY.gallery.downloadFailed, true)
    } finally {
      parar.current = null
      setFeitas(null)
    }
  }
  deNovo.current = () => void baixar()
  return {
    baixar,
    andamento:
      feitas === null ? null : (
        <PacoteSendoFeito
          feito={feitas}
          total={assets.length}
          cor="teal"
          onParar={() => parar.current?.abort()}
        >
          Os céus demoram um pouquinho.
        </PacoteSendoFeito>
      ),
  }
}
