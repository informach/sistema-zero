'use client'

import { FerramentaNaoAbriu, PortaDoExplorador } from './explorador/ferramenta-fechada'
import { KidsAccessUnavailable } from './kids-access-unavailable'

/**
 * Pinta: NÃO consegui verificar o acesso agora (gateway/token soluçou —
 * `checkPintaAccessReadonly` devolveu status ≠ 200). É DISTINTO do bloqueio real
 * (`KidsLockedPinta`, "peça a um responsável"): mostrar "ainda não liberado" a quem
 * JÁ tem o produto, num erro transitório, mentiria que ela não tem acesso.
 *
 * ⚠️ Era uma cópia inteira da mesma tela, uma por ferramenta, e as quatro já tinham
 * drifado entre si. Agora é uma casca do `KidsAccessUnavailable`, que é o mesmo molde
 * usado pelo Clube e pelo Mural — cinco telas, um lugar só para consertar.
 */
export function KidsPintaUnavailable() {
  return (
    <PortaDoExplorador porta={<FerramentaNaoAbriu ferramenta="pinta" />}>
      <KidsAccessUnavailable title="Pinta" ferramenta="pinta" />
    </PortaDoExplorador>
  )
}
