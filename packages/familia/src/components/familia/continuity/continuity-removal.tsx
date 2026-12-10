'use client'

import { useMemo } from 'react'
import { apiGet, apiSend } from '@/lib/api'
import { LearnerRemovalPanel } from '../removal/learner-removal-panel'
import {
  type LearnerRemovalClient,
  readRemovalReply,
  removalReceipt,
} from '../removal/removal-client'
import { removalWarning } from '../removal/removal-copy'

const PATH = '/api/familia/continuidade/exclusao'
export function ContinuityRemoval({ userId, profileId }: { userId: string; profileId: string }) {
  const client = useMemo<LearnerRemovalClient>(
    () => ({
      read: async (signal) =>
        readRemovalReply(
          await apiGet<unknown>(`${PATH}?${new URLSearchParams({ profileId })}`, undefined, {
            signal,
          }),
          profileId,
        ),
      request: async (command, signal) =>
        removalReceipt(
          await apiSend<unknown>(PATH, 'POST', { profileId, ...command }, undefined, { signal }),
          profileId,
          command.operationId,
        ),
      cancel: async (operationId, signal) =>
        removalReceipt(
          await apiSend<unknown>(
            `${PATH}/cancelar`,
            'POST',
            { profileId, operationId },
            undefined,
            { signal },
          ),
          profileId,
          operationId,
          'cancelled',
        ),
    }),
    [profileId],
  )
  return (
    <LearnerRemovalPanel
      key={`${userId}:${profileId}`}
      scope={`own-removal:${userId}:${profileId}`}
      client={client}
      title="Excluir meu perfil"
      description="Você decide sobre a exclusão do seu perfil e do seu histórico de aprendizagem. Sua conta de acesso é tratada separadamente."
      warning={removalWarning('você')}
    />
  )
}
