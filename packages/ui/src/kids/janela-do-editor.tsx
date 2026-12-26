'use client'

import { createContext, type Ref, useContext } from 'react'
import { useCreatorPresentation } from '../components/ui/creator-presentation'
import { usePecasDoKids } from './contexto'
import {
  classeDaJanela,
  MioloDaJanela,
  type MioloDaJanelaProps,
  type PropsDaJanela,
} from './janela'
import { Fechar } from './quadrado'

/** No Realizador e fora do Kids as ferramentas usam os controles de origem. */
export function useJanelaDoKids() {
  const kids = usePecasDoKids()
  const faixa = useCreatorPresentation()?.band
  return kids && faixa !== 'realizador'
}

const DentroDaJanela = createContext(false)
export function useDentroDaJanela() {
  return useContext(DentroDaJanela)
}

/** Os editores mantêm a própria pilha de foco, atalhos e devolução do foco após capturar uma cor. */
export function JanelaDoEditor({
  ref,
  ferramenta,
  onFechar,
  largura = 'comum',
  presa,
  rotuloFechar,
  descricao,
  ...miolo
}: MioloDaJanelaProps &
  Pick<PropsDaJanela, 'onFechar' | 'largura' | 'presa'> & {
    ref: Ref<HTMLDivElement>
    ferramenta: 'pinta' | 'molda' | 'pensa'
    rotuloFechar?: string
    descricao?: string
  }) {
  return (
    <div className="kz-veu-editor">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={miolo.id}
        aria-describedby={descricao}
        tabIndex={-1}
        data-pinta-dialog={ferramenta === 'pinta' ? '' : undefined}
        data-molda-dialog={ferramenta === 'molda' ? '' : undefined}
        className={classeDaJanela(largura)}
      >
        <Fechar
          className="kz-janela__fechar"
          rotulo={rotuloFechar}
          disabled={presa}
          onClick={onFechar}
        />
        <DentroDaJanela.Provider value>
          <MioloDaJanela {...miolo} />
        </DentroDaJanela.Provider>
      </div>
    </div>
  )
}
