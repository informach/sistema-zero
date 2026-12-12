'use client'

import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { OWNED_LEARNING_PROFILE_HEADER } from '@sistemazero/core/learning-identity'
import { PensaApiError, PensaBoardApp, type PensaTransport } from '@sistemazero/pensa'
import { useMemo } from 'react'
import { sessionFetch } from '../../lib/session-fetch'
import { useLearningDocumentScope } from '../learning-document-provider'

/** The same board reader, history and document export, without an editing license or AI. */
export function PensaBoardLibrary({
  accountId,
  sessionId,
}: {
  accountId: string
  sessionId: string
}) {
  const scope = useLearningDocumentScope()
  if (!scope || scope.accountId !== accountId || scope.sessionId !== sessionId)
    return <p role="alert">A sessão mudou. Abra esta página novamente.</p>
  return (
    <Library
      key={scope.key}
      accountId={accountId}
      sessionId={sessionId}
      profileId={scope.profileId}
    />
  )
}

function Library({
  accountId,
  sessionId,
  profileId,
}: {
  accountId: string
  sessionId: string
  profileId: string | null
}) {
  const transport = useMemo<PensaTransport>(
    () => ({
      async request<T>(path: string, init?: Parameters<PensaTransport['request']>[1]): Promise<T> {
        if ((init?.method ?? 'GET') !== 'GET' || !/^\/boards(?:\?[^#]*|\/[\w/-]+)?$/.test(path))
          throw new PensaApiError(
            'Este acervo permite somente consultar e baixar seus quadros.',
            403,
            'READ_ONLY',
          )
        const response = await sessionFetch(`/api/pensa${path}`, {
          cache: 'no-store',
          signal: AbortSignal.timeout(15_000),
          headers: {
            'x-sz-viewer': accountId,
            'x-sz-session': sessionId,
            ...(profileId ? { [OWNED_LEARNING_PROFILE_HEADER]: profileId } : {}),
          },
        })
        if (!response.ok)
          throw new PensaApiError(
            'Não foi possível consultar o quadro agora.',
            response.status,
            'READ_FAILED',
          )
        return response.json()
      },
    }),
    [accountId, sessionId, profileId],
  )
  const presentation = useMemo(() => creatorPedagogicalPresentation('pensa', 'realizador'), [])
  return (
    <PensaBoardApp
      paginated
      adapter={{
        transport,
        viewerId: accountId,
        mode: 'adult',
        readOnly: true,
        aiAllowed: false,
        onOpenMission() {},
        onOpenGame() {},
      }}
      presentation={presentation}
      aiAllowed={false}
    />
  )
}
