import { useState } from 'react'
import {
  type Explicacao,
  explicacaoFeita,
  NOTAS_DO_ITEM,
  type NotaDoItem,
  type Simulado,
} from './modelo'
import type { NotasDaRevisao } from './modelo-arquiteto-telas'

/**
 * A nota que a pessoa se dá no item c da 2ª fase (10, 6, 2 ou 0), igual no Inventor e no Arquiteto.
 * Antes de entregar, ela vai com a resposta (`selfGrade`). Depois a prova já fechou: a nota mudada na
 * correção fica no aparelho. A conta e as frases do resultado são puras e moram no
 * `modelo-arquiteto-telas.tsx` (`resumoDosItensC` e `valeTreinarNoArquiteto`).
 */
const CHAVE = 'sz-simulado-notas:'
type NotasMudadas = Readonly<Record<string, NotaDoItem>>

function lerNotas(attemptId: string): NotasMudadas {
  try {
    const lidas = JSON.parse(globalThis.localStorage?.getItem(CHAVE + attemptId) ?? '{}') as Record<
      string,
      unknown
    > | null
    return Object.fromEntries(
      Object.entries(lidas ?? {}).filter((e): e is [string, NotaDoItem] =>
        (NOTAS_DO_ITEM as readonly unknown[]).includes(e[1]),
      ),
    )
  } catch {
    return {}
  }
}

/** A nota de cada passo: em branco vale 0; a mudada na correção vence a da prova; null = falta dar. */
export function notasDaRevisao(
  simulado: Simulado,
  explicacoes: readonly (Explicacao | null | undefined)[],
  mudadas: NotasMudadas,
): NotasDaRevisao {
  return simulado.questoes.map((q, i) => {
    if (q.tipo !== 'explicacao') return null
    if (!explicacaoFeita(explicacoes[i])) return 0
    return mudadas[q.stepId] ?? explicacoes[i]?.nota ?? null
  })
}

/** As notas de agora e o `mudar` da correção, que também guarda no aparelho. */
export function useNotasDaRevisao(
  attemptId: string,
  simulado: Simulado,
  explicacoes: readonly (Explicacao | null | undefined)[],
) {
  const [mudadas, setMudadas] = useState<NotasMudadas>(() => lerNotas(attemptId))
  const mudar = (stepId: string, nota: NotaDoItem) => {
    const proximas = { ...mudadas, [stepId]: nota }
    setMudadas(proximas)
    try {
      globalThis.localStorage?.setItem(CHAVE + attemptId, JSON.stringify(proximas))
    } catch {
      // Sem armazenamento (modo privado): a nota vale até sair.
    }
  }
  return { notas: notasDaRevisao(simulado, explicacoes, mudadas), mudar }
}
