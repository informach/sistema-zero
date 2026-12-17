import { redirect } from 'next/navigation'
import { getSession } from '@/server/session'
import { BloqueadoTela } from './bloqueado-tela'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Área da família fechada', robots: { index: false } }

/**
 * Onde cai a aba do Família depois que este aparelho foi entregue à criança (proposta Família,
 * 1.7): a sessão adulta já foi revogada no servidor e esta página não mostra nada da família.
 * Voltar é um login novo. Com uma sessão de novo (outra aba entrou), segue para o Início.
 *
 * Mesa da família, lote 7: a moldura do Entrar (a coluna marinha com a estrela) e o "sucesso calmo"
 * da prancha `Estados` (o ladrilho, o que aconteceu e o próximo passo, sem alarme). A regra não muda.
 */
export default async function FamiliaBloqueadaPage() {
  if (await getSession()) redirect('/')
  return <BloqueadoTela />
}
