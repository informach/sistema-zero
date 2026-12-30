import { ContaView } from '@/components/familia/account/conta-view'
import { readConta } from '@/server/conta'

export const metadata = { title: 'Conta' }
export const dynamic = 'force-dynamic'

/** A Conta (Mesa da família, lote 6, prancha `Conta`): lê em `server/conta.ts` e só monta. */
export default async function ProfilePage() {
  const dados = await readConta()
  if (!dados) return null
  return <ContaView key={dados.viewerId} dados={dados} />
}
