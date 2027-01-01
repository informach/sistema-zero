import { z } from 'zod'

const faixa = z.enum([
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
])
export const suportes = ['curva', 'retorno', 'recuo', 'sombra'] as const
export const lados = ['mirante', 'moinho'] as const
export type Suporte = (typeof suportes)[number]
export type Lado = (typeof lados)[number]

export const tarefaDoRecanto = {
  faisca: {
    luzes: ['curva'],
    vistas: ['mirante'],
    pedido: 'Pendure a luz no gancho da curva. Depois, veja a luz do lado do Mirante.',
    pista: 'Procure a placa com a estrela, perto da entrada da curva.',
  },
  explorador: {
    luzes: ['retorno'],
    vistas: ['moinho'],
    pedido: 'Encontre o gancho com a seta de volta. Confira a luz chegando do Moinho.',
    pista: 'Siga a trilha até a segunda abertura na estrada. A seta indica o gancho de volta.',
  },
  construtor: {
    luzes: ['curva', 'retorno'],
    vistas: ['mirante'],
    pedido:
      'Marque a curva e a saída. Volte pela entrada do Mirante para testar as duas referências.',
    pista: 'Use a estrela da curva e a seta de volta.',
  },
  inventor: {
    luzes: ['curva', 'retorno'],
    vistas: ['mirante', 'moinho'],
    pedido:
      'Uma luz ficou atrás da mesa. Tire-a de lá, sinalize as duas entradas e teste pelos dois lados.',
    pista:
      'A curva e a saída são marcos da estrada. Debaixo da copa, a placa do gancho tem uma folha.',
  },
  arquiteto: {
    luzes: ['curva', 'retorno', 'recuo'],
    vistas: ['mirante', 'moinho'],
    pedido:
      'Marque as duas entradas e o recuo onde as pessoas param. Confira a sequência nos dois sentidos.',
    pista: 'A estrela e a seta marcam as entradas. O círculo fica no recuo, junto à mesa.',
  },
  visionario: {
    luzes: ['curva', 'retorno', 'recuo'],
    vistas: ['mirante', 'moinho'],
    pedido:
      'Use o formato das placas para marcar entradas e ponto de encontro. Faça a conferência pelos dois lados.',
    pista:
      'A estrela, a seta e o círculo podem ser reconhecidos pelo contorno. A folha fica atrás da mesa.',
  },
  realizador: {
    luzes: ['curva', 'retorno', 'recuo'],
    vistas: ['mirante', 'moinho'],
    pedido:
      'Prepare uma sinalização que funcione nos dois sentidos. Compare a ordem dos marcos na ida e na volta e guarde o roteiro.',
    pista:
      'Saindo do Mirante, a estrela vem antes do círculo. No sentido do Moinho, a seta é a primeira.',
  },
} as const satisfies Record<
  z.infer<typeof faixa>,
  {
    luzes: readonly Suporte[]
    vistas: readonly Lado[]
    pedido: string
    pista: string
  }
>

const montagem = z.strictObject({
  faixa,
  luzes: z.array(z.enum(suportes)).max(3),
  vistas: z.array(z.enum(lados)).max(2),
})
export type RascunhoRecanto = z.infer<typeof montagem>
export function luzesCorretas({ faixa, luzes }: RascunhoRecanto) {
  const esperadas: readonly Suporte[] = tarefaDoRecanto[faixa].luzes
  return luzes.length === esperadas.length && esperadas.every((id) => luzes.includes(id))
}
export function concluiuRecanto(r: RascunhoRecanto) {
  const esperadas: readonly Lado[] = tarefaDoRecanto[r.faixa].vistas
  return luzesCorretas(r) && esperadas.every((id) => r.vistas.includes(id))
}
const Rascunho = montagem.refine((r) => {
  const esperadas: readonly Lado[] = tarefaDoRecanto[r.faixa].vistas
  return (
    new Set(r.luzes).size === r.luzes.length &&
    new Set(r.vistas).size === r.vistas.length &&
    r.vistas.every((id) => esperadas.includes(id)) &&
    (!r.vistas.length || luzesCorretas(r))
  )
}, 'Sinalização ou conferência inválida')

export const RecantoSchema = z
  .strictObject({
    versao: z.literal(1),
    rascunho: Rascunho.optional(),
    primeira: Rascunho.refine(concluiuRecanto, 'Faltam luzes ou uma vista da estrada').optional(),
    entrega: Rascunho.refine(concluiuRecanto, 'Faltam luzes ou uma vista da estrada').optional(),
  })
  .refine((r) => !!r.rascunho || !!r.entrega, 'O recanto precisa de um registro')
export type ProgressoRecanto = z.infer<typeof RecantoSchema>
