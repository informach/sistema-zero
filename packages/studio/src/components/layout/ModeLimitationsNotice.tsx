import type { JSX } from 'react'
import { useMemo } from 'react'
import type { ExtraFile } from '#core'
import { countAdvancedIR } from '#ir'
import { AvisoDaArea } from '#ui'
import { javaScriptProject } from '../../core/editableProject'
import { useProjectStore } from '../../state/projectStore'

const EMPTY_EXTRAS: ExtraFile[] = []
const MAX_NAMES = 3

/**
 * Aviso fino mostrado no topo dos modos Blocos e Ponte quando o projeto tem
 * conteúdo que esses modos NÃO representam como blocos granulares:
 * - arquivos extras (além dos 3 canônicos), que só são editáveis no Código;
 * - trechos "Código avançado" na IR (sem bloco próprio ainda).
 *
 * Nada é bloqueado nem perdido — o aviso só deixa explícito o que ficou só no
 * Código (decisão de produto: degradar + avisar). Retorna `null` quando o
 * projeto é totalmente representável.
 */
export function ModeLimitationsNotice(): JSX.Element | null {
  const extraFiles = useProjectStore(
    (s) => javaScriptProject(s.project)?.extraFiles ?? EMPTY_EXTRAS,
  )
  const ir = useProjectStore((s) => javaScriptProject(s.project)?.ir ?? null)
  const advancedCount = useMemo(() => (ir ? countAdvancedIR(ir) : 0), [ir])

  const hasExtras = extraFiles.length > 0
  if (!hasExtras && advancedCount === 0) return null

  return (
    <AvisoDaArea>
      <strong>Só no Código.</strong>{' '}
      {hasExtras ? (
        <span>
          {extraFiles.length} arquivo(s) extra(s) ({formatNames(extraFiles)}) aparecem e são
          editáveis só no modo Código. Eles continuam guardados.{' '}
        </span>
      ) : null}
      {advancedCount > 0 ? (
        <span>
          {advancedCount} trecho(s) viraram blocos “Código avançado” (ainda sem bloco próprio).
        </span>
      ) : null}
    </AvisoDaArea>
  )
}

function formatNames(files: ExtraFile[]): string {
  const names = files.map((f) => f.name)
  if (names.length <= MAX_NAMES) return names.join(', ')
  return `${names.slice(0, MAX_NAMES).join(', ')} +${names.length - MAX_NAMES}`
}
