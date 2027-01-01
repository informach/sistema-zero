import { z } from 'zod'
import { totalDeVisitas } from './licoes'

const diaSchema = z.iso.date()
const visitaSchema = z.number().int().min(0).lt(totalDeVisitas)
const entradaSchema = z.enum(['teclado', 'tela', 'mista', 'campo'])
const contagem = z.number().int().min(0).max(500)
const medidaSchema = z.strictObject({
  entrada: entradaSchema,
  alvos: contagem,
  dePrimeira: contagem.nullable(),
  erros: z.record(z.string().length(1), contagem),
  ritmo: z.number().int().positive().max(500).optional(),
  comDica: z.boolean(),
})
const registroSchema = medidaSchema.extend({
  id: z.string().max(80),
  dia: diaSchema,
})
const sessaoSchema = z.strictObject({
  visita: visitaSchema,
  etapa: z.union([z.literal(1), z.literal(2)]),
})
const historicoSchema = z.strictObject({
  visitas: z.partialRecord(z.string().regex(/^(?:[0-9]|[1-5][0-9])$/), diaSchema),
  registros: z.array(registroSchema).max(90),
  sessao: sessaoSchema.nullable(),
  classicas: z.array(z.string().regex(/^[0-3]-[0-2]$/)).max(12),
})

export type Medida = z.infer<typeof medidaSchema>
export type Historico = z.infer<typeof historicoSchema>

export const vazio: Historico = { visitas: {}, registros: [], sessao: null, classicas: [] }

export function hoje(data = new Date()) {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

export function ler(chave: string): Historico | null {
  try {
    const dados = localStorage.getItem(chave)
    if (!dados) return null
    const leitura = historicoSchema.safeParse(JSON.parse(dados))
    return leitura.success ? leitura.data : null
  } catch {
    return null
  }
}

export function salvar(chave: string, dados: Historico) {
  try {
    localStorage.setItem(chave, JSON.stringify(dados))
    return true
  } catch {
    return false // A prática continua na janela.
  }
}

export function proximaVisita({ visitas }: Historico) {
  for (let visita = 0; visita < totalDeVisitas; visita++) {
    if (!visitas[visita]) return visita
  }
  return null
}

export function concluir(
  historico: Historico,
  resultado: { medida: Medida; id: string; dia: string; visita?: number; classica?: string },
) {
  const { medida, id, dia, visita, classica } = resultado
  return {
    visitas:
      visita === undefined || historico.visitas[visita]
        ? historico.visitas
        : { ...historico.visitas, [visita]: dia },
    sessao: historico.sessao?.visita === visita ? null : historico.sessao,
    classicas: classica ? [...new Set([...historico.classicas, classica])] : historico.classicas,
    registros: [...historico.registros.filter((r) => r.id !== id), { ...medida, id, dia }].slice(
      -90,
    ),
  }
}

/** Conta dias com dificuldade, para uma tentativa isolada não dominar a próxima lição. */
export function teclasParaRever({ registros }: Historico) {
  const diasPorTecla = new Map<string, Set<string>>()
  for (const registro of registros.slice(-30)) {
    for (const [tecla, erros] of Object.entries(registro.erros)) {
      if (tecla === ' ' || !erros) continue
      const dias = diasPorTecla.get(tecla) ?? new Set<string>()
      dias.add(registro.dia)
      diasPorTecla.set(tecla, dias)
    }
  }
  return [...diasPorTecla.entries()]
    .filter(([, dias]) => dias.size >= 2)
    .sort((a, b) => b[1].size - a[1].size)
    .slice(0, 3)
    .map(([tecla]) => tecla)
}

export function datasDePratica({ visitas, registros }: Historico) {
  return new Set([...Object.values(visitas), ...registros.map(({ dia }) => dia)])
}
