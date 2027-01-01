import type { AcaoLocal } from './acoes'

// Só o retorno explícito de "continuar" autoriza o próximo receptor.
// Retornos vazios (inclusive de uma ação recusada) encerram o comando.
export const continuar = Symbol('continuar')
type Receptor = (id: AcaoLocal['id'], valor?: string) => unknown
export interface Receptores {
  edicao: Receptor
  cuidados: Receptor
  projetos: Receptor
  jornada: Receptor
  apoios: Receptor
  exploracao: Receptor
  agua: Receptor
  desembarque: Receptor
  descobertas: Receptor
  missao: Receptor
}

export function criarDespacho(r: Receptores, guia?: Receptor) {
  const ordem = [
    r.edicao,
    ...(guia ? [guia] : []),
    r.cuidados,
    r.projetos,
    r.jornada,
    r.apoios,
    r.exploracao,
    r.agua,
    r.desembarque,
    r.descobertas,
    r.missao,
  ]
  return (id: AcaoLocal['id'], valor?: string) => {
    for (const receptor of ordem) if (receptor(id, valor) !== continuar) return
  }
}

const manter = new Set<AcaoLocal['id']>([
  'filtrar',
  'oficinaNico',
  'recanto',
  'ouvirObjetivo',
  'pistaObjetivo',
  'controles',
  'ritmoLivre',
  'qualidade',
  'efeitos',
  'reduce',
  'mapTab',
  'incluirPlanta',
  'simbolo',
  'pista',
  'chamar',
  'ajudaFila',
  'desenho',
  'tinta',
])
export function fecharDialogo(id: AcaoLocal['id']) {
  return !manter.has(id)
}

export function focoDeTeclado(raiz: ShadowRoot) {
  const foco = raiz.activeElement
  if (foco instanceof HTMLButtonElement && foco.matches(':focus-visible')) return foco.dataset.id
}
export function restaurarFoco(painel: HTMLElement, chave: string) {
  const botoes = painel.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')
  const alvo = Array.from(botoes).find((b) => b.dataset.id === chave) ?? botoes[0]
  alvo?.focus({ preventScroll: true })
}
