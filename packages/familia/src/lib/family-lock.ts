/**
 * O aviso de que a área adulta foi fechada NESTE navegador (proposta Família, 1.7: entregar o
 * aparelho à criança). A aba que entrega avisa as outras na hora, pelo `BroadcastChannel` e, para
 * navegador sem ele, por uma marca no `localStorage` (o evento `storage` chega às OUTRAS abas). Cada
 * aba do Família que ouve vai para `/bloqueado`; voltar é um login novo. O aviso não é a trava: a
 * sessão já foi revogada no servidor, e toda chamada daquelas abas volta 401.
 */
export const FAMILY_LOCK_CHANNEL = 'sz-familia-area'
export const FAMILY_LOCK_STORAGE_KEY = 'sz:familia:area-fechada'
export const FAMILY_LOCKED_PATH = '/bloqueado'

type LockMessage = { type: 'locked'; from: string }

/**
 * Quem é esta aba. O `BroadcastChannel` entrega a mensagem a TODAS as outras instâncias do canal,
 * inclusive à do ouvinte desta mesma aba: sem o remetente, a aba que entrega o aparelho iria para
 * `/bloqueado` em vez de abrir o Kids (achado pela prova em navegador).
 */
const TAB_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`

function isLockMessage(value: unknown): value is LockMessage {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { type?: unknown }).type === 'locked' &&
    typeof (value as { from?: unknown }).from === 'string'
  )
}

/** Avisa as outras abas deste navegador. Sem canal nem armazenamento, o 401 de cada aba basta. */
export function announceFamilyLock(): void {
  try {
    const channel = new BroadcastChannel(FAMILY_LOCK_CHANNEL)
    channel.postMessage({ type: 'locked', from: TAB_ID } satisfies LockMessage)
    channel.close()
  } catch {
    /* Navegador sem BroadcastChannel: segue pela marca abaixo. */
  }
  try {
    localStorage.setItem(FAMILY_LOCK_STORAGE_KEY, String(Date.now()))
  } catch {
    /* Armazenamento indisponível. */
  }
}

/** Escuta o aviso das OUTRAS abas (o evento `storage` já não chega a quem gravou); devolve a função que para de escutar. */
export function onFamilyLock(listener: () => void): () => void {
  let channel: BroadcastChannel | null = null
  try {
    channel = new BroadcastChannel(FAMILY_LOCK_CHANNEL)
    channel.onmessage = (event: MessageEvent) => {
      if (isLockMessage(event.data) && event.data.from !== TAB_ID) listener()
    }
  } catch {
    channel = null
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === FAMILY_LOCK_STORAGE_KEY && event.newValue) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    channel?.close()
    window.removeEventListener('storage', onStorage)
  }
}
