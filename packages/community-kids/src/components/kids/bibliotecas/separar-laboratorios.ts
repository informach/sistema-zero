import {
  nomeDoLaboratorio,
  posicaoDoLaboratorio,
} from '@sistemazero/core/activity-library/activity-title'

export type ComTitulo = { title: string }
type Laboratorio<T> = { nome: string; atividade: T }

/**
 * Sem laboratórios, manter a própria lista. Com eles, separar sem mudar a ordem das paradas: as
 * missões saem na ordem do número do título, porque o acervo chega na ordem dos ids.
 */
export function separarLaboratorios<T extends ComTitulo>(
  atividades: T[],
): {
  paradas: T[]
  laboratorios: Laboratorio<T>[]
}
export function separarLaboratorios<T extends ComTitulo>(
  atividades: readonly T[],
): {
  paradas: readonly T[]
  laboratorios: Laboratorio<T>[]
}
export function separarLaboratorios<T extends ComTitulo>(atividades: readonly T[]) {
  const laboratorios: Laboratorio<T>[] = []
  let paradas: T[] | undefined
  for (const [i, atividade] of atividades.entries()) {
    const nome = nomeDoLaboratorio(atividade.title)
    if (nome) {
      paradas ??= atividades.slice(0, i)
      laboratorios.push({ nome, atividade })
    } else paradas?.push(atividade)
  }
  laboratorios.sort(
    (a, b) => posicaoDoLaboratorio(a.atividade.title) - posicaoDoLaboratorio(b.atividade.title),
  )
  return { paradas: paradas ?? atividades, laboratorios }
}
