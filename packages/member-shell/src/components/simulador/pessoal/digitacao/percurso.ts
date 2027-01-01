import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { z } from 'zod'
import {
  datasDePratica,
  diaSchema,
  type Historico,
  historicoSchema,
  registroSchema,
  vazio,
} from './historico'
import { toquesPorMinuto } from './ritmo'

const faixaSchema = historicoSchema.omit({ sessao: true }).extend({
  inicio: diaSchema.nullable(),
  dias: z.array(diaSchema).max(36525),
  referencias: z.partialRecord(z.enum(['abnt2', 'tela']), z.array(registroSchema).max(20)),
})
export const percursoSchema = z.strictObject({
  versao: z.literal(1),
  faixas: z.partialRecord(z.enum(AGE_BANDS), faixaSchema),
})
export type Percurso = z.infer<typeof percursoSchema>
export type RegistrosDaFaixa = z.infer<typeof faixaSchema>
type Registro = Historico['registros'][number]

export const percursoVazio: Percurso = { versao: 1, faixas: {} }

const diaMaisAntigo = (...datas: Array<string | null | undefined>) =>
  datas.filter((d): d is string => !!d).sort()[0] ?? null

function ordem(a: Registro, b: Registro) {
  return (a.instante ?? a.dia).localeCompare(b.instante ?? b.dia) || a.id.localeCompare(b.id)
}

function unirRegistros(a: readonly Registro[], b: readonly Registro[]) {
  const registros = new Map(a.map((r) => [r.id, r]))
  // Uma rodada já recebida mantém a data e os valores originalmente confirmados.
  for (const item of b) if (!registros.has(item.id)) registros.set(item.id, item)
  return [...registros.values()].sort(ordem)
}

function unirFaixa(a: RegistrosDaFaixa, b: RegistrosDaFaixa): RegistrosDaFaixa {
  const visitas = { ...a.visitas }
  for (const [i, dia] of Object.entries(b.visitas)) {
    if (dia && (!visitas[i] || dia < visitas[i]!)) visitas[i] = dia
  }
  const referencias: RegistrosDaFaixa['referencias'] = {}
  for (const modo of ['abnt2', 'tela'] as const) {
    const medidas = unirRegistros(a.referencias[modo] ?? [], b.referencias[modo] ?? [])
    if (medidas.length)
      referencias[modo] = medidas.length > 20 ? [medidas[0]!, ...medidas.slice(-19)] : medidas
  }
  return {
    inicio: diaMaisAntigo(a.inicio, b.inicio),
    dias: [...new Set([...a.dias, ...b.dias])].sort(),
    visitas,
    registros: unirRegistros(a.registros, b.registros).slice(-90),
    classicas: [...new Set([...a.classicas, ...b.classicas])].sort(),
    referencias,
  }
}

export function unirPercursos(a: Percurso, b: Percurso): Percurso {
  const faixas: Percurso['faixas'] = {}
  for (const faixa of AGE_BANDS) {
    const externa = b.faixas[faixa]
    const existente = a.faixas[faixa]
    if (externa && existente) faixas[faixa] = unirFaixa(existente, externa)
    else if (externa) faixas[faixa] = externa
    else if (existente) faixas[faixa] = existente
  }
  return { versao: 1, faixas }
}

export function guardarFaixa(p: Percurso, faixa: AgeBand, h: Historico, inicio?: string): Percurso {
  const dias = [...datasDePratica(h)].sort()
  const referencias: RegistrosDaFaixa['referencias'] = {}
  for (const r of h.registros) {
    if (r.referencia && toquesPorMinuto(r) !== null) {
      const atual = referencias[r.referencia] ?? []
      atual.push(r)
      referencias[r.referencia] = atual.length > 20 ? [atual[0]!, ...atual.slice(-19)] : atual
    }
  }
  return unirPercursos(p, {
    versao: 1,
    faixas: {
      [faixa]: {
        inicio: diaMaisAntigo(inicio, dias[0]),
        dias,
        visitas: h.visitas,
        registros: h.registros,
        classicas: h.classicas,
        referencias,
      },
    },
  })
}

export function abrirFaixa(p: Percurso, faixa: AgeBand, local: Historico | null): Historico {
  const atual = p.faixas[faixa]
  if (!atual) return local ?? vazio
  const { visitas, registros, classicas } = atual
  const sessao = local?.sessao ?? null
  return {
    visitas,
    registros,
    classicas,
    sessao: sessao && !visitas[sessao.visita] ? sessao : null,
  }
}

export function inicioDoPercurso(p: Percurso) {
  return (
    AGE_BANDS.flatMap((faixa) => {
      const inicio = p.faixas[faixa]?.inicio
      return inicio ? [{ faixa, inicio }] : []
    }).sort((a, b) => a.inicio.localeCompare(b.inicio))[0] ?? null
  )
}

export function lerPercurso(chave: string): Percurso {
  try {
    const valor = percursoSchema.safeParse(JSON.parse(localStorage.getItem(chave) ?? 'null'))
    return valor.success ? valor.data : percursoVazio
  } catch {
    return percursoVazio
  }
}

export function salvarPercurso(chave: string, p: Percurso) {
  try {
    localStorage.setItem(chave, JSON.stringify(p))
    return true
  } catch {
    return false
  }
}
