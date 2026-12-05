/**
 * Lote K (K6): o que a criança fez nesta vez no tablet e se já está guardado na nuvem. Vive só na
 * memória da página (nada em `localStorage`): o próximo colega não vê nada, e "Sair" confere esta
 * lista antes de encerrar a sessão do crachá.
 *
 * - `saving`: a gravação saiu e ainda não voltou;
 * - `saved` / `sent`: a nuvem confirmou ("Salvo" e "Enviado");
 * - `failed`: a gravação não voltou (a internet caiu, por exemplo);
 * - `draft`: um texto escrito e ainda não mandado (o recado para a professora).
 *
 * O texto do rascunho mora aqui também (`schoolDraft`), um por chave: ir ao "Sair" e voltar pelo
 * "Voltar e terminar" (sem carregar a página) encontra o texto onde ficou.
 */
export type SchoolWorkState = 'saving' | 'saved' | 'sent' | 'failed' | 'draft'

export interface SchoolWorkItem {
  key: string
  label: string
  state: SchoolWorkState
}

type Listener = () => void

const items = new Map<string, SchoolWorkItem>()
const drafts = new Map<string, string>()
const listeners = new Set<Listener>()
let version = 0

function emit() {
  version += 1
  for (const listener of listeners) listener()
}

function setItem(key: string, label: string, state: SchoolWorkState | null): boolean {
  if (state === null) return items.delete(key)
  const before = items.get(key)
  if (before && before.label === label && before.state === state) return false
  items.set(key, { key, label, state })
  return true
}

/** Grava (ou troca) o estado de um item. `null` tira o item (o rascunho apagado, por exemplo). */
export function trackSchoolWork(key: string, label: string, state: SchoolWorkState | null): void {
  if (setItem(key, label, state)) emit()
}

/** O texto escrito e ainda não mandado de `key` (vazio quando não há). */
export function schoolDraft(key: string): string {
  return drafts.get(key) ?? ''
}

/**
 * Revisão do lote K: guarda o texto de `key` e deixa a lista do "Sair" igual a ele. Com texto, o
 * item fica "Não enviado"; vazio (apagado ou mandado), o item sai.
 */
export function writeSchoolDraft(key: string, label: string, text: string): void {
  const filled = text.trim() !== ''
  const changedText = schoolDraft(key) !== (filled ? text : '')
  if (filled) drafts.set(key, text)
  else drafts.delete(key)
  const changedItem = setItem(key, label, filled ? 'draft' : null)
  if (changedText || changedItem) emit()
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

/**
 * C2: o editor da aula (Estúdio, Pinta e Molda) guarda o rascunho sozinho na nuvem da escola. O
 * player registra aqui como mandar o que falta (`flushAll` da nuvem do crachá); o "Sair" chama antes
 * de conferir a lista, e o item aparece como "Salvando", "Salvo" ou o que falhou. Fica registrado
 * depois de sair da aula (a nuvem continua na memória da página) e some no `resetSchoolWork`.
 */
const flushers = new Map<string, { label: string; flush: (limitMs: number) => Promise<void> }>()

export function registerSchoolFlush(
  key: string,
  label: string,
  flush: (limitMs: number) => Promise<void>,
): void {
  flushers.set(key, { label, flush })
}

export async function flushSchoolWork(limitMs: number): Promise<void> {
  await Promise.all(
    [...flushers].map(async ([key, { label, flush }]) => {
      trackSchoolWork(key, label, 'saving')
      try {
        await flush(limitMs)
        trackSchoolWork(key, label, 'saved')
      } catch {
        trackSchoolWork(key, label, 'failed')
      }
    }),
  )
}

/** Depois de sair: o próximo colega começa do zero (a lista, os rascunhos e o editor). */
export function resetSchoolWork(): void {
  items.clear()
  drafts.clear()
  flushers.clear()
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
