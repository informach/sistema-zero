import type { AgeBand } from '@sistemazero/core/age-bands'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { PlatformSupports } from '../../src/components/kids/platform-supports'

/** O `wrapper` do `render` para a página com o alto comum: os Apoios pedem o contexto da faixa. */
export const naFaixa = (band: AgeBand) =>
  function NaFaixa({ children }: { children: ReactNode }) {
    return (
      <PlatformSupports viewerId="ana" band={band} readOnly>
        {children}
      </PlatformSupports>
    )
  }

/** O `render` das telas da faixa, para o arquivo que só monta telas da plataforma. */
export const renderNaFaixa = (band: AgeBand) => (ui: ReactNode) =>
  render(ui, { wrapper: naFaixa(band) })
