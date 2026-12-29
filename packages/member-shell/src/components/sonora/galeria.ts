import { type Arranjo, arranjoSchema, cabeNaFaixa } from '@sistemazero/core/activity-games/sonora'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { StudioSonoraItem } from '@sistemazero/studio'
import { efeitos, wav } from './motor'

export const chaveSonora = (perfil: string, faixa: AgeBand) => `sz-sonora-v1:${perfil}:${faixa}`
export type Musica = Arranjo & { id: string; nome: string; band: AgeBand }
export interface Galeria {
  // Sem marca = projeto da primeira versão local. Nunca presumir que já subiu.
  nuvem?: Record<string, { revisao: number; pendente: boolean }>
  lista: Musica[]
  versoes: Record<string, { p: Musica; data: number }[]>
}
export function lerGaleria(chave: string, b: AgeBand): Galeria | null {
  const raw = localStorage.getItem(chave)
  if (!raw) return null
  return validarGaleria(JSON.parse(raw), b)
}

export function validarGaleria(db: Galeria, b: AgeBand): Galeria {
  function valido(item: Musica) {
    if (
      !item ||
      item.band !== b ||
      typeof item.id !== 'string' ||
      !/^[a-z0-9-]{1,64}$/.test(item.id) ||
      typeof item.nome !== 'string'
    )
      return false
    const { id, nome, band, ...a } = item
    const lido = arranjoSchema.safeParse(a)
    return lido.success && cabeNaFaixa(b, lido.data)
  }
  if (
    !db.lista?.length ||
    !db.lista.every(valido) ||
    new Set(db.lista.map((p) => p.id)).size !== db.lista.length ||
    !db.versoes ||
    !db.lista.every(({ id }) => (db.versoes[id] ?? []).every((v) => v.p?.id === id && valido(v.p)))
  )
    throw Error('Não foi possível abrir as músicas guardadas.')
  return db
}

export function sonsDoPerfil(perfil: string, faixa: AgeBand): StudioSonoraItem[] {
  const musicas = lerGaleria(chaveSonora(perfil, faixa), faixa)?.lista ?? []
  return musicas.flatMap((p) => {
    function item(name: string, fx?: number): StudioSonoraItem {
      return {
        id: `sonora:${p.id}:${fx ?? 'musica'}`,
        name,
        project: p.nome,
        role: fx === undefined ? 'music' : 'sound',
        audio: () =>
          new Blob([wav(p, fx === undefined ? null : [2, fx], true)], { type: 'audio/wav' }),
      }
    }
    const items = efeitos.map((nome, i) => item(nome, i))
    if (
      p.seq.length ||
      p.partes.some((a) => a.mel.length || a.bat.length || a.bass.length || a.fx.length)
    )
      items.unshift(item(p.nome))
    return items
  })
}
