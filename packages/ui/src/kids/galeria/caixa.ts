'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

export { watchCreationGallery } from './observar'

/** Uma criação que a criança tirou da galeria e ainda pode voltar. `id` = a marca no servidor. */
export interface MarcaTirada {
  /** `null` logo depois de tirar: a marca é relida na hora de trazer de volta. */
  id: string | null
  itemId: string
  expiresAt: string
  checkedAt?: string
}

export interface LeitorDeMarcas {
  list(): Promise<{
    checkedAt?: string
    removed: readonly { id: string; itemId: string; expiresAt: string }[]
  }>
  resolve(markId: string, resolution: 'deleted' | 'applied' | 'restored'): Promise<void>
}

const DIA_MS = 24 * 60 * 60 * 1000
/** O prazo da caixa "Tirei daqui" (o servidor é quem conta; aqui só o dia de hoje até reler). */
export const DIAS_NA_CAIXA = 30

/** Quantos dias a criação ainda fica na caixa (de 1 a 30). */
export function diasNaCaixa(expiresAt: string, agora = Date.now()): number {
  const falta = Math.ceil((Date.parse(expiresAt) - agora) / DIA_MS)
  return Number.isFinite(falta) ? Math.min(DIAS_NA_CAIXA, Math.max(1, falta)) : DIAS_NA_CAIXA
}

/**
 * A caixa "Tirei daqui" das galerias (24/12/2026): as marcas `removed` abertas do perfil, com o que
 * some da lista e o "Trazer de volta" pela própria criança. Comum ao Estúdio, ao Pinta, ao Molda e
 * ao Pensa; quem lê, apaga os vencidos e aplica nomes novos segue sendo o hook de cada ferramenta.
 */
export function useCaixaDosTirados(adapter: LeitorDeMarcas | undefined) {
  const [tirados, setTirados] = useState<readonly MarcaTirada[]>([])
  const atuais = useRef(tirados)
  atuais.current = tirados
  const hidden = useMemo<ReadonlySet<string>>(
    () => new Set(tirados.map((marca) => marca.itemId)),
    [tirados],
  )
  // Uma criação vencida pode ainda estar no aparelho aguardando a limpeza.
  // Ela não volta à lista e não oferece um botão de restauração inválido.
  const recuperaveis = useMemo(
    () => tirados.filter((m) => !m.checkedAt || Date.parse(m.expiresAt) > Date.parse(m.checkedAt)),
    [tirados],
  )
  // Uma leitura anterior à retirada ou à volta não pode desfazer a ação local.
  const versao = useRef(0)
  const iniciarLeitura = useCallback(() => {
    const inicio = versao.current
    return (removed: readonly MarcaTirada[], checkedAt?: string) => {
      if (inicio !== versao.current) return false
      setTirados(removed.map(({ id, itemId, expiresAt }) => ({ id, itemId, expiresAt, checkedAt })))
      return true
    }
  }, [])
  useEffect(() => {
    if (!adapter || typeof window === 'undefined') return
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const atualizar = () => {
      if (document.visibilityState === 'hidden') return
      clearTimeout(timer)
      timer = setTimeout(async () => {
        const ler = iniciarLeitura()
        try {
          const marks = await adapter.list()
          if (alive) ler(marks.removed, marks.checkedAt)
        } catch {
          // Sem conexão, mantém a caixa até a próxima retomada.
        }
      }, 150)
    }
    window.addEventListener('focus', atualizar)
    window.addEventListener('online', atualizar)
    document.addEventListener('visibilitychange', atualizar)
    return () => {
      alive = false
      clearTimeout(timer)
      window.removeEventListener('focus', atualizar)
      window.removeEventListener('online', atualizar)
      document.removeEventListener('visibilitychange', atualizar)
    }
  }, [adapter, iniciarLeitura])
  const guardar = useCallback((itemId: string) => {
    versao.current++
    setTirados((marcas) => [
      { id: null, itemId, expiresAt: new Date(Date.now() + DIAS_NA_CAIXA * DIA_MS).toISOString() },
      ...marcas.filter((marca) => marca.itemId !== itemId),
    ])
  }, [])
  /** Lança quando não deu (a criação continua na caixa). */
  const trazer = useCallback(
    async (itemId: string) => {
      if (!adapter) return
      let id = atuais.current.find((marca) => marca.itemId === itemId)?.id ?? null
      if (!id)
        id = (await adapter.list()).removed.find((marca) => marca.itemId === itemId)?.id ?? null
      // Sem marca aberta no servidor, alguém já trouxe de volta: a lista só precisa mostrar.
      if (id) await adapter.resolve(id, 'restored')
      versao.current++
      setTirados((marcas) => marcas.filter((marca) => marca.itemId !== itemId))
    },
    [adapter],
  )
  return { tirados: recuperaveis, hidden, iniciarLeitura, guardar, trazer: adapter ? trazer : null }
}

type PedidoDeNome = { id: string; itemId: string; name: string }

export interface ReservaDeNome {
  claimRename?(markId: string): Promise<boolean>
  renameSaved?(itemId: string, name: string): Promise<boolean>
  refreshGallery?(): Promise<unknown>
}

interface MarcasDaConta extends LeitorDeMarcas, ReservaDeNome {
  list(): Promise<{
    checkedAt?: string
    removed: readonly { id: string; itemId: string; expiresAt: string }[]
    renames: readonly PedidoDeNome[]
  }>
  remove(id: string, name: string): Promise<void>
}

interface GaleriaDaConta {
  items(): readonly { id: string; name: string }[]
  target?(mark: PedidoDeNome): string | null
  rename(id: string, name: string): Promise<boolean>
  purge?(id: string): Promise<boolean>
  refresh?(): Promise<unknown>
  saved?(id: string, name: string): Promise<boolean>
}

/**
 * O aparelho lê a caixa desde a entrada, mas só altera a galeria após receber o inventário.
 * Há uma reserva de 30 s por pedido no servidor. O aparelho que não a obteve volta a buscar
 * a criação, inclusive se o pedido sumir entre a leitura do inventário e a da caixa.
 */
export function useSyncedCreationMarks(
  adapter: MarcasDaConta | undefined,
  ready: boolean,
  gallery: GaleriaDaConta,
) {
  const { hidden, tirados, iniciarLeitura, guardar, trazer } = useCaixaDosTirados(adapter)
  const current = useRef(gallery)
  current.current = gallery
  const session = useMemo(
    () => ({ adapter, pending: new Map<string, PedidoDeNome>(), retries: 0 }),
    [adapter],
  )

  useEffect(() => {
    const { adapter, pending } = session
    if (!adapter) return
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    function retry() {
      // Inclui tempo para outro aparelho terminar ou para a reserva vencer. Sem laço offline.
      if (!alive || !ready || timer || session.retries >= 10) return
      session.retries++
      timer = setTimeout(
        async () => {
          if (!alive) return
          try {
            const refresh = current.current.refresh ?? adapter?.refreshGallery
            await refresh?.()
          } catch {
            // A próxima leitura ainda pode recuperar a resposta perdida.
          }
          timer = undefined
          if (alive) void sync().catch(retry)
        },
        Math.min(7000, 2500 + session.retries * 500),
      )
    }

    const sync = async () => {
      const ler = iniciarLeitura()
      const marks = await adapter.list()
      if (!alive || !ler(marks.removed, marks.checkedAt)) return
      const open = new Set(marks.renames.map((mark) => mark.id))
      for (const mark of marks.renames) pending.set(mark.id, mark)
      if (!ready) return
      const here = new Map(current.current.items().map((item) => [item.id, item.name]))
      for (const [id, mark] of pending) {
        if (open.has(id)) continue
        pending.delete(id)
        if (here.get(mark.itemId) !== mark.name) retry()
      }
      // Nunca usar o relógio do aparelho para uma exclusão definitiva.
      const now = Date.parse(marks.checkedAt ?? '')
      for (const mark of marks.removed) {
        if (!alive) return
        if (!here.has(mark.itemId) || !(Date.parse(mark.expiresAt) <= now)) continue
        try {
          if (await current.current.purge?.(mark.itemId)) await adapter.resolve(mark.id, 'deleted')
        } catch {
          // Mantém o item escondido até a próxima visita.
        }
      }
      for (const mark of marks.renames) {
        if (!alive) return
        const id = mark.itemId
        const previous = here.get(id)
        if (previous === undefined) {
          // O Estúdio publica os cartões por lotes, logo após a descida.
          if (adapter.claimRename) retry()
          continue
        }
        const name = current.current.target ? current.current.target(mark) : mark.name.trim()
        if (!name) continue
        try {
          if (previous !== name) {
            if (adapter.claimRename && !(await adapter.claimRename(mark.id))) {
              retry()
              continue
            }
            if (!alive) return
            if (
              current.current.items().find((item) => item.id === id)?.name !== previous ||
              !(await current.current.rename(id, name))
            ) {
              retry()
              continue
            }
          }
          const saved = current.current.saved ?? adapter.renameSaved
          if (saved && !(await saved(id, name))) {
            retry()
            continue
          }
          if (!alive) return
          await adapter.resolve(mark.id, 'applied')
          pending.delete(mark.id)
        } catch {
          retry()
        }
      }
      if (alive && !timer) session.retries = 0
    }
    void sync().catch(retry)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [session, ready, iniciarLeitura])

  const remove = useCallback(
    async (itemId: string, name: string) => {
      if (!adapter) return
      await adapter.remove(itemId, name)
      guardar(itemId)
    },
    [adapter, guardar],
  )
  return { hidden, tirados, remove: adapter ? remove : null, restore: trazer }
}
