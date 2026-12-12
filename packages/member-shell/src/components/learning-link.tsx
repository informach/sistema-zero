'use client'

import NextLink from 'next/link'
import { usePathname } from 'next/navigation'
import type { ComponentProps } from 'react'
import { learningNavigationTarget } from '../lib/learning-navigation'
import { useLearningDocumentScope } from './learning-document-provider'

/** Same-profile transitions retain Next navigation; crossing subjects replaces the document. */
export function LearningLink({
  href,
  as,
  onClick,
  onNavigate,
  prefetch,
  ...props
}: ComponentProps<typeof NextLink>) {
  const scope = useLearningDocumentScope(),
    pathname = usePathname() ?? '/',
    destination = learningNavigationTarget(href, scope?.profileId ?? null, pathname),
    alias =
      as === undefined ? undefined : learningNavigationTarget(as, destination.profileId, pathname)
  if (alias && alias.profileId !== destination.profileId)
    throw new TypeError('O endereço exibido deve conservar o mesmo histórico do destino.')
  return (
    <NextLink
      {...props}
      href={destination.href}
      as={alias?.href}
      prefetch={destination.documentNavigation ? false : prefetch}
      onNavigate={onNavigate}
      onClick={(event) => {
        onClick?.(event)
        const anchor = event.currentTarget
        if (
          !destination.documentNavigation ||
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          (anchor.target && anchor.target !== '_self') ||
          anchor.hasAttribute('download')
        )
          return
        let prevented = false
        onNavigate?.({
          preventDefault: () => {
            prevented = true
          },
        })
        event.preventDefault()
        if (!prevented) window.location.assign(anchor.href)
      }}
    />
  )
}
