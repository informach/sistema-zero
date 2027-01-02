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
  // Indexar somente os ajustes evita serializar a chave de milhares de peças.
  type Ajuste = { modelo: string; z: number; dx: number; dz: number }
  const posicoes = new Map<number, Ajuste[]>()
  for (const delta of ativa.conteudo.pecas) {
    const p = base.pecas.find((p) => p.id === delta.id)!
    const linha = posicoes.get(p.x) ?? []
    linha.push({ modelo: p.modelo, z: p.z, dx: delta.x, dz: delta.z })
    posicoes.set(p.x, linha)
  }
  return {
    revisao: ativa.revisao,
    digest: ativa.digest,
    aplicar(put: Adicionar): Adicionar {
      if (!posicoes.size) return put
      return (id, x, z, ...rest) => {
        const linha = posicoes.get(x)
        if (linha)
          for (const d of linha) {
            if (d.modelo === id && d.z === z) return put(id, x + d.dx, z + d.dz, ...rest)
          }
        return put(id, x, z, ...rest)
      }
    },
  }
}
