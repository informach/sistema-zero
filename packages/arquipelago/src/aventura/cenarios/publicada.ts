import type { CenariosPublicadosDoJogo } from '@sistemazero/arquipelago-contracts'
import base from '@sistemazero/molda-cenarios-core/base-aventura'
import { validarAtiva } from '@sistemazero/molda-cenarios-core/validar-aventura'
import type { Adicionar } from '../contratos'

// A pesquisa ocorre uma vez, antes do primeiro lote. A sessão retém os valores
// validados mesmo que o servidor publique ou reverta durante a partida.
export async function lerComposicao(
  porta: CenariosPublicadosDoJogo | undefined,
  sinal: AbortSignal,
) {
  if (!porta?.aventura) return
  const r = await porta.aventura(AbortSignal.any([sinal, AbortSignal.timeout(4000)]))
  sinal.throwIfAborted()
  if (r.status !== 200 || !r.corpo) return
  const ativa = await validarAtiva(r.corpo)
  const posicoes = new Map(
    ativa.conteudo.pecas.map((delta) => {
      const p = base.pecas.find((p) => p.id === delta.id)!
      return [JSON.stringify([p.modelo, p.x, p.z]), delta]
    }),
  )
  return {
    revisao: ativa.revisao,
    digest: ativa.digest,
    aplicar(put: Adicionar): Adicionar {
      if (!posicoes.size) return put
      return (id, x, z, ...rest) => {
        const d = posicoes.get(JSON.stringify([id, x, z]))
        return put(id, x + (d?.x ?? 0), z + (d?.z ?? 0), ...rest)
      }
    },
  }
}
