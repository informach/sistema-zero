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
      method: 'push' | 'replace' | 'experimental_gesturePush',
      href: string,
      options?: Parameters<typeof router.push>[1],
    ) => {
      const target = learningNavigationTarget(href, profileId, pathname)
      if (typeof target.href !== 'string') throw new TypeError('Endereço de navegação inválido.')
      if (target.documentNavigation) {
        if (method === 'replace') window.location.replace(target.href)
        else window.location.assign(target.href)
      } else {
        const perform = router[method]
        if (!perform) throw new TypeError('Navegação indisponível neste roteador.')
        if (options === undefined) perform.call(router, target.href)
        else perform.call(router, target.href, options)
      }
    }
    const gesture: ReturnType<typeof useRouter>['experimental_gesturePush'] =
      router.experimental_gesturePush
        ? (href, options) => navigate('experimental_gesturePush', href, options)
        : undefined
    return {
      get bfcacheId() {
        return router.bfcacheId
      },
      back: () => router.back(),
      forward: () => router.forward(),
      refresh: () => router.refresh(),
      push: (href, options) => navigate('push', href, options),
      replace: (href, options) => navigate('replace', href, options),
      ...(gesture ? { experimental_gesturePush: gesture } : {}),
      prefetch: (href, options) => {
        const target = learningNavigationTarget(href, profileId, pathname)
        if (!target.documentNavigation && typeof target.href === 'string') {
          if (options === undefined) router.prefetch(target.href)
          else router.prefetch(target.href, options)
        }
      },
    }
  }, [router, profileId, pathname])
}
