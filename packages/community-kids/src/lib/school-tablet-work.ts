/**
 * Lote K (K6): o que a criança fez nesta vez no tablet e se já está guardado na nuvem. Vive só na
 * memória da página (nada em `localStorage`): o próximo colega não vê nada, e "Sair" confere esta
 * lista antes de encerrar a sessão do crachá.
 *
 * - `saving`: a gravação saiu e ainda não voltou;
 * - `saved` / `sent`: a nuvem confirmou ("Salvo" e "Enviado");
 * - `failed`: a gravação não voltou (a internet caiu, por exemplo);
 * - `draft`: um texto escrito e ainda não mandado (o recado para a professora).
 */
export type SchoolWorkState = 'saving' | 'saved' | 'sent' | 'failed' | 'draft'

export interface SchoolWorkItem {
  key: string
  label: string
  state: SchoolWorkState
}

type Listener = () => void

const items = new Map<string, SchoolWorkItem>()
const listeners = new Set<Listener>()
let version = 0

function emit() {
  version += 1
  for (const listener of listeners) listener()
}

/** Grava (ou troca) o estado de um item. `null` tira o item (o rascunho apagado, por exemplo). */
export function trackSchoolWork(key: string, label: string, state: SchoolWorkState | null): void {
  if (state === null) {
    if (!items.delete(key)) return
  } else {
    const before = items.get(key)
    if (before && before.label === label && before.state === state) return
    items.set(key, { key, label, state })
  }
  emit()
}

export function schoolWorkSnapshot(): SchoolWorkItem[] {
  return [...items.values()]
}

/** O que ainda não está guardado: gravando, falhou ou rascunho. */
export function pendingSchoolWork(list: readonly SchoolWorkItem[] = schoolWorkSnapshot()) {
  return list.filter(
    (item) => item.state === 'saving' || item.state === 'failed' || item.state === 'draft',
  )
}

export function subscribeSchoolWork(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function schoolWorkVersion(): number {
  return version
}

/** Depois de sair: o próximo colega começa do zero. */
export function resetSchoolWork(): void {
  items.clear()
  emit()
}

/** O texto de cada estado, sempre com palavra (não só cor). */
export const SCHOOL_WORK_LABELS: Readonly<Record<SchoolWorkState, string>> = {
  saving: 'Salvando',
  saved: 'Salvo',
  sent: 'Enviado',
  failed: 'Não salvou',
  draft: 'Não enviado',
}
