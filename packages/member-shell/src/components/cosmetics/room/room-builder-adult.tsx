'use client'

import {
  isMoradaTrophyTier,
  MORADA_CATALOG,
  MORADA_TROPHY_SHELF,
  type MoradaPiece,
  type MoradaRoom,
  moradaFileUrl,
  moradaPrice,
} from '@sistemazero/core/morada'
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Loader2,
  Lock,
  RefreshCw,
  RotateCw,
  Trash2,
} from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { LIGHTING_PRESETS, ROOM_THEME_INFO, ROOM_WALL_PALETTE } from '../../../lib/room-catalog'
import { adultPrice, adultUnlock } from '../skin'
import { CenaDoQuarto } from './cena-do-quarto'
import { moradaFitsRoom } from './morada-editor-model'
import { comLuz, comSuperficie, comTema } from './morada-room-looks'
import { moradaTrophyHint } from './morada-trophy-hint'
import { nomeDaParte } from './quarto-textos'
import { AdultRoomBuilderView } from './room-builder-view-adult'
import { RoomShopThumbnail } from './room-shop-thumbnail'
import { useMoradaRoom } from './use-morada-room'

const PAGE_SIZE = 48
const CHIP = 'sz-cos-chip'
const FIELD = 'sz-cos-chip w-full'
const STEPS = [
  ['Esquerda', 0, -0.5],
  ['Direita', 0, 0.5],
  ['Fundo', 2, -0.5],
  ['Frente', 2, 0.5],
  ['Subir', 1, 0.5],
  ['Descer', 1, -0.5],
] as const

/**
 * "Meu espaço 3D" da comunidade adulta: a mesma casa e as mesmas regras do quarto do Kids
 * (`use-morada-room`), com as frases e a tela adultas. Mora num módulo à parte para o Kids não
 * baixar a tela adulta.
 */
export function AdultRoomBuilder({
  avatarPhotoUrl,
  trophyHints,
  header,
}: {
  avatarPhotoUrl?: string | null
  /** Como conquistar cada troféu, na voz do app. */
  trophyHints?: Readonly<Record<string, string>>
  /** O voltar e o título da página, na mesma linha das moedas e do Salvar. */
  header?: ReactNode
}) {
  const quarto = useMoradaRoom({ adult: true })
  const { editor, draft, room, locked, owned, placed, selected, selectedPiece, tab, toBuy } = quarto
  const { commit, updateSelected, filtered } = quarto
  const [page, setPage] = useState(0)
  /** O "Em cima…" da peça escolhida está aberto. */
  const [stackPicker, setStackPicker] = useState(false)
  const [cutaway, setCutaway] = useState(true)

  const select = (instance: NonNullable<typeof selected>) => {
    setStackPicker(false)
    quarto.select(instance)
  }

  const tile = (piece: MoradaPiece) => {
    const price = moradaPrice(piece.id)
    const mine = owned.has(piece.id)
    const forSale = !mine && price.tier === 'coins'
    return (
      <button
        key={piece.id}
        type="button"
        // Troféu não conquistado fica travado; peça paga abre a compra.
        disabled={locked || (!mine && !forSale) || Boolean(editor.buying)}
        aria-pressed={piece.kind === 'pet' ? draft?.pet === piece.id : undefined}
        className="sz-cos-tile"
        onClick={() => (forSale ? quarto.setToBuy(piece) : quarto.place(piece))}
      >
        <RoomShopThumbnail src={moradaFileUrl(piece.thumb)} className="sz-cos-tile-thumb" />
        <span className="sz-cos-tile-name" title={piece.label}>
          {piece.label}
        </span>
        {forSale ? (
          <span className="sz-cos-tile-name">
            <Lock className="inline size-3" aria-hidden="true" /> {adultPrice(price.price)}
          </span>
        ) : !mine ? (
          <span className="text-muted-foreground">
            <Lock className="inline size-3" /> {moradaTrophyHint(piece.id, true, trophyHints)}
          </span>
        ) : null}
      </button>
    )
  }

  const notice = (
    <>
      {toBuy ? (
        <div role="status" className="sz-cos-buybar">
          <p>
            <strong>{toBuy.label}</strong>
          </p>
          <div className="sz-cos-buybar-actions">
            <button
              type="button"
              className="sz-cos-buybar-quiet"
              disabled={Boolean(editor.buying)}
              onClick={() => quarto.setToBuy(null)}
            >
              Agora não
            </button>
            <button
              type="button"
              className="sz-cos-buybar-main"
              disabled={Boolean(editor.buying)}
              onClick={() => void quarto.confirmBuy()}
            >
              {adultUnlock(moradaPrice(toBuy.id).price)}
            </button>
          </div>
        </div>
      ) : null}
      {editor.message ? (
        <p role="status" className="sz-cos-hint">
          {editor.message}
        </p>
      ) : null}
      {editor.conflict ? (
        <div role="alert" className="sz-cos-buybar">
          <p>Sua casa mudou em outro lugar. Seu arranjo continua guardado aqui.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={CHIP} onClick={() => editor.resolveConflict(false)}>
              Abrir versão mais recente
            </button>
            <button type="button" className={CHIP} onClick={() => editor.resolveConflict(true)}>
              Manter meu arranjo do quarto
            </button>
          </div>
        </div>
      ) : null}
    </>
  )

  const stage =
    draft && room ? (
      <div
        ref={quarto.stageRef}
        className="relative aspect-[3/2] w-full overflow-hidden rounded-2xl border-2 border-border bg-muted sz-cos-room-canvas"
      >
        <CenaDoQuarto
          house={draft}
          selectedId={quarto.selectedId}
          onSelect={select}
          onMove={(instance, position) => {
            if (locked) return
            const next = { ...instance, position }
            if (moradaFitsRoom(draft, next))
              commit(
                (house) => ({
                  ...house,
                  instances: house.instances.map((i) => (i.id === instance.id ? next : i)),
                }),
                `mover:${instance.id}`,
              )
          }}
          cutaway={cutaway}
          className="absolute inset-0 size-full"
        />
        {avatarPhotoUrl ? (
          <img
            src={avatarPhotoUrl}
            alt="Meu avatar"
            className="pointer-events-none absolute bottom-2 left-2 w-[16%] max-w-36"
          />
        ) : null}
      </div>
    ) : (
      <div className="sz-cos-room-placeholder">
        {editor.status === 'error' ? (
          <div className="flex flex-col items-center gap-3">
            <p>Não consegui carregar seu quarto.</p>
            <button type="button" onClick={() => void editor.load()} className={CHIP}>
              <RefreshCw className="size-4" /> Tentar de novo
            </button>
          </div>
        ) : (
          <>
            <Loader2 aria-hidden="true" className="sz-cos-spin" />
            <span>Carregando espaço…</span>
          </>
        )}
      </div>
    )

  const actions = selected ? (
    <div className="sz-cos-room-tools">
      <button
        type="button"
        disabled={locked}
        className="sz-cos-tool"
        onClick={() =>
          selected.parentId
            ? updateSelected({ parentId: undefined, slotId: undefined, position: [0, 0, 0] })
            : setStackPicker(!stackPicker)
        }
      >
        {selected.parentId ? (
          <>
            <ArrowDownToLine className="size-3.5" /> Descer
          </>
        ) : (
          <>
            <ArrowUpToLine className="size-3.5" /> Em cima…
          </>
        )}
      </button>
      <button type="button" disabled={locked} className="sz-cos-tool" onClick={quarto.rotate}>
        <RotateCw className="size-3.5" /> Girar
      </button>
      <button type="button" disabled={locked} className="sz-cos-tool" onClick={quarto.remove}>
        <Trash2 className="size-3.5" /> Tirar
      </button>
    </div>
  ) : null

  /** "Colocar em cima de:", aberto pelo botão "Em cima…" da peça escolhida. */
  const stackPanel =
    stackPicker && selected ? (
      <div className="sz-cos-room-stack">
        <span className="text-sm">Colocar em cima de:</span>
        {quarto.surfaces.map(({ parent, slot }) => {
          const shelf = parent.pieceId === MORADA_TROPHY_SHELF
          return (
            <button
              type="button"
              key={`${parent.id}:${slot.id}`}
              className={
                shelf && isMoradaTrophyTier(selected.pieceId)
                  ? `${CHIP} border-primary bg-primary/10`
                  : CHIP
              }
              onClick={() => {
                quarto.stackOn(parent.id)
                setStackPicker(false)
              }}
            >
              {shelf ? '🏆 ' : ''}
              {MORADA_CATALOG.pieces[parent.pieceId]?.label}
            </button>
          )
        })}
        {quarto.surfaces.length ? null : (
          <p className="text-sm">Não há um espaço livre que caiba esta peça.</p>
        )}
      </div>
    ) : null

  /** O ajuste fino da peça escolhida: andar meio passo, cores e texturas. */
  const adjustFields =
    selected && selectedPiece ? (
      <fieldset disabled={locked} className="mt-3 space-y-3">
        <div className="flex flex-wrap gap-2">
          {STEPS.map(([label, axis, delta]) => (
            <button
              type="button"
              key={label}
              className={CHIP}
              disabled={Boolean(selected.parentId)}
              onClick={() => quarto.move(axis, delta)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          {selectedPiece.colors.map((name) => (
            <label key={name} className="flex min-h-11 items-center gap-2 text-sm">
              {name.replaceAll('_', ' ')}
              <input
                type="color"
                aria-label={`Cor ${name}`}
                value={selected.colors?.[name] ?? MORADA_CATALOG.palette[name]?.hex ?? '#ffffff'}
                onChange={(event) =>
                  updateSelected({ colors: { ...selected.colors, [name]: event.target.value } })
                }
              />
            </label>
          ))}
        </div>
        {selectedPiece.materials
          .filter(({ name }) => name !== 'atlas')
          .map(({ name }) => (
            <div key={name} className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-sm">
                {nomeDaParte(name)}
                <input
                  type="color"
                  value={selected.materials?.[name]?.color ?? '#ffffff'}
                  onChange={(event) =>
                    updateSelected({
                      materials: { ...selected.materials, [name]: { color: event.target.value } },
                    })
                  }
                />
              </label>
              <select
                aria-label={`Textura ${nomeDaParte(name)}`}
                className={FIELD}
                value={selected.materials?.[name]?.texture ?? ''}
                onChange={(event) =>
                  updateSelected({
                    materials: {
                      ...selected.materials,
                      [name]: event.target.value ? { texture: event.target.value } : {},
                    },
                  })
                }
              >
                <option value="">Textura original</option>
                {Object.values(MORADA_CATALOG.textures).map((texture) => (
                  <option key={texture.id} value={texture.id}>
                    {texture.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        <button
          type="button"
          className={CHIP}
          onClick={() => updateSelected({ colors: undefined, materials: undefined })}
        >
          Restaurar cores e texturas
        </button>
      </fieldset>
    ) : null

  const extras = (
    <div className="space-y-2">
      {stackPanel}
      {adjustFields && selectedPiece ? (
        <details className="sz-cos-room-stack">
          <summary className="cursor-pointer font-semibold text-sm">
            Ajustar {selectedPiece.label}
          </summary>
          {adjustFields}
        </details>
      ) : null}
      <label className="flex min-h-11 items-center gap-2 text-muted-foreground text-xs">
        <input type="checkbox" checked={!cutaway} onChange={(e) => setCutaway(!e.target.checked)} />
        Mostrar todas as paredes
      </label>
    </div>
  )

  const surface = tab === 'piso' || tab === 'parede' ? tab : null
  const tray = (
    <fieldset disabled={locked} className="space-y-3">
      <legend className="sr-only">Itens do quarto</legend>
      {tab === 'clima' ? (
        <div className="sz-cos-tiles">
          {Object.entries(LIGHTING_PRESETS).map(([id, preset]) => (
            <button
              key={id}
              type="button"
              className={CHIP}
              aria-pressed={(room?.lighting ?? 'dia') === id}
              onClick={() => commit(comLuz(id as NonNullable<MoradaRoom['lighting']>))}
            >
              <span
                className="mr-2 size-5 rounded-full"
                style={{ background: preset.background }}
              />
              {preset.labelPt}
            </button>
          ))}
        </div>
      ) : tab === 'tema' ? (
        <div className="sz-cos-tiles">
          {Object.entries(ROOM_THEME_INFO).map(([id, info]) => (
            <button key={id} type="button" className={CHIP} onClick={() => commit(comTema(id))}>
              {info.labelPt}
            </button>
          ))}
        </div>
      ) : (
        <>
          {surface === 'parede' ? (
            <div className="flex flex-wrap gap-2">
              {ROOM_WALL_PALETTE.map((color) => (
                <button
                  key={color.hex}
                  type="button"
                  className="min-h-11 min-w-11 rounded-full border-2 border-border"
                  aria-label={`Pintar parede de ${color.labelPt}`}
                  style={{ background: color.hex }}
                  onClick={() => commit(comSuperficie('parede', { color: color.hex }))}
                />
              ))}
            </div>
          ) : null}
          {surface ? (
            <details>
              <summary className="cursor-pointer font-semibold text-sm">Texturas</summary>
              <div className="sz-cos-tiles">
                {Object.values(MORADA_CATALOG.textures)
                  .filter(({ kind }) => kind === surface)
                  .map((texture) => (
                    <button
                      type="button"
                      className="sz-cos-tile"
                      key={texture.id}
                      onClick={() => commit(comSuperficie(surface, { texture: texture.id }))}
                    >
                      <img
                        src={moradaFileUrl(texture.file)}
                        alt=""
                        loading="lazy"
                        className="size-14 rounded-lg object-cover"
                      />
                      <span>{texture.label}</span>
                    </button>
                  ))}
              </div>
            </details>
          ) : null}
          <input
            type="search"
            aria-label="Buscar peça"
            placeholder="Buscar peça"
            className={FIELD}
            value={quarto.query}
            onChange={(event) => {
              quarto.setQuery(event.target.value)
              setPage(0)
            }}
          />
          {tab === 'bichinho' ? (
            <button
              type="button"
              className={CHIP}
              aria-pressed={!draft?.pet}
              onClick={() => commit((house) => ({ ...house, pet: null }))}
            >
              Sem bichinho
            </button>
          ) : null}
          <div className="sz-cos-tiles">
            {filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(tile)}
          </div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              className={CHIP}
              disabled={!page}
              onClick={() => setPage(page - 1)}
            >
              Anterior
            </button>
            <span className="text-muted-foreground text-xs">
              {filtered.length ? page + 1 : 0} / {Math.ceil(filtered.length / PAGE_SIZE)}
            </span>
            <button
              type="button"
              className={CHIP}
              disabled={(page + 1) * PAGE_SIZE >= filtered.length}
              onClick={() => setPage(page + 1)}
            >
              Próxima
            </button>
          </div>
        </>
      )}
    </fieldset>
  )

  return (
    <section onKeyDown={quarto.keyDown} aria-label="Meu espaço 3D">
      <AdultRoomBuilderView
        header={header}
        wallet={editor.wallet}
        saving={editor.status === 'saving'}
        ready={Boolean(draft) && !locked}
        onSave={() => void editor.save()}
        tab={tab}
        onTab={(next) => {
          quarto.setTab(next)
          quarto.setQuery('')
          setPage(0)
        }}
        stage={stage}
        actions={actions}
        pieces={placed.map((instance) => (
          <button
            type="button"
            key={instance.id}
            aria-pressed={instance.id === quarto.selectedId}
            className={CHIP}
            onClick={() => select(instance)}
          >
            {MORADA_CATALOG.pieces[instance.pieceId]?.label ?? 'Peça'}
          </button>
        ))}
        extras={extras}
        tray={tray}
        notice={editor.message || editor.conflict || toBuy ? notice : null}
      />
    </section>
  )
}
