import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import { BarraDaFerramenta, type PainelDaBarra } from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import { Smile } from 'lucide-react'
import { type JSX, lazy, type ReactNode, Suspense, useState } from 'react'
import { COPY } from '../../core/copy'
import { drawingTitle } from '../../core/freeName'
import { isAnimatedSpriteKind } from '../../core/project'
import { usePintaHostChrome } from '../hostChrome'
import { CarinhasDialog } from './Carinhas'
import { useEditor, useEditorStores } from './editorContext'
import type { ProntoDaFaixa } from './faisca/ProntoDaFaixa'

const MudarONome = lazy(() => import('./MudarONome'))

const NAO_GUARDOU = ['Ainda não guardei o seu desenho.', 'Ele continua aqui na tela.'] as const

/**
 * A barra do alto do Pinta com um desenho aberto, da Faísca ao Visionário. Cada editor só diz os
 * painéis que tem e a miniatura; o resto é igual nas faixas e nas quatro ferramentas.
 */
export function BarraDoPinta({
  onBack,
  closing,
  miniatura,
  paineis,
  apoios,
  pronto,
  extra,
  parada = false,
}: {
  /** `null` dentro da aula. */
  onBack: (() => void) | null
  closing: boolean
  miniatura: ReactNode
  paineis?: readonly PainelDaBarra[]
  /** O painel em que o editor junta os apoios dele (as guias, o papel de seda) aos da plataforma. */
  apoios?: PainelDaBarra
  pronto: Pick<ProntoDaFaixa, 'pronto' | 'finishing'>
  extra?: ReactNode
  /** O desenho está indo para o plano. */
  parada?: boolean
}): JSX.Element {
  const { editor } = useEditorStores()
  const asset = useEditor((state) => state.asset)
  const saveState = useEditor((state) => state.saveState)
  const canUndo = useEditor((state) => state.canUndo)
  const canRedo = useEditor((state) => state.canRedo)
  const chrome = usePintaHostChrome()
  const faixa = useCreatorPresentation()?.band ?? 'faisca'
  const [janela, setJanela] = useState<'carinhas' | 'nome' | null>(null)
  const fechar = () => setJanela(null)
  return (
    <>
      <BarraDaFerramenta
        faixa={faixa}
        voltar={onBack ? { rotulo: COPY.faisca.back, onClick: onBack, ocupado: closing } : null}
        miniatura={miniatura}
        nome={drawingTitle(asset)}
        onMudarNome={onBack && faixa !== 'faisca' ? () => setJanela('nome') : undefined}
        estado={saveState === 'saved' ? 'guardado' : saveState === 'error' ? 'falhou' : 'guardando'}
        conta={chrome?.status}
        comandos={
          isAnimatedSpriteKind(asset)
            ? [
                {
                  id: 'carinhas',
                  nome: 'Carinhas',
                  icone: Smile,
                  cor: 'amarelo',
                  onClick: () => setJanela('carinhas'),
                },
              ]
            : []
        }
        paineis={paineis}
        apoios={apoios ?? <CreatorPresentationControls so="apoios" />}
        ajuda={chrome?.askHelp}
        desfazer={{ pode: canUndo, onClick: () => editor.getState().undo() }}
        refazer={
          faixa === 'faisca'
            ? undefined
            : { pode: canRedo, onClick: () => editor.getState().redo() }
        }
        extra={extra}
        fim={{
          rotulo: COPY.faisca.done,
          onClick: pronto.pronto,
          ocupado: pronto.finishing && 'Guardando…',
        }}
        naoGuardou={{
          frases: NAO_GUARDOU,
          ouvir: <Dizer frases={NAO_GUARDOU} />,
          tentar: () => void editor.getState().flush(),
        }}
        parada={parada}
      />
      {janela === 'carinhas' ? <CarinhasDialog close={fechar} /> : null}
      {janela === 'nome' ? (
        <Suspense fallback={null}>
          <MudarONome onFechar={fechar} />
        </Suspense>
      ) : null}
    </>
  )
}
