import type { StudioDraftDeps } from '../../src/components/studio/lesson-studio-draft'

type Port = StudioDraftDeps['studio']
type Base = Omit<Port, 'readLocalProjectForReplacement' | 'replaceLocalProject'> & {
  replaceLocalProject: (...args: Parameters<Port['replaceLocalProject']>) => Promise<unknown>
}
/** In-memory backend for decision tests; actual CAS is exercised with IndexedDB separately. */
export function studioReplacementPort(base: Base): Port {
  const heads = new Map<string, string>()
  const scope = (namespace = '') => namespace ? 'sistema-zero-studio-' + namespace : 'sistema-zero-studio'
  const key = (id: string, namespace = '') => scope(namespace) + '\0' + id
  const read: Port['readLocalProjectForReplacement'] = async (id, options) => {
    options?.signal?.throwIfAborted()
    const project = await base.loadProjectSnapshotForCloud(id, options)
    const identity = key(id, options?.namespace)
    if (project && !heads.has(identity)) heads.set(identity, crypto.randomUUID())
    return { project, baseline: Object.freeze({ id, scope: scope(options?.namespace), exists: Boolean(project), token: project ? heads.get(identity)! : null }) }
  }
  return {
    ...base,
    readLocalProjectForReplacement: read,
    replaceLocalProject: async (project, options) => {
      options?.signal?.throwIfAborted()
      const current = await read(project.id, options)
      if (options && 'expected' in options && JSON.stringify(options.expected) !== JSON.stringify(current.baseline)) throw new Error('ProjectWriteConflict')
      await base.replaceLocalProject(project, options)
      const token = crypto.randomUUID()
      heads.set(key(project.id, options?.namespace), token)
      return Object.freeze({ id: project.id, scope: scope(options?.namespace), exists: true, token })
    },
  }
}
