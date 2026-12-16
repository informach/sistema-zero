import type { PintaImageRecipe } from '@sistemazero/core/studio/pinta-image'
import { type JSX, lazy, Suspense, useState } from 'react'
import type { ProjectAsset } from '#core'
import { Button, Modal } from '#ui'
import { personalIdOf } from '../../asset-library/personalSync'
import { normalizeSearchText } from '../../core/searchText'
import { useStudioConfig } from '../../studio/config'
import { useT } from '../../studio/i18n'
import type { StudioPintaDrawingSummary } from '../../studio/pinta-library'
import {
  FAISCA_DESENHO_NAO_ENTROU,
  FAISCA_DESENHOS_NAO_VIERAM,
  FaiscaImportFailure,
} from './FaiscaImportFailure'
import { usePintaImporter } from './importers/usePintaImporter'

const PintaImageSelection = lazy(() => import('./PintaImageSelection'))

/**
 * Modal "Trazer do Pinta" — o fluxo PULL de imagens: lista TODOS os desenhos
 * da galeria do Pinta (via o adapter do host), com busca por nome, e importa o
 * escolhido direto para o projeto. Fica ABERTA após adicionar (dá para trazer
 * vários); o selo "✓ no projeto" (derivado do `libId personal:<id>` dos assets
 * do projeto) atualiza na hora e responde o "o que eu já trouxe?".
 *
 * Modal aninhada sobre o AssetsPanel — mesmo precedente do TileConfigDialog
 * (`<dialog>.showModal()` empilha no top-layer nativo; Esc fecha só a de cima).
 */
export interface PintaImportDialogProps {
  onClose: () => void
  /** Chamado após um import bem-sucedido (o painel re-lista "Meus desenhos"). */
  onImported?: () => void
  /** Snapshot captured when reviewing this existing portable image. */
  initialTarget?: ProjectAsset
  /**
   * `cenario` (16/12/2026, o + da fileira de Cenários da Cena Viva): só os fundos e os mapas do
   * Pinta, o desenho entra marcado como fundo (`ProjectAsset.background`) e a janela fecha depois
   * de trazer. Um desenho que já está no projeto só ganha a marca.
   */
  purpose?: 'cenario'
}

/** Os papéis do Pinta que viram cenário (o fundo e o mapa desenhado inteiro). */
const CENARIO_ROLES: ReadonlySet<StudioPintaDrawingSummary['role']> = new Set([
  'background',
  'tilemap',
])

/** Filtro puro da busca (nome + nome do jogo, sem acento/caixa). */
export function filterPintaDrawings(
  drawings: readonly StudioPintaDrawingSummary[],
  query: string,
): StudioPintaDrawingSummary[] {
  const q = normalizeSearchText(query.trim())
  if (!q) return [...drawings]
  return drawings.filter((d) => normalizeSearchText(`${d.name} ${d.projectName ?? ''}`).includes(q))
}

const KIND_LABEL_KEY: Record<StudioPintaDrawingSummary['role'], string> = {
  sprite: 'pintaImport.kind.sprite',
  background: 'pintaImport.kind.background',
  tileset: 'pintaImport.kind.tileset',
  tilemap: 'pintaImport.kind.tilemap',
}

/** Emoji do tipo — fallback visual quando o desenho não tem miniatura. */
const KIND_EMOJI: Record<StudioPintaDrawingSummary['role'], string> = {
  sprite: '🧍',
  background: '🖼️',
  tileset: '🧩',
  tilemap: '🗺️',
}

export function PintaImportDialog({
  onClose,
  onImported,
  initialTarget,
  purpose,
}: PintaImportDialogProps): JSX.Element {
  const cenario = purpose === 'cenario'
  const t = useT()
  // Faísca: a falha vira o cartão grande com "Tentar de novo" e "Voltar ao jogo" (canvas parte 2).
  const faisca = useStudioConfig().faisca === true
  const [query, setQuery] = useState('')
  const {
    adapter,
    assets,
    python,
    load,
    reload,
    busyId,
    error,
    setError,
    owner,
    close,
    selectedDrawingId,
    setSelectedDrawingId,
    inProject,
    add,
  } = usePintaImporter({
    onClose,
    onImported,
    initialTarget,
    cenario,
    closeAfterAdd: !!initialTarget || cenario,
  })
  const handleAdd = async (
    drawing: StudioPintaDrawingSummary,
    recipe?: PintaImageRecipe,
  ): Promise<void> => {
    await add(drawing, recipe)
  }

  const visible =
    load.phase === 'ready'
      ? filterPintaDrawings(load.drawings, query).filter(
          (drawing) => !cenario || CENARIO_ROLES.has(drawing.role),
        )
      : []
  const selectedDrawing =
    load.phase === 'ready' ? load.drawings.find((item) => item.id === selectedDrawingId) : undefined
  const backToGallery = () => {
    owner.preview?.abort()
    if (initialTarget) {
      close()
      return
    }
    setSelectedDrawingId(null)
    reload()
    setError(null)
  }

  return (
    <Modal
      open
      onClose={close}
      title={t(cenario ? 'pintaImport.titleCenario' : 'pintaImport.title')}
      className="w-[680px] max-w-[92vw]"
      footer={
        <Button variant="ghost" size="sm" onClick={close}>
          {t('pintaImport.close')}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="text-sm text-sz-fg-soft">
          {t(cenario ? 'pintaImport.subtitleCenario' : 'pintaImport.subtitle')}
        </p>

        <input
          type="search"
          name="pinta-drawing-search"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
          aria-label={t('pintaImport.search.label')}
          placeholder={t('pintaImport.search.placeholder')}
          className="h-9 min-w-0 rounded-md border border-sz-border bg-sz-bg px-3 text-sm font-normal text-sz-fg outline-none focus:border-sz-accent"
        />

        {error && faisca ? (
          <FaiscaImportFailure titulo={FAISCA_DESENHO_NAO_ENTROU} tecnico={error} onBack={close} />
        ) : error ? (
          <p
            role="alert"
            className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400"
          >
            {error}
          </p>
        ) : null}
        {python &&
        !adapter?.previewImage &&
        load.phase === 'ready' &&
        load.drawings.some((drawing) => !drawing.regionalWorld) ? (
          <p role="alert" className="text-sm text-sz-fg-soft">
            {t('pintaImport.image.unavailable')}
          </p>
        ) : null}
        {python && selectedDrawing && adapter ? (
          <Suspense fallback={<p role="status">{t('pintaImport.image.preparing')}</p>}>
            <PintaImageSelection
              key={`${selectedDrawing.id}:${initialTarget?.id ?? ''}`}
              drawing={selectedDrawing}
              adapter={adapter}
              owner={owner}
              target={initialTarget}
              busy={busyId !== null}
              onBack={backToGallery}
              onConfirm={(recipe) => void handleAdd(selectedDrawing, recipe)}
            />
          </Suspense>
        ) : null}
        {python && selectedDrawingId && !selectedDrawing && load.phase === 'ready' ? (
          <div role="alert">
            <p>{t('pintaImport.image.selectionMissing')}</p>
            <Button variant="ghost" size="sm" onClick={backToGallery}>
              {t('pintaImport.image.back')}
            </Button>
          </div>
        ) : null}

        {load.phase === 'loading' ? (
          <p role="status" className="text-sm text-sz-fg-soft">
            {t('pintaImport.loading')}
          </p>
        ) : null}

        {load.phase === 'error' && faisca ? (
          <FaiscaImportFailure
            titulo={FAISCA_DESENHOS_NAO_VIERAM}
            onRetry={reload}
            onBack={close}
          />
        ) : load.phase === 'error' ? (
          <div role="alert" className="flex flex-wrap items-center gap-2">
            <p className="text-sm text-sz-fg-soft">{t('pintaImport.loadError')}</p>
            <Button variant="subtle" size="sm" onClick={() => reload()}>
              {t('pintaImport.retry')}
            </Button>
          </div>
        ) : null}

        {load.phase === 'ready' && load.drawings.length === 0 ? (
          <p className="text-sm text-sz-fg-soft">{t('pintaImport.empty')}</p>
        ) : null}

        {load.phase === 'ready' && load.drawings.length > 0 && visible.length === 0 ? (
          <p className="text-sm text-sz-fg-soft">{t('pintaImport.noResults')}</p>
        ) : null}

        {visible.length > 0 && !(python && selectedDrawingId) ? (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {visible.map((drawing) => {
              const added = inProject.has(drawing.id)
              return (
                <li
                  key={drawing.id}
                  className="flex flex-col gap-2 rounded-md border border-sz-border bg-sz-panel-soft p-2"
                >
                  <div className="flex items-center gap-2">
                    {drawing.thumbDataUrl ? (
                      <img
                        src={drawing.thumbDataUrl}
                        alt=""
                        width={48}
                        height={48}
                        loading="lazy"
                        className="h-12 w-12 shrink-0 rounded bg-sz-bg object-contain"
                        style={
                          drawing.style === 'pixel' ? { imageRendering: 'pixelated' } : undefined
                        }
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-sz-bg text-2xl"
                      >
                        {KIND_EMOJI[drawing.role]}
                      </span>
                    )}
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate font-mono text-xs text-sz-fg" title={drawing.name}>
                        {drawing.name}
                      </span>
                      <span className="text-[10px] text-sz-fg-soft">
                        {t(KIND_LABEL_KEY[drawing.role])}
                      </span>
                      {drawing.projectName ? (
                        <span
                          className="truncate text-[10px] text-sz-fg-soft"
                          title={drawing.projectName}
                        >
                          {t('pintaImport.gameBadge', { name: drawing.projectName })}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex min-h-8 items-center justify-end gap-2">
                    {/* An existing drawing is never added twice. Regional maps can
                        explicitly refresh their captured PNG, including on a new device. */}
                    {cenario ? (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={busyId !== null}
                        onClick={() => void handleAdd(drawing)}
                      >
                        {busyId === drawing.id
                          ? t('pintaImport.adding')
                          : t('pintaImport.useAsScene')}
                      </Button>
                    ) : python && !drawing.regionalWorld ? (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={busyId !== null || !adapter?.previewImage}
                        onClick={() => {
                          owner.preview?.abort()
                          setSelectedDrawingId(drawing.id)
                          setError(null)
                        }}
                      >
                        {t(added ? 'pintaImport.image.chooseAnother' : 'pintaImport.image.choose')}
                      </Button>
                    ) : added ? (
                      <>
                        <span className="inline-flex items-center text-xs font-semibold text-emerald-500">
                          {t('pintaImport.inProject')}
                        </span>
                        {assets.some(
                          (asset) => personalIdOf(asset) === drawing.id && !!asset.regional,
                        ) ? (
                          <Button
                            variant="subtle"
                            size="sm"
                            disabled={busyId !== null}
                            onClick={() => void handleAdd(drawing)}
                          >
                            {busyId === drawing.id
                              ? t('pintaImport.adding')
                              : t('pintaImport.refreshMap')}
                          </Button>
                        ) : null}
                        {drawing.style === 'vector' &&
                        assets.some(
                          (asset) =>
                            personalIdOf(asset) === drawing.id &&
                            !asset.dataUrl.startsWith('data:image/svg+xml'),
                        ) ? (
                          <Button
                            variant="subtle"
                            size="sm"
                            disabled={busyId !== null}
                            onClick={() => void handleAdd(drawing)}
                          >
                            {busyId === drawing.id
                              ? t('pintaImport.adding')
                              : t('pintaImport.refreshVector')}
                          </Button>
                        ) : null}
                      </>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={busyId !== null}
                        onClick={() => void handleAdd(drawing)}
                      >
                        {busyId === drawing.id ? t('pintaImport.adding') : t('pintaImport.add')}
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        ) : null}
      </div>
    </Modal>
  )
}
