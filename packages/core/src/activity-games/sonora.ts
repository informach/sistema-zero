import { z } from 'zod'
import { AGE_BANDS, type AgeBand } from '../age-bands/vocabulary'
import { defineExplorador, xexplanation, xid, xint, xnotYet, xok, xunique } from './explorador/base'

// O mesmo limite vale para o editor livre, a resposta retomada e a conferência no servidor.
export const SONORA = {
  faisca: { nome: 'Faísca', sequencia: 8, partes: 1, baixo: false, mixagem: false },
  explorador: { nome: 'Explorador', sequencia: 12, partes: 1, baixo: false, mixagem: false },
  construtor: { nome: 'Construtor', sequencia: 0, partes: 1, baixo: false, mixagem: false },
  inventor: { nome: 'Inventor', sequencia: 0, partes: 2, baixo: false, mixagem: false },
  arquiteto: { nome: 'Arquiteto', sequencia: 0, partes: 3, baixo: true, mixagem: false },
  visionario: { nome: 'Visionário', sequencia: 0, partes: 4, baixo: true, mixagem: true },
  realizador: { nome: 'Realizador', sequencia: 0, partes: 8, baixo: true, mixagem: true },
} as const satisfies Record<AgeBand, unknown>
const mechanic = z.literal('sonora')
const pistas = ['mel', 'bat', 'fx', 'bass'] as const
const casas = (linhas: number) =>
  z
    .array(xint(0, 127).refine((n) => n % 8 < linhas))
    .max(16 * linhas)
    .refine(xunique)
const parte = z.strictObject({
  mel: casas(8),
  bat: casas(6),
  fx: casas(6),
  bass: casas(8),
  // As sequências antigas usam seq. A partir da primeira edição, as três pistas compartilham o relógio.
  camadas: z.literal(true).optional(),
  // Canal, casa de início e duração (articulação na sequência ou passos na grade).
  duracoes: z
    .array(z.tuple([z.union([z.literal(0), z.literal(3)]), xint(0, 127), xint(1, 16)]))
    .max(256)
    .optional(),
})
const toque = z.tuple([xint(0, 2), xint(0, 7)]).refine(([p, n]) => p === 0 || n < 6)
const efeito = z.strictObject({ altura: xint(-12, 12), dur: xint(40, 200), eco: xint(0, 100) })
export const arranjoSchema = z.strictObject({
  bpm: xint(48, 200),
  som: xint(0, 3),
  seq: z.array(toque).max(12),
  partes: z.array(parte).min(1).max(8),
  fx: z.array(efeito).length(6),
  vol: z.array(xint(0, 100)).length(4),
  pan: z.array(xint(-100, 100)).length(4),
  mudo: z.array(z.boolean()).length(4),
  solo: xint(-1, 3),
  swing: xint(0, 42),
})
export type Arranjo = z.infer<typeof arranjoSchema>
export function novoArranjo(band: AgeBand): Arranjo {
  const faixa = SONORA[band]
  return {
    bpm: faixa.sequencia ? 100 : faixa.baixo ? 116 : 108,
    som: 0,
    seq: [],
    partes: [{ mel: [], bat: [], fx: [], bass: [] }],
    vol: [79, 57, 60, 52],
    pan: [0, 0, 0, 0],
    mudo: [false, false, false, false],
    solo: -1,
    fx: Array.from({ length: 6 }, () => ({ altura: 0, dur: 100, eco: 0 })),
    swing: 0,
  }
}
function parteValida(p: Arranjo['partes'][number], limite: number) {
  if (p.camadas && !limite) return false
  if (limite) {
    for (const k of pistas) {
      const tempos = p[k].map((x) => x >> 3)
      if ((!p.camadas && tempos.length) || tempos.some((t) => t >= limite) || !xunique(tempos))
        return false
    }
  }
  const vistos = new Set<number>()
  for (const [c, x, d] of p.duracoes ?? []) {
    const notas = p[c === 0 ? 'mel' : 'bass']
    const chave = c * 128 + x
    if (vistos.has(chave) || !notas.includes(x)) return false
    vistos.add(chave)
    if (limite) {
      if (d > 3 || (limite === 8 && d === 2)) return false
    } else if ((x >> 3) + d > 16 || notas.some((y) => y > x && y < x + d * 8 && y % 8 === x % 8))
      return false
  }
  return true
}
export function cabeNaFaixa(band: AgeBand, a: Arranjo) {
  const f = SONORA[band]
  if (a.seq.length > f.sequencia || a.partes.length > f.partes) return false
  if (a.partes.some((p) => !parteValida(p, f.sequencia) || (p.camadas && a.seq.length)))
    return false
  if (!f.baixo && a.partes.some((p) => p.bass.length)) return false
  if (
    !f.mixagem &&
    (a.solo !== -1 ||
      a.mudo.some(Boolean) ||
      a.pan.some(Boolean) ||
      a.swing ||
      a.vol.join() !== '79,57,60,52')
  )
    return false
  if (
    f.sequencia &&
    (![72, 100, 132].includes(a.bpm) || a.fx.some((e) => e.altura || e.eco || e.dur !== 100))
  )
    return false
  return true
}
// O editor e o verificador do envio aceitam exatamente o mesmo documento.
const musicaSonora = arranjoSchema
  .extend({
    id: z.string().regex(/^[a-z0-9-]{1,64}$/),
    nome: z.string().min(1).max(120),
    band: z.enum(AGE_BANDS),
  })
  .refine((p) => cabeNaFaixa(p.band, p))
export const documentoSonora = z
  .strictObject({
    v: z.literal(1),
    musica: musicaSonora,
    versoes: z
      .array(
        z.strictObject({
          data: z.number().int().nonnegative(),
          p: musicaSonora,
        }),
      )
      .max(12),
  })
  .refine(({ musica, versoes }) =>
    versoes.every(({ p }) => p.id === musica.id && p.band === musica.band),
  )
export const sonoraConfig = z
  .strictObject({
    mechanic,
    card: z.never().optional(),
    id: xid,
    band: z.enum(AGE_BANDS),
    objetivo: z.enum(['livre', 'melodia', 'ritmo', 'efeitos', 'camadas']),
    minimo: xint(1, 16),
  })
  .readonly()
export const sonoraPlay = z.strictObject({ mechanic, id: xid, arranjo: arranjoSchema }).readonly()
export const sonoraSolution = z
  .strictObject({ mechanic, card: z.never().optional(), explanation: xexplanation })
  .readonly()

// Uma coluna conta uma vez, mesmo num acorde. Pistas que não soam não cumprem o pedido.
function contar(band: AgeBand, a: Arranjo) {
  const canais = new Set<number>()
  const tempos = new Set<number>()
  const porPista = pistas.map(() => new Set<number>())
  function marcar(i: number, t: number) {
    canais.add(i)
    tempos.add(t)
    porPista[i]?.add(t)
  }
  if (SONORA[band].sequencia && !a.partes[0]?.camadas)
    a.seq.forEach(([i], t) => {
      marcar(i, t)
    })
  else
    a.partes.forEach((p, j) => {
      for (const [i, k] of pistas.entries()) {
        if (a.mudo[i] || !a.vol[i] || (a.solo !== -1 && a.solo !== i)) continue
        for (const x of p[k]) marcar(i, 16 * j + Math.floor(x / 8))
      }
    })
  return {
    canais: canais.size,
    tempos: tempos.size,
    melodia: porPista[0]?.size ?? 0,
    ritmo: porPista[1]?.size ?? 0,
    efeitos: porPista[2]?.size ?? 0,
  }
}
export const sonoraLogica = defineExplorador(
  { config: sonoraConfig, play: sonoraPlay, solution: sonoraSolution },
  {
    label: 'Sonora',
    guide: {
      skill: 'Combinar timbres, ritmo e melodia.',
      home: 'Ouçam juntos e experimentem mudar um som.',
    },
    configIssue(c) {
      if (c.minimo > (SONORA[c.band].sequencia || 16))
        return [['minimo'], 'A sequência não tem tantos passos.']
      return null
    },
    initialPlay: (c) => ({ mechanic: 'sonora', id: c.id, arranjo: novoArranjo(c.band) }),
    playIssue: (c, p) =>
      p.id !== c.id || !cabeNaFaixa(c.band, p.arranjo)
        ? 'Composição incompatível com esta atividade.'
        : null,
    hasCheckButton: () => true,
    answered: (c, p) => contar(c.band, p.arranjo).tempos > 0,
    evaluate(c, s, p) {
      const n = contar(c.band, p.arranjo)
      const resumo = n.tempos === 1 ? 'Um passo com som.' : `${n.tempos} passos com som.`
      if (c.objetivo === 'camadas' && n.canais < 2)
        return xnotYet('Combine dois tipos de som, como melodia e ritmo.', resumo)
      const qual = c.objetivo === 'camadas' || c.objetivo === 'livre' ? 'tempos' : c.objetivo
      const faltam = c.minimo - n[qual]
      if (faltam > 0) {
        const onde = {
          melodia: 'na melodia',
          ritmo: 'no ritmo',
          efeitos: 'nos efeitos',
          tempos: 'na sua música',
        }[qual]
        return xnotYet(
          `Inclua som em mais ${faltam}${faltam === 1 ? ' passo ' : ' passos '}${onde}.`,
          resumo,
        )
      }
      return xok(s.explanation, resumo)
    },
  },
)
