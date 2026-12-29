import { Botao } from '@sistemazero/ui/kids'
import { Headphones, Square } from 'lucide-react'

/** Ouvir, ou parar, uma música inteira. */
export function BotaoDeOuvir({
  tocando,
  aoTocar,
  grande = false,
  children = 'Ouvir',
}: {
  tocando: boolean
  aoTocar: () => void
  grande?: boolean
  children?: string
}) {
  return (
    <Botao
      papel="outro"
      grande={grande}
      icone={tocando ? Square : Headphones}
      aria-pressed={tocando}
      onClick={aoTocar}
    >
      {tocando ? 'Parar' : children}
    </Botao>
  )
}
