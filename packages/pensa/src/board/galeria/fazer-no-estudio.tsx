import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import { Botao } from '@sistemazero/ui/kids'
import { EsperaCheia, JanelaDoZappy } from '@sistemazero/ui/kids/galeria'
import { Lightbulb } from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { PensaHostAdapter } from '../../core/types'
import { QUADROS } from './nomes-dos-quadros'
import { historiaParaOEstudio, type QuadrosDaIdeia, quadroQueFalta } from './quadros'

interface IdeiaParaOJogo {
  id: string
  figura: ReactNode
  quadros: QuadrosDaIdeia
}

/** "Fazer no Estúdio", na galeria do Explorador: a ideia com os três quadros prontos vira um jogo. */
export function useFazerNoEstudio({
  ler,
  abrirEstudio,
  aoContinuar,
}: {
  ler: (id: string) => Promise<PensaBoardDocument>
  abrirEstudio: PensaHostAdapter['onOpenStudio']
  /** Abre a ideia para desenhar o quadro que falta. */
  aoContinuar: (id: string) => void
}): { fazer: ((ideia: IdeiaParaOJogo) => void) | null; janelas: ReactNode } {
  const [indo, setIndo] = useState<IdeiaParaOJogo | null>(null)
  const [naoFoi, setNaoFoi] = useState<IdeiaParaOJogo | null>(null)
  const [incompleta, setIncompleta] = useState<IdeiaParaOJogo | null>(null)
  const montada = useRef(true)
  useEffect(() => {
    montada.current = true
    return () => {
      montada.current = false
    }
  }, [])
  const levar = async (ideia: IdeiaParaOJogo) => {
    if (!abrirEstudio) return
    setNaoFoi(null)
    setIndo(ideia)
    try {
      const story = historiaParaOEstudio(await ler(ideia.id))
      if (!story) throw new Error('A ideia não tem os três quadros.')
      await abrirEstudio({ story, boardId: ideia.id })
    } catch (cause) {
      console.warn('[pensa] a ideia não abriu no Estúdio', cause)
      if (!montada.current) return
      setIndo(null)
      setNaoFoi(ideia)
    }
  }
  const qual = incompleta ? quadroQueFalta(incompleta.quadros) : null
  const falta = qual === null ? null : QUADROS[qual]
  return {
    fazer: abrirEstudio
      ? (ideia) =>
          quadroQueFalta(ideia.quadros) === null ? void levar(ideia) : setIncompleta(ideia)
      : null,
    janelas: (
      <>
        {indo ? (
          <EsperaCheia
            titulo="Levando a ideia para o Estúdio"
            cor="azul"
            figura={indo.figura}
            aoVoltar={() => setIndo(null)}
          />
        ) : null}
        {naoFoi ? (
          <JanelaDoZappy
            alerta
            titulo="O Estúdio não abriu agora"
            frase="Sua ideia continua guardada. Confira a internet e tente de novo."
            onFechar={() => setNaoFoi(null)}
            acoes={(fechar) => (
              <>
                <Botao papel="denovo" grande onClick={() => void levar(naoFoi)}>
                  Tentar de novo
                </Botao>
                <Botao papel="outro" grande onClick={fechar}>
                  Agora não
                </Botao>
              </>
            )}
          />
        ) : null}
        {incompleta && falta ? (
          <JanelaDoZappy
            titulo={falta.falta}
            frase="Com os três quadros prontos, a ideia vira jogo no Estúdio."
            foto={incompleta.figura}
            onFechar={() => setIncompleta(null)}
            acoes={(fechar) => (
              <>
                <Botao
                  papel="seguir"
                  grande
                  icone={Lightbulb}
                  onClick={() => {
                    setIncompleta(null)
                    aoContinuar(incompleta.id)
                  }}
                >
                  Continuar a ideia
                </Botao>
                <Botao papel="outro" grande onClick={fechar}>
                  Agora não
                </Botao>
              </>
            )}
          />
        ) : null}
      </>
    ),
  }
}
