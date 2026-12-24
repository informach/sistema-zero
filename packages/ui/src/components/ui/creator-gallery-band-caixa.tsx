'use client'

import { useCallback, useMemo, useRef, useState } from 'react'

/** Uma criação que a criança tirou da galeria e ainda pode voltar. `id` = a marca no servidor. */
export interface MarcaTirada {
  /** `null` logo depois de tirar: a marca é relida na hora de trazer de volta. */
  id: string | null
  itemId: string
  expiresAt: string
}

export interface LeitorDeMarcas {
  list(): Promise<{ removed: readonly { id: string; itemId: string; expiresAt: string }[] }>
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
  const ler = useCallback((removed: readonly MarcaTirada[]) => {
    setTirados(removed.map(({ id, itemId, expiresAt }) => ({ id, itemId, expiresAt })))
  }, [])
  const guardar = useCallback((itemId: string) => {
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
      setTirados((marcas) => marcas.filter((marca) => marca.itemId !== itemId))
    },
    [adapter],
  )
  return { tirados, hidden, ler, guardar, trazer: adapter ? trazer : null }
}
