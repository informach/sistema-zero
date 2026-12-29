import type { PintaImageRecipe } from '@sistemazero/core/studio/pinta-image'
import { usePecasDoKids } from '@sistemazero/ui/kids'
import { type JSX, lazy, Suspense, useState } from 'react'
import type { ProjectAsset } from '#core'
import { Abrindo, AvisoDaArea, Button, Modal, NotaDaJanela } from '#ui'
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
import {
  CartaoDaGaleria,
  EstadoDaGaleria,
  ProcurarNaGaleria,
  textosDaGaleria,
} from './pecasDaGaleria'
import { GradeDosMateriais } from './tabs/common'
import { DesenhoNoJogo } from './trazer/DesenhoNoJogo'
import type { TrazerTipo } from './trazer/trazerModel'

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

const TIPO_DO_DESENHO: Record<StudioPintaDrawingSummary['role'], TrazerTipo> = {
  sprite: 'personagem',
  background: 'cenario',
  tileset: 'pecas',
  tilemap: 'mapa',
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
  const { faisca, explorador } = useStudioConfig()
  const kids = usePecasDoKids()
  const [trazido, setTrazido] = useState<StudioPintaDrawingSummary | null>(null)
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
    const fim = await add(drawing, recipe)
    if (fim === 'ok' && kids && !python && !initialTarget && !cenario && (faisca || explorador))
      setTrazido(drawing)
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

  if (trazido)
    return (
      <DesenhoNoJogo
        desenho={{
          name: trazido.name,
          thumb: trazido.thumbDataUrl,
          pixel: trazido.style === 'pixel',
        }}
        personagem={trazido.role === 'sprite'}
        continuar={close}
        trazerOutro={() => setTrazido(null)}
      />
    )
  return (
    <Modal
      open
      onClose={close}
      title={t(cenario ? 'pintaImport.titleCenario' : 'pintaImport.title')}
      className="w-[680px] max-w-[92vw]"
      closeLabel={t('pintaImport.close')}
    >
      <div className="flex flex-col gap-3">
        <p className="text-sm text-sz-fg-soft">
          {t(cenario ? 'pintaImport.subtitleCenario' : 'pintaImport.subtitle')}
        </p>

        <ProcurarNaGaleria
          nome="pinta-drawing-search"
          rotulo={t('pintaImport.search.label')}
          dica={t('pintaImport.search.placeholder')}
          busca={query}
          onBusca={setQuery}
        />

        {error && faisca ? (
          <FaiscaImportFailure titulo={FAISCA_DESENHO_NAO_ENTROU} tecnico={error} onBack={close} />
        ) : error ? (
          <NotaDaJanela tom="falha">{error}</NotaDaJanela>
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
          <Suspense fallback={<Abrindo>{t('pintaImport.image.preparing')}</Abrindo>}>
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
          <AvisoDaArea
            urgente
            acoes={[{ nome: t('pintaImport.image.back'), onClick: backToGallery }]}
          >
            {t('pintaImport.image.selectionMissing')}
          </AvisoDaArea>
        ) : null}

        {load.phase === 'error' && faisca ? (
          <FaiscaImportFailure
            titulo={FAISCA_DESENHOS_NAO_VIERAM}
            onRetry={reload}
            onBack={close}
          />
        ) : (
          <EstadoDaGaleria
            fase={load.phase}
            quantos={load.phase === 'ready' ? load.drawings.length : 0}
            visiveis={visible.length}
            textos={textosDaGaleria(t, 'pintaImport')}
            onRetry={() => reload()}
          />
        )}

        {visible.length > 0 && !(python && selectedDrawingId) ? (
          <GradeDosMateriais>
            {visible.map((drawing) => {
              const added = inProject.has(drawing.id)
              return (
                <CartaoDaGaleria
                  key={drawing.id}
                  nome={drawing.name}
                  miniatura={drawing.thumbDataUrl}
                  pixelado={drawing.style === 'pixel'}
                  tipo={TIPO_DO_DESENHO[drawing.role]}
                  detalhes={[
                    t(KIND_LABEL_KEY[drawing.role]),
                    drawing.projectName &&
                      t('pintaImport.gameBadge', { name: drawing.projectName }),
                  ]}
                  noProjeto={
                    added &&
                    !cenario &&
                    !(python && !drawing.regionalWorld) &&
                    t('pintaImport.inProject')
                  }
                >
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
                </CartaoDaGaleria>
              )
            })}
          </GradeDosMateriais>
        ) : null}
      </div>
    </Modal>
  )
}
