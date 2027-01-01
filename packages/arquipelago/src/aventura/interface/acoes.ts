import { type Extensao, extensao } from './catalogo'

// Extensões (oficinas, livro e editor) interpretam os próprios argumentos.
// Índices de destinos devem ser válidos antes de sair do passeio ou fechar
// a janela. Nunca converter uma string vazia para o primeiro destino.
interface Contexto {
  ilha: number
  distritos: readonly (readonly unknown[])[]
  animais: number
  pistas: number
}
export type AcaoLocal =
  | { tipo: 'destino'; id: 'place' | 'mapTab' | 'animal' | 'seguirBicho'; indice: number }
  | {
      tipo: 'controle'
      id: 'jump' | 'activity' | 'map' | 'quest' | 'exitride' | 'pause' | 'build' | 'levantar'
    }
  | { tipo: 'extensao'; id: Extensao; valor?: string }

export function acaoLocal(
  id: string,
  valor: string | undefined,
  c: Contexto,
): AcaoLocal | undefined {
  switch (id) {
    case 'place':
    case 'mapTab':
    case 'animal':
    case 'seguirBicho': {
      if (!valor || !/^(0|[1-9]\d*)$/.test(valor)) return
      const indice = Number(valor)
      const limites = {
        mapTab: c.distritos.length,
        place: c.distritos[c.ilha]?.length ?? 0,
        animal: c.animais,
        seguirBicho: c.pistas,
      }
      if (indice >= limites[id] || (id === 'place' && !c.distritos[c.ilha]?.[indice])) return
      return { tipo: 'destino', id, indice }
    }
    case 'cavalo':
    case 'incluirPlanta':
    case 'usarMovel': {
      if (!valor || !/^(0|[1-9]\d*)$/.test(valor) || !Number.isSafeInteger(Number(valor))) return
      if (id === 'cavalo' && Number(valor) >= 6) return
      return { tipo: 'extensao', id, valor }
    }
    case 'jump':
    case 'activity':
    case 'map':
    case 'quest':
    case 'exitride':
    case 'pause':
    case 'build':
    case 'levantar':
      return { tipo: 'controle', id }
    default:
      if (!extensao(id)) return
      return { tipo: 'extensao', id, valor }
  }
}

export function encaminhar(
  acao: AcaoLocal,
  executar: (id: AcaoLocal['id'], valor?: string) => void,
) {
  switch (acao.tipo) {
    case 'controle':
      return executar(acao.id)
    case 'destino':
      return executar(acao.id, String(acao.indice))
    case 'extensao':
      return executar(acao.id, acao.valor)
  }
}
