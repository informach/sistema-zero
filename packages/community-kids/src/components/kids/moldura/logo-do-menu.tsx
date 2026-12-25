import type { AgeBand } from '@sistemazero/core/age-bands'
import { SystemLogo } from '@sistemazero/ui/system-logo'

/**
 * A marca no fundo marinho do menu. O Realizador (adultos) usa a mesma assinatura sem o "kids": os
 * caminhos são os do arquivo oficial da marca.
 */
export function LogoDoMenu({ faixa }: { faixa: AgeBand | null }) {
  return faixa === 'realizador' ? (
    <img
      src="/logo-sistema-zero-fundo-escuro.svg"
      alt="Sistema Zero"
      width={1310}
      height={153}
      draggable={false}
      className="kz-logo kz-logo--adulto"
    />
  ) : (
    <SystemLogo system="kids" surface="escuro" priority className="kz-logo" />
  )
}
