import type { ArmazemDeSalvamento, RascunhoDoJogo } from '../armazem-salvamento'
import { escritaSequencial } from '../armazem-salvamento'

export function diarioLocal(armazem: ArmazemDeSalvamento, aoErro: (e: unknown) => void) {
  let falha = false
  const escrita = escritaSequencial(
    armazem,
    (e) => {
      falha = true
      aoErro(e)
    },
    () => {
      falha = false
    },
  )
  return {
    get falhou() {
      return falha
    },
    gravar(dados: RascunhoDoJogo | null) {
      return escrita.gravar(dados ? structuredClone(dados) : null)
    },
    aguardar: escrita.aguardar,
    async fechar() {
      await escrita.aguardar()
      armazem.fechar()
    },
  }
}
