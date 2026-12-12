'use client'

/**
 * A TELA INICIAL das ferramentas por faixa (11/12/2026): a galeria de Estúdio, Pinta, Molda e
 * Pensa antes de abrir o editor. Até aqui só os editores mudavam por faixa; a galeria era igual
 * para todo mundo. As peças daqui vestem as receitas `sz-tool-band-*`, `sz-tool-block`,
 * `sz-tool-table` e `sz-tool-row` do `tool-chrome.css` (que o host importa).
 *
 * - Faísca (5–6): o Zappy com uma frase curta, o botão de começar ENORME e as criações em
 *   blocos grandes; renomear, copiar e apagar moram num "⋯" de 56px.
 * - Explorador (7–8): uma frase do que fazer e o "Novo" grande; as últimas criações primeiro.
 * - Construtor (9–10): o nível da ferramenta na faixa, "Novo projeto" e a tabela de projetos
 *   (miniatura, nome, quando mudou, ordem).
 * - Inventor (11–12): a mesma galeria do Construtor (`creatorBandVisual` responde 'construtor').
 * - Sem faixa, e do Arquiteto em diante: nada daqui aparece (a galeria de sempre).
 *
 * ⚠️ Só apresentação: cada ferramenta passa os MESMOS botões e funções de hoje (abrir, renomear,
 * apagar, duplicar, importar). Nada aqui grava, lê ou decide acesso.
 */
import {
  type CreatorBandVisual,
  creatorBandVisual,
} from '@sistemazero/core/creator-tools/band-visual'
import { Ellipsis, Plus } from 'lucide-react'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { useCreatorPresentation } from './creator-presentation'

export type CreatorGalleryTool = 'estudio' | 'pinta' | 'molda' | 'pensa'

/** A faixa da galeria, perguntada ao core (nunca comparada à mão em cada ferramenta). */
export function useCreatorGalleryBand(): CreatorBandVisual | null {
  return creatorBandVisual(useCreatorPresentation()?.band)
}

interface BandCopy {
  /** O rótulo do botão de começar. */
  start: string
  /** A frase da faixa (na Faísca, a fala do Zappy). */
  text: string
}

/** O nível de cada ferramenta na faixa Construtor (a prancha "Criar e Meu acervo"). */
export const CREATOR_GALLERY_CONSTRUTOR_LEVEL: Record<CreatorGalleryTool, string> = {
  estudio: 'Jogo 2D',
  pinta: 'Completo',
  molda: 'Intermediário',
  pensa: 'Com o Zappy',
}

export const CREATOR_GALLERY_BAND_COPY: Record<
  CreatorGalleryTool,
  Record<CreatorBandVisual, BandCopy>
> = {
  estudio: {
    faisca: { start: 'Criar um jogo', text: 'Vamos criar um jogo?' },
    explorador: { start: 'Novo jogo', text: 'Monte, rode e mude as regras do seu jogo.' },
    construtor: { start: 'Novo projeto', text: 'Monte jogos com blocos: regras, valores e fases.' },
  },
  pinta: {
    faisca: { start: 'Desenhar', text: 'Vamos desenhar?' },
    explorador: { start: 'Novo desenho', text: 'Desenhe, copie e mude partes.' },
    construtor: { start: 'Novo projeto', text: 'Desenhe com camadas, quadros e mapas.' },
  },
  molda: {
    faisca: { start: 'Montar', text: 'Vamos montar?' },
    explorador: { start: 'Novo modelo', text: 'Junte peças, gire e mude o tamanho.' },
    construtor: { start: 'Novo projeto', text: 'Modele em 3D com vistas e materiais.' },
  },
  pensa: {
    faisca: { start: 'Guardar uma ideia', text: 'Vamos guardar uma ideia?' },
    explorador: { start: 'Nova ideia', text: 'Junte imagens e palavras e ligue suas ideias.' },
    construtor: { start: 'Novo projeto', text: 'Planeje com o quadro e o Zappy.' },
  },
}

/** O rótulo do botão de começar da ferramenta na faixa. */
export function creatorGalleryStartLabel(tool: CreatorGalleryTool, visual: CreatorBandVisual) {
  return CREATOR_GALLERY_BAND_COPY[tool][visual].start
}

/**
 * A abertura da galeria na faixa: mora no cabeçalho (a faixa creme), abaixo do título. O botão
 * de começar é a MESMA ação do botão principal de hoje da ferramenta (quem usa o tira do
 * cabeçalho, para não haver dois).
 */
export function CreatorGalleryBandIntro({
  tool,
  visual,
  onStart,
  disabled = false,
  zappySrc = '/zappy/happy.webp',
}: {
  tool: CreatorGalleryTool
  visual: CreatorBandVisual
  onStart: () => void
  disabled?: boolean
  /** A imagem do Zappy servida pelo host (o kids tem `/zappy/happy.webp`). */
  zappySrc?: string
}) {
  const copy = CREATOR_GALLERY_BAND_COPY[tool][visual]
  const [zappyMissing, setZappyMissing] = useState(false)
  const start = (
    <button
      type="button"
      className={`sz-tool-band-start${visual === 'faisca' ? ' sz-tool-band-start--faisca' : ''}`}
      disabled={disabled}
      onClick={onStart}
    >
      <Plus aria-hidden="true" />
      {copy.start}
    </button>
  )
  return (
    <div className="sz-tool-band-intro" data-sz-gallery-band={visual} data-sz-gallery-tool={tool}>
      {visual === 'faisca' ? (
        <div className="sz-tool-band-intro__zappy">
          {zappyMissing ? null : (
            // Decorativa: a fala é o texto ao lado. Sem a imagem no host, some sem deixar ícone
            // quebrado.
            <img
              src={zappySrc}
              alt=""
              width={72}
              height={72}
              onError={() => setZappyMissing(true)}
            />
          )}
          <p className="sz-tool-band-intro__bubble">{copy.text}</p>
        </div>
      ) : (
        <div className="sz-tool-band-intro__body">
          {visual === 'construtor' ? (
            <span className="sz-tool-band-level">
              Na sua faixa: {CREATOR_GALLERY_CONSTRUTOR_LEVEL[tool]}
            </span>
          ) : null}
          <p className="sz-tool-band-intro__text">{copy.text}</p>
        </div>
      )}
      {start}
    </div>
  )
}

export interface CreatorGalleryMenuAction {
  id: string
  label: string
  /** O nome acessível (por padrão "<rótulo> <nome da criação>", o mesmo dos botões de hoje). */
  ariaLabel?: string
  icon?: ReactNode
  onSelect: () => void
  danger?: boolean
  disabled?: boolean
}

/**
 * O "⋯" grande da Faísca (56px): as ações da criação que hoje ficam à vista no cartão moram
 * aqui. Abre para cima, fecha com Esc (o foco volta ao "⋯"), com um toque fora e depois de
 * escolher.
 */
export function CreatorGalleryItemMenu({
  name,
  actions,
  disabled = false,
}: {
  name: string
  actions: readonly CreatorGalleryMenuAction[]
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  useEffect(() => {
    if (disabled) setOpen(false)
  }, [disabled])
  return (
    <div ref={root} className="sz-tool-band-menu-wrap">
      <button
        ref={trigger}
        type="button"
        className="sz-tool-band-more"
        aria-label={`Mais para ${name}`}
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
      >
        <Ellipsis aria-hidden="true" />
      </button>
      {open ? (
        <div
          id={menuId}
          role="group"
          aria-label={`Mais para ${name}`}
          className="sz-tool-band-menu"
        >
          {actions.map((action) => (
            <button
              key={action.id}
              type="button"
              className={`sz-tool-band-menu__item${action.danger ? ' sz-tool-band-menu__item--danger' : ''}`}
              aria-label={action.ariaLabel ?? `${action.label} ${name}`}
              disabled={action.disabled}
              onClick={() => {
                setOpen(false)
                action.onSelect()
              }}
            >
              {action.icon}
              {action.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/**
 * O bloco grande da Faísca: a miniatura e o nome num botão só (abrir), e o "⋯" no canto de
 * baixo. `children` é a miniatura de cada ferramenta.
 */
export function CreatorGalleryBlock({
  name,
  openLabel,
  onOpen,
  actions,
  disabled = false,
  children,
}: {
  name: string
  /** O nome acessível do abrir (o mesmo do cartão de hoje da ferramenta). */
  openLabel: string
  onOpen: () => void
  actions: readonly CreatorGalleryMenuAction[]
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <div className="sz-tool-block">
      <button
        type="button"
        className="sz-tool-block__open"
        aria-label={openLabel}
        disabled={disabled}
        onClick={onOpen}
      >
        {children}
        <span className="sz-tool-block__name" title={name}>
          {name}
        </span>
      </button>
      {actions.length > 0 ? (
        <CreatorGalleryItemMenu name={name} actions={actions} disabled={disabled} />
      ) : null}
    </div>
  )
}

export type CreatorGalleryOrder = 'recentes' | 'nome' | 'antigos'

const ORDER_LABEL: Record<CreatorGalleryOrder, string> = {
  recentes: 'Mudados por último',
  nome: 'Nome (A–Z)',
  antigos: 'Mais antigos primeiro',
}

/** Ordena uma cópia; os empates mantêm a ordem que chegou. */
export function sortCreatorGallery<T>(
  items: readonly T[],
  order: CreatorGalleryOrder,
  pick: (item: T) => { name: string; updatedAt: number },
): T[] {
  const indexed = items.map((item, index) => ({ item, index, ...pick(item) }))
  indexed.sort((a, b) => {
    const diff =
      order === 'nome'
        ? a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base', numeric: true })
        : order === 'antigos'
          ? a.updatedAt - b.updatedAt
          : b.updatedAt - a.updatedAt
    return diff || a.index - b.index
  })
  return indexed.map(({ item }) => item)
}

/** "hoje", "ontem", "há 3 dias" (até uma semana) e, depois disso, a data. */
export function creatorGalleryWhen(updatedAt: number, now: number = Date.now()): string {
  if (!Number.isFinite(updatedAt) || updatedAt <= 0) return ''
  const day = (value: number) => {
    const date = new Date(value)
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
  }
  const days = day(now) - day(updatedAt)
  if (days <= 0) return 'hoje'
  if (days === 1) return 'ontem'
  if (days < 7) return `há ${days} dias`
  return new Date(updatedAt).toLocaleDateString('pt-BR')
}

/** O "Ordenar" da tabela do Construtor (o `<select>` de pílula das galerias). */
export function CreatorGalleryOrderSelect({
  value,
  onChange,
}: {
  value: CreatorGalleryOrder
  onChange: (order: CreatorGalleryOrder) => void
}) {
  return (
    <label className="sz-tool-select-wrap">
      <select
        className="sz-tool-select"
        aria-label="Ordenar"
        value={value}
        onChange={(event) => onChange(event.target.value as CreatorGalleryOrder)}
      >
        {(Object.keys(ORDER_LABEL) as CreatorGalleryOrder[]).map((order) => (
          <option key={order} value={order}>
            {ORDER_LABEL[order]}
          </option>
        ))}
      </select>
    </label>
  )
}

/**
 * A tabela de projetos do Construtor: a cabeça das colunas (decorativa: cada linha diz tudo no
 * próprio nome acessível) e a lista. `children` são `CreatorGalleryRow`.
 */
export function CreatorGalleryTable({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="sz-tool-table__head" aria-hidden="true">
        <span />
        <span>Nome</span>
        <span>Mudou</span>
        <span />
      </div>
      <ul className="sz-tool-table" aria-label={label}>
        {children}
      </ul>
    </div>
  )
}

/** Uma linha da tabela: a miniatura (abre), o nome e o detalhe, quando mudou e as ações. */
export function CreatorGalleryRow({
  name,
  detail,
  updatedAt,
  openLabel,
  onOpen,
  thumb,
  actions,
  disabled = false,
  now,
}: {
  name: string
  detail?: ReactNode
  updatedAt?: number
  openLabel: string
  onOpen: () => void
  thumb: ReactNode
  /** Os botões de hoje da ferramenta (renomear, copiar, apagar...), sempre à vista. */
  actions?: ReactNode
  disabled?: boolean
  now?: number
}) {
  const when = updatedAt ? creatorGalleryWhen(updatedAt, now) : ''
  return (
    <li className="sz-tool-row">
      <button
        type="button"
        className="sz-tool-row__thumb"
        aria-label={openLabel}
        disabled={disabled}
        onClick={onOpen}
      >
        {thumb}
      </button>
      <div className="sz-tool-row__main">
        <span className="sz-tool-row__name" title={name}>
          {name}
        </span>
        {detail ? <span className="sz-tool-row__detail">{detail}</span> : null}
      </div>
      <span className="sz-tool-row__when">{when ? `Mudou ${when}` : ''}</span>
      <div className="sz-tool-row__actions">{actions}</div>
    </li>
  )
}
