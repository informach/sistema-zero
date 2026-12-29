import { handlePrint } from '@/server/print'

export const dynamic = 'force-dynamic'
// O PDF com o QR de até 40 bilhetes e 40 crachás sai no mesmo pedido que emite os códigos.
export const maxDuration = 60

/** G10: emite e imprime os bilhetes e os crachás da turma (`server/print.ts`). */
export async function POST(request: Request) {
  return handlePrint(request)
}
