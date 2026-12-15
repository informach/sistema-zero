/**
 * "Minhas ideias" da Faísca, no desenho do canvas "Pensa Faísca" (galeria, 15/12/2026): o
 * cabeçalho do Pensa com o "Ouvir" e o "⋯" para um adulto, a linha do Zappy com o "Nova ideia" e os
 * cartões grandes (a capa com o Onde e o Quem, os selos, o nome com "Ouvir", as cinco marcas dos
 * lugares, "Abrir" e o "⋯" do cartão).
 *
 * Apagar não pede confirmação: o cartão some na hora com "Desfazer" e o quadro só sai da conta
 * depois de `FAISCA_GALLERY_UNDO_MS`, ao abrir outra ideia, num segundo apagar ou ao sair da
 * galeria. O nome é da criança: o "Ouvir" dele vai com `textoLivre` (a voz do aparelho).
 */

import { svgDataUrl } from '@sistemazero/core/cena-art'
import type { PensaFaiscaSummary } from '@sistemazero/core/pensa'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import {
  FaiscaHeader,
  FxClose,
  FxDialog,
  FxIcon,
  FxMenu,
  FxNameDialog,
  FxPlay,
  FxSay,
  FxToast,
  SlotChip,
} from './FaiscaUi'
import { FAISCA_SLOTS, faiscaFigure } from './model'

/** Quanto tempo o "Desfazer" do apagar fica na tela antes de o quadro sair da conta. */
export const FAISCA_GALLERY_UNDO_MS = 6000

export interface FaiscaGalleryItem {
  id: string
  title: string
  /** O resumo dos lugares (o Members calcula ao salvar); `null`/ausente = quadro sem os lugares. */
  faisca?: PensaFaiscaSummary | null
  /** A ideia já virou projeto no Estúdio deste aparelho. */
  inStudio?: boolean
}

type Listen = (textos: string[], rotulo: string, textoLivre?: boolean) => ReactNode

/** O que o cartão diz de si para quem não vê a capa. */
export function faiscaGalleryStatus(item: FaiscaGalleryItem): {
  ready: boolean
  filled: number | null
} {
  const filled = item.faisca ? item.faisca.filled.length : null
  return { ready: filled === FAISCA_SLOTS.length, filled }
}

const GALLERY_HELLO = 'Minhas ideias. Toque em Abrir para continuar uma ideia.'

/** A capa: o lugar ao fundo e quem brinca na frente; sem os dois, a lâmpada tracejada. */
function Cover({ item }: { item: FaiscaGalleryItem }) {
  const place = faiscaFigure(item.faisca?.onde ?? null)
  const who = faiscaFigure(item.faisca?.quem ?? null)
  const { ready } = faiscaGalleryStatus(item)
  return (
    <>
      {place ? (
        <img className="pz-fx-cover__place" src={svgDataUrl(place.svg)} alt="" draggable={false} />
      ) : null}
      {who ? (
        <img
          className={`pz-fx-cover__who${place ? ' is-front' : ''}`}
          src={svgDataUrl(who.svg)}
          alt=""
          draggable={false}
        />
      ) : null}
      {!place && !who ? (
        <span className="pz-fx-cover__empty">
          <svg
            width="110"
            height="110"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeDasharray="2 2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z" />
          </svg>
        </span>
      ) : null}
      {ready ? (
        <span className="pz-fx-cover__badge pz-fx-cover__badge--ready">
          <FxPlay size={24} />
          História pronta
        </span>
      ) : null}
      {item.inStudio ? (
        <span className="pz-fx-cover__badge pz-fx-cover__badge--studio">
          <FxIcon name="estudio" size={22} />
          No Estúdio
        </span>
      ) : null}
    </>
  )
}

/** As cinco marcas dos lugares, cheias ou tracejadas. */
function SlotMarks({ item }: { item: FaiscaGalleryItem }) {
  const filled = item.faisca?.filled
  if (!filled) return null
  return (
    <span
      className="pz-fx-marks"
      role="img"
      aria-label={`${filled.length} de ${FAISCA_SLOTS.length} partes prontas`}
    >
      {FAISCA_SLOTS.map((slot) => (
        <SlotChip
          key={slot.id}
          slot={slot}
          size={38}
          className={filled.includes(slot.id) ? '' : 'is-empty'}
        />
      ))}
    </span>
  )
}

export function FaiscaGallery<T extends FaiscaGalleryItem>({
  items,
  loading = false,
  readOnly,
  zappy,
  help,
  listen,
  onNew,
  onOpen,
  onOpenCopy,
  onDownload,
  onDelete,
  onRename,
  onDuplicate,
  undoMs = FAISCA_GALLERY_UNDO_MS,
  notices,
}: {
  /** Os avisos do app (suporte, erro, recado): logo abaixo do cabeçalho. */
  notices?: ReactNode
  items: readonly T[]
  loading?: boolean
  readOnly: boolean
  /** O Zappy da linha de cima (só no Kids). */
  zappy?: string
  /** "Como o Pensa ajuda a criança": o texto de apoio da faixa. */
  help: string
  listen: Listen
  onNew(): void
  onOpen(id: string): void
  onOpenCopy(): void
  onDownload(id: string): void
  onDelete(id: string): Promise<unknown>
  onRename(id: string, name: string): void
  onDuplicate(id: string): void
  /** Só para os testes encurtarem a espera. */
  undoMs?: number
}) {
  const [pending, setPending] = useState<FaiscaGalleryItem | null>(null)
  const pendingRef = useRef<FaiscaGalleryItem | null>(null)
  // O que já foi pedido ao servidor continua escondido até a lista nova chegar (sem piscar).
  const [gone, setGone] = useState<readonly string[]>([])
  const [renaming, setRenaming] = useState<FaiscaGalleryItem | null>(null)
  const [helping, setHelping] = useState(false)
  const deleteRef = useRef(onDelete)
  deleteRef.current = onDelete
  const alive = useRef(true)

  function commit() {
    const item = pendingRef.current
    if (!item) return
    pendingRef.current = null
    if (!alive.current) {
      void deleteRef.current(item.id)
      return
    }
    setPending(null)
    setGone((ids) => [...ids, item.id])
    void deleteRef.current(item.id).then((ok) => {
      // Não apagou (rede, servidor): o cartão volta e a ferramenta mostra o recado.
      if (ok === false && alive.current) setGone((ids) => ids.filter((id) => id !== item.id))
    })
  }
  function erase(item: FaiscaGalleryItem) {
    // Um segundo apagar confirma o primeiro: um "Desfazer" só por vez.
    commit()
    pendingRef.current = item
    setPending(item)
  }
  function undo() {
    pendingRef.current = null
    setPending(null)
  }

  // Os efeitos chamam sempre a versão de agora do `commit` (ela lê só refs e setters).
  const commitRef = useRef(commit)
  commitRef.current = commit

  useEffect(() => {
    if (!pending) return
    const timer = setTimeout(() => commitRef.current(), undoMs)
    return () => clearTimeout(timer)
  }, [pending, undoMs])
  // Sair da galeria (abrir uma ideia, trocar de página) confirma o que estava para sair.
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      commitRef.current()
    }
  }, [])

  const visible = items.filter((item) => item.id !== pending?.id && !gone.includes(item.id))
  const empty = !loading && visible.length === 0
  const prompt = empty
    ? 'Ainda não tem ideia guardada. Vamos fazer a primeira?'
    : 'Vamos contar uma ideia?'
  const promptSaid = empty
    ? prompt
    : 'Vamos contar uma ideia? Toque em Nova ideia, ou abra uma que você já guardou.'
  return (
    <div className="pz-fx pz-fx--gallery">
      <FaiscaHeader
        title="Minhas ideias"
        afterTitle={<FxSay size={56}>{listen([GALLERY_HELLO], 'Ouvir')}</FxSay>}
        menu={
          <FxMenu
            label="Mais coisas, para um adulto"
            items={[
              {
                id: 'abrir-copia',
                label: 'Abrir cópia de um quadro',
                icon: 'enviar',
                disabled: readOnly,
                onSelect: onOpenCopy,
              },
              {
                id: 'ajuda',
                label: 'Como o Pensa ajuda a criança',
                icon: 'ajuda',
                onSelect: () => setHelping(true),
              },
            ]}
          />
        }
      />
      {notices}

      <div className="pz-fx-zappy">
        {zappy ? <img className="pz-fx-zappy__img" src={zappy} alt="" /> : null}
        <div className="pz-fx-zappy__bubble pz-fx-zappy__bubble--wide">
          <p className="pz-fx-zappy__text">{prompt}</p>
          <FxSay size={64}>{listen([promptSaid], 'Ouvir o Zappy')}</FxSay>
        </div>
        <button type="button" className="pz-fx-new" disabled={readOnly} onClick={onNew}>
          <span className="pz-fx-new__plus" aria-hidden="true">
            <FxIcon name="mais" size={32} stroke={3.4} />
          </span>
          Nova ideia
        </button>
      </div>

      {loading ? (
        <p role="status" className="pz-fx-loading">
          Abrindo suas ideias…
        </p>
      ) : (
        <div className="pz-fx-gallery">
          {visible.map((item) => (
            <article key={item.id} className="pz-fx-card">
              {/* A capa abre também (com o mouse); o teclado e o leitor usam o "Abrir". */}
              {/* biome-ignore lint/a11y/noStaticElementInteractions: atalho do mouse, o "Abrir" é o botão */}
              {/* biome-ignore lint/a11y/useKeyWithClickEvents: atalho do mouse, o "Abrir" é o botão */}
              <div
                className="pz-fx-cover"
                aria-hidden="true"
                onClick={() => {
                  commit()
                  onOpen(item.id)
                }}
              >
                <Cover item={item} />
              </div>
              <div className="pz-fx-card__name">
                <h2 className="pz-fx-card__title">{item.title}</h2>
                <FxSay size={48}>{listen([item.title], `Ouvir o nome: ${item.title}`, true)}</FxSay>
              </div>
              <SlotMarks item={item} />
              <div className="pz-fx-card__actions">
                <button
                  type="button"
                  className="pz-fx-open"
                  onClick={() => {
                    commit()
                    onOpen(item.id)
                  }}
                >
                  <FxIcon name="pasta" size={28} />
                  Abrir<span className="pz-sr-only"> {item.title}</span>
                </button>
                {readOnly ? null : (
                  <FxMenu
                    label={`Mais coisas com ${item.title}, para um adulto`}
                    place="above"
                    items={[
                      {
                        id: 'nome',
                        label: 'Mudar o nome',
                        icon: 'lapis',
                        onSelect: () => setRenaming(item),
                      },
                      {
                        id: 'copia',
                        label: 'Fazer uma cópia',
                        icon: 'copia',
                        onSelect: () => onDuplicate(item.id),
                      },
                      {
                        id: 'baixar',
                        label: 'Baixar uma cópia',
                        icon: 'baixar',
                        onSelect: () => onDownload(item.id),
                      },
                      {
                        id: 'apagar',
                        label: 'Apagar esta ideia',
                        icon: 'apagar',
                        danger: true,
                        onSelect: () => erase(item),
                      },
                    ]}
                  />
                )}
              </div>
            </article>
          ))}
          {empty ? (
            <button type="button" className="pz-fx-empty" disabled={readOnly} onClick={onNew}>
              <span className="pz-fx-empty__plus" aria-hidden="true">
                <FxIcon name="mais" size={48} stroke={3.4} />
              </span>
              Nova ideia
            </button>
          ) : null}
        </div>
      )}

      {pending ? (
        <FxToast
          message={`Apagou ${pending.title}`}
          art={<FxIcon name="ideia" size={30} stroke={2.2} />}
          onUndo={undo}
        />
      ) : null}

      <FxNameDialog
        open={renaming !== null}
        initial={renaming?.title ?? ''}
        onClose={() => setRenaming(null)}
        onSave={(name) => {
          if (renaming) onRename(renaming.id, name)
          setRenaming(null)
        }}
      />
      <FxDialog
        open={helping}
        label="Como o Pensa ajuda a criança"
        onClose={() => setHelping(false)}
        width="small"
      >
        <div className="pz-fx-dialog__head">
          <h2 className="pz-fx-dialog__title">Como o Pensa ajuda a criança</h2>
          <FxClose onClick={() => setHelping(false)} />
        </div>
        <p className="pz-fx-dialog__text">{help}</p>
      </FxDialog>
    </div>
  )
}
