import { SystemLogo } from '@sistemazero/ui/system-logo'
import { cn } from '@/lib/cn'

/**
 * A logo do Sistema Zero Kids: a assinatura oficial da marca por área (03/12/2026), servida de
 * `public/marca/` pelo `SystemLogo` do ui. As cores são as da marca e não seguem o tema (antes o
 * azul lia `--logo-zero` e ficava rosa no tema Pink; a marca nova é fixa por área).
 * Arquivos e favicons: `bun scripts/marca/gerar-icones.ts`.
 */
export function KidsLogo({
  fundo = 'claro',
  size = 'nav',
  className,
}: {
  /** O fundo onde a logo pousa: `escuro` (menu, barra do celular) ou `claro`. */
  fundo?: 'escuro' | 'claro'
  /** `nav` (menu, barra do celular, cartão do jogo) ou `auth` (login, maior). */
  size?: 'nav' | 'auth'
  className?: string
}) {
  // 208px no menu (a largura das telas-modelo); 150px na barra do celular, ao lado de fogo, XP,
  // sino e avatar.
  const largura = size === 'auth' ? 'w-[340px]' : 'w-[150px] md:w-52'
  return (
    <SystemLogo
      system="kids"
      surface={fundo}
      priority={size === 'auth' || fundo === 'escuro'}
      className={cn(largura, className)}
    />
  )
}
