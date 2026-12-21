import { pensaIdeaBoardId } from '@sistemazero/core/pensa/faisca'
import { CREATOR_GALLERY_EMPTY } from '@sistemazero/ui/creator-gallery-band'
import type { JSX, MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { StageFigure, TableFigure } from '../../components/projects/CenaVivaStartDialog'
import { CENA_VIVA_START_CHOICES } from '../../components/projects/cenaVivaStartSpeech'
import { primeSpeech, speak } from '../../core/deviceSpeech'
import { prefetchMode } from '../../modes/lazyModes'
import { captureProjectStorageScope } from '../../state/projectStorageRuntime'
import type { ProjectSummary } from '../../state/projectSummary'
import { useStudioHostChrome } from '../../studio/host-chrome'
import { FaiscaListen } from './FaiscaListen'
import type { FaiscaModel } from './faiscaModels'
import { faiscaCopyName } from './faiscaNames'
import { type FaiscaGamePlace, readFaiscaPlaces } from './faiscaPlace'

const LazyFaiscaModelsDialog = lazy(async () => {
  const module = await import('./FaiscaModelsDialog')
  return { default: module.FaiscaModelsDialog }
})

/**
 * A galeria "Meus jogos" da Faísca (5–6 anos), proposta aceita em 18/12/2026 (canvas "Galeria do
 * Estúdio da Faísca (5–6 anos): proposta", quadro 2). As mesmas peças das páginas da Faísca no Kids
 * (`fx-*`, de `@sistemazero/ui/faixa-faisca.css`): o título com o "Ouvir", o Zappy com o balão, o
 * "Continuar", os dois começos em blocos de cor, os jogos em ladrilhos. Sai o que o guia de perfis
 * diz para não exigir aos 5 e 6 anos: Importar (arquivo é do adulto, no Família), a busca para
 * digitar, as etiquetas "JavaScript/Blocos", a data, o "Abrir" separado e o "Excluir" sem volta.
 *
 * Só o desenho mora aqui: a lista, a criação e o import ficam na `ProjectList`, que carrega este
 * pedaço sob demanda (a lista está no teto do pacote inicial).
 */

/** O que o Zappy diz com jogos na galeria (uma instrução por vez, como o guia pede). */
export const FAISCA_GALLERY_SPEECH = 'Toque num jogo para continuar. Ou comece um novo!'
/** Quantos ladrilhos aparecem antes do "Ver mais jogos". */
export const FAISCA_GALLERY_FIRST = 6
/** Quanto tempo o "Desfazer" fica na tela depois do "Tirar daqui". */
export const FAISCA_UNDO_MS = 6000
const HOLD_TO_HEAR_MS = 550

export const FAISCA_GALLERY_TEXT = {
  titulo: 'Meus jogos',
  continuar: 'Continuar',
  jogo: 'Jogo',
  criar: 'Criar um jogo',
  criarFrasePalco: 'No palco ou na mesa',
  criarFrase: 'Um jogo novo',
  modelo: 'Começar de um modelo',
  modeloFrase: 'Um jogo pronto para mudar',
  todos: 'Todos os meus jogos',
  verMais: 'Ver mais jogos',
  copiar: 'Fazer uma cópia',
  tirar: 'Tirar daqui',
  tirou: 'Tirei este jogo daqui.',
  naoTirou: 'Não deu para tirar agora. O jogo continua aqui.',
  copiou: 'Pronto! Fiz uma cópia.',
  desfazer: 'Desfazer',
  naoVeio: 'Seus jogos não vieram agora. Eles continuam guardados.',
  tentar: 'Tentar de novo',
  abrindo: 'Abrindo…',
  esperando: 'Abrindo os seus jogos',
  ideia: 'Minha ideia',
} as const

/** "No palco", "Na mesa 3D", "Outro jogo": as palavras da escolha do palco. */
export const FAISCA_PLACE_LABEL: Readonly<Record<FaiscaGamePlace, string>> = {
  palco: CENA_VIVA_START_CHOICES[0].title,
  mesa: CENA_VIVA_START_CHOICES[1].title,
  outro: 'Outro jogo',
}

/** Projeto que pede o cartão de sempre (recuperar, baixar a cópia guardada). */
function needsRecoveryCard(summary: ProjectSummary): boolean {
  return Boolean(
    summary.migrationPending || summary.hasPreservedEdit || summary.hasRetainedLegacySource,
  )
}

export interface FaiscaGamesGalleryProps {
  /** `null` enquanto a lista carrega. */
  projects: readonly ProjectSummary[] | null
  /** A leitura da lista falhou (os jogos continuam guardados). */
  failed: boolean
  onRetry: () => void
  onOpenProject: (projectId: string) => void
  /** O "Criar um jogo": a escolha do palco da Cena Viva ou a janela de sempre. */
  onCreate: () => void
  /** A criação vai pela escolha do palco (a frase do bloco diz "No palco ou na mesa"). */
  stageChoice: boolean
  /** "Começar de um modelo" (só com a Cena Viva oferecida). */
  models: {
    grantedBlockIds: readonly string[] | undefined
    onPick: (model: FaiscaModel) => Promise<void>
  } | null
  /** Os nomes em uso (a cópia ganha o próximo número livre). */
  takenNames: ReadonlySet<string>
  /** Um projeto mudou (cópia, tirado): a lista relê só ele. */
  onChanged: (projectId?: string) => void
  /**
   * O host guarda o jogo tirado por 30 dias (18/12/2026): no lugar de apagar, grava a marca (a
   * lista o esconde). Lança quando não gravou: o jogo volta e o aviso diz isso.
   */
  onRemove?: ((projectId: string, name: string) => Promise<void>) | null
  /** O menu "Apoios" da plataforma (vem pronto da lista, sob demanda). */
  apoios?: ReactNode
  /** O cartão de sempre, para o jogo que precisa ser recuperado. */
  renderRecoveryCard: (summary: ProjectSummary) => ReactNode
}

function IconeVoltar(): JSX.Element {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 5 8 12l7 7" />
    </svg>
  )
}

function IconeJogar(): JSX.Element {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" />
    </svg>
  )
}

function IconeMais(): JSX.Element {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="2.2" />
      <circle cx="12" cy="12" r="2.2" />
      <circle cx="19" cy="12" r="2.2" />
    </svg>
  )
}

function IconeCopia(): JSX.Element {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="8" y="8" width="12" height="12" rx="3" />
      <path d="M16 4H7a3 3 0 0 0-3 3v9" />
    </svg>
  )
}

function IconeTirar(): JSX.Element {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
    </svg>
  )
}

function IconeLugar({ place }: { place: FaiscaGamePlace }): JSX.Element {
  if (place === 'mesa')
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <ellipse cx="24" cy="34" rx="19" ry="7" />
        <path d="M17 16 24 12l7 4v8l-7 4-7-4Z" fill="currentColor" />
      </svg>
    )
  if (place === 'outro')
    return (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.6}
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="6" width="8" height="12" rx="2" />
        <rect x="13" y="6" width="8" height="12" rx="2" />
      </svg>
    )
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={4}
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="8" width="38" height="30" rx="4" />
      <path d="M5 30h38" />
    </svg>
  )
}

function IconeIdeia(): JSX.Element {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
    </svg>
  )
}

/** A arte do Estúdio (a mesma do Criar e do Início): o bloco amarelo e o azul com a seta. */
export function EstudioArt({ size = 96 }: { size?: number }): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <rect x="52.5" y="25" width="46" height="50" rx="8" fill="#0D64FF" />
      <circle cx="52.5" cy="50" r="10.5" fill="#fff" />
      <rect x="1.5" y="25" width="48" height="50" rx="8" fill="#FEB204" />
      <circle cx="50" cy="50" r="8.5" fill="#FEB204" />
      <path d="M14.5 38v26" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <path d="M14.5 38.5c6-3.3 11.2 2.8 20.5 0v13c-9.3 2.8-14.5-3.3-20.5 0Z" fill="#fff" />
      <path
        d="M66 50h22M79.5 41.5 88 50l-8.5 8.5"
        fill="none"
        stroke="#fff"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** A figura do jogo sem foto: a do palco ou a da mesa (a mesma da escolha), ou a do Estúdio. */
function FiguraSemFoto({ place }: { place: FaiscaGamePlace | undefined }): JSX.Element {
  return (
    <span className="sz-fx-jogo__figura" aria-hidden="true">
      {place === 'palco' || place === 'mesa' ? (
        <span className="block w-[70%] overflow-hidden rounded-2xl bg-white p-1.5">
          {place === 'mesa' ? <TableFigure /> : <StageFigure />}
        </span>
      ) : (
        <span className="fx-peca">
          <EstudioArt size={64} />
        </span>
      )}
    </span>
  )
}

/** Segurar 550 ms diz o nome (como as portas do Início); o toque que vem depois não age. */
function useHoldToHear(text: string) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const swallowed = useRef(false)
  const stop = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  return {
    onPointerDown: () => {
      swallowed.current = false
      primeSpeech()
      stop()
      timer.current = setTimeout(() => {
        swallowed.current = true
        speak(text, { fixa: true })
      }, HOLD_TO_HEAR_MS)
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    /** `true` quando o toque foi o de ouvir (o clique deve ser ignorado). */
    consume: () => {
      const was = swallowed.current
      swallowed.current = false
      return was
    },
  }
}

function MenuItem({
  label,
  variant,
  icon,
  onSelect,
}: {
  label: string
  variant?: 'tirar'
  icon: ReactNode
  onSelect: () => void
}): JSX.Element {
  const hold = useHoldToHear(label)
  return (
    <button
      type="button"
      className={`sz-fx-menu__item${variant ? ` sz-fx-menu__item--${variant}` : ''}`}
      onPointerDown={hold.onPointerDown}
      onPointerUp={hold.onPointerUp}
      onPointerLeave={hold.onPointerLeave}
      onPointerCancel={hold.onPointerCancel}
      onClick={() => {
        if (hold.consume()) return
        onSelect()
      }}
    >
      <span className="sz-fx-menu__icone">{icon}</span>
      {label}
    </button>
  )
}

function GameTile({
  summary,
  place,
  opening,
  menuOpen,
  onToggleMenu,
  onCloseMenu,
  onOpen,
  onCopy,
  onRemove,
}: {
  summary: ProjectSummary
  place: FaiscaGamePlace | undefined
  opening: boolean
  menuOpen: boolean
  onToggleMenu: () => void
  onCloseMenu: () => void
  onOpen: () => void
  onCopy: () => void
  onRemove: () => void
}): JSX.Element {
  const menuRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const prefetch = () => prefetchMode(summary.mode, summary.programmingLanguage)
  useEffect(() => {
    if (!menuOpen) return
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (target && (menuRef.current?.contains(target) || triggerRef.current?.contains(target)))
        return
      onCloseMenu()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onCloseMenu()
      triggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    menuRef.current?.querySelector<HTMLButtonElement>('button')?.focus()
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen, onCloseMenu])
  const idea = pensaIdeaBoardId(summary.id) !== null
  return (
    <li className="sz-fx-jogo" data-sz-faisca-game={summary.id}>
      <button
        type="button"
        className="fx-bloco sz-fx-jogo__foto"
        aria-label={summary.name}
        aria-busy={opening || undefined}
        disabled={opening}
        onPointerEnter={prefetch}
        onPointerDown={prefetch}
        onClick={onOpen}
      >
        {summary.thumbDataUrl ? (
          <img src={summary.thumbDataUrl} alt="" width={640} height={480} loading="lazy" />
        ) : (
          <FiguraSemFoto place={place} />
        )}
        {place ? (
          <span className="sz-fx-selo" data-lugar={place}>
            <IconeLugar place={place} />
            {FAISCA_PLACE_LABEL[place]}
          </span>
        ) : null}
        {idea ? (
          <span className="sz-fx-selo sz-fx-selo--ideia">
            <IconeIdeia />
            {FAISCA_GALLERY_TEXT.ideia}
          </span>
        ) : null}
        {opening ? (
          <span className="sz-fx-jogo__abrindo">{FAISCA_GALLERY_TEXT.abrindo}</span>
        ) : null}
      </button>
      <div className="sz-fx-jogo__linha">
        <span className="sz-fx-jogo__nome">{summary.name}</span>
        <FaiscaListen
          textos={[summary.name]}
          rotulo={`Ouvir ${summary.name}`}
          textoLivre
          compacto
        />
        <button
          ref={triggerRef}
          type="button"
          className="sz-fx-mais"
          aria-label={`Mais coisas para ${summary.name}`}
          aria-expanded={menuOpen}
          onClick={onToggleMenu}
        >
          <IconeMais />
        </button>
      </div>
      {menuOpen ? (
        <div ref={menuRef} className="sz-fx-menu">
          <MenuItem label={FAISCA_GALLERY_TEXT.copiar} icon={<IconeCopia />} onSelect={onCopy} />
          <MenuItem
            label={FAISCA_GALLERY_TEXT.tirar}
            variant="tirar"
            icon={<IconeTirar />}
            onSelect={onRemove}
          />
        </div>
      ) : null}
    </li>
  )
}

export function FaiscaGamesGallery({
  projects,
  failed,
  onRetry,
  onOpenProject,
  onCreate,
  stageChoice,
  models,
  takenNames,
  onChanged,
  onRemove = null,
  apoios,
  renderRecoveryCard,
}: FaiscaGamesGalleryProps): JSX.Element {
  const host = useStudioHostChrome()
  const [opening, setOpening] = useState<string | null>(null)
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)
  const [modelsOpen, setModelsOpen] = useState(false)
  const [notice, setNotice] = useState<{ text: string; undoId?: string } | null>(null)
  // "Tirar daqui": o jogo some da tela na hora, mas só é apagado quando o "Desfazer" vence.
  const [removing, setRemoving] = useState<string | null>(null)
  // Os já apagados ficam escondidos até a lista reler (sem o jogo voltar por um instante).
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set())
  const removingRef = useRef<string | null>(null)
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const changedRef = useRef(onChanged)
  changedRef.current = onChanged
  const removeRef = useRef(onRemove)
  removeRef.current = onRemove
  const namesRef = useRef(new Map<string, string>())
  const mountedRef = useRef(true)
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const commitRemoval = useCallback((id: string) => {
    void (async () => {
      const hostRemove = removeRef.current
      if (hostRemove) {
        try {
          await hostRemove(id, namesRef.current.get(id) ?? id)
        } catch {
          // Não gravou: o jogo volta para a galeria (nada foi apagado).
          if (!mountedRef.current) return
          setGone((current) => {
            const next = new Set(current)
            next.delete(id)
            return next
          })
          setNotice({ text: FAISCA_GALLERY_TEXT.naoTirou })
        }
        return
      }
      const { useProjectStore } = await import('../../state/projectStore')
      await useProjectStore.getState().deleteProject(id)
      changedRef.current(id)
    })()
  }, [])

  const flushRemoval = useCallback(() => {
    if (undoTimer.current) clearTimeout(undoTimer.current)
    undoTimer.current = null
    const id = removingRef.current
    removingRef.current = null
    if (id) {
      setGone((current) => new Set(current).add(id))
      commitRemoval(id)
    }
    setRemoving(null)
  }, [commitRemoval])

  // Sair da galeria (abrir um jogo, trocar de perfil) apaga o que estava esperando o "Desfazer".
  useEffect(
    () => () => {
      if (undoTimer.current) clearTimeout(undoTimer.current)
      if (noticeTimer.current) clearTimeout(noticeTimer.current)
      const id = removingRef.current
      removingRef.current = null
      if (id) commitRemoval(id)
    },
    [commitRemoval],
  )

  const showNotice = (text: string, undoId?: string) => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current)
    setNotice(undoId ? { text, undoId } : { text })
    noticeTimer.current = setTimeout(() => setNotice(null), undoId ? FAISCA_UNDO_MS : 4000)
  }

  const removeGame = (summary: ProjectSummary) => {
    setMenuFor(null)
    flushRemoval()
    removingRef.current = summary.id
    namesRef.current.set(summary.id, summary.name)
    setRemoving(summary.id)
    undoTimer.current = setTimeout(() => flushRemoval(), FAISCA_UNDO_MS)
    showNotice(FAISCA_GALLERY_TEXT.tirou, summary.id)
  }

  const undoRemoval = () => {
    if (undoTimer.current) clearTimeout(undoTimer.current)
    undoTimer.current = null
    removingRef.current = null
    setRemoving(null)
    setNotice(null)
  }

  const copyGame = async (summary: ProjectSummary) => {
    setMenuFor(null)
    const { useProjectStore } = await import('../../state/projectStore')
    const copy = await useProjectStore
      .getState()
      .duplicateProject(summary.id, { name: faiscaCopyName(summary.name, takenNames) })
    changedRef.current(copy?.id)
    if (copy) showNotice(FAISCA_GALLERY_TEXT.copiou)
  }

  const openGame = (id: string) => {
    setMenuFor(null)
    flushRemoval()
    setOpening(id)
    onOpenProject(id)
  }

  const visible = useMemo(
    () =>
      projects
        ? [...projects]
            .filter((summary) => summary.id !== removing && !gone.has(summary.id))
            .sort((a, b) => b.updatedAt - a.updatedAt)
        : null,
    [projects, removing, gone],
  )

  // A lista releu sem o jogo apagado: ele sai da lista dos escondidos.
  useEffect(() => {
    if (!projects || gone.size === 0) return
    const present = new Set(projects.map((summary) => summary.id))
    if ([...gone].some((id) => !present.has(id)))
      setGone((current) => new Set([...current].filter((id) => present.has(id))))
  }, [projects, gone])

  // O lugar de cada jogo (o selo), lido só da partição de blocos, de novo quando um jogo muda.
  const placesKey = useMemo(
    () => (projects ?? []).map((summary) => `${summary.id}:${summary.updatedAt}`).join('|'),
    [projects],
  )
  const [places, setPlaces] = useState<ReadonlyMap<string, FaiscaGamePlace>>(new Map())
  // biome-ignore lint/correctness/useExhaustiveDependencies: `placesKey` resume `projects`.
  useEffect(() => {
    if (!projects || projects.length === 0) return
    let alive = true
    void readFaiscaPlaces(projects, captureProjectStorageScope()).then((found) => {
      if (alive) setPlaces(found)
    })
    return () => {
      alive = false
    }
  }, [placesKey])

  const hasGames = Boolean(visible && visible.length > 0)
  const latest = hasGames ? visible![0] : null
  const shown = visible ? (showAll ? visible : visible.slice(0, FAISCA_GALLERY_FIRST)) : null
  const [vazioTitulo, vazioFrase] = CREATOR_GALLERY_EMPTY.estudio.faisca
  const zappyText = hasGames ? FAISCA_GALLERY_SPEECH : `${vazioTitulo} ${vazioFrase}`
  const criarFrase = stageChoice
    ? FAISCA_GALLERY_TEXT.criarFrasePalco
    : FAISCA_GALLERY_TEXT.criarFrase
  // O "Ouvir" do título lê a tela inteira, nunca o nome de um jogo (é da criança).
  const pageSpeech = [
    FAISCA_GALLERY_TEXT.titulo,
    zappyText,
    ...(hasGames ? [FAISCA_GALLERY_TEXT.continuar] : []),
    FAISCA_GALLERY_TEXT.criar,
    ...(models ? [FAISCA_GALLERY_TEXT.modelo] : []),
    ...(hasGames ? [FAISCA_GALLERY_TEXT.todos] : []),
  ]
  const status =
    host?.status ??
    (host?.account
      ? { tone: 'ok' as const, label: host.account.label, text: host.account.label }
      : null)
  const back = host?.back ?? null
  const onBack = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (
      !back ||
      event.button !== 0 ||
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return
    event.preventDefault()
    back.onNavigate()
  }

  // A lista ainda vem: a espera da Faísca (aparece depois de 0,4 s; a espera curta não pisca).
  if (!projects && !failed) return <FaiscaGalleryWaiting />

  return (
    <div className="sz-fx-galeria" data-sz-faisca-gallery="estudio">
      <header className="sz-fx-cabecalho">
        {back ? (
          <a href={back.href} className="sz-fx-voltar" aria-label={back.label} onClick={onBack}>
            <IconeVoltar />
          </a>
        ) : null}
        <h1 className="sz-fx-titulo sz-fx-display">{FAISCA_GALLERY_TEXT.titulo}</h1>
        <FaiscaListen textos={pageSpeech} />
        <div className="sz-fx-cabecalho__fim">
          {status ? (
            <span
              className="sz-fx-selo-guardar"
              data-tom={status.tone}
              role="status"
              aria-live="off"
              title={status.text}
            >
              {status.label}
            </span>
          ) : null}
          {apoios}
        </div>
      </header>

      <div className="sz-fx-zappy">
        <img
          src={hasGames ? '/zappy/speaking.webp' : '/zappy/happy.webp'}
          alt=""
          width={112}
          height={112}
        />
        <div className="fx-balao">
          <p>{zappyText}</p>
          <FaiscaListen textos={[zappyText]} rotulo="Ouvir o Zappy" />
        </div>
      </div>

      {failed && !projects ? (
        <div className="fx-carta sz-fx-nao-veio" role="alert">
          <p className="sz-fx-nao-veio__frase">
            <img src="/zappy/thinking.webp" alt="" width={72} height={72} />
            {FAISCA_GALLERY_TEXT.naoVeio}
          </p>
          <button type="button" className="fx-botao" onClick={onRetry}>
            {FAISCA_GALLERY_TEXT.tentar}
          </button>
        </div>
      ) : null}

      {latest ? (
        <section aria-labelledby="sz-fx-continuar" className="fx-carta sz-fx-continuar">
          <span className="sz-fx-continuar__foto" aria-hidden="true">
            {latest.thumbDataUrl ? (
              <img src={latest.thumbDataUrl} alt="" />
            ) : (
              <span className="fx-peca size-16 rounded-[1.1rem]">
                <EstudioArt size={44} />
              </span>
            )}
          </span>
          <div className="sz-fx-continuar__texto">
            <span className="sz-fx-continuar__rotulo">{FAISCA_GALLERY_TEXT.jogo}</span>
            <h2 id="sz-fx-continuar" className="sz-fx-continuar__nome sz-fx-display">
              {latest.name}
            </h2>
          </div>
          <button
            type="button"
            className="fx-botao fx-botao--g"
            aria-describedby="sz-fx-continuar"
            disabled={opening !== null}
            onPointerEnter={() => prefetchMode(latest.mode, latest.programmingLanguage)}
            onClick={() => openGame(latest.id)}
          >
            <IconeJogar />
            {opening === latest.id ? FAISCA_GALLERY_TEXT.abrindo : FAISCA_GALLERY_TEXT.continuar}
          </button>
        </section>
      ) : null}

      <nav aria-label="Começar um jogo" className="sz-fx-comecos">
        <button
          type="button"
          className="fx-bloco sz-fx-comeco"
          aria-label={FAISCA_GALLERY_TEXT.criar}
          aria-describedby="sz-fx-criar-frase"
          onClick={onCreate}
        >
          <span className="sz-fx-comeco__arte" aria-hidden="true">
            <span className="fx-peca fx-peca--plana relative h-36 w-32 rounded-[1.9rem]">
              <EstudioArt />
              <span className="sz-fx-mais-um">
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={3.5}
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </span>
            </span>
          </span>
          <span className="sz-fx-comeco__texto">
            <span className="sz-fx-comeco__titulo sz-fx-display">{FAISCA_GALLERY_TEXT.criar}</span>
            <span id="sz-fx-criar-frase" className="sz-fx-comeco__frase">
              {criarFrase}
            </span>
          </span>
        </button>
        {models ? (
          <button
            type="button"
            className="fx-bloco sz-fx-comeco sz-fx-comeco--branco"
            aria-label={FAISCA_GALLERY_TEXT.modelo}
            aria-describedby="sz-fx-modelo-frase"
            onClick={() => setModelsOpen(true)}
          >
            <span className="sz-fx-comeco__arte" aria-hidden="true">
              <span className="fx-peca fx-peca--plana h-36 w-32 rounded-[1.9rem] bg-[#e2ebff]">
                <EstudioArt size={84} />
              </span>
            </span>
            <span className="sz-fx-comeco__texto">
              <span className="sz-fx-comeco__titulo sz-fx-display">
                {FAISCA_GALLERY_TEXT.modelo}
              </span>
              <span id="sz-fx-modelo-frase" className="sz-fx-comeco__frase">
                {FAISCA_GALLERY_TEXT.modeloFrase}
              </span>
            </span>
          </button>
        ) : null}
      </nav>

      {shown && shown.length > 0 ? (
        <section aria-labelledby="sz-fx-todos" className="flex flex-col gap-5">
          <h2 id="sz-fx-todos" className="sz-fx-secao-titulo sz-fx-display">
            {FAISCA_GALLERY_TEXT.todos}
          </h2>
          <ul className="sz-fx-jogos">
            {shown.map((summary) =>
              needsRecoveryCard(summary) ? (
                <li key={summary.id} className="sz-fx-jogo">
                  {renderRecoveryCard(summary)}
                </li>
              ) : (
                <GameTile
                  key={summary.id}
                  summary={summary}
                  place={places.get(summary.id)}
                  opening={opening === summary.id}
                  menuOpen={menuFor === summary.id}
                  onToggleMenu={() =>
                    setMenuFor((current) => (current === summary.id ? null : summary.id))
                  }
                  onCloseMenu={() => setMenuFor(null)}
                  onOpen={() => openGame(summary.id)}
                  onCopy={() => void copyGame(summary)}
                  onRemove={() => removeGame(summary)}
                />
              ),
            )}
          </ul>
          {!showAll && visible && visible.length > FAISCA_GALLERY_FIRST ? (
            <button type="button" className="sz-fx-ver-mais" onClick={() => setShowAll(true)}>
              {FAISCA_GALLERY_TEXT.verMais}
            </button>
          ) : null}
        </section>
      ) : null}

      {notice ? (
        <div className="sz-fx-aviso" role="status">
          <span>{notice.text}</span>
          {notice.undoId ? (
            <button type="button" className="sz-fx-aviso__desfazer" onClick={undoRemoval}>
              {FAISCA_GALLERY_TEXT.desfazer}
            </button>
          ) : null}
          <button
            type="button"
            className="sz-fx-aviso__fechar"
            aria-label="Fechar o aviso"
            onClick={() => {
              if (notice.undoId) flushRemoval()
              setNotice(null)
            }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      ) : null}

      {modelsOpen && models ? (
        <Suspense fallback={null}>
          <LazyFaiscaModelsDialog
            grantedBlockIds={models.grantedBlockIds}
            onClose={() => setModelsOpen(false)}
            onPick={models.onPick}
          />
        </Suspense>
      ) : null}
    </div>
  )
}

/** A espera da galeria (enquanto o pedaço ou a lista chega): a do Kids, `fx-espera`. */
export function FaiscaGalleryWaiting(): JSX.Element {
  return (
    <div className="sz-fx-galeria">
      <div className="sz-fx-espera fx-espera" role="status">
        <span className="fx-peca fx-espera-figura">
          <EstudioArt size={92} />
        </span>
        <p className="sz-fx-espera__titulo sz-fx-display">{FAISCA_GALLERY_TEXT.esperando}</p>
        <span className="fx-pontos" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      </div>
    </div>
  )
}
