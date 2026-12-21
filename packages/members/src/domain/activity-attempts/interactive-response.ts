import {
  ActivityInteractionMarksSchema,
  ActivityInteractionReviewSchema,
  ActivityInteractionStateSchema,
  ActivityInteractionSupportSchema,
} from '@sistemazero/core/activity-interactions'
import { ValidationError } from '@sistemazero/core/errors'
import { z } from 'zod'

/**
 * Resposta observável de uma etapa interativa, sem gabarito nem inferência sobre o estudante.
 * O resultado e a ajuda ficam nas colunas da evidência; o conteúdo desta coluna é versionado.
 */
export const ActivityInteractionPayloadSchema = z
  .strictObject({
    version: z.literal(1),
    state: ActivityInteractionStateSchema,
    support: ActivityInteractionSupportSchema.optional(),
    feedback: z.string().max(4000),
    summary: z.string().max(4000),
    submitted: z.boolean().optional(),
    review: ActivityInteractionReviewSchema.optional(),
    marks: ActivityInteractionMarksSchema.optional(),
  })
  .readonly()

export type ActivityInteractionPayload = z.infer<typeof ActivityInteractionPayloadSchema>

/** Mesmo teto do CHECK participation_evidence_interaction_check, sobre jsonb::text. */
export const ACTIVITY_INTERACTION_PAYLOAD_MAX_BYTES = 128 * 1024

function numberTextBytes(value: number): number {
  // JSONB escreve números sem expoente. Por exemplo, 1e-7 ocupa 9 bytes (0.0000001),
  // e o menor número finito positivo do JS ocupa 326, embora o JSON compacto use só 6.
  const serialized = JSON.stringify(value)
  const [mantissa = '', exponent] = serialized.split('e')
  if (exponent === undefined) return serialized.length
  const sign = mantissa.startsWith('-') ? 1 : 0
  const unsigned = mantissa.slice(sign)
  const decimal = unsigned.indexOf('.')
  const digits = unsigned.replace('.', '')
  const position = (decimal === -1 ? unsigned.length : decimal) + Number(exponent)
  return (
    sign + (position <= 0 ? 2 - position + digits.length : Math.max(position, digits.length + 1))
  )
}

function assertPostgresText(value: string): void {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index)
    const high = code >= 0xd800 && code <= 0xdbff
    const next = value.charCodeAt(index + 1)
    if (
      code === 0 ||
      (high && !(next >= 0xdc00 && next <= 0xdfff)) ||
      (code >= 0xdc00 && code <= 0xdfff)
    )
      throw new ValidationError(
        'Há um caractere de texto que não pode ser guardado. Sua resposta continua nesta tela. Revise o texto ou peça ajuda à equipe.',
      )
    if (high) index++
  }
}

/**
 * Limite conservador da representação textual gravada pelo PostgreSQL: UTF-8 e escapes de
 * strings, espaços após vírgulas/dois-pontos e expansão de números em notação científica.
 * A ordem canônica das chaves do JSONB não altera o tamanho. Não transforma o conteúdo.
 */
export function activityInteractionPayloadJsonbBytes(payload: ActivityInteractionPayload): number {
  const encoder = new TextEncoder()
  const size = (value: unknown): number => {
    if (typeof value === 'number') return numberTextBytes(value)
    // JSON.stringify aceita NUL e substitutos isolados, mas jsonb não os representa.
    if (typeof value === 'string') assertPostgresText(value)
    if (Array.isArray(value))
      return (
        2 + Math.max(0, value.length - 1) * 2 + value.reduce((sum, item) => sum + size(item), 0)
      )
    if (value !== null && typeof value === 'object') {
      const entries = Object.entries(value).filter(([, item]) => item !== undefined)
      return (
        2 +
        Math.max(0, entries.length - 1) * 2 +
        entries.reduce((sum, [key, item]) => sum + size(key) + 2 + size(item), 0)
      )
    }
    return encoder.encode(JSON.stringify(value)).byteLength
  }
  return size(payload)
}

/** Só a gravação usa este guard: recibos antigos continuam com o schema de leitura existente. */
export function assertActivityInteractionPayloadSize(payload: ActivityInteractionPayload): void {
  if (activityInteractionPayloadJsonbBytes(payload) > ACTIVITY_INTERACTION_PAYLOAD_MAX_BYTES)
    throw new ValidationError(
      'A resposta e as referências desta atividade ultrapassam o tamanho permitido. Sua resposta continua nesta tela. Peça à equipe que revise a atividade antes de tentar novamente.',
    )
}

/** v13 (18/12/2026, Simulado do Arquiteto): o item c em três partes com a nota que a criança se
 * dá, e o método de conferir e as riscadas no apoio da resposta. v14 (18/12/2026, Simulado do
 * Visionário): as faixas da estimativa e os rótulos das partes do item c na questão, e a
 * estimativa, a consulta e o motivo de pular no apoio da resposta. v15 (19/12/2026, Simulado do
 * Realizador): o "Ler em partes" na questão, o "Onde isso aparece" na solução, o Investigue de dois
 * planos lineares e a calculadora no apoio da resposta. */
export const ACTIVITY_INTERACTION_EVALUATOR_RELEASE = 'activity-interactions-v15'
