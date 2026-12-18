import { useMemo, useRef, useState } from 'react'
import { activeShapesOf } from '../../../core/assetEdit'
import { COPY } from '../../../core/copy'
import { newId } from '../../../core/id'
import { restoreVectorVersion, saveVectorVersion } from '../../../core/vectorVersions'
import { assetToJson, isTilemapBundle } from '../../../export/assetJson'
import { readPintaBackupFile } from '../../../export/backupFile'
import { triggerDownload } from '../../../export/download'
import { dataUrlToBlob } from '../../../export/png'
import { importPintaJson } from '../../../export/projectJson'
import { buildStudioMapBundle } from '../../../export/studioMapBundle'
import { usePintaApp } from '../../appContext'
import { useToast } from '../../ui/Toast'
import { useEditorStores, useSession } from '../editorContext'
import { useVectorEditor } from '../vector/VectorEditorScope'
import { type DesenhoComCamadas, temCamadas } from './camadas'
import { impressaoParaConferir, tamanhoDoQuadro, tamanhoEmTexto } from './inventor'

/** Versões e arquivos do mesmo desenho, independentemente da tela que o abriu. */
export function useArquivoVetorial(
  asset: DesenhoComCamadas,
  arquivoAberto: boolean,
  fala: (texto: string, fixa: boolean) => void,
  fecharPainel: () => void,
  conferir: (atual: DesenhoComCamadas, impressao: string | null) => boolean,
) {
  const { editor, session } = useEditorStores()
  const { adapter, gallery, persistence } = usePintaApp()
  const { showToast } = useToast()
  const { setSelectedIds } = useVectorEditor()
  const animationId = useSession((state) => state.animationId)
  const frameIndex = useSession((state) => state.frameIndex)
  const [ocupado, setOcupado] = useState(false)

  const [usando, setUsando] = useState(false)
  const enviando = useRef(false)

  async function usarNoJogo(): Promise<void> {
    if (enviando.current) return
    const atual = editor.getState().asset
    if (!temCamadas(atual)) return
    enviando.current = true
    setUsando(true)
    try {
      const agora = await impressaoParaConferir(atual)
      if (!conferir(atual, agora)) return
      if (!adapter.sendToStudio || !atual.projectRef) {
        fala(COPY.inventor.semJogo, true)
        return
      }
      const flushed = await editor.getState().flush()
      if (!flushed.ok) {
        showToast(flushed.error)
        return
      }
      // O desenho pode mudar durante a conferência, a gravação ou a exportação.
      // Nunca mandar uma revisão diferente daquela que passou nos critérios.
      if (editor.getState().asset !== atual) {
        fala(COPY.inventor.mudouNoEnvio, true)
        return
      }
      const payload = await buildStudioMapBundle(atual, gallery.getState().assets, {
        animationId,
        frameIndex,
      })
      if (!payload) {
        showToast(COPY.sendToStudio.error)
        return
      }
      if (editor.getState().asset !== atual) {
        fala(COPY.inventor.mudouNoEnvio, true)
        return
      }
      const result = await adapter.sendToStudio(payload)
      if (!result.ok) {
        showToast(result.error ?? COPY.sendToStudio.error)
        return
      }
      fala(COPY.inventor.foiParaOJogo, true)
    } catch {
      showToast(COPY.sendToStudio.error)
    } finally {
      enviando.current = false
      setUsando(false)
    }
  }

  function guardarVersao(nome: string, porque: string): boolean {
    const limpo = nome.trim()
    if (!limpo) {
      fala(COPY.inventor.versaoSemNome, true)
      return false
    }
    const atual = editor.getState().asset
    if (!temCamadas(atual)) return false
    const next = saveVectorVersion(atual, {
      name: limpo,
      now: Date.now(),
      id: newId(),
      why: porque,
    })
    if (!next) {
      fala(COPY.inventor.versaoGrande, true)
      return false
    }
    if (!editor.getState().commit(next)) return false
    fala(COPY.inventor.versaoGuardada(limpo), false)
    return true
  }

  function voltarAVersao(id: string): void {
    const atual = editor.getState().asset
    if (!temCamadas(atual)) return
    const nome = atual.versions?.find((versao) => versao.id === id)?.name ?? ''
    const next = restoreVectorVersion(atual, id, { now: Date.now(), newId: newId() })
    if (!next || !editor.getState().commit(next)) {
      fala(COPY.inventor.naoVoltou, true)
      return
    }
    setSelectedIds([])
    session.getState().selectFrame(0)
    fecharPainel()
    fala(COPY.inventor.voltou(nome), false)
  }

  // ── Arquivo ───────────────────────────────────────────────────────────────
  const tamanhoDoArquivo = useMemo(() => {
    if (!arquivoAberto) return ''
    try {
      return tamanhoEmTexto(new TextEncoder().encode(assetToJson(asset)).byteLength)
    } catch {
      return ''
    }
  }, [arquivoAberto, asset])
  const quadro = tamanhoDoQuadro(asset)

  async function baixarEditavel(): Promise<void> {
    if (ocupado) return
    setOcupado(true)
    try {
      const atual = editor.getState().asset
      const { workshopAssetBundleToJson } = await import('../../../export/workshopDocument')
      const result = await workshopAssetBundleToJson(atual, gallery.getState().assets)
      if (!result.ok) {
        showToast(COPY.exportDialog.editableFailed)
        return
      }
      triggerDownload(
        new Blob([result.json], { type: 'application/json' }),
        `${atual.name}.pinta.json`,
      )
      fala(COPY.inventor.baixado(atual.name), false)
    } catch {
      showToast(COPY.exportDialog.editableFailed)
    } finally {
      setOcupado(false)
    }
  }

  async function exportarImagem(): Promise<void> {
    if (ocupado) return
    setOcupado(true)
    try {
      const atual = editor.getState().asset
      const ativo = activeShapesOf(atual, { animationId, frameIndex })
      const { vectorPngDataUrl } = await import('../../../vector/rasterize')
      const dataUrl = ativo ? await vectorPngDataUrl(ativo) : null
      const blob = dataUrl ? dataUrlToBlob(dataUrl) : null
      if (!blob) {
        showToast(COPY.toast.downloadError)
        return
      }
      triggerDownload(blob, `${atual.name}.png`)
      try {
        adapter.onImageExported?.({ id: atual.id, name: atual.name }, 'png')
      } catch {
        // O registro na conta é um extra: a imagem já foi baixada.
      }
      fala(
        COPY.inventor.imagemFeita(atual.name, COPY.inventor.dimensao(quadro.width, quadro.height)),
        false,
      )
    } catch {
      showToast(COPY.toast.downloadError)
    } finally {
      setOcupado(false)
    }
  }

  /** "Trazer de volta um arquivo seu": o MESMO caminho do "Trazer de volta" da galeria. */
  async function trazerDeVolta(file: File): Promise<void> {
    try {
      const read = await readPintaBackupFile(file)
      if (!read.ok) {
        showToast(COPY.gallery.restoreError)
        return
      }
      const { assets: restored, warnings } = persistence.workshopReader
        ? await (await import('../../../export/workshopDocument')).readPintaWorkshopBackup(
            read.text,
          )
        : importPintaJson(read.text)
      if (restored.length === 0) {
        showToast(warnings[0] ?? COPY.gallery.restoreError)
        return
      }
      const { added } = await gallery
        .getState()
        .importAssets(restored, { atomic: isTilemapBundle(restored) })
      showToast(
        added === 0
          ? (gallery.getState().mutateError ?? COPY.gallery.restoreError)
          : added === 1
            ? COPY.gallery.restoredOne
            : COPY.gallery.restoredMany(added),
      )
    } catch {
      showToast(COPY.gallery.restoreError)
    }
  }

  return {
    usando,
    usarNoJogo,
    guardarVersao,
    voltarAVersao,
    tamanhoDoArquivo,
    quadro,
    baixarEditavel,
    exportarImagem,
    trazerDeVolta,
    ocupado,
  }
}
