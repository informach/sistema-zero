import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import { BarraDaFerramenta, TelaDaFerramenta, usePecasDoKids } from '@sistemazero/ui/kids'
import { LogOut } from 'lucide-react'
import { type JSX, useEffect, useState } from 'react'
import { useStore } from 'zustand'
import type { PintaWorkshopAsset } from '../../core/assetMemory'
import { COPY } from '../../core/copy'
import { pintaLocalRevisionOf } from '../../core/localAssetOrigin'
import type { RegionTilemapAsset } from '../../core/project'
import { isLocalRegionAsset } from '../../state/localRegionAssetAuthority'
import type { LocalRegionAuthorSession } from '../../state/localRegionAuthorSession'
import { markPintaAssetClosed, markPintaAssetOpen } from '../../state/persistence'
import { createSessionStore, TILEMAP_ZOOM_LEVELS } from '../../state/sessionStore'
import { captureWorkshopPintaAssetForImage } from '../../state/workshopPersistence'
import { usePintaApp } from '../appContext'
import { WorkshopMapDownload } from '../export/WorkshopMapDownload'
import { HostCloudStatus, HostMenuButton, usePintaHostChrome } from '../hostChrome'
import { Button, IconButton } from '../ui/Button'
import { ArrowLeft, Download, Map as MapIcon, Maximize } from '../ui/icons'
import { useToast } from '../ui/Toast'
import { SaveBadge } from './EditorSaveBadge'
import { TilemapEditor } from './TilemapEditor'

export function FocalEditorScreen({
  focal,
  openComplete,
}: {
  focal: LocalRegionAuthorSession
  openComplete: () => Promise<void>
}): JSX.Element {
  const { closeEditor } = usePintaApp()
  const { showToast } = useToast()
  const chrome = usePintaHostChrome()
  const kids = usePecasDoKids()
  const band = useCreatorPresentation()?.band ?? 'realizador'
  const document = useStore(focal.store, (state) => state.document)
  const saving = useStore(focal.store, (state) => state.saving)
  const error = useStore(focal.store, (state) => state.error)
  const [busy, setBusy] = useState(false)
  const [download, setDownload] = useState<{
    asset: RegionTilemapAsset
    catalog: readonly PintaWorkshopAsset[]
  } | null>(null)
  const [session] = useState(() =>
    createSessionStore({
      tool: 'pencil',
      zoom: 2,
      zoomLevels: TILEMAP_ZOOM_LEVELS,
    }),
  )
  useEffect(() => {
    markPintaAssetOpen(focal.id)
    return () => markPintaAssetClosed(focal.id)
  }, [focal.id])
  /**
   * Espera a gravação em andamento e segue. `leave`: a seta e o Avançado saem da janela mesmo
   * quando a última mudança falhou. Ela nunca chegou ao armazenamento (a gravação é atômica),
   * então o cenário guardado é o de antes e a criança fica sabendo pelo aviso.
   */
  async function finish(action: () => Promise<void> | void, leave = false) {
    if (busy) return
    setBusy(true)
    try {
      const result = await focal.flush()
      if (!result.ok && !leave) throw Error(result.message ?? COPY.editor.saveError)
      await action()
      if (!result.ok) showToast(COPY.scene.focal.changeNotSaved)
    } catch (error) {
      showToast(error instanceof Error ? error.message : COPY.editor.saveError)
    } finally {
      setBusy(false)
    }
  }
  function baixar(): void {
    void finish(async () => {
      const revision = focal.store.getState().revision
      const capture = await captureWorkshopPintaAssetForImage(focal.id, {
        namespace: focal.namespace,
      })
      if (
        !capture.ok ||
        capture.source.kind !== 'tilemap' ||
        !isLocalRegionAsset(capture.source) ||
        pintaLocalRevisionOf(capture.source) !== revision ||
        focal.store.getState().revision !== revision
      )
        throw Error(COPY.scene.gestureChanged)
      setDownload({ asset: capture.source, catalog: capture.assets ?? capture.tilesets })
    })
  }
  const baixando = download ? (
    <WorkshopMapDownload
      open
      asset={download.asset}
      catalog={download.catalog}
      onClose={() => setDownload(null)}
    />
  ) : null
  if (kids) {
    const parada = busy || saving
    const sair = () => void finish(closeEditor, true)
    return (
      <TelaDaFerramenta
        nome={document.name}
        className="pin-original"
        parada={busy}
        janelas={baixando}
        barra={
          <BarraDaFerramenta
            faixa={band}
            voltar={{ rotulo: COPY.editor.back, onClick: sair, ocupado: busy }}
            nome={document.name}
            estado={error ? 'falhou' : saving ? 'guardando' : 'guardado'}
            conta={chrome?.status}
            acoes={[
              ...(error
                ? [
                    {
                      id: 'sair',
                      nome: COPY.scene.focal.exitWithoutChange,
                      icone: LogOut,
                      parada,
                      onClick: closeEditor,
                    },
                  ]
                : []),
              {
                id: 'avancado',
                nome: COPY.scene.avancado,
                icone: Maximize,
                parada,
                onClick: () => void finish(openComplete, true),
              },
              {
                id: 'baixar',
                nome: COPY.editor.download,
                icone: Download,
                parada,
                onClick: baixar,
              },
            ]}
            apoios={<CreatorPresentationControls so="apoios" />}
            ajuda={chrome?.askHelp}
            fim={{ rotulo: COPY.faisca.done, onClick: sair, ocupado: busy && 'Guardando…' }}
          />
        }
      >
        <TilemapEditor regional={{ focal, session }} />
      </TelaDaFerramenta>
    )
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="pin-bar shrink-0">
        {chrome?.menu ? <HostMenuButton menu={chrome.menu} /> : null}
        <CreatorPresentationControls />
        <IconButton
          tone="quiet"
          aria-label={COPY.editor.back}
          disabled={busy}
          onClick={() => void finish(closeEditor, true)}
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
        </IconButton>
        <span className="pin-bar-name" style={{ flex: '1 1 8rem' }}>
          <MapIcon aria-hidden="true" className="text-pin-kind-tilemap" />
          <span className="pin-bar-name__text" title={document.name}>
            {document.name}
          </span>
        </span>
        <SaveBadge saveState={error ? 'error' : saving ? 'saving' : 'saved'} saveError={null} />
        {error ? (
          <Button variant="barOutline" disabled={busy || saving} onClick={closeEditor}>
            {COPY.scene.focal.exitWithoutChange}
          </Button>
        ) : null}
        {chrome?.status ? <HostCloudStatus status={chrome.status} variant="bar" /> : null}
        <Button
          variant="barOutline"
          disabled={busy || saving}
          onClick={() => void finish(openComplete, true)}
        >
          {COPY.scene.avancado}
        </Button>
        <Button variant="barPrimary" disabled={busy || saving} onClick={() => baixar()}>
          <Download aria-hidden="true" className="size-5" />
          {COPY.editor.download}
        </Button>
      </header>
      <div inert={busy} className="flex min-h-0 flex-1 flex-col">
        <TilemapEditor regional={{ focal, session }} />
      </div>
      {baixando}
    </div>
  )
}
