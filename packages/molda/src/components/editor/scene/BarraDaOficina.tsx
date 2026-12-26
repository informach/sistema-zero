import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import { type AcaoDaBarra, BarraDaFerramenta, Janela, Opcao, Selo } from '@sistemazero/ui/kids'
import { Download, FileBox, Save, Smile, TriangleAlert, Upload } from 'lucide-react'
import { type JSX, lazy, Suspense, useState } from 'react'
import { useStore } from 'zustand'
import { COPY } from '../../../core/copy'
import { FAISCA_SCENE_COPY } from '../../../core/faiscaSceneCopy'
import { FAMILIA_FRAME_COPY } from '../../../core/familiaFrameCopy'
import { SCENE_SHELL_COPY } from '../../../core/sceneShellCopy'
import type { MoldaSceneDocument } from '../../../scene/document'
import type { EditorStore } from '../../../state/editorStore'
import { useOptionalMoldaApp } from '../../appContext'
import { ArteDoMolda } from '../../gallery/figuras'
import { useMoldaHostChrome } from '../../hostChrome'
import { useMoldaToolAccess } from '../../toolAccess'
import { useCarinhas3D } from '../model/Carinhas3D'
import { type SceneExitMode, useSceneExit } from './SceneExitControl'
import { useSceneProjectNameLocked } from './SceneProjectName'

const MudarONome = lazy(() => import('./MudarONome'))
const FICAR = () => {}

export interface VerOModelo {
  /** O modelo está à mostra, sem as ferramentas. */
  olhando: boolean
  pode: boolean
  trocar: () => void
}

/**
 * A barra da oficina original no Kids: a mesma das outras telas, com o que só ela faz (trazer um
 * modelo 3D, guardar o arquivo e exportar) e "Ver modelo" no fim.
 */
export function BarraDaOficina({
  editor,
  carinhas,
  onExit,
  beforeExit,
  backup,
  cancelPreview,
  requestTransition = (fazer) => fazer(),
  porMarcar,
  desfazer,
  refazer,
  onImport,
  onExport,
  ver,
}: {
  editor: EditorStore<MoldaSceneDocument>
  carinhas: Parameters<typeof useCarinhas3D>[0]
  onExit?: (mode: SceneExitMode) => void
  beforeExit: () => Promise<boolean>
  backup: () => boolean
  cancelPreview: () => void
  requestTransition?: (fazer: () => void) => void
  /** Uma pose ainda não marcada não está no projeto: a barra não pode dizer "Guardado". */
  porMarcar: boolean
  desfazer: { pode: boolean; onClick: () => void }
  refazer: { pode: boolean; onClick: () => void }
  onImport: () => void
  onExport: () => void
  ver: VerOModelo
}): JSX.Element {
  const faixa = useCreatorPresentation()?.band ?? 'realizador'
  const asset = useStore(editor, (state) => state.asset)
  const saveState = useStore(editor, (state) => state.saveState)
  const saveError = useStore(editor, (state) => state.saveError)
  const host = useMoldaHostChrome()
  const app = useOptionalMoldaApp()
  const { can } = useMoldaToolAccess()
  const travado = useSceneProjectNameLocked()
  const rosto = useCarinhas3D(carinhas)
  const saida = useSceneExit({
    editor,
    onExit: onExit ?? FICAR,
    beforeExit,
    backup,
    cancelPreview,
  })
  const [janela, setJanela] = useState<'nome' | 'salvar' | null>(null)
  const fechar = () => setJanela(null)
  const escolher = (fazer: () => void) => () => {
    fechar()
    fazer()
  }
  const sair = () => requestTransition(saida.leave)
  const miniatura = asset.thumb ? <img src={asset.thumb} alt="" /> : <ArteDoMolda nome="m-mesa3d" />
  const acoes: AcaoDaBarra[] = [
    {
      id: 'salvar',
      nome: 'Salvar e exportar',
      icone: Download,
      onClick: () => setJanela('salvar'),
    },
  ]
  if (can('files.import'))
    acoes.unshift({ id: 'trazer', nome: 'Trazer 3D', icone: Upload, onClick: onImport })
  return (
    <>
      <BarraDaFerramenta
        faixa={faixa}
        voltar={onExit ? { rotulo: FAISCA_SCENE_COPY.bar.back, onClick: sair } : null}
        miniatura={miniatura}
        nome={asset.name}
        onMudarNome={
          app && onExit && !travado ? () => requestTransition(() => setJanela('nome')) : undefined
        }
        estado={
          saveError ? 'falhou' : saveState === 'saved' && !porMarcar ? 'guardado' : 'guardando'
        }
        conta={host?.status}
        comandos={[
          {
            id: 'carinhas',
            nome: 'Carinhas',
            icone: Smile,
            cor: 'amarelo',
            parado: !rosto.pode,
            onClick: rosto.abrir,
          },
        ]}
        acoes={acoes}
        apoios={<CreatorPresentationControls so="apoios" />}
        ajuda={host?.askHelp}
        desfazer={desfazer}
        refazer={refazer}
        extra={
          porMarcar ? (
            <span role="status" title={SCENE_SHELL_COPY.posePendingSave}>
              <Selo tipo="lembrete" icone={TriangleAlert}>
                {SCENE_SHELL_COPY.saveShort.pose}
              </Selo>
            </span>
          ) : null
        }
        fim={
          faixa === 'realizador' || !onExit
            ? {
                rotulo: ver.olhando ? FAMILIA_FRAME_COPY.backToEditing : 'Ver modelo',
                onClick: ver.trocar,
                ocupado: !ver.pode && 'Preparando…',
              }
            : { rotulo: FAISCA_SCENE_COPY.bar.done, onClick: sair }
        }
      />
      {rosto.janela}
      {saida.dialog}
      {janela === 'nome' ? (
        <Suspense fallback={null}>
          <MudarONome editor={editor} faixa={faixa} figura={miniatura} onFechar={fechar} />
        </Suspense>
      ) : null}
      {janela === 'salvar' ? (
        <Janela titulo="Salvar e exportar" onFechar={fechar}>
          <Opcao
            icone={Save}
            nome={COPY.scene.save}
            frase="O projeto também se guarda sozinho enquanto você trabalha."
            onClick={escolher(() => void editor.getState().flush())}
          />
          <Opcao
            icone={Download}
            nome={COPY.scene.backup}
            frase="Uma cópia inteira, para abrir de novo no Molda."
            onClick={escolher(() => requestTransition(backup))}
          />
          {can('files.export') ? (
            <Opcao
              icone={FileBox}
              nome={COPY.scene.glbExport.open}
              frase="O modelo 3D, para usar em outros programas."
              onClick={escolher(onExport)}
            />
          ) : null}
        </Janela>
      ) : null}
      <p role="status" className="kz-so-leitor">
        {saveError ?? ''}
      </p>
    </>
  )
}
