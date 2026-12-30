import { useSyncedCreationMarks } from '@sistemazero/ui/kids/galeria/caixa'
import { useMemo } from 'react'
import { type Conta, marcasDasMusicas } from './conta'

export interface MusicasMarcadas {
  musicas(): readonly { id: string; nome: string }[]
  apagar(id: string): Promise<void>
  renomear(id: string, nome: string): boolean
  atualizar(): Promise<boolean>
  confirmada(id: string, nome: string): Promise<boolean>
}

export function useMarcasDasMusicas(
  conta: Conta | undefined,
  pronta: boolean,
  galeria: MusicasMarcadas,
) {
  const viewerId = conta?.audience === 'kids' ? conta.viewerId : null
  const adapter = useMemo(
    () => (viewerId ? marcasDasMusicas({ viewerId, audience: 'kids' }) : undefined),
    [viewerId],
  )
  const { hidden, tirados, remove, restore } = useSyncedCreationMarks(adapter, pronta, {
    items: () => galeria.musicas().map((m) => ({ id: m.id, name: m.nome })),
    async purge(id) {
      await galeria.apagar(id)
      return true
    },
    async rename(id, nome) {
      return galeria.renomear(id, nome)
    },
    saved: galeria.confirmada,
    refresh: galeria.atualizar,
  })
  return { escondidas: hidden, tirados, tirar: remove, trazer: restore }
}
