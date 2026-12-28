import { STUDIO_PROJECT_JSON_LIMITS } from '@sistemazero/core/studio/project-json'
import type { Project } from '#core'
import { projectBlockTypes } from '../core/projectDocument'

/**
 * Os projetos (o objeto exato, a revisão que foi lida) em que a análise semântica provou que nada
 * usa o Multiplayer (`multiplayerAbsence.ts`, carregado só quando a criança pede a retirada). Um
 * projeto mudado é outro objeto: a prova não vale para ele.
 */
const provenAbsent = new WeakSet<object>()

export function recordMultiplayerAbsence(project: object): void {
  provenAbsent.add(project)
}

/**
 * Uso ou fonte ainda não verificável exige revisão; nunca apaga código para desinstalar. A prova de
 * ausência de uso (`proveMultiplayerAbsence`) libera o projeto exato que ela leu.
 */
export function multiplayerRemovalNeedsReview(
  project: Pick<
    Project,
    'ir' | 'blocksState' | 'files' | 'extraFiles' | 'kind' | 'bridgeCodeAhead'
  >,
): boolean {
  if (provenAbsent.has(project)) return false
  if (project.bridgeCodeAhead || project.kind === 'pro') return true
  if (project.extraFiles?.some((file) => file.language !== 'css')) return true
  if (projectBlockTypes(project.blocksState).some((type) => type.startsWith('multiplayer_')))
    return true
  if (!project.ir) return Object.values(project.files).some((source) => source.trim().length > 0)
  // Percorre também expressões: `const rede = SZMultiplayer` é referência sem bloco mp:.
  // Código avançado e acesso dinâmico ao global aguardam a análise semântica do MP-44.
  const pending: unknown[] = [project.ir]
  const seen = new Set<object>()
  let budget = STUDIO_PROJECT_JSON_LIMITS.nodes
  while (pending.length) {
    if (--budget < 0) return true
    const value = pending.pop()
    if (!value || typeof value !== 'object') continue
    if (seen.has(value)) return true
    seen.add(value)
    if ('type' in value && typeof value.type === 'string') {
      if (value.type.startsWith('mp:') || value.type === 'rawJS' || value.type === 'rawHTML')
        return true
      if (
        (value.type === 'var' || value.type === 'call') &&
        'name' in value &&
        typeof value.name === 'string' &&
        (['SZMultiplayer', 'window', 'globalThis', 'self', 'eval', 'Function'].includes(
          value.name,
        ) ||
          value.name.startsWith('SZMultiplayer.'))
      )
        return true
    }
    for (const child of Object.values(value)) {
      if (pending.length >= budget) return true
      pending.push(child)
    }
  }
  return false
}
