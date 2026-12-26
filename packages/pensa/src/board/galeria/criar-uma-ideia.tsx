import type { AgeBand } from '@sistemazero/core/age-bands'
import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import { Botao, useChamarAdulto } from '@sistemazero/ui/kids'
import {
  EsperaCheia,
  JanelaCheia,
  JanelaDoZappy,
  JanelaNaoCriou,
} from '@sistemazero/ui/kids/galeria'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { construtorStarterBoard } from '../construtorStarterBoard'
import { faiscaStarterBoard } from '../faiscaStarterBoard'
import { inventorStarterBoard } from '../inventorStarterBoard'
import type { usePensaBoard } from '../usePensaBoard'
import { TRES_VAZIOS, TresQuadros } from './figuras'

/** O teto de quadros da conta (o servidor recusa o seguinte). */
const MAXIMO = 100

const DE_PARTIDA: Partial<Record<AgeBand, () => PensaBoardDocument>> = {
  faisca: faiscaStarterBoard,
  construtor: construtorStarterBoard,
  inventor: inventorStarterBoard,
}

/**
 * Começar uma ideia. No Explorador ela é guardada antes de abrir, com a espera na tela; nas outras
 * faixas o quadro abre na hora, e o da Faísca só vai à conta quando ganha a primeira parte.
 */
export function useCriarUmaIdeia({
  faixa,
  quadros,
  haTiradas,
  consultar,
}: {
  faixa: AgeBand
  quadros: ReturnType<typeof usePensaBoard>
  /** As tiradas ainda contam no teto por 30 dias. */
  haTiradas: boolean
  /** Na sessão de suporte nada é criado: avisa e responde `true`. */
  consultar: () => boolean
}): { criar: (quadro?: PensaBoardDocument) => void; janelas: ReactNode } {
  const [janela, setJanela] = useState<'criando' | 'cheio' | null>(null)
  const [naoFoi, setNaoFoi] = useState<PensaBoardDocument | null>(null)
  const chamarAdulto = useChamarAdulto()
  const montada = useRef(true)
  useEffect(() => {
    montada.current = true
    return () => {
      montada.current = false
    }
  }, [])
  const guardar = async (quadro: PensaBoardDocument) => {
    setNaoFoi(null)
    setJanela('criando')
    const deu = await quadros.createSaved(quadro)
    if (!montada.current) return
    setJanela(null)
    if (!deu) setNaoFoi(quadro)
  }
  const criar = (quadro?: PensaBoardDocument) => {
    if (consultar()) return
    if (quadros.items.length >= MAXIMO) setJanela('cheio')
    else if (faixa === 'explorador' && quadro) void guardar(quadro)
    else if (quadro) quadros.create(quadro)
    else quadros.create(DE_PARTIDA[faixa]?.(), { rascunho: faixa === 'faisca' })
  }
  const fechar = () => setJanela(null)
  return {
    criar,
    janelas: (
      <>
        {janela === 'criando' ? (
          <EsperaCheia
            titulo="Preparando os seus quadros"
            cor="laranja"
            figura={<TresQuadros quadros={TRES_VAZIOS} />}
          />
        ) : null}
        {naoFoi ? (
          <JanelaNaoCriou
            ferramenta="pensa"
            aoTentar={() => void guardar(naoFoi)}
            onFechar={() => setNaoFoi(null)}
          />
        ) : null}
        {janela !== 'cheio' ? null : haTiradas ? (
          <JanelaDoZappy
            alerta
            titulo="Seu espaço está cheio"
            frase="As ideias que você tirou ainda ocupam lugar por 30 dias. Peça ajuda para um adulto."
            onFechar={fechar}
            acoes={(sair) => (
              <>
                {chamarAdulto?.({})}
                <Botao papel="outro" grande onClick={sair}>
                  Agora não
                </Botao>
              </>
            )}
          />
        ) : (
          <JanelaCheia ferramenta="pensa" faixa={faixa} aoEscolher={fechar} onFechar={fechar} />
        )}
      </>
    ),
  }
}
