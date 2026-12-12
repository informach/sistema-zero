import { createStore, type StoreApi } from 'zustand/vanilla'

/** Um trecho que veio do Zappy, em linhas do arquivo de agora (1 em diante, inclusive). */
export interface ZappyMark {
  startLine: number
  endLine: number
}

interface ZappyMarks {
  projectId: string | null
  byFile: Readonly<Record<string, readonly ZappyMark[]>>
}

const stores = new WeakMap<object, StoreApi<ZappyMarks>>()

/**
 * Os trechos do Estúdio Pro que vieram de uma proposta do Zappy (proposta visual do Arquiteto,
 * prancha F2): ficam marcados no editor até a criança mexer neles. Por instância do Estúdio (a
 * store do projeto), só na sessão: não vão para o projeto.
 */
export function zappyMarksFor(instance: object): StoreApi<ZappyMarks> {
  let store = stores.get(instance)
  if (!store) {
    store = createStore<ZappyMarks>(() => ({ projectId: null, byFile: {} }))
    stores.set(instance, store)
  }
  return store
}

/**
 * O bloco que mudou entre o texto antes e o de depois: do primeiro ao último trecho diferente
 * (corta o começo e o fim iguais). Arquivo novo marca tudo; apagado ou igual não marca nada.
 */
export function changedLines(before: string | null, after: string | null): ZappyMark | null {
  if (after === null || before === after) return null
  const next = after.split('\n')
  if (before === null) return next.length ? { startLine: 1, endLine: next.length } : null
  const prev = before.split('\n')
  let start = 0
  while (start < prev.length && start < next.length && prev[start] === next[start]) start++
  let end = 0
  while (
    end < prev.length - start &&
    end < next.length - start &&
    prev[prev.length - 1 - end] === next[next.length - 1 - end]
  )
    end++
  const last = next.length - end
  // Só linhas apagadas: marca a linha onde o corte ficou.
  if (last <= start)
    return {
      startLine: Math.min(start + 1, next.length),
      endLine: Math.min(start + 1, next.length),
    }
  return { startLine: start + 1, endLine: last }
}

/** Marca o que uma proposta aplicada do Zappy mudou em cada arquivo. */
export function markZappyChange(
  instance: object,
  projectId: string,
  patches: readonly { path: string; before: string | null; content: string | null }[],
): void {
  const store = zappyMarksFor(instance)
  const base = store.getState().projectId === projectId ? store.getState().byFile : {}
  const byFile: Record<string, readonly ZappyMark[]> = { ...base }
  for (const patch of patches) {
    const mark = changedLines(patch.before, patch.content)
    if (mark) byFile[patch.path] = [mark]
    else delete byFile[patch.path]
  }
  store.setState({ projectId, byFile })
}

/** A criança mexeu nestas linhas: a marca que encosta nelas sai. */
export function clearZappyMarks(
  instance: object,
  file: string,
  startLine: number,
  endLine: number,
) {
  const store = zappyMarksFor(instance)
  const marks = store.getState().byFile[file]
  if (!marks?.length) return
  const left = marks.filter((mark) => mark.endLine < startLine || mark.startLine > endLine)
  if (left.length === marks.length) return
  const byFile = { ...store.getState().byFile }
  if (left.length) byFile[file] = left
  else delete byFile[file]
  store.setState({ byFile })
}

/** Desfazer a proposta tira as marcas dela. */
export function resetZappyMarks(instance: object): void {
  zappyMarksFor(instance).setState({ projectId: null, byFile: {} })
}
