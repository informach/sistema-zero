/**
 * O LADRILHO da casca da oficina (a tela-modelo do Modelar): o ícone em cima e o nome embaixo.
 *
 * O nome é o TEXTO do botão, e é ele o nome acessível: os testes e o e2e acham "Mover" e
 * "Caixa" pelo papel e pelo nome, então virar ladrilho não muda nenhuma consulta. `ink` pinta só
 * o ícone (a cor da forma); ligado (`pressed`), o ladrilho inteiro fica azul com a tinta clara.
 *
 * No Kids ele é o `Instrumento` da plataforma, com a cor da função.
 */

import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { Instrumento, usePecasDoKids } from '@sistemazero/ui/kids'
import { clsx } from 'clsx'
import type { ButtonHTMLAttributes, CSSProperties, JSX, ReactNode, Ref } from 'react'
import { corDoDesenho } from '../../ui/corDoDesenho'
import type { LucideIcon } from '../../ui/icons'

/** A grade dos ladrilhos: duas colunas na coluna; uma fileira só quando ela deita (abaixo de `lg`). */
export const SCENE_TILE_GRID = 'mld-tool-tiles grid grid-cols-1 gap-1.5'

export function SceneTile({
  icon: Icon,
  artwork,
  label,
  ink,
  tint = false,
  dot,
  pressed,
  className,
  style,
  type,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-pressed'> & {
  icon: LucideIcon
  artwork?: ReactNode
  label: string
  /** A cor do ícone (a da forma); o ladrilho ligado usa a tinta dele. */
  ink?: string
  /** Fundo claro na cor de `ink` (as formas de "Adicionar"). */
  tint?: boolean
  /**
   * O pingo de tinta no canto: a cor que a ferramenta vai aplicar (Pincel e Balde). A tecla do
   * atalho não é desenhada no ladrilho: ela mora no `title` e no `aria-keyshortcuts`.
   */
  dot?: string
  /** Ladrilho de ESCOLHA (uma ferramenta): liga o visual e o `aria-pressed`. */
  pressed?: boolean
  ref?: Ref<HTMLButtonElement>
}): JSX.Element {
  const presentation = useCreatorPresentation()
  if (usePecasDoKids())
    return (
      <Instrumento
        {...props}
        nome={label}
        cor={corDoDesenho(Icon)}
        desenho={
          <>
            <Icon />
            {dot && <span className="mld-tile-dot" style={{ background: dot }} />}
          </>
        }
        escolhido={pressed}
        className={className}
        style={style}
      />
    )
  const resolvedStyle = {
    ...style,
    ...(ink ? { '--mld-tile-ink': ink } : {}),
    ...(presentation?.supports.largeControls ? { minHeight: 56, minWidth: 56 } : {}),
    ...(presentation?.supports.reducedMotion ? { transition: 'none' } : {}),
  } as CSSProperties
  return (
    <button
      type={type ?? 'button'}
      aria-label={label}
      aria-pressed={pressed}
      data-tint={tint && ink ? '' : undefined}
      className={clsx('mld-tile', className)}
      style={resolvedStyle}
      {...props}
    >
      {artwork ?? <Icon aria-hidden="true" />}
      <span
        className="mld-tile-label"
        style={presentation?.supports.words === false ? { display: 'none' } : undefined}
      >
        {label}
      </span>
      {dot && <span aria-hidden="true" className="mld-tile-dot" style={{ background: dot }} />}
    </button>
  )
}
