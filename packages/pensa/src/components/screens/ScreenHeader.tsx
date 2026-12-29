import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import type { ReactNode } from 'react'
import { HostMenuButton, usePensaHostChrome } from '../hostChrome'
import { ArrowLeftIcon } from '../icons'
import { PensaMark } from '../ui'

/**
 * O topo das telas do planner (Canvas): [menu do host] [voltar] [ladrilho âmbar] título, e à
 * direita o que a tela pedir (ideias, trilha ZERO, ações do projeto). Rola com o conteúdo.
 */
export function ScreenHeader({
  title,
  titleAs = 'h1',
  back,
  actions,
}: {
  title: ReactNode
  titleAs?: 'h1' | 'strong'
  back?: { label: string; onClick(): void; disabled?: boolean }
  actions?: ReactNode
}) {
  const chrome = usePensaHostChrome()
  const Title = titleAs
  return (
    <header className="pz-head">
      <div className="pz-head__lead">
        {chrome?.menu ? <HostMenuButton menu={chrome.menu} /> : null}
        <CreatorPresentationControls />
        {back ? (
          <button
            type="button"
            className="pz-btn pz-btn--card pz-btn--square"
            aria-label={back.label}
            disabled={back.disabled}
            onClick={back.onClick}
          >
            <ArrowLeftIcon size={20} />
          </button>
        ) : null}
        <PensaMark />
        <div className="pz-head__title">
          <Title className="pz-title pz-title--head">{title}</Title>
        </div>
      </div>
      {actions ? <div className="pz-head__actions">{actions}</div> : null}
    </header>
  )
}
