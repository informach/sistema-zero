import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { desde, usePecasDoKids } from '@sistemazero/ui/kids'
import { JanelaDoNome } from '@sistemazero/ui/kids/galeria'
import { type JSX, useMemo, useState } from 'react'
import { DRAWING_TITLE_MAX, drawingTitle } from '../../core/freeName'
import { PINTA_LIMITS } from '../../core/project'
import { renomearDesenho } from '../../state/renomearDesenho'
import { usePintaApp, usePintaGallery } from '../appContext'
import { FotoDoDesenho } from '../gallery/miniatura'
import { nomeArrumado, nomeQueFalta } from '../gallery/nomes'
import { useEditor, useEditorStores } from './editorContext'

/** O lápis ao lado do nome: a mesma janela da galeria, sem sair do desenho. */
export default function MudarONome({ onFechar }: { onFechar: () => void }): JSX.Element {
  const asset = useEditor((state) => state.asset)
  const todos = usePintaGallery((state) => state.assets)
  const faixa = useCreatorPresentation()?.band ?? 'realizador'
  const jovem = desde(faixa, 'construtor')
  const kids = usePecasDoKids()
  const dica = desde(faixa, 'inventor')
    ? 'O nome aparece nos blocos do Estúdio.'
    : faixa === 'faisca'
      ? undefined
      : 'Você pode mudar depois.'
  const { editor } = useEditorStores()
  const { gallery } = usePintaApp()
  const [falhou, setFalhou] = useState<string | null>(null)
  const atual = jovem ? asset.name : drawingTitle(asset)
  const usados = useMemo(
    () => todos.filter((a) => a.id !== asset.id).map((a) => (jovem ? a.name : drawingTitle(a))),
    [todos, asset.id, jovem],
  )
  return (
    <JanelaDoNome
      ferramenta="pinta"
      comSugestoes={!jovem}
      titulo={kids ? 'Que nome ele vai ter?' : jovem ? 'Mudar o nome' : 'Qual é o nome?'}
      frase={kids ? dica : undefined}
      comCancelar={kids}
      {...(kids ? { rotulo: 'Nome' } : {})}
      figura={<FotoDoDesenho asset={asset} />}
      tema="personagem"
      atual={atual}
      usados={usados}
      max={jovem ? PINTA_LIMITS.maxNameChars : DRAWING_TITLE_MAX}
      arrumar={jovem ? nomeArrumado : undefined}
      conferir={jovem ? nomeQueFalta : undefined}
      botao="Guardar o nome"
      falhou={falhou}
      onFechar={onFechar}
      onGuardar={(nome) => {
        void renomearDesenho(editor, gallery, nome, jovem ? 'rename' : 'retitle').then((erro) =>
          erro === null ? onFechar() : setFalhou(erro),
        )
      }}
    />
  )
}
