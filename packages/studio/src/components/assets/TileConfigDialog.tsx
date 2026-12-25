import { BrickWall, Check } from 'lucide-react'
import { type JSX, useEffect, useMemo, useRef, useState } from 'react'
import type { ProjectAsset } from '#core'
import { Abrindo, BotaoDeDesistir, Button, Modal, NotaDaJanela, PeDaJanela } from '#ui'
import { useProjectStore } from '../../state/projectStore'
import {
  imageDataFromDataUrl,
  imageToTilemapMeta,
  MAX_UNIQUE_TILES,
  type SliceResult,
  sliceTiles,
} from './tileSlicer'

/**
 * "Usar como conjunto de peças" / "Usar como mapa de tiles (fatiar)" — o caminho
 * do UPLOAD sem Pinta. Os dois modos convergem para os MESMOS metadados que o
 * Pinta manda pela ponte (`asset.tileset` / `asset.tilemap`), então tudo que
 * funciona para desenhos do Pinta (seletor de sólidos, editor de grade, bloco
 * "Criar mapa do meu desenho") passa a valer para imagens enviadas do computador.
 *
 * happy-dom não tem canvas: as prévias/fatiador só rodam em browser real (a UI
 * degrada com mensagem gentil; a lógica pura vive em tileSlicer.ts, testada).
 */
export interface TileConfigDialogProps {
  asset: ProjectAsset
  mode: 'tileset' | 'tilemap'
  onClose: () => void
}

const TILE_PRESETS = [8, 16, 32] as const

function TileThumb({
  dataUrl,
  tileSize,
  cols,
  index,
}: {
  dataUrl: string
  tileSize: number
  cols: number
  index: number
}): JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const img = new Image()
    img.onload = () => {
      ctx.imageSmoothingEnabled = false
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const sx = (index % cols) * tileSize
      const sy = Math.floor(index / cols) * tileSize
      ctx.drawImage(img, sx, sy, tileSize, tileSize, 0, 0, canvas.width, canvas.height)
    }
    img.src = dataUrl
  }, [dataUrl, tileSize, cols, index])
  return (
    <canvas
      ref={ref}
      width={28}
      height={28}
      className="h-7 w-7"
      style={{ imageRendering: 'pixelated' }}
    />
  )
}

/** Peça ÚNICA do fatiador desenhada dos bytes RGBA (putImageData). */
function UniqueTileThumb({
  bytes,
  tileSize,
}: {
  bytes: Uint8ClampedArray
  tileSize: number
}): JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    try {
      const tile = new ImageData(new Uint8ClampedArray(bytes), tileSize, tileSize)
      const off = document.createElement('canvas')
      off.width = tileSize
      off.height = tileSize
      const offCtx = off.getContext('2d')
      if (!offCtx) return
      offCtx.putImageData(tile, 0, 0)
      ctx.imageSmoothingEnabled = false
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(off, 0, 0, tileSize, tileSize, 0, 0, canvas.width, canvas.height)
    } catch {
      // sem canvas real: fica em branco (QA de browser)
    }
  }, [bytes, tileSize])
  return (
    <canvas
      ref={ref}
      width={28}
      height={28}
      className="h-7 w-7"
      style={{ imageRendering: 'pixelated' }}
    />
  )
}

export function TileConfigDialog({ asset, mode, onClose }: TileConfigDialogProps): JSX.Element {
  const updateAssetMeta = useProjectStore((s) => s.updateAssetMeta)
  const [tileSize, setTileSize] = useState(
    () => asset.tileset?.tileSize ?? asset.tilemap?.tileSize ?? 16,
  )
  const [solid, setSolid] = useState<Set<number>>(
    () => new Set(mode === 'tileset' ? (asset.tileset?.solid ?? []) : (asset.tilemap?.solid ?? [])),
  )
  const [slice, setSlice] = useState<SliceResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const width = asset.width ?? 0
  const height = asset.height ?? 0
  const sheetCols = tileSize > 0 ? Math.max(1, Math.floor(width / tileSize)) : 1
  const sheetCount =
    tileSize > 0 ? Math.max(0, Math.floor(width / tileSize) * Math.floor(height / tileSize)) : 0

  // Fatiador (só no modo mapa): re-fatia quando o tamanho do tile muda.
  useEffect(() => {
    if (mode !== 'tilemap' || tileSize <= 0) return
    let cancelled = false
    setSlice(null)
    void imageDataFromDataUrl(asset.dataUrl).then((data) => {
      if (cancelled) return
      setSlice(data ? sliceTiles(data, tileSize) : null)
    })
    return () => {
      cancelled = true
    }
  }, [mode, asset.dataUrl, tileSize])

  const toggleSolid = (idx: number) => {
    setSolid((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }

  const solidList = useMemo(() => [...solid].sort((a, b) => a - b), [solid])

  const save = async () => {
    setError(null)
    if (mode === 'tileset') {
      const err = updateAssetMeta(asset.id, { tileset: { tileSize, solid: solidList } })
      if (err) setError(err)
      else onClose()
      return
    }
    setBusy(true)
    try {
      const { meta, tooMany } = await imageToTilemapMeta(asset.dataUrl, tileSize, solidList)
      if (tooMany) {
        setError(
          `Essa imagem tem peças demais (mais de ${MAX_UNIQUE_TILES}). Mapas são feitos de blocos que se REPETEM. Tente outro tamanho de tile.`,
        )
        return
      }
      if (!meta) {
        setError('Não consegui fatiar essa imagem aqui. Tente outro tamanho de tile.')
        return
      }
      const err = updateAssetMeta(asset.id, { tilemap: meta })
      if (err) setError(err)
      else onClose()
    } finally {
      setBusy(false)
    }
  }

  const title =
    mode === 'tileset'
      ? `Usar "${asset.name}" como conjunto de peças`
      : `Usar "${asset.name}" como mapa de tiles`

  const unicas = slice && !slice.tooMany ? slice.uniqueTiles : []
  const quantas = mode === 'tileset' ? Math.min(sheetCount, 128) : unicas.length

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      footer={
        <PeDaJanela
          principal={
            <Button
              variant="primary"
              icone={Check}
              disabled={busy || (mode === 'tilemap' && (slice === null || slice.tooMany))}
              onClick={() => void save()}
            >
              {busy ? 'Salvando…' : 'Salvar'}
            </Button>
          }
          outra={<BotaoDeDesistir size="md" onClick={onClose} />}
        />
      }
    >
      <div className="sz-pecas-do-mapa">
        <p>
          {mode === 'tileset'
            ? 'Diga o tamanho de cada peça (em pixels na arte) e toque nas peças que BLOQUEIAM o movimento. Depois use a imagem no bloco "Criar mapa de tiles".'
            : 'O Estúdio corta a imagem em peças, junta as repetidas e monta a grade sozinho. Depois é só usar o bloco "Criar mapa do meu desenho".'}
        </p>

        <div className="sz-pecas-do-mapa__tamanho">
          <strong>Tamanho do tile:</strong>
          {TILE_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={tileSize === preset}
              onClick={() => setTileSize(preset)}
            >
              {preset}px
            </button>
          ))}
          <input
            type="number"
            name="tile-size"
            autoComplete="off"
            min={2}
            max={128}
            value={tileSize}
            onChange={(e) => {
              const n = Number.parseInt(e.target.value, 10)
              if (Number.isFinite(n) && n > 0) setTileSize(Math.min(128, n))
            }}
            aria-label="Tamanho do tile em pixels"
          />
          <span>
            {width}×{height} px
          </span>
        </div>

        {mode === 'tileset' ? (
          <p>{sheetCount} peças. Toque nas SÓLIDAS (que barram o personagem):</p>
        ) : slice === null ? (
          <Abrindo>Fatiando a imagem…</Abrindo>
        ) : slice.tooMany ? (
          <NotaDaJanela tom="falha">
            Peças demais (acima de {MAX_UNIQUE_TILES}). Mapas são feitos de blocos que se repetem.
            Tente outro tamanho de tile.
          </NotaDaJanela>
        ) : (
          <p>
            Grade de {slice.cols}×{slice.rows} com {slice.uniqueTiles.length} peças únicas. Toque
            nas SÓLIDAS (que barram o personagem):
          </p>
        )}
        {quantas > 0 ? (
          <div className="sz-pecas-do-mapa__pecas">
            {Array.from({ length: quantas }, (_, idx) => (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: o índice é a identidade da peça
                key={`${tileSize}:${idx}`}
                type="button"
                title={`Peça ${idx}`}
                aria-pressed={solid.has(idx)}
                onClick={() => toggleSolid(idx)}
              >
                {mode === 'tileset' ? (
                  <TileThumb
                    dataUrl={asset.dataUrl}
                    tileSize={tileSize}
                    cols={sheetCols}
                    index={idx}
                  />
                ) : (
                  <UniqueTileThumb bytes={unicas[idx] as Uint8ClampedArray} tileSize={tileSize} />
                )}
                <small>{idx}</small>
                {solid.has(idx) ? <BrickWall aria-hidden /> : null}
              </button>
            ))}
          </div>
        ) : null}

        {error ? <NotaDaJanela tom="falha">{error}</NotaDaJanela> : null}
      </div>
    </Modal>
  )
}
