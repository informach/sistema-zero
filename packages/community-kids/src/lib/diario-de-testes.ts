import { z } from 'zod'

/**
 * O diário de testes do Inventor (proposta visual de 11/12/2026, pranchas P1, P5–P7 e P13): cada
 * investigação guarda o caso que falha, o que a criança esperava, a hipótese (com o rótulo Sei,
 * Suponho ou Vou verificar), a mudança feita e o resultado. O guia pede registrar o caso que falhou,
 * a mudança e o resultado.
 *
 * ⚠️ Fica SÓ NESTE APARELHO (como a previsão e o "o que aprendi" do Construtor): dado novo da criança
 * na conta pede tabela coberta pela exclusão, pela junção de perfis e pelo inventário, e isso é uma
 * decisão à parte (ver `docs/implantacao/inventor-visual/README.md`). A chave é por perfil.
 */

export const ROTULOS = ['sei', 'suponho', 'vou-verificar'] as const
export type Rotulo = (typeof ROTULOS)[number]
export const ROTULO_TEXTO: Readonly<Record<Rotulo, string>> = {
  sei: 'Sei',
  suponho: 'Suponho',
  'vou-verificar': 'Vou verificar',
}

export const ESTADOS = ['aberta', 'confirmada', 'ainda-nao'] as const
export type EstadoDaHipotese = (typeof ESTADOS)[number]
export const ESTADO_TEXTO: Readonly<Record<EstadoDaHipotese, string>> = {
  aberta: 'Em aberto',
  confirmada: 'Confirmada',
  'ainda-nao': 'Ainda não',
}

/** O limite de cada campo: o mesmo dos textos curtos da criança no Construtor. */
export const CAMPO_MAX = 280
/** Quantas entradas o aparelho guarda (as mais novas ficam). */
export const DIARIO_MAX = 60

const texto = z.string().max(CAMPO_MAX)

export const EntradaDoDiarioSchema = z.object({
  id: z.string().min(1).max(80),
  /** ISO 8601 de quando a entrada foi criada ou atualizada. */
  quando: z.string().min(1).max(40),
  /** O título da aula ou do projeto onde a investigação aconteceu. */
  onde: texto,
  /** O endereço para voltar à investigação (aula ou projeto). */
  href: z.string().max(400).optional(),
  caso: texto,
  esperava: texto,
  hipotese: texto,
  rotulo: z.enum(ROTULOS),
  mudanca: texto,
  resultado: texto,
  estado: z.enum(ESTADOS),
})
export type EntradaDoDiario = z.infer<typeof EntradaDoDiarioSchema>

export function chaveDoDiario(viewerId: string | null | undefined): string | null {
  return viewerId ? `sz:diario:${viewerId}` : null
}

/** Lê o diário guardado; entradas que não batem com o formato são descartadas, nunca consertadas. */
export function lerDiario(storage: Pick<Storage, 'getItem'> | null, chave: string | null) {
  if (!storage || !chave) return [] as EntradaDoDiario[]
  let bruto: unknown
  try {
    bruto = JSON.parse(storage.getItem(chave) ?? '[]')
  } catch {
    return []
  }
  if (!Array.isArray(bruto)) return []
  return bruto
    .flatMap((item) => {
      const lido = EntradaDoDiarioSchema.safeParse(item)
      return lido.success ? [lido.data] : []
    })
    .sort((a, b) => b.quando.localeCompare(a.quando))
}

/** Grava (ou atualiza pelo id) uma entrada e devolve o diário novo, das mais novas às mais velhas. */
export function gravarNoDiario(
  storage: Pick<Storage, 'getItem' | 'setItem'> | null,
  chave: string | null,
  entrada: EntradaDoDiario,
): EntradaDoDiario[] {
  const valida = EntradaDoDiarioSchema.parse(entrada)
  const antes = lerDiario(storage, chave).filter((item) => item.id !== valida.id)
  const depois = [valida, ...antes]
    .sort((a, b) => b.quando.localeCompare(a.quando))
    .slice(0, DIARIO_MAX)
  if (storage && chave) {
    try {
      storage.setItem(chave, JSON.stringify(depois))
    } catch {
      // Aparelho sem espaço ou em modo privado: a investigação continua na tela.
    }
  }
  return depois
}

/** A hipótese em aberto mais recente (a que o Início mostra na retomada). */
export function hipoteseEmAberto(diario: readonly EntradaDoDiario[]): EntradaDoDiario | null {
  return diario.find((item) => item.estado === 'aberta' && item.hipotese.trim()) ?? null
}

/** Os números do Meu espaço: testes registrados e hipóteses confirmadas. */
export function numerosDoDiario(diario: readonly EntradaDoDiario[]) {
  return {
    testes: diario.filter((item) => item.estado !== 'aberta').length,
    confirmadas: diario.filter((item) => item.estado === 'confirmada').length,
  }
}
