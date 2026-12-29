'use client'

/**
 * A moldura dos editores do Família (lote D do Pensa do Família, 17/12/2026; canvas "Pensa do
 * Família · proposta", prancha "Um padrão, quatro editores"): cabeçalho marinho, barra branca e
 * rodapé. Cada editor põe ali os comandos que já tem, na mesma ordem e com os mesmos atalhos. Só
 * aparece quando o host manda `frame` no chrome (a conta adulta do Família); o Kids e os editores
 * das aulas nunca recebem e continuam como estão.
 *
 * O host manda DADOS (`EditorFrameInfo`): a ferramenta aberta, as ferramentas do Família com nome,
 * coleção e ação principal (a fonte única é `familia/src/lib/criar.ts`) e a navegação. CSS:
 * `.sz-ed-*` em `tool-chrome.css`.
 */

import {
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'

export type EditorFrameToolKey =
  | 'pensa'
  | 'pinta'
  | 'molda'
  | 'estudio'
  | 'sonora'
  | 'meu-computador'

/** Uma ferramenta do seletor ("Ferramentas do Família"). */
export interface EditorFrameTool {
  key: EditorFrameToolKey
  nome: string
  /** Uma linha embaixo do nome no seletor. */
  descricao: string
  href: string
  /** "Meus desenhos": o botão do cabeçalho que volta para a galeria da ferramenta. */
  colecao: string
  /** A ação principal do rodapé ("Ver desenho") e o ícone dela. */
  acao: { nome: string; icone: 'plano' | 'olho' | 'jogar' }
}

/** O que o host manda no chrome para vestir a moldura. */
export interface EditorFrameInfo {
  tool: EditorFrameToolKey
  tools: readonly EditorFrameTool[]
  /** Clique simples num item do seletor: a navegação do host, sem recarregar. */
  onNavigate?: (href: string) => void
}

/** O estado de guardar, sempre com palavra. */
export type EditorFrameSaveState = 'saved' | 'saving' | 'pending' | 'failed' | 'local'

export interface EditorFrameSave {
  state: EditorFrameSaveState
  text: string
}

const PATHS: Record<string, string> = {
  music: 'M9 18V5l12-3v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 15a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  desktop: 'M3 4h18v13H3zM12 17v4M8 21h8',
  back: 'M19 12H5M11 6l-6 6 6 6',
  chev: 'm6 9 6 6 6-6',
  pencil: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  cloud: 'M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9zM9.5 13.5l2 2 3.5-3.5',
  cloudoff: 'M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9zM12 10v3M12 15.5h.01',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  device: 'M5 4h14v12H5zM3 20h18',
  checks: 'M10 6h11M10 12h11M10 18h11M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17',
  check: 'm5 12 5 5 9-10',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
  palette:
    'M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8zM7.5 11h.01M10 7h.01M15 7.5h.01',
  cube: 'M12 3 3 8v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8',
  pad: 'M7 7h10a5 5 0 0 1 0 11H7A5 5 0 0 1 7 7zM7 11v3M5.5 12.5h3M16 11.5h.01M18 13.5h.01',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  play: 'M7 4v16l13-8z',
  arrow: 'M5 12h14M13 6l6 6-6 6',
}

const TOOL_ICON: Record<EditorFrameToolKey, string> = {
  sonora: 'music',
  'meu-computador': 'desktop',
  pensa: 'bulb',
  pinta: 'palette',
  molda: 'cube',
  estudio: 'pad',
}

const ACTION_ICON = { plano: 'arrow', olho: 'eye', jogar: 'play' } as const

const SAVE_ICON: Record<EditorFrameSaveState, string> = {
  saved: 'cloud',
  saving: 'refresh',
  pending: 'clock',
  failed: 'cloudoff',
  local: 'device',
}

export function EditorFrameIcon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name] ?? ''} />
    </svg>
  )
}

/** Clique simples (sem Ctrl/Cmd/Shift/Alt nem o botão do meio) fica com o host. */
function plainClick(event: MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
}

export function frameTool(frame: EditorFrameInfo): EditorFrameTool | null {
  return frame.tools.find((tool) => tool.key === frame.tool) ?? null
}

/** O ladrilho com o ícone da ferramenta, na cor dela. */
export function EditorFrameTile({ tool, size = 24 }: { tool: EditorFrameToolKey; size?: number }) {
  return (
    <span className="sz-ed-tile" data-sz-ed-tool={tool} aria-hidden="true">
      <EditorFrameIcon name={TOOL_ICON[tool]} size={size} />
    </span>
  )
}

/** O nome da ferramenta com a seta: abre "Ferramentas do Família". */
function ToolSwitcher({ frame }: { frame: EditorFrameInfo }) {
  const current = frameTool(frame)
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    const items = menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]')
    const active = menu.current?.querySelector<HTMLElement>('[aria-current="true"]')
    ;(active ?? items?.[0])?.focus()
    function outside(event: PointerEvent) {
      const target = event.target as Node
      if (menu.current?.contains(target) || button.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  if (!current) return null

  function close(focus = true) {
    setOpen(false)
    if (focus) button.current?.focus()
  }

  function keys(event: KeyboardEvent<HTMLDivElement>) {
    const items = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
    const index = items.indexOf(document.activeElement as HTMLElement)
    const go = (next: number) => {
      event.preventDefault()
      items[(next + items.length) % items.length]?.focus()
    }
    if (event.key === 'ArrowDown') go(index + 1)
    else if (event.key === 'ArrowUp') go(index - 1)
    else if (event.key === 'Home') go(0)
    else if (event.key === 'End') go(items.length - 1)
    else if (event.key === 'Escape') {
      event.preventDefault()
      close()
    } else if (event.key === 'Tab') close(false)
  }

  return (
    <div className="sz-ed-anchor">
      <button
        ref={button}
        type="button"
        className="sz-ed-tool"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={`Trocar de ferramenta. Agora: ${current.nome}`}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            setOpen(true)
          }
        }}
      >
        <EditorFrameTile tool={current.key} />
        <span className="sz-ed-tool__name">{current.nome}</span>
        <EditorFrameIcon name="chev" />
      </button>
      {open ? (
        <div
          ref={menu}
          id={id}
          role="menu"
          aria-label="Ferramentas do Família"
          className="sz-ed-menu"
          onKeyDown={keys}
        >
          <p className="sz-ed-menu__kicker" aria-hidden="true">
            Ferramentas do Família
          </p>
          {frame.tools.map((tool) => {
            const here = tool.key === current.key
            return (
              <a
                key={tool.key}
                role="menuitem"
                href={tool.href}
                aria-current={here ? 'true' : undefined}
                className="sz-ed-menu__item"
                onClick={(event) => {
                  if (here) {
                    event.preventDefault()
                    close()
                    return
                  }
                  if (frame.onNavigate && plainClick(event)) {
                    event.preventDefault()
                    setOpen(false)
                    frame.onNavigate(tool.href)
                  }
                }}
              >
                <EditorFrameTile tool={tool.key} size={22} />
                <span className="sz-ed-menu__text">
                  <b>{tool.nome}</b>
                  <span>{tool.descricao}</span>
                </span>
                {here ? <EditorFrameIcon name="check" /> : null}
              </a>
            )
          })}
          <p className="sz-ed-menu__note">O que está aberto fica guardado.</p>
        </div>
      ) : null}
    </div>
  )
}

/** O título com o lápis: o lápis troca o título por um campo (Enter guarda, Esc desiste). */
function FrameTitle({
  title,
  onRename,
  renameLabel,
}: {
  title: string
  onRename?: (name: string) => void
  renameLabel: string
}) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(title)
  const pencil = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const restore = useRef(false)
  const fieldId = useId()

  useEffect(() => {
    if (editing) field.current?.select()
    else if (restore.current) {
      restore.current = false
      pencil.current?.focus()
    }
  }, [editing])

  function finish(save: boolean) {
    const name = value.trim()
    if (save && name && name !== title) onRename?.(name)
    restore.current = true
    setEditing(false)
  }

  if (editing && onRename)
    return (
      <form
        className="sz-ed-title sz-ed-title--edit"
        onSubmit={(event: FormEvent) => {
          event.preventDefault()
          finish(true)
        }}
      >
        <label className="sz-ed-sr" htmlFor={fieldId}>
          {renameLabel}
        </label>
        <input
          ref={field}
          id={fieldId}
          className="sz-ed-title__input"
          value={value}
          maxLength={120}
          onChange={(event) => setValue(event.target.value)}
          onBlur={() => finish(true)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              setValue(title)
              finish(false)
            }
          }}
        />
      </form>
    )
  return (
    <span className="sz-ed-title">
      <span className="sz-ed-title__text" title={title}>
        {title}
      </span>
      {onRename ? (
        <button
          ref={pencil}
          type="button"
          className="sz-ed-ib sz-ed-ib--bare"
          aria-label="Mudar o nome"
          onClick={() => {
            setValue(title)
            setEditing(true)
          }}
        >
          <EditorFrameIcon name="pencil" size={18} />
        </button>
      ) : null}
    </span>
  )
}

type FrameBackLink = { label: string; href: string; onNavigate: () => void }

/** A seta de voltar (para Criar). */
function FrameBack({ back }: { back: FrameBackLink }) {
  return (
    <a
      className="sz-ed-ib"
      href={back.href}
      aria-label={back.label}
      onClick={(event) => {
        if (!plainClick(event)) return
        event.preventDefault()
        back.onNavigate()
      }}
    >
      <EditorFrameIcon name="back" />
    </a>
  )
}

/**
 * Só a faixa de cima do Família (18/12/2026): a seta de voltar e o seletor das ferramentas, POR
 * CIMA da ferramenta original. O Pinta, o Molda e o Estúdio ficam inteiros embaixo, com a barra
 * deles; o `EditorFrameHeader` completo (nome, salvar, coleção) segue só no Pensa do Família.
 */
export function EditorFrameNav({
  frame,
  back,
}: {
  frame: EditorFrameInfo
  back?: FrameBackLink | null
}) {
  return (
    <header className="sz-ed-top sz-ed-top--nav" data-sz-ed-tool={frame.tool}>
      {back ? <FrameBack back={back} /> : null}
      <ToolSwitcher frame={frame} />
    </header>
  )
}

export interface EditorFrameHeaderProps {
  frame: EditorFrameInfo
  /** A seta de voltar (para Criar), o mesmo dado do `back` do chrome. */
  back?: FrameBackLink | null
  /** O botão de menu do host, quando houver (antes do voltar). */
  menu?: ReactNode
  title: string
  /** Sem ele, o título fica sem lápis (o editor que não troca o nome ali). */
  onRename?: (name: string) => void
  /** O nome do campo do lápis ("Nome do desenho"). */
  renameLabel?: string
  save?: EditorFrameSave | null
  /** O que mais o editor mostra perto do estado (o selo da nuvem do host com problema). */
  status?: ReactNode
  /** "Meus desenhos": volta para a galeria da ferramenta. */
  onCollection?: () => void
  /** Preferências: os apoios do editor (`CreatorPresentationControls`). */
  prefs?: ReactNode
}

/** O cabeçalho marinho. */
export function EditorFrameHeader({
  frame,
  back,
  menu,
  title,
  onRename,
  renameLabel = 'Nome',
  save,
  status,
  onCollection,
  prefs,
}: EditorFrameHeaderProps) {
  const tool = frameTool(frame)
  return (
    <header className="sz-ed-top" data-sz-ed-tool={frame.tool}>
      {menu}
      {back ? <FrameBack back={back} /> : null}
      <ToolSwitcher frame={frame} />
      <span className="sz-ed-div" aria-hidden="true" />
      <FrameTitle key={title} title={title} onRename={onRename} renameLabel={renameLabel} />
      <div className="sz-ed-r">
        {save ? (
          <span className="sz-ed-save" data-state={save.state}>
            <EditorFrameIcon name={SAVE_ICON[save.state]} size={18} />
            <span>{save.text}</span>
          </span>
        ) : null}
        {status}
        {tool && onCollection ? (
          <button type="button" className="sz-ed-util" onClick={onCollection}>
            <EditorFrameIcon name="checks" size={18} />
            <span className="sz-ed-util__text">{tool.colecao}</span>
          </button>
        ) : null}
        {prefs ? <div className="sz-ed-prefs">{prefs}</div> : null}
      </div>
    </header>
  )
}

/** A barra branca: os comandos do editor; `end` fica à direita (Desfazer e Refazer no fim). */
export function EditorFrameBar({
  label,
  children,
  end,
}: {
  label: string
  children?: ReactNode
  end?: ReactNode
}) {
  return (
    <div className="sz-ed-bar" role="group" aria-label={label}>
      <div className="sz-ed-bar__main">{children}</div>
      {end ? <div className="sz-ed-bar__end">{end}</div> : null}
    </div>
  )
}

/** O rodapé: vistas e zoom à esquerda; a ação principal à direita. */
export function EditorFrameFooter({
  frame,
  children,
  onAction,
  actionDisabled,
  actionLabel,
  actionIcon,
  actionHint,
}: {
  frame: EditorFrameInfo
  children?: ReactNode
  onAction?: () => void
  actionDisabled?: boolean
  /** Troca o texto da ação (o Molda diz "Voltar a editar" enquanto mostra o modelo). */
  actionLabel?: string
  /** Troca o ícone da ação junto com o texto (o lápis do "Voltar a editar"). */
  actionIcon?: 'pencil' | 'eye' | 'play' | 'arrow'
  /**
   * Por que a ação está desligada: escrito ao lado dela e ligado ao botão por
   * `aria-describedby`, então o leitor de tela ouve o motivo junto com o nome.
   */
  actionHint?: string | null
}) {
  const tool = frameTool(frame)
  const hintId = useId()
  return (
    <footer className="sz-ed-foot" data-sz-ed-tool={frame.tool}>
      <div className="sz-ed-foot__start">{children}</div>
      {tool && onAction ? (
        <div className="sz-ed-foot__end">
          {actionHint ? (
            <span id={hintId} className="sz-ed-hint">
              {actionHint}
            </span>
          ) : null}
          <button
            type="button"
            className="sz-ed-go"
            onClick={onAction}
            disabled={actionDisabled}
            aria-disabled={actionDisabled || undefined}
            aria-describedby={actionHint ? hintId : undefined}
          >
            <span>{actionLabel ?? tool.acao.nome}</span>
            <EditorFrameIcon name={actionIcon ?? ACTION_ICON[tool.acao.icone]} />
          </button>
        </div>
      ) : null}
    </footer>
  )
}

/** Um separador vertical da barra branca. */
export function EditorFrameSep() {
  return <span className="sz-ed-sep" aria-hidden="true" />
}
