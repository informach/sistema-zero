import { Desenho } from '@sistemazero/ui/kids'
import { Box } from 'lucide-react'
import { type JSX, useMemo } from 'react'
import { javaScriptProject } from '../../core/editableProject'
import { useProjectStore } from '../../state/projectStore'
import { cenaStageOf } from './arrumacao'
import { cenariosDoProjeto } from './useArrumacao'

/** A miniatura do jogo na barra do alto: o cenário do começo. Na mesa 3D não há cenário. */
export function MiniaturaDaCena(): JSX.Element {
  const project = useProjectStore((s) => javaScriptProject(s.project))
  const palco = useMemo(() => cenaStageOf(project?.blocksState), [project?.blocksState])
  const cenario =
    palco?.palco === '3d'
      ? undefined
      : cenariosDoProjeto(project?.assets ?? []).find(({ value }) => value === palco?.inicio)
  return cenario ? <img src={cenario.src} alt="" /> : <Desenho icone={Box} />
}
