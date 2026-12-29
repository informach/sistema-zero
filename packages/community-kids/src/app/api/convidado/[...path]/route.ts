import { guestPlay } from '@/server/guest-play-routes'

// MP-46: as rotas da sala do convidado (só as da lista de `guest-play.ts`; o resto é 404).
export const { GET, POST } = guestPlay.room
