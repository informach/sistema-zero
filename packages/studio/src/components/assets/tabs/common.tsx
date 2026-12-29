import {
  BotaoDeDesenho,
  BotaoDePainel,
  Desenho,
  type Icone,
  Selo,
  usePecasDoKids,
} from '@sistemazero/ui/kids'
import { Box, Image, Music, Trash2, Type } from 'lucide-react'
import type { ComponentPropsWithoutRef, JSX, KeyboardEvent, ReactNode } from 'react'
import type { ProjectAsset } from '#core'
import { cn, semEmoji } from '#ui'
import type { AssetsTab } from '../../../state/uiStore'

/** O que as três abas de "Materiais do jogo" compartilham. */
export interface AssetsTabCommon {
  /** Renomear comita no blur (e no Enter, que faz blur). */
  onRename: (asset: ProjectAsset, value: string) => void
  onDelete: (asset: ProjectAsset) => void
  /**
   * Pygame Zero: the name the code uses (`Actor('nave_azul')`), the file name, which can be
   * spelled differently from the material name. Absent in every other kind of project.
   */
  codeNameOf?: (asset: ProjectAsset) => string | undefined
}

export interface AssetsTabItem {
  id: AssetsTab
  label: string
  icon: string
}

/** O desenho de cada aba no Kids, no lugar do emoji. */
const DESENHO_DA_ABA: Record<AssetsTab, Icone> = {
  images: Image,
  sounds: Music,
  models3d: Box,
  fonts: Type,
}

/**
 * A tira de abas da janela dos materiais (padrão WAI-ARIA Tabs: roving tabIndex,
 * setas/Home/End, `aria-controls`).
 *
 * ⚠️ NÃO reusa o `Tabs` de `components/layout/TabStrip.tsx` de propósito: aquele é
 * para painel de ALTURA FIXA e mantém todos os filhos montados para preservar
 * estado caro (xterm, Monaco, Blockly, o iframe do preview). Aqui o corpo é a área
 * rolável de um `<dialog>`, e `h-full` + `overflow-hidden` cortariam a lista; e
 * remontar uma lista de assets não custa nada.
 */
export function AssetsTabStrip({
  items,
  active,
  onSelect,
  baseId,
}: {
  items: AssetsTabItem[]
  active: AssetsTab
  onSelect: (tab: AssetsTab) => void
  baseId: string
}): JSX.Element {
  const kids = usePecasDoKids()
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next: number | null = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (index + 1) % items.length
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp')
      next = (index - 1 + items.length) % items.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = items.length - 1
    if (next === null) return
    e.preventDefault()
    const nextId = items[next]?.id
    if (!nextId) return
    onSelect(nextId)
    document.getElementById(`${baseId}-tab-${nextId}`)?.focus()
  }

  return (
    <div
      role="tablist"
      aria-label="Tipo de material"
      className={kids ? 'kz-abas sz-materiais__abas' : 'flex border-b border-sz-border'}
    >
      {items.map((item, index) => {
        const selected = active === item.id
        return (
          <button
            key={item.id}
            id={`${baseId}-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            // ⚠️ Só a aba ATIVA tem painel no DOM (a janela renderiza um só), então
            // só ela pode apontar para um id que existe. Referência pendurada é
            // atributo ARIA inválido — e o axe classifica como "incomplete", ou seja,
            // não reprova ninguém: falha muda.
            aria-controls={selected ? `${baseId}-panel-${item.id}` : undefined}
            tabIndex={selected ? 0 : -1}
            onClick={() => onSelect(item.id)}
            onKeyDown={(e) => onKeyDown(e, index)}
            style={{ touchAction: 'manipulation' }}
            className={
              kids
                ? undefined
                : cn(
                    'sz-touch-target inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors',
                    selected
                      ? 'border-sz-accent text-sz-fg'
                      : 'border-transparent text-sz-fg-soft hover:text-sz-fg',
                  )
            }
          >
            {kids ? (
              <Desenho icone={DESENHO_DA_ABA[item.id]} />
            ) : (
              <span aria-hidden>{item.icon}</span>
            )}
            {item.label}
          </button>
        )
      })}
    </div>
  )
}

/** O campo de nome do asset, igual nas três abas (o NOME é o que os blocos referenciam). */
export function AssetNameInput({
  asset,
  what,
  onRename,
  codeName,
  className,
}: {
  asset: ProjectAsset
  /** "a imagem", "o som", "o modelo 3D" — entra no nome acessível do campo. */
  what: string
  onRename: AssetsTabCommon['onRename']
  /** Pygame Zero: the name to write in the code, shown under the field. */
  codeName?: string
  className?: string
}): JSX.Element {
  const codeId = `asset-code-${asset.id}`
  const kids = usePecasDoKids()
  const input = (
    <input
      // The store may settle on another name (`acerto-2` beside an `acerto`): show that one.
      key={asset.name}
      name={`asset-name-${asset.id}`}
      autoComplete="off"
      defaultValue={asset.name}
      spellCheck={false}
      aria-label={`Nome d${what} ${asset.name}`}
      aria-describedby={codeName ? codeId : undefined}
      className={cn(
        kids
          ? 'kz-campo__caixa'
          : 'rounded border border-sz-border bg-sz-bg px-1.5 py-0.5 font-mono text-xs text-sz-fg outline-none focus:border-sz-accent',
        codeName ? 'w-full' : className,
      )}
      onBlur={(e) => onRename(asset, e.target.value.trim())}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
      }}
    />
  )
  if (!codeName) return input
  return (
    <span className={cn('flex min-w-0 flex-col gap-0.5', className)}>
      {input}
      <span id={codeId} className="truncate text-[10px] text-sz-fg-soft" title={codeName}>
        nome no código: <code className="font-mono text-sz-fg">{codeName}</code>
      </span>
    </span>
  )
}

/** "Excluir" — o mesmo gesto e o mesmo peso visual nas três abas. */
export function DeleteAssetButton({
  asset,
  onDelete,
}: {
  asset: ProjectAsset
  onDelete: AssetsTabCommon['onDelete']
}): JSX.Element {
  return (
    <AcaoDoMaterial
      icone={Trash2}
      nome={`Tirar ${asset.name}`}
      soDesenho
      papel="tirar"
      className="text-xs text-sz-error hover:underline"
      onClick={() => onDelete(asset)}
    >
      Excluir
    </AcaoDoMaterial>
  )
}

/**
 * Uma ação pequena de um material. No Kids é a peça do design system, só com o desenho ou com a
 * palavra; nos outros apps, o texto que se clica, como sempre foi.
 */
export function AcaoDoMaterial({
  icone,
  nome,
  soDesenho = false,
  papel,
  className,
  children,
  ...resto
}: {
  icone: Icone
  /** No Kids: a palavra do botão ou, com `soDesenho`, o que o leitor de tela diz. */
  nome: string
  soDesenho?: boolean
  papel?: 'tirar'
} & ComponentPropsWithoutRef<'button'>): JSX.Element {
  if (!usePecasDoKids())
    return (
      <button type="button" className={className} {...resto}>
        {children}
      </button>
    )
  return soDesenho ? (
    <BotaoDeDesenho {...resto} rotulo={nome} icone={icone} menor data-papel={papel} />
  ) : (
    <BotaoDePainel {...resto} icone={icone}>
      {semEmoji(nome)}
    </BotaoDePainel>
  )
}

/** Um selo pequeno do material: a capa do jogo, o desenho da aula. */
export function SeloDoMaterial({
  icone,
  tipo = 'neutro',
  title,
  children,
}: {
  icone?: Icone
  tipo?: 'neutro' | 'premio'
  title?: string
  children: ReactNode
}): JSX.Element {
  return usePecasDoKids() ? (
    <span title={title}>
      <Selo tipo={tipo} icone={icone}>
        {children}
      </Selo>
    </span>
  ) : (
    <span
      className="rounded bg-sz-accent/15 px-1 text-[10px] font-semibold text-sz-accent"
      title={title}
    >
      {children}
    </span>
  )
}

/** Um pedaço da janela com o nome em cima: "No projeto", "Biblioteca". */
export function ParteDosMateriais({
  titulo,
  children,
}: {
  titulo: string
  children: ReactNode
}): JSX.Element {
  const kids = usePecasDoKids()
  return (
    <section className={kids ? 'sz-materiais__parte' : undefined}>
      <h3
        className={
          kids
            ? 'kz-nome m-0'
            : 'mb-2 text-xs font-semibold uppercase tracking-wide text-sz-fg-mute'
        }
      >
        {titulo}
      </h3>
      {children}
    </section>
  )
}

/** Um desenho na grade: a imagem grande em cima, o nome e o que dá para fazer com ele. */
export function CartaoDoMaterial({
  imagem,
  children,
}: {
  imagem: { src: string; alt: string }
  children: ReactNode
}): JSX.Element {
  const kids = usePecasDoKids()
  return (
    <li
      className={
        kids
          ? 'sz-material'
          : 'flex items-center gap-2 rounded-md border border-sz-border bg-sz-panel-soft p-2'
      }
    >
      <img
        src={imagem.src}
        alt={imagem.alt}
        width={48}
        height={48}
        loading="lazy"
        className={kids ? undefined : 'h-12 w-12 shrink-0 rounded bg-sz-bg object-contain'}
        style={{ imageRendering: 'pixelated' }}
      />
      <div className={kids ? 'sz-material__miolo' : 'flex min-w-0 flex-1 flex-col gap-1'}>
        {children}
      </div>
    </li>
  )
}

/** A grade dos desenhos. */
export function GradeDosMateriais({ children }: { children: ReactNode }): JSX.Element {
  const kids = usePecasDoKids()
  return (
    <ul className={kids ? 'sz-materiais__grade' : 'grid grid-cols-2 gap-2 sm:grid-cols-3'}>
      {children}
    </ul>
  )
}

/** A linha de um asset que não tem miniatura (som, modelo, céu). */
export function AssetRow({ children }: { children: ReactNode }): JSX.Element {
  const kids = usePecasDoKids()
  return (
    <li
      className={
        kids
          ? 'sz-material sz-material--linha'
          : 'flex items-center gap-2 rounded-md border border-sz-border bg-sz-panel-soft p-2'
      }
    >
      {children}
    </li>
  )
}

/** O aviso de "ainda não tem nada aqui" — sempre dizendo o PRÓXIMO passo. */
export function EmptyHint({ children }: { children: ReactNode }): JSX.Element {
  return <p className={usePecasDoKids() ? 'kz-apoio m-0' : 'text-sm text-sz-fg-soft'}>{children}</p>
}
