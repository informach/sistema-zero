import { rotaDaDigitacao } from '@sistemazero/member-shell/server/digitacao-pessoal'
import { getSession } from '@/server/session'

export const { GET, PUT } = rotaDaDigitacao('adult', getSession)
