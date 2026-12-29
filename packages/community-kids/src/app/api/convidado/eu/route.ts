import { guestPlay } from '@/server/guest-play-routes'

// MP-46: o próprio perfil do convidado ("Oi, {apelido}!").
export const { GET } = guestPlay.me
