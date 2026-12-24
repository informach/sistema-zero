import { render } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { EU } from './convivio-explorador'

/** Desenha dentro do contexto de apresentação do Explorador (os Apoios moram no alto da página). */
export const renderNoExplorador = (ui: ReactElement) =>
  render(ui, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <PlatformSupports viewerId={EU} band="explorador" readOnly={false}>
        {children}
      </PlatformSupports>
    ),
  })
