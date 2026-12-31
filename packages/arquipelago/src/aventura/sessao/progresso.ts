import type { Lote } from '../construcao/casa'
import { casaInicial } from '../construcao/inicial'
import type * as C from '../contratos'
import type { PerfilAventura } from '../sessao'

export function restaurarProgresso(
  { estado, faixa }: Pick<PerfilAventura, 'estado' | 'faixa'>,
  baseLot: Lote,
) {
  function fresh(): C.Estado {
    return {
      phase: 0,
      houses: [casaInicial(baseLot, 0), casaInicial(baseLot, 1)],
      pos: null,
      found: [],
      pets: [],
      farm: 0,
      fruit: 0,
      rides: 0,
      dirs: [0, 0],
      weather: false,
      mark: 0,
      mode: '',
      signal: false,
    }
  }

  const g = structuredClone(estado ?? fresh())
  // Uma mudança de faixa preserva os lotes e as descobertas. Só uma sequência
  // ainda incompleta precisa recomeçar se o conjunto de placas mudar.
  if (g.phase === 3 && g.faixaDaTrilha !== faixa) {
    Object.assign(g, { phase: 2, dirs: [0, 0], mode: '', etapa: 0, weather: false, signal: false })
  }
  return g
}

// A fila e a revisão continuam no cliente compartilhado. Só deduplicar depois do aceite.
export function gravacaoDaAventura(
  perfil: Pick<PerfilAventura, 'pausa' | 'guardar' | 'signal' | 'somenteLeitura'>,
  g: C.Estado,
  opts: { reduce: boolean; fast: boolean },
  lerCuidados: () => PerfilAventura['necessidades'],
  toast: (texto: string) => void,
) {
  let ultimo = ''
  return function save() {
    if (perfil.somenteLeitura || perfil.signal.aborted || perfil.pausa()) return false
    const cuidados = lerCuidados()
    g.reduce = opts.reduce
    g.fast = opts.fast
    const atual = JSON.stringify([g, cuidados])
    if (atual === ultimo) return true
    if (!perfil.guardar(g, { ...cuidados })) {
      toast('Não foi possível guardar. Confira o espaço disponível.')
      return false
    }
    ultimo = atual
    return true
  }
}
