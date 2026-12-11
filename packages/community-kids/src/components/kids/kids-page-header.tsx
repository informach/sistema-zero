import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { KidsBackButton } from './back-button'
import { KidsEyebrow } from './kids-eyebrow'

/**
 * O cabeçalho de toda página da área da criança: seta de voltar (páginas internas),
 * pílula de contexto, título e subtítulo. Existe para as ~20 rotas pararem de
 * escrever o mesmo trio à mão com escalas diferentes.
 *
 * A escala é a das telas-modelo (11/09/2026, medida pixel a pixel a 1440px): o título
 * em Baloo extra-negrito chega a 45px, logo abaixo da pílula, e o subtítulo tem 17px.
 */
export function KidsPageHeader({
  back,
  eyebrow,
  eyebrowIcon,
  title,
  subtitle,
  actions,
  align = 'left',
  className,
}: {
  /**
   * A setinha das páginas INTERNAS, que volta para a página principal da parte. Vem
   * de `backToSection` (`nav.ts`), nunca escrita à mão na página.
   */
  back?: { href: string; label: string } | null
  eyebrow?: ReactNode
  eyebrowIcon?: LucideIcon
  title: ReactNode
  subtitle?: ReactNode
  /** Botões à direita no desktop, abaixo do texto no celular. */
  actions?: ReactNode
  align?: 'left' | 'center'
  className?: string
}) {
  const centro = align === 'center'
  return (
    // `kids-page-header`: nas faixas da proposta visual o título e a frase ganham o tamanho da faixa
    // (`app/faixa-aula.css`).
    <div className={cn('kids-page-header flex flex-col', centro && 'items-center', className)}>
      {back ? (
        <KidsBackButton href={back.href} label={back.label} showLabel className="mb-5" />
      ) : null}
      <div
        className={cn(
          'flex w-full flex-col gap-4',
          centro ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between',
        )}
      >
        <div className={cn('min-w-0', centro && 'flex flex-col items-center')}>
          {eyebrow ? (
            <KidsEyebrow icon={eyebrowIcon} className="mb-2">
              {eyebrow}
            </KidsEyebrow>
          ) : null}
          {/* O peso 800 vem da própria `.sz-display` (fora de camada: `font-*` e
              `leading-*` aqui seriam letra morta).
              `overflow-wrap: anywhere`: o título de algumas páginas é NOME dado por criança
              (a conversa de recado leva o nome do projeto entregue), e um nome comprido sem
              espaço estourava a faixa e fazia a página rolar de lado no celular. */}
          <h1 className="sz-display text-[clamp(2rem,3.4vw,2.8125rem)] [overflow-wrap:anywhere]">
            {title}
          </h1>
          {subtitle ? (
            <p
              className={cn(
                // `max-w-4xl`: nas telas-modelo a frase do cabeçalho corre numa linha só
                // a 1440px, e a do Ranking chega a ~830px no nosso corpo de 17px (o
                // `max-w-3xl` a quebrava a uma palavra do fim; o `max-w-prose`, em 520px).
                'mt-2.5 max-w-4xl font-medium text-[1.0625rem] text-muted-foreground',
                centro && 'mx-auto',
              )}
            >
              {subtitle}
            </p>
          ) : null}
        </div>
        {/* `empty:hidden`: o slot pode receber um componente que decide não renderizar nada (o
            botão do menu some abaixo de 768px), e aí o wrapper deixaria 16px de `gap` mortos
            abaixo do subtítulo em todo celular. */}
        {actions ? (
          <div className="flex shrink-0 flex-wrap gap-2 empty:hidden">{actions}</div>
        ) : null}
      </div>
    </div>
  )
}
