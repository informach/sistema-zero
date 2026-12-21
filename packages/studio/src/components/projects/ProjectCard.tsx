import { CreatorGalleryMeta, creatorGalleryWhen } from '@sistemazero/ui/creator-gallery-band'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import type { JSX, KeyboardEvent as ReactKeyboardEvent } from 'react'
import { memo, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ConfirmDialog, IconFolderOpen, IconImage } from '#ui'
import { downloadProjectAsJSON } from '../../export/download'
import { prefetchMode } from '../../modes/lazyModes'
import type { ProjectSummary } from '../../state/persistence'
import { useSharedT } from '../../studio/shared-i18n'
import { StudioThemeScope } from '../../studio/theme'
import { Spinner } from '../layout/LoadingViews'

export interface ProjectCardProps {
  summary: ProjectSummary
  /**
   * Algo mudou neste projeto (renomeou/duplicou/apagou). `id` = o projeto a reler (na
   * duplicação, a CÓPIA nova); sem `id`, a lista recarrega tudo. Estável por id: o card é
   * `memo`, e um callback novo a cada render da lista re-renderizaria todos os cards.
   */
  onChanged: (id?: string) => void
  /** Abre o projeto no editor (navegação é do host/página, não do card). */
  onOpen: (id: string) => void
  /** Nomes de TODOS os projetos da lista — renomear para um já usado é recusado. */
  takenNames?: ReadonlySet<string>
  /**
   * O nome da cópia em blocos de onde este Pro veio, quando ela está na lista (proposta aprovada
   * em 21/11/2026). Sem ela, a linha não aparece: não há como dizer o nome do que foi apagado.
   */
  originName?: string
  /**
   * A tela inicial por faixa (11/12/2026). `block` (Faísca): o cartão maior, o nome em letra
   * grande, o "⋯" de 56px e o "Abrir" grande, sem a linha da data. `row` (Construtor): uma linha da
   * tabela de projetos (capa, nome, quando mudou, "Abrir"), arrumada pelo `studio.css`. `card`: o
   * de sempre. O menu, renomear, duplicar, exportar e apagar são os mesmos nos três.
   */
  layout?: 'card' | 'block' | 'row'
  /**
   * O portfólio do Visionário e a tabela do Realizador (C3, 12/12/2026): o número de versões dos
   * blocos, SÓ quando o projeto tem versões (nunca um número de exemplo).
   */
  meta?: boolean
}

// Um formatador por módulo: `toLocaleString` com objeto de opções criava um `Intl.DateTimeFormat`
// a cada render de cada card (500 cards × cada tecla da busca). Mesma saída.
const DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

function formatDate(ts: number): string {
  return DATE_FORMAT.format(new Date(ts))
}

// ⚠️ Acompanham o CSS do menu (w-48 + 4 itens de 44px + borda 2px): se os
// itens mudarem, o posicionamento com flip perto da borda erra junto.
const MENU_WIDTH = 192
const MENU_HEIGHT = 180
const VIEWPORT_MARGIN = 8

interface MenuPosition {
  left: number
  top: number
}

function positionMenu(trigger: DOMRect): MenuPosition {
  const left = Math.min(
    window.innerWidth - MENU_WIDTH - VIEWPORT_MARGIN,
    Math.max(VIEWPORT_MARGIN, trigger.right - MENU_WIDTH),
  )
  const below = trigger.bottom + 4
  const above = trigger.top - MENU_HEIGHT - 4
  const top =
    below + MENU_HEIGHT <= window.innerHeight - VIEWPORT_MARGIN
      ? below
      : Math.max(VIEWPORT_MARGIN, above)
  return { left, top }
}

export const ProjectCard = memo(function ProjectCard({
  summary,
  onChanged,
  onOpen,
  takenNames,
  originName,
  layout = 'card',
  meta = false,
}: ProjectCardProps): JSX.Element {
  const t = useSharedT()
  // Nas faixas a única cor da galeria é o botão de começar: o "Abrir" do cartão é o secundário.
  const inBand = Boolean(useCreatorPresentation()?.band)
  const [editing, setEditing] = useState(false)
  const [opening, setOpening] = useState(false)
  const [draft, setDraft] = useState(summary.name)
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  // Recado do card preservado (restaurar/baixar), no lugar da linha de data.
  const [notice, setNotice] = useState<string | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const renameInputRef = useRef<HTMLInputElement | null>(null)

  // Fecha o menu E devolve o foco ao gatilho (kebab), para teclado/leitor de
  // tela não ficarem presos no <body> após Escape/seleção/clique fora.
  const closeMenu = () => {
    setMenuOpen(false)
    triggerRef.current?.focus()
  }

  // Itens de menu visíveis (role=menuitem) para a navegação por setas.
  const menuItems = (): HTMLButtonElement[] =>
    menuRef.current
      ? Array.from(menuRef.current.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'))
      : []

  // Foco itinerante (roving) no menu: setas movem entre itens, Home/End vão às
  // pontas. Escape é tratado no listener de documento (closeMenu restaura foco).
  const onMenuKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = menuItems()
    if (items.length === 0) return
    const current = items.indexOf(document.activeElement as HTMLButtonElement)
    let next = -1
    if (e.key === 'ArrowDown') next = current < 0 ? 0 : (current + 1) % items.length
    else if (e.key === 'ArrowUp') next = current <= 0 ? items.length - 1 : current - 1
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = items.length - 1
    else return
    e.preventDefault()
    items[next]?.focus()
  }

  useEffect(() => {
    setDraft(summary.name)
  }, [summary.name])

  useEffect(() => {
    if (!editing) return
    renameInputRef.current?.focus()
    renameInputRef.current?.select()
  }, [editing])

  useLayoutEffect(() => {
    if (!menuOpen) {
      setMenuPosition(null)
      return
    }
    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect()
      if (!rect) return
      setMenuPosition(positionMenu(rect))
    }
    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [menuOpen])

  // biome-ignore lint/correctness/useExhaustiveDependencies: subscreve o keydown só ao ABRIR/fechar; closeMenu é estável o suficiente
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  // Ao abrir, leva o foco para o primeiro item (foco-in) — sem isso o teclado/SR
  // ficava no <body> e os itens portalados eram inalcançáveis. Roda após o
  // posicionamento (menuPosition definido = menu já no DOM).
  // biome-ignore lint/correctness/useExhaustiveDependencies: menuItems() consulta o DOM na hora; rodar só ao abrir/posicionar é intencional
  useEffect(() => {
    if (!menuOpen || !menuPosition) return
    menuItems()[0]?.focus()
  }, [menuOpen, menuPosition])

  // Duplicado = nome de OUTRO projeto (o próprio nome atual segue permitido).
  const duplicateDraft =
    editing && draft.trim() !== summary.name && (takenNames?.has(draft.trim()) ?? false)

  const commitRename = async () => {
    setEditing(false)
    const next = draft.trim()
    if (!next || next === summary.name) {
      setDraft(summary.name)
      return
    }
    if (takenNames?.has(next)) {
      // Colisão no blur: recusa e volta ao nome atual (o aviso já orientou).
      setDraft(summary.name)
      return
    }
    const { useProjectStore } = await import('../../state/projectStore')
    try {
      await useProjectStore.getState().renameProject(summary.id, next)
    } catch (error) {
      // Nada foi gravado (um projeto de uma versão mais nova, por exemplo): o nome antigo volta.
      console.error('[studio] renomear', error)
      setDraft(summary.name)
      setNotice(t('projects.rename.failed'))
      return
    }
    onChanged(summary.id)
  }

  const handleDuplicate = async () => {
    closeMenu()
    const { useProjectStore } = await import('../../state/projectStore')
    const copy = await useProjectStore.getState().duplicateProject(summary.id)
    onChanged(copy?.id)
  }

  const handleDelete = async () => {
    if (deleting) return
    setDeleting(true)
    try {
      const { useProjectStore } = await import('../../state/projectStore')
      await useProjectStore.getState().deleteProject(summary.id)
      setDeleteOpen(false)
      onChanged(summary.id)
    } finally {
      setDeleting(false)
    }
  }

  const handleExport = async () => {
    closeMenu()
    const { loadSanitizedProjectById } = await import('../../state/projectStore')
    const full = await loadSanitizedProjectById(summary.id)
    if (!full) return
    downloadProjectAsJSON(full)
  }

  // Projeto preservado (migração pendente): o ⋯ oferece a cópia do backup e o arquivo para o
  // suporte. Os dois só leem o armazenamento; o módulo carrega sob demanda (fora da lista inicial).
  const handleRestoreBackup = async () => {
    closeMenu()
    try {
      const { restorePreservedProject } = await import('../../project-migrations/localBackups')
      const copy = await restorePreservedProject(summary.id)
      if (!copy) {
        setNotice(t('projects.preserved.noBackup'))
        return
      }
      if (copy.warnings.length) console.warn('[studio] cópia restaurada com avisos', copy.warnings)
      setNotice(
        t(
          copy.warnings.length
            ? 'projects.preserved.restoredPartial'
            : 'projects.preserved.restored',
        ),
      )
      onChanged(copy.id)
    } catch (error) {
      console.error('[studio] restaurar backup', error)
      setNotice(t('projects.preserved.failed'))
    }
  }

  const handleDownloadPreserved = async () => {
    closeMenu()
    try {
      const [{ exportPreservedProjectRecords }, { triggerDownload }] = await Promise.all([
        import('../../project-migrations/localBackups'),
        import('../../export/download'),
      ])
      const text = await exportPreservedProjectRecords(summary.id, undefined, () =>
        setNotice(t('projects.preserved.partial')),
      )
      triggerDownload(
        new Blob([text], { type: 'application/json' }),
        `${summary.id.replace(/[^\w-]+/g, '_')}.preservado.json`,
      )
    } catch (error) {
      console.error('[studio] baixar preservado', error)
      setNotice(t('projects.preserved.failed'))
    }
  }

  // Começa a baixar/avaliar o chunk do modo salvo ANTES do clique (hover e
  // pointerdown), para que a navegação não espere o download. Idempotente.
  const prefetch = () => prefetchMode(summary.mode, summary.programmingLanguage)

  // Abre o projeto dando feedback imediato no card ("Abrindo…") no mesmo gesto —
  // assim o aluno vê que o clique pegou enquanto o editor carrega.
  const openProject = () => {
    setOpening(true)
    onOpen(summary.id)
  }

  // Linguagem e jeito (redesenho de 11/2026): "Meus jogos" é a mesma galeria para JavaScript e
  // Python, então cada cartão diz o que é antes de abrir. No canto da capa no cartão de sempre;
  // na Faísca, numa linha própria abaixo do nome (`--inline`).
  const tags =
    summary.programmingLanguage !== 'unknown' && layout !== 'row' ? (
      <span
        className={`sz-project-tags ${layout === 'block' ? 'sz-project-tags--inline pointer-events-none relative z-10' : ''}`}
      >
        <span className={`sz-project-tag sz-project-tag--${summary.programmingLanguage}`}>
          {summary.programmingLanguage === 'python' ? 'Python' : 'JavaScript'}
        </span>
        <span className="sz-project-tag">
          {t(
            summary.kind === 'pro' || summary.mode === 'code'
              ? 'projects.tag.code'
              : 'projects.tag.blocks',
          )}
        </span>
      </span>
    ) : null

  return (
    <>
      {/* O cartão das telas-modelo (11/09/2026): branco, cantos de 20px, sem borda aparente e
          sem sombra (`.sz-tool-card` de `@sistemazero/ui/tool-chrome.css`). h-72 acomoda a capa
          em tamanho de capa + o "Abrir" de largura inteira. */}
      <article
        onPointerEnter={prefetch}
        // ⚠️ `h-72` e não `h-48`: a capa é `flex-1`, então a altura do card é o
        // que sobra para ela. Com 192px a foto do jogo virava uma tira de ~60px,
        // achatada a ponto de não dar para reconhecer o jogo; com 288px ela ganha
        // ~122px e volta a ser uma capa (a imagem-modelo tem 284px e capa de 119px).
        className={
          layout === 'block'
            ? 'sz-tool-card sz-project-card sz-project-card--block group relative z-0 h-[23rem] p-4 text-left'
            : layout === 'row'
              ? 'sz-tool-card sz-project-card sz-project-card--row group relative z-0 text-left'
              : 'sz-tool-card sz-project-card group relative z-0 h-72 p-4 text-left'
        }
      >
        <button
          type="button"
          // Anel de foco POR DENTRO (`ring-inset`): o card tem `content-visibility: auto`
          // (= `contain: paint`), que recorta tudo o que escapa do padding box — e este botão
          // ocupa o card inteiro, então um anel desenhado por fora sumia para quem navega por Tab.
          className="absolute inset-0 z-0 cursor-pointer rounded-[1.25rem] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sz-accent/70"
          aria-label={`Abrir projeto ${summary.name}`}
          onPointerDown={prefetch}
          onClick={openProject}
        />
        {/* ⚠️ `min-h-12` = DUAS linhas de título sempre reservadas. Sem a altura
            fixa, um card de nome curto ficaria com a capa mais alta que o vizinho
            de nome longo, e a fileira sairia desalinhada. Com ela, a capa tem a
            mesma altura em todos os cards da grade. */}
        <div className="sz-project-card__name relative z-10 flex min-h-12 items-start justify-between gap-2">
          {editing ? (
            <div className="w-full">
              <input
                ref={renameInputRef}
                name="project-card-name"
                aria-label={`Renomear ${summary.name}`}
                autoComplete="off"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={() => void commitRename()}
                onKeyDown={(e) => {
                  // Enter com duplicado mantém a edição (o aviso explica o porquê).
                  if (e.key === 'Enter' && !duplicateDraft) (e.target as HTMLInputElement).blur()
                  if (e.key === 'Escape') {
                    setDraft(summary.name)
                    setEditing(false)
                  }
                }}
                onClick={(e) => e.stopPropagation()}
                aria-invalid={duplicateDraft || undefined}
                className="w-full rounded-xl border-2 border-sz-border bg-sz-bg px-2.5 py-1.5 text-sm text-sz-fg outline-none focus:border-sz-accent"
              />
              {duplicateDraft && (
                <p role="status" className="mt-1 text-sm text-sz-error">
                  {t('projects.newModal.duplicate')}
                </p>
              )}
            </div>
          ) : (
            <button
              type="button"
              title="Duplo clique para renomear"
              onDoubleClick={(e) => {
                e.stopPropagation()
                if (summary.migrationPending) return
                setEditing(true)
              }}
              onClick={(e) => e.stopPropagation()}
              // `sz-tool-card-title`: o nome do jogo é o título do card e sai no Baloo
              // extra-negrito de 15px da imagem-modelo, a MESMA receita dos cartões das
              // galerias do Pinta e do Molda (antes era o `sz-ui-display` 700, mais leve
              // que o da imagem).
              // `line-clamp-2` e não `truncate`: medido, o card perde 88px fixos
              // (padding + o ⋯ de 44px), sobrando ~139–163px para o título — e
              // nomes reais chegam a 174px ("Cenário do meu desenho"). Numa linha
              // só, a criança lia "Cenário do meu d…". Alargar o card não resolve:
              // entre os pisos 225 e 250 o número de colunas em 1366 é o mesmo, e
              // subir mais custaria a 5ª coluna. Em duas linhas o nome cabe
              // inteiro, e o card em `h-72` tem a altura para isso.
              className={`sz-tool-card-title line-clamp-2 flex-1 text-left ${layout === 'block' ? 'text-xl' : ''}`}
            >
              {summary.name}
            </button>
          )}
          {/* O "⋯" sobe e encosta na direita para os pontinhos ficarem na altura da 1ª linha
              do nome, como na imagem; o alvo continua de 44px. */}
          <div className={`relative ${layout === 'block' ? '-mr-1' : '-mt-2.5 -mr-2.5'}`}>
            <button
              ref={triggerRef}
              type="button"
              aria-label="Mais ações"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              style={{ touchAction: 'manipulation' }}
              // Na Faísca o "⋯" é GRANDE (56px): renomear, copiar e apagar moram nele.
              className={`flex items-center justify-center text-sz-fg-soft hover:bg-sz-border/40 hover:text-sz-fg ${
                layout === 'block'
                  ? 'min-h-14 min-w-14 rounded-full bg-sz-bg'
                  : 'min-h-11 min-w-11 rounded-xl'
              }`}
              onClick={(e) => {
                e.stopPropagation()
                setMenuOpen((v) => !v)
              }}
            >
              <svg
                width={layout === 'block' ? 24 : 16}
                height={layout === 'block' ? 24 : 16}
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <circle cx="5" cy="12" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="19" cy="12" r="2" />
              </svg>
            </button>
            {menuOpen &&
              menuPosition &&
              createPortal(
                <StudioThemeScope>
                  <button
                    type="button"
                    aria-label="Fechar menu de ações"
                    tabIndex={-1}
                    className="fixed inset-0 z-40 cursor-default bg-transparent"
                    onMouseDown={(e) => {
                      e.preventDefault()
                      closeMenu()
                    }}
                  />
                  <div
                    ref={menuRef}
                    role="menu"
                    aria-label="Ações do projeto"
                    onKeyDown={onMenuKeyDown}
                    className="fixed z-50 w-48 overflow-hidden rounded-xl border-2 border-sz-border bg-sz-panel shadow-2xl"
                    style={{ left: menuPosition.left, top: menuPosition.top }}
                  >
                    {summary.migrationPending ? (
                      <>
                        <MenuItem onClick={() => void handleRestoreBackup()}>
                          {t('projects.preserved.restore')}
                        </MenuItem>
                        <MenuItem onClick={() => void handleDownloadPreserved()}>
                          {t('projects.preserved.download')}
                        </MenuItem>
                      </>
                    ) : (
                      <>
                        <MenuItem
                          onClick={() => {
                            setMenuOpen(false)
                            setEditing(true)
                          }}
                        >
                          {t('projects.rename')}
                        </MenuItem>
                        <MenuItem onClick={() => void handleDuplicate()}>
                          {t('projects.duplicate')}
                        </MenuItem>
                        {summary.hasRetainedLegacySource && (
                          <MenuItem onClick={() => void handleDownloadPreserved()}>
                            {t('projects.preserved.download')}
                          </MenuItem>
                        )}
                        <MenuItem onClick={() => void handleExport()}>
                          {t('projects.export')}
                        </MenuItem>
                        <MenuItem
                          danger
                          onClick={() => {
                            // closeMenu() devolve o foco ao kebab ANTES de o menu
                            // desmontar; assim o Modal do ConfirmDialog captura o
                            // gatilho como activeElement e o restaura ao fechar
                            // (sem isso o foco caía no <body> e se perdia).
                            closeMenu()
                            setDeleteOpen(true)
                          }}
                        >
                          {t('projects.delete')}
                        </MenuItem>
                      </>
                    )}
                  </div>
                </StudioThemeScope>,
                document.body,
              )}
          </div>
        </div>

        {/* De onde o Pro veio, logo abaixo do nome. `pointer-events-none`: o clique atravessa
            até o botão de abrir, como na capa. */}
        {originName && !editing ? (
          <p className="sz-project-card__origin pointer-events-none relative z-10 -mt-1 truncate text-sz-fg-soft text-xs">
            {t('projects.card.madeFrom', { name: originName })}
          </p>
        ) : layout === 'row' && !editing && summary.programmingLanguage !== 'unknown' ? (
          // Na linha da tabela a capa é pequena demais para as etiquetas: elas viram o detalhe
          // abaixo do nome.
          <p className="sz-project-card__origin pointer-events-none relative z-10 truncate text-sz-fg-soft text-xs">
            {summary.programmingLanguage === 'python' ? 'Python' : 'JavaScript'} ·{' '}
            {t(
              summary.kind === 'pro' || summary.mode === 'code'
                ? 'projects.tag.code'
                : 'projects.tag.blocks',
            )}
          </p>
        ) : null}
        {meta && !editing ? <CreatorGalleryMeta versions={summary.blockVersionCount} /> : null}
        {/* Na Faísca os selos vêm na linha de baixo do nome, fora da capa (a capa fica limpa). */}
        {layout === 'block' && !editing ? tags : null}

        {!editing && (
          // Capa capturada ao sair do editor. `pointer-events-none` deixa o clique
          // atravessar até o botão invisível de abrir (absolute inset-0 abaixo).
          //
          // ⚠️ SEM capa o bloco inteiro sumia, e o card ficava só com nome e data —
          // a ausência lia como "a feature quebrou" em vez de "ainda não tem foto".
          // Com o espaço reservado, todos os cards têm a MESMA altura e a capa que
          // chega depois (a captura é assíncrona) não empurra o grid.
          // A caixa cinza-clara de cantos de 12px das telas-modelo (`.sz-tool-cover`).
          <div className="sz-project-card__cover sz-tool-cover pointer-events-none relative mt-2 min-h-0 flex-1">
            {/* Linguagem e jeito (redesenho de 11/2026): "Meus jogos" é a mesma galeria para
                JavaScript e Python, então cada cartão diz o que é antes de abrir. */}
            {layout === 'card' ? tags : null}
            {summary.thumbDataUrl ? (
              <img
                src={summary.thumbDataUrl}
                alt=""
                width={640}
                height={360}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            ) : (
              // Com o card em `h-72` a faixa passou de ~60px para ~122px, então
              // a frase inteira cabe sem ser cortada pelo `overflow-hidden` — e o
              // recado deixa de depender de passar o mouse para ser lido. O ícone de
              // imagem de linha e a tinta suave são os da imagem-modelo (4,76:1 sobre a caixa).
              <div className="sz-project-card__nophoto flex h-full w-full flex-col items-center justify-center gap-1.5 px-3 text-center text-sz-fg-soft text-xs">
                <IconImage size={20} />
                <span className="sz-project-card__nophoto-text">
                  A foto aparece quando você sai do editor
                </span>
              </div>
            )}
          </div>
        )}

        {/* ⚠️ EMPILHADO, não lado a lado. Medido: "Atualizado em 06/08/2026,
            20:13" ocupa 183px numa linha e o "Abrir" mais 79px — lado a lado o
            card precisaria de 298px, e 298px derruba a grade para 4 colunas num
            monitor de 1366. Com a data numa linha SÓ dela sobra espaço de sobra
            (183px cabem nos ~219px úteis de um card de 5 colunas), e a criança
            ainda ganha um "Abrir" de largura inteira, mais fácil de acertar. */}
        <div className="sz-project-card__foot relative z-10 mt-auto flex flex-col items-stretch gap-2 pt-2 text-sz-fg-soft text-xs">
          {/* O recado de restaurar/baixar é mais longo que a data: quebra em vez de vazar do card.
              Na Faísca a data sai (poucas palavras); o recado, quando há, fica. Na tabela do
              Construtor ela vira "Mudou hoje". */}
          {layout === 'block' &&
          !notice &&
          !summary.migrationPending &&
          !summary.hasPreservedEdit ? null : (
            <span
              className={`sz-project-card__foot-item sz-project-card__when ${notice ? '' : 'whitespace-nowrap'}`}
              role={notice ? 'status' : undefined}
            >
              {notice
                ? notice
                : summary.migrationPending
                  ? 'Preservado — peça ajuda para abrir'
                  : summary.hasPreservedEdit
                    ? 'Há uma edição anterior preservada'
                    : layout === 'row'
                      ? `Mudou ${creatorGalleryWhen(summary.updatedAt)}`
                      : `Atualizado em ${formatDate(summary.updatedAt)}`}
            </span>
          )}
          {/* A pílula azul chapada de largura inteira, com a pasta aberta (a imagem-modelo). O
              nome acessível segue "Abrir" (o e2e usa) — o ícone é decorativo. Nas faixas (C3,
              12/12/2026) é o secundário da faixa: a única cor da galeria é o botão de começar. */}
          <button
            type="button"
            className={`sz-project-card__foot-item sz-project-card__open sz-tool-pill ${inBand ? '' : 'sz-tool-pill--primary'} w-full ${layout === 'block' ? 'min-h-14 text-lg' : ''}`}
            disabled={opening}
            onPointerDown={prefetch}
            onClick={(e) => {
              e.stopPropagation()
              openProject()
            }}
          >
            {opening ? (
              <>
                <Spinner className="h-3.5 w-3.5" />
                Abrindo…
              </>
            ) : (
              <>
                <IconFolderOpen />
                Abrir
              </>
            )}
          </button>
        </div>
      </article>
      <ConfirmDialog
        open={deleteOpen}
        title={t('projects.delete')}
        confirmLabel={t('projects.delete')}
        cancelLabel={t('projects.newModal.cancel')}
        danger
        busy={deleting}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      >
        {t('projects.confirmDelete', { name: summary.name })}
      </ConfirmDialog>
    </>
  )
})

function MenuItem({
  children,
  onClick,
  danger,
}: {
  children: ReactNode
  onClick: () => void
  danger?: boolean
}): JSX.Element {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={[
        // 44px por item — MENU_HEIGHT acompanha (4 × 44 + borda 2×2 = 180).
        'flex min-h-11 w-full items-center px-4 text-left text-base transition-colors',
        danger
          ? 'text-sz-error hover:bg-sz-error/10'
          : 'text-sz-fg hover:bg-sz-bg hover:text-sz-fg',
      ].join(' ')}
    >
      {children}
    </button>
  )
}
