import { AGE_BAND_DEFINITIONS, type AgeBand } from '@sistemazero/core/age-bands'
import { type CorDeFuncao, Ladrilho } from '@sistemazero/member-shell/components/kids'
import { Blocks, Eye, Layers, Lightbulb, type LucideIcon, Rocket, Star } from 'lucide-react'
import { useId } from 'react'
import { cn } from '@/lib/cn'
import { Familia } from './familia'

type FaixaComMedalha = Exclude<AgeBand, 'faisca'>

/** O símbolo e a cor de cada faixa. A arte do Explorador já traz a bússola. */
const SIMBOLO: Record<Exclude<FaixaComMedalha, 'explorador'>, [LucideIcon, CorDeFuncao]> = {
  construtor: [Blocks, 'laranja'],
  inventor: [Lightbulb, 'roxo'],
  arquiteto: [Layers, 'teal'],
  visionario: [Eye, 'rosa'],
  realizador: [Rocket, 'verde'],
}

/** Dedé e Debinha se alternam, sempre na idade da faixa da medalha. */
const QUEM: Record<keyof typeof SIMBOLO, 'corpo-dede' | 'corpo-debinha'> = {
  construtor: 'corpo-dede',
  inventor: 'corpo-debinha',
  arquiteto: 'corpo-dede',
  visionario: 'corpo-debinha',
  realizador: 'corpo-dede',
}

/** Só a Faísca não tem medalha: é a primeira faixa, ninguém chega nela vindo de outra. */
export function temMedalha(faixa: AgeBand): faixa is FaixaComMedalha {
  return faixa !== 'faisca'
}

/** O medalhão da faixa nova: a criança, o lugar e o símbolo. */
export function MedalhaDaFaixa({
  faixa,
  className,
}: {
  faixa: FaixaComMedalha
  className?: string
}) {
  const recorte = useId()
  const nome = `Medalha da faixa ${AGE_BAND_DEFINITIONS[faixa].defaultName}`
  if (faixa === 'explorador')
    return (
      <img
        src="/ilustra/explorador/explorador.webp"
        alt={nome}
        className={cn('kz-medalha', className)}
      />
    )
  const [icone, cor] = SIMBOLO[faixa]
  return (
    <span role="img" aria-label={nome} className={cn('kz-medalha', className)}>
      <span className="kz-medalha__lugar">
        <svg viewBox="0 0 100 100" aria-hidden>
          <clipPath id={recorte}>
            <circle cx="50" cy="50" r="34" />
          </clipPath>
          <circle cx="50" cy="50" r="41" fill="#5b8bff" />
          <g clipPath={`url(#${recorte})`}>
            <path d="M0 0h100v100H0z" fill="#bfe3ff" />
            <path d="M0 62Q28 48 56 62T104 58V100H0z" fill="#8fd19a" />
            <path d="M0 76Q40 60 104 74V100H0z" fill="#4db36b" />
          </g>
        </svg>
        <Familia arte={QUEM[faixa]} faixa={faixa} />
      </span>
      <Star className="kz-medalha__estrela" fill="currentColor" aria-hidden />
      <Ladrilho icone={icone} cor={cor} />
    </span>
  )
}
