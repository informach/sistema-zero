import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { COPY } from '../../../core/copy'
import { useEditorStores } from '../editorContext'
import { menosMovimento as semMovimento } from '../menosMovimento'

/** "Ver mexer" do Inventor ao Visionário. Com menos movimento, cada toque mostra o próximo quadro. */
export function useVerMexer({
  tocando,
  onTocando,
  menosMovimento,
  onFala,
}: {
  tocando: boolean
  onTocando: (tocando: boolean) => void
  /** O apoio "Menos movimento" da tela. */
  menosMovimento: boolean
  onFala: (texto: string, fixa: boolean) => void
}) {
  const { session } = useEditorStores()
  const daApresentacao = useCreatorPresentation()?.supports.reducedMotion === true
  const devagar = semMovimento(menosMovimento || daApresentacao)
  const C = COPY.inventor
  return {
    nome: tocando ? C.parar : devagar ? C.proximoQuadro : C.verMexer,
    mexer({ atual, total, fps }: { atual: number; total: number; fps: number }): void {
      if (tocando) {
        onTocando(false)
        onFala(C.parou, true)
      } else if (total < 2) onFala(C.umQuadroSo, true)
      else if (devagar) {
        const seguinte = (atual + 1) % total
        session.getState().selectFrame(seguinte)
        onFala(C.quadroEscolhido(seguinte + 1, total), true)
      } else {
        onTocando(true)
        onFala(C.mexendo(fps), true)
      }
    },
  }
}
