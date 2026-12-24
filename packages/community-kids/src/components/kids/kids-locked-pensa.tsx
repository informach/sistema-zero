import type { AgeBand } from '@sistemazero/core/age-bands'
import { FerramentaForaDoAcesso, PortaDoExplorador } from './explorador/ferramenta-fechada'
import { KidsLockedProduct } from './kids-locked-product'

/** A entrada manual do Pensa, independente da disponibilidade de IA no perfil. */
const PREVIEW = [
  { emoji: '1', text: 'Registre ideias com palavras, desenhos e imagens' },
  { emoji: '2', text: 'Ligue e organize as ideias no seu quadro' },
  { emoji: '3', text: 'Retome o quadro e experimente outras possibilidades' },
] as const

/**
 * Tela do Pensa BLOQUEADO (a conta não tem o produto): o item aparece no menu,
 * mas a criança ainda não tem acesso. Wrapper fino do `KidsLockedProduct` (prévia + cartão
 * da Comunidade dos Criadores, onde o Pensa chega na faixa que a política diz, `opensAt`).
 */
export function KidsLockedPensa({
  opensAt = null,
  earned = false,
}: {
  opensAt?: AgeBand | null
  /** A ferramenta já faz parte das ferramentas da criança: a frase diz que ela volta a abrir. */
  earned?: boolean
}) {
  return (
    <PortaDoExplorador porta={<FerramentaForaDoAcesso ferramenta="pensa" earned={earned} />}>
      <KidsLockedProduct
        product="pensa"
        opensAt={opensAt}
        earned={earned}
        title="Pensa"
        intro={
          earned
            ? 'O Pensa já faz parte das suas ferramentas. Suas ideias guardadas continuam aqui: tudo volta a abrir junto com o acesso à Comunidade.'
            : 'No Pensa você tem um lugar para pensar, desenhar e organizar suas ideias. Pode mudar de ideia e retomar o quadro depois.'
        }
        preview={PREVIEW}
        numbered
      />
    </PortaDoExplorador>
  )
}
