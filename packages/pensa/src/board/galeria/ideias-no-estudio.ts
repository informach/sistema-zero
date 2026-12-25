import { useEffect, useState } from 'react'
import type { PensaHostAdapter } from '../../core/types'

/** As ideias que já têm um jogo no Estúdio deste aparelho. Sem resposta, nenhuma. */
export function useIdeiasNoEstudio(
  ideasInStudio: PensaHostAdapter['ideasInStudio'],
  ideias: readonly { id: string }[],
): ReadonlySet<string> {
  const [viraramJogo, setViraramJogo] = useState<ReadonlySet<string>>(() => new Set())
  const ids = ideias.map(({ id }) => id).join(',')
  useEffect(() => {
    if (!ideasInStudio || !ids) return
    const controle = new AbortController()
    ideasInStudio(ids.split(','), controle.signal)
      .catch((): readonly string[] => [])
      .then((quais) => {
        if (!controle.signal.aborted) setViraramJogo(new Set(quais))
      })
    return () => controle.abort()
  }, [ideasInStudio, ids])
  return viraramJogo
}
