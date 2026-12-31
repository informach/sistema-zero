import { type AgeBand, ageBandIndex } from '@sistemazero/core/age-bands'
import { Suspense } from 'react'
import { getGamificationReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { Numeros } from './numeros'

/** A Faísca não vê contagem; do Arquiteto em diante os números já estão no menu. */
const temNoAlto = (faixa: AgeBand | null) =>
  faixa !== null &&
  ageBandIndex(faixa) >= ageBandIndex('explorador') &&
  ageBandIndex(faixa) <= ageBandIndex('inventor')

async function Dados() {
  const { presentationBand } = await getKidsPlatformContext()
  if (!temNoAlto(presentationBand)) return null
  const lidos = await getGamificationReadonly({ purpose: 'required' }).catch(() => null)
  return <Numeros dados={lidos?.status === 200 ? (lidos.body ?? null) : null} no="pagina" />
}

/**
 * Os números no alto das páginas principais, do Explorador ao Inventor. É a mesma leitura do menu,
 * feita uma vez por página, e não segura o resto dela.
 */
export function NumerosDaPagina() {
  return (
    <Suspense fallback={null}>
      <Dados />
    </Suspense>
  )
}
