'use client'

import { createContext, type ReactNode, useContext, useMemo } from 'react'
import { learningDocumentScopeKey } from '../lib/learning-profile-selection'

export type LearningDocumentScope = Readonly<{
  accountId: string
  sessionId: string
  profileId: string | null
}>
const LearningDocumentContext = createContext<
  (LearningDocumentScope & { readonly key: string }) | null
>(null)

/** Navigation/cache correlation only. Every server operation still obtains current Auth facts. */
export function LearningDocumentProvider({
  scope,
  children,
}: {
  scope: LearningDocumentScope
  children: ReactNode
}) {
  const { accountId, sessionId, profileId } = scope
  const value = useMemo(() => {
    const captured = { accountId, sessionId, profileId }
    return Object.freeze({ ...captured, key: learningDocumentScopeKey(captured) })
  }, [accountId, sessionId, profileId])
  return (
    <LearningDocumentContext.Provider key={value.key} value={value}>
      {children}
    </LearningDocumentContext.Provider>
  )
}

export function useLearningDocumentScope() {
  return useContext(LearningDocumentContext)
}

/** Selected history belongs to this account's adult document; never to a child/guest mount. */
export function useSelectedLearningProfile(viewerId: string | null, audience: 'adult' | 'kids') {
  const scope = useLearningDocumentScope()
  if (!scope?.profileId) return null
  if (audience !== 'adult' || scope.accountId !== viewerId)
    throw new TypeError('O histórico selecionado não corresponde a este documento.')
  return scope.profileId
}
