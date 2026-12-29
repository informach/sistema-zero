import type { JSX, RefObject } from 'react'
import {
  projectUsesKeyboardControls,
  useTouchInput,
  VirtualGamepad,
} from '../../components/preview/VirtualGamepad'
import type { EditableStudioProject } from '../../core/editableProject'

/** As setas na tela para quem joga no tablet: o mesmo controle e a mesma regra da prévia. */
export function ControleNaTela({
  projeto,
  quadro,
}: {
  projeto: EditableStudioProject
  quadro: RefObject<HTMLIFrameElement | null>
}): JSX.Element | null {
  const touch = useTouchInput()
  const ir = projeto.programmingLanguage === 'python' ? null : projeto.ir
  if (!touch || !projectUsesKeyboardControls(ir)) return null
  return (
    <VirtualGamepad
      onInput={(input) =>
        quadro.current?.contentWindow?.postMessage({ type: 'sz:gamepad', ...input }, '*')
      }
    />
  )
}
