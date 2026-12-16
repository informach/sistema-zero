/**
 * "Minhas ideias" da Faísca no desenho do "Meus Jogos" do Estúdio (canvas "Galeria do Pensa —
 * proposta", aprovado em 16/12/2026): as faixas comuns das ferramentas (`sz-tool-*` do
 * `tool-chrome.css`). Na creme ficam o cabeçalho com título e subtítulo, o selo "Guardado" e a
 * linha do Zappy com "Nova ideia", "Importar" e "Procurar". Na céu, a grade dos cartões; na
 * lilás, o fechamento. O cartão é o do Estúdio: nome com "Ouvir" e "⋯" em cima, a linha de
 * etiquetas (as cinco marcas enquanto falta, "História pronta" com tudo, "No Estúdio"), a capa e
 * "Abrir" branco. Os selos saíram de cima da capa porque se sobrepunham.
 *
 * Apagar não pede confirmação: o cartão some na hora com "Desfazer" e o quadro só sai da conta
 * depois de `FAISCA_GALLERY_UNDO_MS`, ao abrir outra ideia, num segundo apagar ou ao sair da
 * galeria. O nome é da criança: o "Ouvir" dele vai com `textoLivre` (a voz do aparelho).
 */

import { svgDataUrl } from '@sistemazero/core/cena-art'
import type { PensaFaiscaSummary } from '@sistemazero/core/pensa'
import { CreatorGalleryBandIntro } from '@sistemazero/ui/creator-gallery-band'
import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { HostBackLink, HostMenuButton, usePensaHostChrome } from '../../components/hostChrome'
import {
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

/** A busca do "Procurar": sem acento, sem diferença de maiúscula e sem espaço sobrando. */
export function faiscaSearchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/\s+/g, ' ')
    .trim()
}

/** A capa: o lugar ao fundo e quem brinca na frente; sem os dois, a lâmpada tracejada. */
function Cover({ item }: { item: FaiscaGalleryItem }) {
  const place = faiscaFigure(item.faisca?.onde ?? null)
  const who = faiscaFigure(item.faisca?.quem ?? null)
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
            width="84"
            height="84"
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
    </>
  )
}

/**
 * A linha de etiquetas (o lugar do "JavaScript / Com blocos" do Estúdio). Enquanto falta algum
 * lugar, as cinco marcas, cheias ou tracejadas; com os cinco, a etiqueta "História pronta" no
 * lugar delas (as marcas todas cheias diriam o mesmo duas vezes). "No Estúdio" vai ao lado.
 */
function Tags({ item }: { item: FaiscaGalleryItem }) {
  const filled = item.faisca?.filled
  const { ready } = faiscaGalleryStatus(item)
  return (
    <div className="pz-fx-tags">
      {ready ? (
        <span className="pz-fx-tag pz-fx-tag--ready">
          <FxPlay size={16} />
          História pronta
        </span>
      ) : filled ? (
        <span
          className="pz-fx-marks"
          role="img"
          aria-label={`${filled.length} de ${FAISCA_SLOTS.length} partes prontas`}
        >
          {FAISCA_SLOTS.map((slot) => (
            <SlotChip
              key={slot.id}
              slot={slot}
              size={30}
              className={filled.includes(slot.id) ? '' : 'is-empty'}
            />
          ))}
        </span>
      ) : null}
      {item.inStudio ? (
        <span className="pz-fx-tag pz-fx-tag--studio">
          <FxIcon name="estudio" size={16} stroke={2.4} />
          No Estúdio
        </span>
      ) : null}
    </div>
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
  saved,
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
  /** O selo do cabeçalho ("Guardado na sua conta", "Guardado nesta prévia"); sem ele, nada. */
  saved?: string
}) {
  const [pending, setPending] = useState<FaiscaGalleryItem | null>(null)
  const pendingRef = useRef<FaiscaGalleryItem | null>(null)
  // O que já foi pedido ao servidor continua escondido até a lista nova chegar (sem piscar).
  const [gone, setGone] = useState<readonly string[]>([])
  const [renaming, setRenaming] = useState<FaiscaGalleryItem | null>(null)
  const [helping, setHelping] = useState(false)
  const [query, setQuery] = useState('')
  const searchId = useId()
  const savedTitleId = useId()
  const chrome = usePensaHostChrome()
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

  const kept = items.filter((item) => item.id !== pending?.id && !gone.includes(item.id))
  const key = faiscaSearchKey(query)
  const visible = key ? kept.filter((item) => faiscaSearchKey(item.title).includes(key)) : kept
  const empty = !loading && kept.length === 0
  const prompt = empty
    ? 'Ainda não tem ideia guardada. Vamos fazer a primeira?'
    : 'Vamos contar uma ideia?'
  const promptSaid = empty
    ? prompt
    : 'Minhas ideias. Vamos contar uma ideia? Toque em Nova ideia, ou abra uma que você já guardou.'
  const savedText = kept.length === 1 ? '1 ideia guardada' : `${kept.length} ideias guardadas`
  function open(id: string) {
    commit()
    onOpen(id)
  }
  return (
    <div className="pz-fx pz-fx--gallery">
      <header className="sz-tool-band sz-tool-band--creme">
        <div className="sz-tool-band__inner pz-fx-gallery__head">
          <div className="sz-tool-header">
            <div className="sz-tool-header__lead">
              {chrome?.menu || chrome?.back ? (
                <div className="sz-tool-header__nav">
                  {chrome.menu ? <HostMenuButton menu={chrome.menu} /> : null}
                  {chrome.back ? <HostBackLink back={chrome.back} /> : null}
                </div>
              ) : null}
              <div className="sz-tool-header__title">
                <h1 className="sz-tool-title">Minhas ideias</h1>
                <p className="sz-tool-subtitle">Conte suas histórias em cinco partes...</p>
              </div>
            </div>
            <div className="sz-tool-header__actions">
              {saved ? (
                <span role="status" aria-live="off" className="sz-tool-status sz-tool-status--ok">
                  <FxIcon name="nuvem" size={18} stroke={2.2} />
                  {saved}
                </span>
              ) : null}
              <CreatorPresentationControls lado="fim" />
              <FxMenu
                label="Mais coisas, para um adulto"
                trigger="tool"
                items={[
                  {
                    id: 'ajuda',
                    label: 'Como o Pensa ajuda a criança',
                    icon: 'ajuda',
                    onSelect: () => setHelping(true),
                  },
                ]}
              />
            </div>
          </div>
          {notices}
          <CreatorGalleryBandIntro
            tool="pensa"
            visual="faisca"
            disabled={readOnly}
            onStart={onNew}
            {...(zappy ? { zappySrc: zappy } : { zappy: false })}
            text={prompt}
            say={<FxSay size={44}>{listen([promptSaid], 'Ouvir o Zappy')}</FxSay>}
            extra={
              <button
                type="button"
                className="sz-tool-band-start sz-tool-band-start--faisca sz-tool-band-start--branco"
                disabled={readOnly}
                onClick={onOpenCopy}
              >
                <FxIcon name="enviar" size={32} stroke={2.4} />
                Importar
              </button>
            }
            end={
              kept.length > 0 ? (
                <details
                  className="pz-fx-search"
                  onToggle={(event) => {
                    // Fechar o "Procurar" volta a mostrar todas as ideias.
                    if (!event.currentTarget.open) setQuery('')
                  }}
                >
                  <summary className="sz-tool-pill sz-tool-pill--quiet">
                    <FxIcon name="procurar" size={22} stroke={2.4} />
                    Procurar
                  </summary>
                  <div className="pz-fx-search__row">
                    <label className="sz-tool-search-wrap" htmlFor={searchId}>
                      <FxIcon name="procurar" size={16} stroke={2.4} />
                      <span className="pz-sr-only">Procurar uma ideia pelo nome</span>
                      <input
                        id={searchId}
                        type="search"
                        className="sz-tool-search"
                        placeholder="Nome da ideia"
                        autoComplete="off"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Escape' && query) {
                            event.preventDefault()
                            setQuery('')
                          }
                        }}
                      />
                    </label>
                  </div>
                </details>
              ) : null
            }
          />
        </div>
      </header>

      <section aria-labelledby={`${searchId}-ideias`} className="sz-tool-band sz-tool-band--ceu">
        <div className="sz-tool-band__inner">
          <h2 id={`${searchId}-ideias`} className="pz-sr-only">
            Ideias guardadas
          </h2>
          {loading ? (
            <p role="status" className="pz-fx-loading">
              Abrindo suas ideias…
            </p>
          ) : key && visible.length === 0 ? (
            <div className="pz-fx-nofind">
              <p role="status">Nenhuma ideia com esse nome.</p>
              <button
                type="button"
                className="sz-tool-pill sz-tool-pill--quiet"
                onClick={() => setQuery('')}
              >
                Limpar busca
              </button>
            </div>
          ) : (
            <div className="sz-tool-grid sz-tool-grid--blocks pz-fx-gallery">
              {visible.map((item) => (
                <article key={item.id} className="sz-tool-card pz-fx-card">
                  <div className="pz-fx-card__name">
                    <h3 className="sz-tool-card-title pz-fx-card__title" title={item.title}>
                      {item.title}
                    </h3>
                    <FxSay size={44}>
                      {listen([item.title], `Ouvir o nome: ${item.title}`, true)}
                    </FxSay>
                    {readOnly ? null : (
                      <FxMenu
                        label={`Mais coisas com ${item.title}, para um adulto`}
                        trigger="round"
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
                  <Tags item={item} />
                  {/* A capa abre também (com o mouse); o teclado e o leitor usam o "Abrir". */}
                  <div
                    className={`sz-tool-cover pz-fx-cover${
                      faiscaFigure(item.faisca?.onde ?? null) ? '' : ' is-blank'
                    }`}
                    aria-hidden="true"
                    onClick={() => open(item.id)}
                  >
                    <Cover item={item} />
                  </div>
                  <div className="pz-fx-card__foot">
                    <button
                      type="button"
                      className="sz-tool-pill pz-fx-open"
                      onClick={() => open(item.id)}
                    >
                      <FxIcon name="pasta" size={24} />
                      Abrir<span className="pz-sr-only"> {item.title}</span>
                    </button>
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
        </div>
      </section>

      {!loading && kept.length > 0 ? (
        <section aria-labelledby={savedTitleId} className="sz-tool-band sz-tool-band--lilas">
          <div className="sz-tool-band__inner">
            <div className="sz-tool-cta-card">
              <span className="sz-tool-tile sz-tool-tile--pensa" aria-hidden="true">
                <FxIcon name="ideia" size={28} stroke={2.2} />
              </span>
              <div className="sz-tool-cta-card__body">
                <h2 id={savedTitleId} className="sz-tool-cta-card__title">
                  {savedText}
                </h2>
                <p className="sz-tool-cta-card__text">
                  Trouxe uma ideia de outro computador? Importe a cópia que você baixou.
                </p>
              </div>
              <button
                type="button"
                className="sz-tool-pill sz-tool-pill--creme"
                disabled={readOnly}
                onClick={onOpenCopy}
              >
                <FxIcon name="enviar" size={20} stroke={2.4} />
                Importar uma ideia
              </button>
            </div>
          </div>
        </section>
      ) : null}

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
