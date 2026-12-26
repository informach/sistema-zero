import {
  CreatorPresentationActionsProvider,
  CreatorPresentationProvider,
} from '@sistemazero/ui/creator-presentation'
import { PecasDoKids } from '@sistemazero/ui/kids'
import type { JSX } from 'react'
import { usePlaygroundCreatorPresentation } from '../../ui/playground/creator-presentation'
import { PLAYGROUND_PEDAGOGICAL_BAND } from './initialQuery'

/** `?faixa=<faixa>` no playground: a galeria no desenho da faixa, como o host a mostra. */
export function BandPresentation({ children }: { children: JSX.Element }): JSX.Element {
  const { presentation, controls } = usePlaygroundCreatorPresentation(
    'studio',
    PLAYGROUND_PEDAGOGICAL_BAND,
  )
  return (
    <CreatorPresentationProvider value={presentation}>
      <CreatorPresentationActionsProvider value={controls}>
        <PecasDoKids>{children}</PecasDoKids>
      </CreatorPresentationActionsProvider>
    </CreatorPresentationProvider>
  )
}
