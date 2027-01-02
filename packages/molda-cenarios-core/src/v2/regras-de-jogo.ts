import type { MarcadorDeCenario } from './documento'

/** O marcador é a identidade estável do objetivo. A propriedade já viaja nos dois
 * formatos de cena compilada, mesmo quando a representação visual é agrupada. */
export const CHAVE_REGRA = 'molda.regra.v1'
export const EVENTOS_REGRA = ['chegar', 'usar'] as const
export type EventoRegra = (typeof EVENTOS_REGRA)[number]
type Marca = { id: string; propriedades?: Record<string, unknown> | undefined }

export function eventoDoMarcador(m: Marca): EventoRegra | undefined {
  const evento = m.propriedades?.[CHAVE_REGRA]
  if (evento === undefined || evento === 'chegar' || evento === 'usar') return evento
  throw new Error(`Evento de jogo inválido no marcador ${m.id}`)
}

export function comEvento(m: MarcadorDeCenario, evento: EventoRegra | null): MarcadorDeCenario {
  const { propriedades, ...resto } = m
  const novas = { ...propriedades }
  if (evento === null) delete novas[CHAVE_REGRA]
  else novas[CHAVE_REGRA] = evento
  return Object.keys(novas).length ? { ...resto, propriedades: novas } : resto
}

/** Leitor puro. O controlador do jogo confirma a chegada ou o uso e envia o evento.
 * O estado da tentativa e os prêmios pertencem ao jogo, nunca ao documento. */
export function lerRegras(marcadores: readonly Marca[]) {
  const porId = new Map<string, EventoRegra>()
  for (const m of marcadores) {
    const evento = eventoDoMarcador(m)
    if (!evento) continue
    if (porId.has(m.id)) throw new Error(`Objetivo duplicado: ${m.id}`)
    porId.set(m.id, evento)
  }
  return {
    objetivos: Array.from(porId, ([id, evento]) => ({ id, evento })),
    atende: (id: string, evento: EventoRegra) => porId.has(id) && porId.get(id) === evento,
  }
}
