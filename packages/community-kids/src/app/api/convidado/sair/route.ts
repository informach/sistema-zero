import { guestPlay } from '@/server/guest-play-routes'

// MP-46: "Sair" apaga a sessão do convidado neste aparelho.
export const { POST } = guestPlay.leave
