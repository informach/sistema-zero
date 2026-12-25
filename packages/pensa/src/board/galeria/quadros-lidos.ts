import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { IdeiaDaLista } from './figuras'
import { type QuadrosDaIdeia, quadrosDaIdeia } from './quadros'

const LEITURAS_JUNTAS = 2

/**
 * Os três quadros de cada ideia, lidos do próprio quadro: dois por vez, e uma vez por revisão. A
 * lista do servidor não os traz.
 */
export function useQuadrosLidos(ler: (id: string) => Promise<PensaBoardDocument>) {
  const [lidas, setLidas] = useState<ReadonlyMap<string, QuadrosDaIdeia | null>>(new Map())
  const [versaoNova, setVersaoNova] = useState(false)
  const montada = useRef(true)
  const pedidas = useRef(new Set<string>())
  const fila = useRef<{ id: string; chave: string }[]>([])
  const lendo = useRef(0)
  const lerRef = useRef(ler)
  lerRef.current = ler
  useEffect(() => {
    montada.current = true
    return () => {
      montada.current = false
    }
  }, [])
  const andar = useCallback(() => {
    while (lendo.current < LEITURAS_JUNTAS) {
      const vez = fila.current.shift()
      if (!vez) return
      lendo.current++
      lerRef
        .current(vez.id)
        .then((doc) => {
          if (montada.current)
            setLidas((antes) => new Map(antes).set(vez.chave, quadrosDaIdeia(doc)))
        })
        .catch((cause: unknown) => {
          pedidas.current.delete(vez.chave)
          // O quadro veio num formato que esta página ainda não conhece.
          if (montada.current && cause instanceof Error && cause.name === 'ZodError')
            setVersaoNova(true)
        })
        .finally(() => {
          lendo.current--
          if (montada.current) andar()
        })
    }
  }, [])
  const pedir = useCallback(
    ({ id, revision }: IdeiaDaLista) => {
      const chave = `${id}:${revision}`
      if (pedidas.current.has(chave)) return
      pedidas.current.add(chave)
      fila.current.push({ id, chave })
      andar()
    },
    [andar],
  )
  return {
    /** `undefined` = ainda não foi lida; `null` = o quadro não tem os três da história. */
    quadrosDe: (ideia: IdeiaDaLista | undefined) =>
      ideia ? lidas.get(`${ideia.id}:${ideia.revision}`) : undefined,
    pedir,
    versaoNova,
  }
}
