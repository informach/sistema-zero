'use client'

import type { StudioMultiplayerOnline } from '@sistemazero/studio'
import { useMemo } from 'react'
import { createMultiplayerOnlineAdapter, kidsInvitationLink } from '../../lib/multiplayer-online'

/**
 * A sala online do Estúdio livre, igual no Clássico (`studio-full-client`) e no Pro
 * (`studio-pro-client`): só junto do laboratório da equipe (Etapa 6.4) ou das salas da criança
 * (MP-45), que a página decide no servidor. A criança chama pelo link (`/sala#<código>` deste app);
 * a equipe, pelo código. Sem nenhum dos dois, o editor não recebe adaptador.
 */
export function useHostMultiplayerOnline(
  multiplayerLab: boolean,
  multiplayerRooms: 'child' | undefined,
): StudioMultiplayerOnline | undefined {
  return useMemo(
    () =>
      multiplayerLab || multiplayerRooms === 'child'
        ? createMultiplayerOnlineAdapter(
            undefined,
            multiplayerRooms === 'child' ? { invitationLink: kidsInvitationLink } : {},
          )
        : undefined,
    [multiplayerLab, multiplayerRooms],
  )
}
