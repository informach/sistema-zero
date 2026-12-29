import { useCaixaDosTirados } from '@sistemazero/ui/kids/galeria/caixa'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { StudioGameMarksClient } from '../../lib/studio-game-marks'
import { type Conta, marcasDasMusicas } from './conta'

/** O que as marcas precisam da galeria: as músicas deste aparelho e as duas gravações. */
export interface MusicasMarcadas {
  musicas(): readonly { id: string; nome: string }[]
  apagar(id: string): Promise<void>
  renomear(id: string, nome: string): void
}

type Marcas = Awaited<ReturnType<StudioGameMarksClient['list']>>

/**
 * As marcas das músicas, como nas outras galerias: esconde as tiradas, apaga de vez as vencidas pelo
 * relógio do servidor e aplica os nomes que a família mudou. Lê uma vez por visita ao Sonora. O
 * adulto não tem marcas: `tirar` é `null`, e a galeria apaga de vez.
 */
export function useMarcasDasMusicas(
  conta: Conta | undefined,
  /** As músicas da conta já chegaram (ou não vieram). */
  pronta: boolean,
  galeria: MusicasMarcadas,
) {
  const viewerId = conta?.audience === 'kids' ? conta.viewerId : null
  const adapter = useMemo(
    () => (viewerId ? marcasDasMusicas({ viewerId, audience: 'kids' }) : undefined),
    [viewerId],
  )
  const { hidden, tirados, ler, guardar, trazer } = useCaixaDosTirados(adapter)
  const [marcas, setMarcas] = useState<Marcas | null>(null)
  const atual = useRef(galeria)
  atual.current = galeria

  useEffect(() => {
    if (!adapter) return
    let viva = true
    adapter.list().then(
      (lidas) => {
        if (!viva) return
        ler(lidas.removed)
        setMarcas(lidas)
      },
      // Sem a leitura, nada some e nada é apagado.
      () => {},
    )
    return () => {
      viva = false
    }
  }, [adapter, ler])

  useEffect(() => {
    if (!adapter || !marcas || !pronta) return
    let viva = true
    void (async () => {
      const aqui = new Map(atual.current.musicas().map((m) => [m.id, m.nome]))
      // Nunca o relógio do aparelho para apagar de vez.
      const agora = Date.parse(marcas.checkedAt ?? '')
      for (const { id, itemId, expiresAt } of marcas.removed) {
        if (!viva) return
        if (!aqui.has(itemId) || !(Date.parse(expiresAt) <= agora)) continue
        try {
          await atual.current.apagar(itemId)
          await adapter.resolve(id, 'deleted')
        } catch {
          // Fica para a próxima visita, ainda escondida.
        }
      }
      for (const { id, itemId, name } of marcas.renames) {
        if (!viva) return
        const nome = name?.trim()
        if (!aqui.has(itemId) || !nome) continue
        try {
          if (aqui.get(itemId) !== nome) atual.current.renomear(itemId, nome)
          await adapter.resolve(id, 'applied')
        } catch {
          // O nome novo continua esperando.
        }
      }
    })()
    return () => {
      viva = false
    }
  }, [adapter, marcas, pronta])

  const tirar = useCallback(
    async (id: string, nome: string) => {
      await adapter?.remove(id, nome)
      guardar(id)
    },
    [adapter, guardar],
  )
  return { escondidas: hidden, tirados, tirar: adapter ? tirar : null, trazer }
}
