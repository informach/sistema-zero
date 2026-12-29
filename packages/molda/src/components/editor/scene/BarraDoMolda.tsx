import type { AgeBand } from '@sistemazero/core/age-bands'
import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import { BarraDaFerramenta, type PaineisDaBarra } from '@sistemazero/ui/kids'
import { Smile } from 'lucide-react'
import { type JSX, lazy, type ReactNode, Suspense, useState } from 'react'
import { useStore } from 'zustand'
import { FAISCA_SCENE_COPY } from '../../../core/faiscaSceneCopy'
import type { MoldaSceneDocument } from '../../../scene/document'
import type { EditorStore } from '../../../state/editorStore'
import { useOptionalMoldaApp } from '../../appContext'
import { ArteDoMolda } from '../../gallery/figuras'
import { nomeNaTela } from '../../gallery/nomes'
import { useMoldaHostChrome } from '../../hostChrome'

const MudarONome = lazy(() => import('./MudarONome'))

/**
 * A barra do alto do Molda com um modelo aberto, da Faísca ao Visionário. Cada faixa só diz os
 * painéis que tem; o resto é igual nas faixas e nas quatro ferramentas.
 */
export function BarraDoMolda({
  faixa,
  editor,
  onVoltar,
  carinhas,
  paineis,
  desfazer,
  refazer,
  pronto,
  parada = false,
}: {
  faixa: AgeBand
  editor: EditorStore<MoldaSceneDocument>
  /** `null` dentro da aula. */
  onVoltar: (() => void) | null
  carinhas: { abrir: () => void; pode: boolean }
  /** Com `apoios`, a faixa junta os da oficina aos da plataforma. */
  paineis?: PaineisDaBarra
  desfazer: () => void
  /** Na Faísca só há Desfazer. */
  refazer?: () => void
  pronto: { terminar: () => void; ocupado: boolean }
  parada?: boolean
}): JSX.Element {
  const asset = useStore(editor, (state) => state.asset)
  const saveState = useStore(editor, (state) => state.saveState)
  const saveError = useStore(editor, (state) => state.saveError)
  const canUndo = useStore(editor, (state) => state.canUndo)
  const canRedo = useStore(editor, (state) => state.canRedo)
  const host = useMoldaHostChrome()
  const app = useOptionalMoldaApp()
  const [nomeando, setNomeando] = useState(false)
  const jovem = faixa !== 'faisca' && faixa !== 'explorador'
  const miniatura: ReactNode = asset.thumb ? (
    <img src={asset.thumb} alt="" />
  ) : (
    <ArteDoMolda nome="m-mesa3d" />
  )
  return (
    <>
      <BarraDaFerramenta
        faixa={faixa}
        voltar={onVoltar ? { rotulo: FAISCA_SCENE_COPY.bar.back, onClick: onVoltar } : null}
        miniatura={miniatura}
        nome={jovem ? asset.name : nomeNaTela(asset.name)}
        onMudarNome={app && onVoltar && faixa !== 'faisca' ? () => setNomeando(true) : undefined}
        estado={saveError ? 'falhou' : saveState === 'saved' ? 'guardado' : 'guardando'}
        conta={host?.status}
        comandos={[
          {
            id: 'carinhas',
            nome: 'Carinhas',
            icone: Smile,
            cor: 'amarelo',
            parado: !carinhas.pode,
            onClick: carinhas.abrir,
          },
        ]}
        paineis={paineis}
        apoios={<CreatorPresentationControls so="apoios" />}
        ajuda={host?.askHelp}
        desfazer={{ pode: canUndo, onClick: desfazer }}
        refazer={refazer ? { pode: canRedo, onClick: refazer } : undefined}
        fim={{
          rotulo: FAISCA_SCENE_COPY.bar.done,
          onClick: pronto.terminar,
          ocupado: pronto.ocupado && 'Guardando…',
        }}
        parada={parada}
      />
      {nomeando ? (
        <Suspense fallback={null}>
          <MudarONome
            editor={editor}
            faixa={faixa}
            figura={miniatura}
            onFechar={() => setNomeando(false)}
          />
        </Suspense>
      ) : null}
    </>
  )
}
