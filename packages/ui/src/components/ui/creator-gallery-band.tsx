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
 * - Do Arquiteto em diante (C3, 12/12/2026, `useCreatorGalleryLook`): a galeria de sempre com um
 *   só botão de começar (o do cabeçalho; sai o cartão "Novo" da grade), o portfólio do Visionário
 *   (`sz-tool-grid--portfolio`) e a tabela do Realizador (`sz-tool-table--tipo`, com o Tipo).
 * - Em todas as faixas: o estado vazio (`CreatorGalleryEmpty`: o Zappy até o Inventor, só texto
 *   depois), o "Ordenar" como `Escolha` e as versões/publicação só quando o dado existe
 *   (`CreatorGalleryMeta`).
 * - Sem faixa: nada daqui aparece (a galeria de sempre, com o cartão "Novo" na grade).
 *
 * ⚠️ Só apresentação: cada ferramenta passa os MESMOS botões e funções de hoje (abrir, renomear,
 * apagar, duplicar, importar). Nada aqui grava, lê ou decide acesso.
 */
import {
  type CreatorBandVisual,
  type CreatorGalleryLook,
  creatorBandVisual,
  creatorGalleryLook,
} from '@sistemazero/core/creator-tools/band-visual'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { useCreatorPresentation } from './creator-presentation'

export type CreatorGalleryTool = 'estudio' | 'pinta' | 'molda' | 'pensa'

/*
 * ⚠️ Esta folha entra na PRIMEIRA tela das ferramentas (a lista do Estúdio tem teto,
 * `studio/src/projects/__tests__/initialBundleBudget.test.ts`). Por isso ela não importa o
 * `lucide-react` (o barril puxava para a lista inicial os ícones de outros pedaços, como os do menu
 * Apoios) nem o `band-controls` (o módulo inteiro ia junto, com os interruptores do menu): os dois
 * ícones são desenhados aqui e o "Ordenar" mora em `creator-gallery-order.tsx`.
 */
function IconeMais() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  )
}
function IconeReticencias() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
      <circle cx="5" cy="12" r="1" />
    </svg>
  )
}

/** A faixa da galeria, perguntada ao core (nunca comparada à mão em cada ferramenta). */
export function useCreatorGalleryBand(): CreatorBandVisual | null {
  return creatorBandVisual(useCreatorPresentation()?.band)
}

/**
 * O desenho da galeria nas 7 faixas (C3, 12/12/2026): o de `useCreatorGalleryBand` até o Inventor
 * e, do Arquiteto em diante, `arquiteto` (a galeria de sempre com um só começo), `visionario`
 * (portfólio) e `realizador` (tabela). `null` sem faixa.
 */
export function useCreatorGalleryLook(): CreatorGalleryLook | null {
  return creatorGalleryLook(useCreatorPresentation()?.band)
}

/**
 * Como cada criação aparece: o bloco grande (Faísca), a linha da tabela (Construtor, Inventor e
 * Realizador) ou o cartão (sem faixa, Explorador, Arquiteto e Visionário, este no portfólio).
 */
export function creatorGalleryLayout(look: CreatorGalleryLook | null): 'block' | 'row' | 'card' {
  if (look === 'faisca') return 'block'
  if (look === 'construtor' || look === 'realizador') return 'row'
  return 'card'
}

/** A classe da lista de criações na faixa (grade, blocos, portfólio ou tabela). */
export function creatorGalleryListClass(look: CreatorGalleryLook | null): string {
  if (look === 'faisca') return 'sz-tool-grid sz-tool-grid--blocks'
  if (look === 'construtor') return 'sz-tool-table'
  if (look === 'realizador') return 'sz-tool-table sz-tool-table--tipo'
  if (look === 'visionario') return 'sz-tool-grid sz-tool-grid--portfolio'
  return 'sz-tool-grid'
}

/**
 * Um só botão de começar por galeria: o cartão "Novo" da grade só existe SEM faixa (os
 * playgrounds e o Família). Até o Inventor o começo é o botão grande da abertura; do Arquiteto em
 * diante, o botão principal do cabeçalho.
 */
export function creatorGalleryHasNewCard(look: CreatorGalleryLook | null): boolean {
  return look === null
}

/** O botão principal do cabeçalho do Arquiteto em diante (o mesmo de sempre de cada ferramenta). */
export const CREATOR_GALLERY_HEADER_START: Record<CreatorGalleryTool, string> = {
  estudio: 'Novo projeto',
  pinta: 'Criar novo',
  molda: 'Criar novo',
  pensa: 'Nova ideia',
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
    faisca: { start: 'Nova ideia', text: 'Vamos pensar numa ideia nova?' },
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
  zappy = true,
  extra = null,
  end = null,
  text,
  say = null,
}: {
  tool: CreatorGalleryTool
  visual: CreatorBandVisual
  onStart: () => void
  disabled?: boolean
  /** A imagem do Zappy servida pelo host (o kids tem `/zappy/happy.webp`). */
  zappySrc?: string
  /**
   * Na Faísca, o Zappy da abertura. Com a galeria vazia ele sai daqui: quem fala é o do estado
   * vazio (`CreatorGalleryEmpty`), para não aparecer duas vezes.
   */
  zappy?: boolean
  /**
   * Um segundo bloco ao lado do começar, no mesmo desenho (o "Começar de um modelo" do Pinta na
   * Faísca, decisão da dona de 12/12/2026). É quem chama que decide; o comum é nada.
   */
  extra?: ReactNode
  /**
   * O que fica no fim da linha, encostado à direita (o "Procurar" das galerias da Faísca,
   * 14/12/2026). Aberto, ele desce para a linha de baixo e ocupa a largura toda.
   */
  end?: ReactNode
  /**
   * A fala no lugar da frase da faixa (o Pensa da Faísca muda a pergunta com a galeria vazia,
   * 16/12/2026). Sem ela, a frase de `CREATOR_GALLERY_BAND_COPY`.
   */
  text?: string
  /**
   * O "Ouvir" da fala do Zappy, dentro do balão (só na Faísca). Quem chama dá o botão pronto (a
   * voz é do host); sem ele, o balão é o `<p>` de sempre.
   */
  say?: ReactNode
}) {
  const copy = CREATOR_GALLERY_BAND_COPY[tool][visual]
  const said = text ?? copy.text
  const [zappyMissing, setZappyMissing] = useState(false)
  const start = (
    <button
      type="button"
      className={`sz-tool-band-start${visual === 'faisca' ? ' sz-tool-band-start--faisca' : ''}`}
      disabled={disabled}
      onClick={onStart}
    >
      <IconeMais />
      {copy.start}
    </button>
  )
  return (
    <div className="sz-tool-band-intro" data-sz-gallery-band={visual} data-sz-gallery-tool={tool}>
      {visual === 'faisca' && !zappy ? null : visual === 'faisca' ? (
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
          {say ? (
            <div className="sz-tool-band-intro__bubble sz-tool-band-intro__bubble--say">
              <p>{said}</p>
              {say}
            </div>
          ) : (
            <p className="sz-tool-band-intro__bubble">{said}</p>
          )}
        </div>
      ) : (
        <div className="sz-tool-band-intro__body">
          {visual === 'construtor' ? (
            <span className="sz-tool-band-level">
              Na sua faixa: {CREATOR_GALLERY_CONSTRUTOR_LEVEL[tool]}
            </span>
          ) : null}
          <p className="sz-tool-band-intro__text">{said}</p>
        </div>
      )}
      {start}
      {extra}
      {end ? <div className="sz-tool-band-intro__end">{end}</div> : null}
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
        <IconeReticencias />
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

/**
 * A tabela de projetos do Construtor: a cabeça das colunas (decorativa: cada linha diz tudo no
 * próprio nome acessível) e a lista. `children` são `CreatorGalleryRow`.
 */
export function CreatorGalleryTable({
  label,
  children,
  tipo = false,
}: {
  label: string
  children: ReactNode
  /** A coluna "Tipo" (a tabela do Realizador), quando a ferramenta tem o tipo da criação. */
  tipo?: boolean
}) {
  return (
    <div>
      <CreatorGalleryTableHead tipo={tipo} />
      <ul
        className={tipo ? 'sz-tool-table sz-tool-table--tipo' : 'sz-tool-table'}
        aria-label={label}
      >
        {children}
      </ul>
    </div>
  )
}

/**
 * A cabeça das colunas da tabela (decorativa: cada linha diz tudo no próprio nome acessível). Com
 * `tipo`, as colunas do Realizador: Nome, Tipo e Mudou, em larguras fixas para casar com as linhas.
 */
export function CreatorGalleryTableHead({ tipo = false }: { tipo?: boolean }) {
  return tipo ? (
    <div className="sz-tool-table__head sz-tool-table__head--tipo" aria-hidden="true">
      <span />
      <span className="sz-tool-table__head-main">
        <span>Nome</span>
        <span>Tipo</span>
      </span>
      <span>Mudou</span>
      <span />
    </div>
  ) : (
    <div className="sz-tool-table__head" aria-hidden="true">
      <span />
      <span>Nome</span>
      <span>Mudou</span>
      <span />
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

/**
 * O estado da criação no portfólio (Visionário) e na tabela (Realizador): o número de versões e o
 * "Publicado" aparecem SÓ quando a ferramenta tem o dado (o Estúdio guarda as versões dos blocos;
 * nenhuma ferramenta guarda ainda a publicação na lista). Sem dado, nada aparece: nunca um número
 * de exemplo.
 */
export function CreatorGalleryMeta({
  versions,
  published,
}: {
  versions?: number | null
  published?: boolean | null
}) {
  const hasVersions = typeof versions === 'number' && versions > 0
  if (!hasVersions && published !== true) return null
  return (
    <span className="sz-tool-meta">
      {hasVersions ? (
        <span className="sz-tool-selo sz-tool-selo--versao">
          {versions === 1 ? '1 versão' : `${versions} versões`}
        </span>
      ) : null}
      {published === true ? (
        <span className="sz-tool-selo sz-tool-selo--publicado">Publicado</span>
      ) : null}
    </span>
  )
}

/** A frase do estado vazio de cada ferramenta em cada faixa, citando o ÚNICO botão de começar. */
export const CREATOR_GALLERY_EMPTY: Record<
  CreatorGalleryTool,
  Record<CreatorGalleryLook, readonly [titulo: string, frase: string]>
> = {
  estudio: {
    faisca: ['Ainda não tem jogo aqui.', 'Toque em Criar um jogo e faça o primeiro!'],
    explorador: ['Sua galeria está vazia.', 'Toque em Novo jogo para começar o primeiro.'],
    construtor: ['Nenhum projeto ainda.', 'Comece em Novo projeto: um jogo com regras e fases.'],
    arquiteto: ['Nenhum projeto ainda.', 'Use Novo projeto para começar.'],
    visionario: ['Seu portfólio ainda está vazio.', 'Crie o primeiro trabalho em Novo projeto.'],
    realizador: ['Nenhum projeto.', 'Crie um em Novo projeto.'],
  },
  pinta: {
    faisca: ['Ainda não tem desenho aqui.', 'Toque em Desenhar e faça o primeiro!'],
    explorador: ['Sua galeria está vazia.', 'Toque em Novo desenho para começar o primeiro.'],
    construtor: [
      'Nenhum desenho ainda.',
      'Comece em Novo projeto: um personagem, um cenário, peças ou um mapa.',
    ],
    arquiteto: [
      'Nenhum desenho ainda.',
      'Use Criar novo para começar, ou Trazer de volta para abrir um arquivo do Pinta.',
    ],
    visionario: [
      'Seu portfólio ainda está vazio.',
      'Crie o primeiro trabalho em Criar novo ou traga um arquivo do Pinta.',
    ],
    realizador: ['Nenhum desenho.', 'Crie um em Criar novo ou importe um arquivo do Pinta.'],
  },
  molda: {
    faisca: ['Ainda não tem modelo aqui.', 'Toque em Montar e faça o primeiro!'],
    explorador: ['Sua galeria está vazia.', 'Toque em Novo modelo para começar o primeiro.'],
    construtor: [
      'Nenhuma criação ainda.',
      'Comece em Novo projeto: um modelo, uma textura ou um céu.',
    ],
    arquiteto: [
      'Nenhuma criação ainda.',
      'Use Criar novo para começar, ou Importar projeto para abrir um arquivo do Molda.',
    ],
    visionario: [
      'Seu portfólio ainda está vazio.',
      'Crie o primeiro trabalho em Criar novo ou traga um arquivo do Molda.',
    ],
    realizador: ['Nenhuma criação.', 'Crie uma em Criar novo ou importe um arquivo do Molda.'],
  },
  pensa: {
    faisca: ['Ainda não tem ideia aqui.', 'Toque em Nova ideia e faça a primeira!'],
    explorador: ['Seus quadros estão vazios.', 'Toque em Nova ideia para começar o primeiro.'],
    construtor: ['Nenhum quadro ainda.', 'Comece em Novo projeto: o plano do jogo com o Zappy.'],
    arquiteto: [
      'Nenhum quadro ainda.',
      'Use Nova ideia para começar, ou Abrir cópia de um quadro.',
    ],
    visionario: ['Seu portfólio ainda está vazio.', 'Crie o primeiro quadro em Nova ideia.'],
    realizador: ['Nenhum quadro.', 'Crie um em Nova ideia ou abra a cópia de um quadro.'],
  },
}

/**
 * O estado vazio da galeria na faixa: o Zappy falando até o Inventor e só o texto do Arquiteto em
 * diante, com o raio e o relevo da faixa. A frase cita o único botão de começar da galeria.
 */
export function CreatorGalleryEmpty({
  tool,
  look,
  zappySrc = '/zappy/speaking.webp',
}: {
  tool: CreatorGalleryTool
  look: CreatorGalleryLook
  zappySrc?: string
}) {
  const [titulo, frase] = CREATOR_GALLERY_EMPTY[tool][look]
  const comZappy = look === 'faisca' || look === 'explorador' || look === 'construtor'
  const [zappyMissing, setZappyMissing] = useState(false)
  return (
    <div
      className={`sz-tool-empty${comZappy ? ' sz-tool-empty--zappy' : ''}`}
      data-sz-gallery-empty={look}
    >
      {comZappy && !zappyMissing ? (
        <img src={zappySrc} alt="" width={132} height={132} onError={() => setZappyMissing(true)} />
      ) : null}
      <p className="sz-tool-empty__fala">
        <b>{titulo}</b> <span>{frase}</span>
      </p>
    </div>
  )
}
