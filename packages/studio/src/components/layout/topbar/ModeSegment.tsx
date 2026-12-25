import { Desenho, type Icone } from '@sistemazero/ui/kids'
import { ArrowLeftRight, Code, Puzzle } from 'lucide-react'
import type { JSX } from 'react'
import type { IDEMode } from '#core'
import { IconArrowLeftRight, IconBlocks, IconCode, type IconProps } from '#ui'
import { useT } from '../../../studio/i18n'

const MODE_ICON: Record<IDEMode, (props: IconProps) => JSX.Element> = {
  blocks: IconBlocks,
  bridge: IconArrowLeftRight,
  code: IconCode,
}

/** Os mesmos modos no desenho do design system. */
export const DESENHO_DO_MODO: Record<IDEMode, Icone> = {
  blocks: Puzzle,
  bridge: ArrowLeftRight,
  code: Code,
}

/**
 * O seletor de modo no MEIO da barra (11/09/2026, a tela-modelo): um segmentado em pílula, o
 * modo atual no azul da marca, cada modo com o seu ícone e o rótulo do sistema. Abaixo do largo
 * o rótulo vira `sr-only` (o nome acessível segue "Blocos"/"Ponte"/"Código", que os e2e usam) e
 * o `title` dá a dica ao mouse.
 */
export function ModeSegment({
  modes,
  active,
  onSelect,
  iconOnly,
  doKids = false,
}: {
  modes: readonly IDEMode[]
  active: IDEMode
  onSelect: (mode: IDEMode) => void
  iconOnly: boolean
  /** As abas do design system, na barra dele. */
  doKids?: boolean
}): JSX.Element {
  const t = useT()
  return (
    <fieldset className={doKids ? 'kz-abas sz-modos' : 'sz-bar-modes'}>
      <legend className="sr-only">{t('topbar.modes')}</legend>
      {modes.map((mode) => {
        const Icon = MODE_ICON[mode]
        const label = t(`mode.${mode}`)
        return (
          <button
            data-live-target={mode === 'blocks' ? 'studio-blocks' : 'studio-code'}
            key={mode}
            type="button"
            aria-pressed={active === mode}
            title={iconOnly ? label : undefined}
            onClick={() => onSelect(mode)}
            className={doKids ? undefined : 'sz-bar-mode'}
          >
            {doKids ? <Desenho icone={DESENHO_DO_MODO[mode]} /> : <Icon />}
            <span className={iconOnly ? 'sr-only' : undefined}>{label}</span>
          </button>
        )
      })}
    </fieldset>
  )
}
