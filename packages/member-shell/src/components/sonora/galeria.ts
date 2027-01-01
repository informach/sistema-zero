import {
  type Arranjo,
  arranjoSchema,
  cabeNaFaixa,
  SONORA,
} from '@sistemazero/core/activity-games/sonora'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { StudioSonoraItem } from '@sistemazero/studio'
import { iniciais, modelo } from './efeitos'
import { criar, efeitos, novoCompasso, wav } from './motor'
import { somDoPiano } from './musica'

export const chaveSonora = (perfil: string, faixa: AgeBand) => `sz-sonora-v1:${perfil}:${faixa}`
export type Musica = Arranjo & { id: string; nome: string; band: AgeBand }
// Somente na criação. Nas músicas antigas, posições vazias significam o motor original.
export function modelosDoPiano() {
  return Array.from({ length: iniciais }, (_, i) => modelo(i))
}
export function criarMusica(band: AgeBand, nome: string): Musica {
  const musica = criar(band, nome)
  if (SONORA[band].partes === 1) return musica
  return {
    ...musica,
    partes: [{ ...novoCompasso(), piano: { bars: 1, notes: [] } }],
    laboratorio: modelosDoPiano(),
  }
}

export interface Galeria {
  // Sem marca = projeto da primeira versão local. Nunca presumir que já subiu.
  // `em` = quando a música mudou pela última vez, em milissegundos.
  nuvem?: Record<string, { revisao: number; pendente: boolean; em?: number }>
  lista: Musica[]
  versoes: Record<string, { p: Musica; data: number }[]>
}

/** A faixa da criança e as de antes: as músicas crescem com ela. */
export const faixasAte = (b: AgeBand): readonly AgeBand[] =>
  AGE_BANDS.slice(0, AGE_BANDS.indexOf(b) + 1)

/**
 * A faixa em que uma música guardada passa a ser editada. A sequência da Faísca ganha os doze sons do
 * Explorador, e a grade ganha as partes e pistas de quem cresceu. Uma sequência nunca vira grade: ela
 * tocaria mais rápido, e a música tem de soar como a criança a fez.
 */
export const faixaDaMusica = (band: AgeBand, b: AgeBand): AgeBand =>
  Boolean(SONORA[band].sequencia) === Boolean(SONORA[b].sequencia)
    ? b
    : SONORA[band].sequencia
      ? 'explorador'
      : band

/** Dá para ouvir alguma coisa? */
export const temSom = (p: Arranjo) =>
  p.seq.length > 0 ||
  p.partes.some(
    (a) => a.piano?.notes.length || a.mel.length || a.bat.length || a.bass.length || a.fx.length,
  )

/**
 * A galeria com a música mudada no começo, que é a que o editor guarda. Quando ela passa para a faixa
 * de agora, as versões vão junto: a música e as versões são da mesma faixa.
 */
export function trocarMusica<G extends Galeria>(db: G, musica: Musica): G {
  const versoes = db.versoes[musica.id]
  return {
    ...db,
    lista: [musica, ...db.lista.filter(({ id }) => id !== musica.id)],
    versoes: versoes?.some(({ p }) => p.band !== musica.band)
      ? {
          ...db.versoes,
          [musica.id]: versoes.map(({ data, p }) => ({ data, p: { ...p, band: musica.band } })),
        }
      : db.versoes,
  }
}

export function lerGaleria(chave: string, b: AgeBand): Galeria | null {
  const raw = localStorage.getItem(chave)
  if (!raw) return null
  return validarGaleria(JSON.parse(raw), b)
}

export function validarGaleria(db: Galeria, b: AgeBand): Galeria {
  const faixas = faixasAte(b)
  function valido(item: Musica) {
    if (
      !item ||
      !faixas.includes(item.band) ||
      typeof item.id !== 'string' ||
      !/^[a-z0-9-]{1,64}$/.test(item.id) ||
      typeof item.nome !== 'string'
    )
      return false
    const { id, nome, band, ...a } = item
    const lido = arranjoSchema.safeParse(a)
    return lido.success && cabeNaFaixa(band, lido.data)
  }
  if (
    !Array.isArray(db.lista) ||
    !db.lista.every(valido) ||
    new Set(db.lista.map((p) => p.id)).size !== db.lista.length ||
    !db.versoes ||
    !db.lista.every(({ id, band }) =>
      (db.versoes[id] ?? []).every((v) => v.p?.id === id && v.p.band === band && valido(v.p)),
    )
  )
    throw Error('Não foi possível abrir as músicas guardadas.')
  return db
}

/** Quando a música mudou. As da primeira versão só têm a hora em que nasceram, no fim do id. */
export function mudouEm(db: Galeria, id: string): number {
  const nascida = Number(id.slice(-13))
  return db.nuvem?.[id]?.em ?? (nascida > 1e12 ? nascida : 0)
}

export function sonsDoPerfil(
  perfil: string,
  faixa: AgeBand,
  tiradas: ReadonlySet<string> = new Set(),
): StudioSonoraItem[] {
  const musicas = lerGaleria(chaveSonora(perfil, faixa), faixa)?.lista ?? []
  return musicas.flatMap((p) => {
    if (tiradas.has(p.id)) return []
    function item(name: string, fx?: number): StudioSonoraItem {
      return {
        id: `sonora:${p.id}:${fx ?? 'musica'}`,
        name,
        project: p.nome,
        role: fx === undefined ? 'music' : 'sound',
        audio: () =>
          new Blob(
            [
              p.partes[0]?.piano
                ? somDoPiano(p, fx)
                : wav(p, fx === undefined ? null : [2, fx], true),
            ],
            { type: 'audio/wav' },
          ),
      }
    }
    const modelos = p.partes[0]?.piano ? [...efeitos, 'Impacto'] : efeitos
    const items = modelos.map((nome, i) => item(nome, i))
    p.laboratorio?.forEach((som, i) => {
      if (som && i >= modelos.length) items.push(item(som.nome, i))
    })
    if (temSom(p)) items.unshift(item(p.nome))
    return items
  })
}

/** A música está só neste computador, por qualquer motivo. */
export const estaSoAqui = (estado: string) => estado === 'aqui' || estado === 'soAqui'
