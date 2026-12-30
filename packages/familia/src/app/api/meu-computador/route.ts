import { rotaDoDisco } from '@sistemazero/member-shell/server/disco-pessoal'
import { getSession } from '@/server/session'

export const { GET, PUT } = rotaDoDisco('adult', getSession, async () => 'realizador')
