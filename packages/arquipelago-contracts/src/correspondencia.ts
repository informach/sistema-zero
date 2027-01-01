import { z } from 'zod'

export const oficinasDoNico = ['vento', 'cais'] as const
export type OficinaDoNico = (typeof oficinasDoNico)[number]
const faixa = z.enum([
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
])
type Faixa = z.infer<typeof faixa>
const valores = z.tuple([z.int().min(0).max(2), z.int().min(0).max(2), z.int().min(0).max(2)])
export type Placas = z.infer<typeof valores>
const ensaio = z.strictObject({ faixa, placas: z.tuple([valores, valores]) })
const ficha = z.strictObject({
  primeira: ensaio.optional(),
  rascunho: ensaio.extend({ aprovados: z.int().min(0).max(3) }).optional(),
  entrega: ensaio.optional(),
})
export type FichaCorrespondencia = z.infer<typeof ficha>
export type Rascunho = NonNullable<FichaCorrespondencia['rascunho']>

export const CorrespondenciaSchema = z
  .strictObject({
    versao: z.literal(1),
    vento: ficha.optional(),
    cais: ficha.optional(),
  })
  .superRefine((registro, ctx) => {
    for (const oficina of oficinasDoNico) {
      const f = registro[oficina]
      if (!f) continue
      if (f.entrega && (!f.primeira || !entregaValida(oficina, f.entrega))) {
        ctx.addIssue({
          code: 'custom',
          path: [oficina, 'entrega'],
          message: 'Teste as condições da oficina antes de concluir.',
        })
      }
      if (f.rascunho) {
        const { aprovados, faixa, placas } = f.rascunho
        const rodadas = condicoes(oficina, faixa)
        if (
          aprovados > rodadas ||
          placas.slice(0, aprovados).some((p, i) => testar(oficina, faixa, p, i).falha !== null)
        ) {
          ctx.addIssue({
            code: 'custom',
            path: [oficina, 'rascunho'],
            message: 'O rascunho contém teste incompatível com as placas.',
          })
        }
      }
    }
  })
export type Correspondencia = z.infer<typeof CorrespondenciaSchema>

const faixas = faixa.options
export function quantidade(f: Faixa) {
  return Math.min(3, 1 + faixas.indexOf(f))
}
export function condicoes(oficina: OficinaDoNico, f: Faixa) {
  return oficina === 'vento' && faixas.indexOf(f) >= 4 ? 2 : 1
}
export function rumoDoVento(f: Faixa, teste: number): Placas {
  if (!teste) return [0, 2, 1]
  return f === 'realizador' ? [2, 0, 2] : [2, 1, 0]
}

export const outroPier: Placas = [1, 2, 0]
export const sinalDeNico: Placas = [0, 1, 2]
export function testar(oficina: OficinaDoNico, f: Faixa, placas: Placas, condicao: number) {
  const n = quantidade(f)
  if (oficina === 'vento') {
    const modelo = rumoDoVento(f, condicao)
    const falha = placas.slice(0, n).findIndex((v, j) => v !== modelo[j])
    return { falha: falha < 0 ? null : falha, oculto: null }
  }
  // Os primeiros perfis reproduzem a mensagem. Os mais velhos criam qualquer
  // código que identifique o píer de Nico mesmo sem um dos sinais.
  if (faixas.indexOf(f) < 4) {
    const falha = placas.slice(0, n).findIndex((v, j) => v !== sinalDeNico[j])
    return { falha: falha < 0 ? null : falha, oculto: null }
  }
  const ocultos = f === 'arquiteto' ? [1] : [0, 1, 2]
  const distancia = placas.filter((v, i) => v !== outroPier[i]).length
  for (const oculto of ocultos) {
    if (placas.every((v, i) => i === oculto || v === outroPier[i])) {
      return { falha: (oculto + 1) % 3, oculto }
    }
  }
  return {
    falha: distancia < 2 ? placas.findIndex((v, i) => v === outroPier[i]) : null,
    oculto: null,
  }
}

export function entregaValida(oficina: OficinaDoNico, entrega: z.infer<typeof ensaio>) {
  return entrega.placas
    .slice(0, condicoes(oficina, entrega.faixa))
    .every((p, i) => testar(oficina, entrega.faixa, p, i).falha === null)
}

export function iniciarRascunho(oficina: OficinaDoNico, f: Faixa): Rascunho {
  const iniciais: Placas =
    f === 'inventor'
      ? oficina === 'vento'
        ? [0, 0, 1]
        : [0, 0, 2]
      : oficina === 'vento'
        ? [1, 1, 1]
        : [1, 2, 0]
  return { faixa: f, placas: [iniciais, [1, 1, 1]], aprovados: 0 }
}
