import type { AgeBand } from '@sistemazero/core/age-bands'
import { desde } from '@sistemazero/ui/kids'
import { JanelaDoNome } from '@sistemazero/ui/kids/galeria'
import { type JSX, type ReactNode, useMemo, useState } from 'react'
import { useStore } from 'zustand'
import { COPY } from '../../../core/copy'
import { MOLDA_LIMITS } from '../../../core/limits'
import type { MoldaSceneDocument } from '../../../scene/document'
import type { EditorStore } from '../../../state/editorStore'
import { useGallery } from '../../appContext'
import { nomeArrumado, nomeNaTela, nomeQueFalta } from '../../gallery/nomes'
import { applySceneProjectName } from './SceneProjectName'

/**
 * O lápis ao lado do nome: a mesma janela da galeria, sem sair do modelo. Aberto, ele é do editor, e
 * a galeria não o renomeia: o nome novo entra como uma mudança, que Desfazer volta.
 */
export default function MudarONome({
  editor,
  faixa,
  figura,
  onFechar,
}: {
  editor: EditorStore<MoldaSceneDocument>
  faixa: AgeBand
  figura?: ReactNode
  onFechar: () => void
}): JSX.Element {
  const { id, name } = useStore(editor, (state) => state.asset)
  const todos = useGallery((state) => state.assets)
  const [falhou, setFalhou] = useState<string | null>(null)
  const jovem = desde(faixa, 'construtor')
  const usados = useMemo(
    () => todos.filter((a) => a.id !== id).map((a) => (jovem ? a.name : nomeNaTela(a.name))),
    [todos, id, jovem],
  )
  const guardar = async (nome: string) => {
    const recusa = applySceneProjectName(editor, nome, todos)
    if (recusa) return setFalhou(recusa)
    await editor.getState().flush()
    const depois = editor.getState()
    if (depois.saveState === 'saved') onFechar()
    else setFalhou(depois.saveError ?? COPY.scene.exit.failed)
  }
  return (
    <JanelaDoNome
      ferramenta="molda"
      comSugestoes={!jovem}
      titulo={jovem ? 'Mudar o nome' : 'Qual é o nome?'}
      figura={figura}
      tema="modelo"
      atual={jovem ? name : nomeNaTela(name)}
      usados={usados}
      max={MOLDA_LIMITS.maxNameChars}
      arrumar={jovem ? nomeArrumado : undefined}
      conferir={jovem ? nomeQueFalta : undefined}
      botao="Guardar o nome"
      falhou={falhou}
      onFechar={onFechar}
      onGuardar={(nome) => void guardar(nome)}
    />
  )
}
