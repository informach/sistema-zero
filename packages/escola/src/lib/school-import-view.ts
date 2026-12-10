import {
  SCHOOL_IMPORT_ROW_OUTCOME_LABELS,
  type SchoolImportBatchView,
  type SchoolImportRowView,
} from '@sistemazero/core/institutions'

/**
 * As contas e as frases da prévia da planilha (G8). Puro: a tela e os testes leem daqui.
 */

export interface ImportCounts {
  ready: number
  noEmail: number
  already: number
  fix: number
}

/** "Para corrigir": o que não entra até a planilha ser corrigida ou ganhar lugar. */
export function needsAttention(row: Pick<SchoolImportRowView, 'outcome'>): boolean {
  return row.outcome !== 'ok' && row.outcome !== 'ja_existe'
}

export function importCounts(batch: Pick<SchoolImportBatchView, 'rows'>): ImportCounts {
  const out: ImportCounts = { ready: 0, noEmail: 0, already: 0, fix: 0 }
  for (const row of batch.rows) {
    if (row.outcome === 'ok') {
      out.ready += 1
      if (!row.guardianEmail) out.noEmail += 1
    } else if (row.outcome === 'ja_existe') out.already += 1
    else out.fix += 1
  }
  return out
}

/** O que vai acontecer com a linha: o selo (com texto) e a frase de baixo. */
export function rowOutcome(row: SchoolImportRowView): {
  tone: 'ok' | 'wait' | 'bad' | 'mute'
  label: string
  note: string | null
} {
  if (row.outcome === 'ok')
    return row.guardianEmail
      ? {
          tone: 'ok',
          label: SCHOOL_IMPORT_ROW_OUTCOME_LABELS.ok,
          note: 'Entra na turma; o bilhete vai para a família.',
        }
      : {
          tone: 'wait',
          label: 'Perfil da escola',
          note: 'Estuda com o crachá. A família assume pelo bilhete.',
        }
  if (row.outcome === 'ja_existe')
    return { tone: 'mute', label: SCHOOL_IMPORT_ROW_OUTCOME_LABELS.ja_existe, note: row.message }
  return { tone: 'bad', label: SCHOOL_IMPORT_ROW_OUTCOME_LABELS[row.outcome], note: row.message }
}

/** A planilha modelo (CSV UTF-8 com BOM, separado por ponto e vírgula, como o Excel salva). */
export const SCHOOL_IMPORT_TEMPLATE = `\uFEFFnome;turma;nascimento;e-mail do responsável;matrícula\r\nAna Clara Ferreira;5º B;14/03/2016;familia.ferreira@email.com;12345\r\nBruno Tavares;5º B;21/08/2016;;12346\r\n`

export function templateHref(): string {
  return `data:text/csv;charset=utf-8,${encodeURIComponent(SCHOOL_IMPORT_TEMPLATE)}`
}
