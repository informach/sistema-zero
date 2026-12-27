import { Botao, Janela, ZappyDaCasa } from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import { ArrowLeft } from 'lucide-react'
import { createContext, type ReactNode, useContext, useState } from 'react'
import type { SceneEditorStore } from '../../../state/sceneEditorStore'
import { naoAbre3D } from '../../gallery/abre-3d'

/** Só a oficina independente pode voltar à galeria. A aula e o host externo tratam a própria saída. */
export const VoltaDoModelo = createContext<{ editor: SceneEditorStore; voltar: () => void } | null>(
  null,
)

const titulo = 'Este computador não abre o 3D'
const frase = 'O seu modelo continua guardado. Ele abre em outro computador.'

/** Só faz a prova de WebGL depois de uma falha ao abrir, nunca durante a edição. */
export function Sem3D({ inicial, children }: { inicial: boolean; children: ReactNode }) {
  return inicial ? <FalhaAoAbrir>{children}</FalhaAoAbrir> : children
}

function FalhaAoAbrir({ children }: { children: ReactNode }) {
  const volta = useContext(VoltaDoModelo)
  const [indisponivel] = useState(() => !!volta && naoAbre3D())
  const [fechado, fechar] = useState(false)
  if (!volta || !indisponivel || fechado) return children
  const estado = volta.editor.getState()
  if (estado.asset !== estado.savedAsset || estado.saveState !== 'saved') return children
  const modelo = estado.savedAsset
  const voltar = () => {
    const agora = volta.editor.getState()
    if (agora.asset !== agora.savedAsset || agora.saveState !== 'saved') {
      fechar(true)
      return
    }
    volta.voltar()
  }
  return (
    <Janela
      titulo={titulo}
      className="mld-sem-3d"
      frase={frase}
      alerta
      ouvir={<Dizer frases={[titulo, frase]} />}
      onFechar={() => fechar(true)}
      acoes={
        <Botao papel="outro" icone={ArrowLeft} onClick={voltar}>
          Voltar para o Molda
        </Botao>
      }
    >
      <div className="mld-sem-3d__modelo">
        <span className="kz-figura" aria-hidden>
          <ZappyDaCasa jeito="thinking" />
        </span>
        {modelo.thumb ? (
          <span className="kz-janela__foto">
            <img src={modelo.thumb} alt={modelo.name} />
          </span>
        ) : null}
      </div>
    </Janela>
  )
}
