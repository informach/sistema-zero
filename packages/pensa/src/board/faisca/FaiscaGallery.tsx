import { CreatorGalleryBlock } from '@sistemazero/ui/creator-gallery-band'
import { type ReactNode, useEffect, useRef, useState } from 'react'

/** Quanto tempo o "Desfazer" do apagar fica na tela antes de o quadro sair da conta. */
export const FAISCA_GALLERY_UNDO_MS = 6000

export interface FaiscaGalleryItem {
  id: string
  title: string
}

/**
 * "Minhas ideias" da Faísca (Canvas "Pensa Faísca", galeria): blocos grandes com a capa da ideia e
 * o "⋯" de cada cartão para um adulto (baixar uma cópia e apagar). Apagar não pede confirmação:
 * o cartão some na hora com "Desfazer" e o quadro só sai da conta depois de
 * `FAISCA_GALLERY_UNDO_MS`, ao abrir outra ideia ou ao sair da galeria.
 */
export function FaiscaGallery<T extends FaiscaGalleryItem>({
  items,
  readOnly,
  cover,
  onOpen,
  onDownload,
  onDelete,
  undoMs = FAISCA_GALLERY_UNDO_MS,
}: {
  items: readonly T[]
  readOnly: boolean
  cover: (item: T) => ReactNode
  onOpen: (id: string) => void
  onDownload: (id: string) => void
  onDelete: (id: string) => Promise<unknown>
  /** Só para os testes encurtarem a espera. */
  undoMs?: number
}) {
  const [pending, setPending] = useState<FaiscaGalleryItem | null>(null)
  const pendingRef = useRef<FaiscaGalleryItem | null>(null)
  // O que já foi pedido ao servidor continua escondido até a lista nova chegar (sem piscar).
  const [gone, setGone] = useState<readonly string[]>([])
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
  return (
    <>
      <div className="pz-board__gallery pz-board__gallery--blocks">
        {visible.map((item) => (
          <CreatorGalleryBlock
            key={item.id}
            name={item.title}
            openLabel={`Abrir quadro ${item.title}`}
            onOpen={() => {
              commit()
              onOpen(item.id)
            }}
            actions={
              readOnly
                ? []
                : [
                    {
                      id: 'baixar',
                      label: 'Baixar uma cópia',
                      ariaLabel: `Baixar uma cópia de ${item.title}`,
                      onSelect: () => onDownload(item.id),
                    },
                    {
                      id: 'apagar',
                      label: 'Apagar',
                      danger: true,
                      onSelect: () => erase(item),
                    },
                  ]
            }
          >
            <span className="sz-tool-cover pz-board__thumb">{cover(item)}</span>
          </CreatorGalleryBlock>
        ))}
      </div>
      {pending ? (
        <div className="pz-fx-toast pz-fx-toast--gallery" role="status">
          <span>Apagou {pending.title}</span>
          <button type="button" className="pz-btn pz-btn--card" onClick={undo}>
            Desfazer
          </button>
        </div>
      ) : null}
    </>
  )
}
