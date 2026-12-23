import { guestPlay } from '@/server/guest-play-routes'

// MP-46: troca o código de entrada pela sessão própria do convidado (o cookie dele).
export const { POST } = guestPlay.session
