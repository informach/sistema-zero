'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useMemo } from 'react'
import { useLearningDocumentScope } from '../components/learning-document-provider'
import { learningNavigationTarget } from './learning-navigation'

export function useLearningRouter(): ReturnType<typeof useRouter> {
  const router = useRouter(),
    pathname = usePathname() ?? '/',
    profileId = useLearningDocumentScope()?.profileId ?? null
  return useMemo<ReturnType<typeof useRouter>>(() => {
    const navigate = (
      method: 'push' | 'replace',
      href: string,
      options?: Parameters<typeof router.push>[1],
    ) => {
      const target = learningNavigationTarget(href, profileId, pathname)
      if (typeof target.href !== 'string') throw new TypeError('Endereço de navegação inválido.')
      if (target.documentNavigation) {
        if (method === 'replace') window.location.replace(target.href)
        else window.location.assign(target.href)
      } else router[method](target.href, options)
    }
    return {
      ...router,
      push: (href, options) => navigate('push', href, options),
      replace: (href, options) => navigate('replace', href, options),
      prefetch: (href, options) => {
        const target = learningNavigationTarget(href, profileId, pathname)
        if (!target.documentNavigation && typeof target.href === 'string')
          router.prefetch(target.href, options)
      },
    }
  }, [router, profileId, pathname])
}
