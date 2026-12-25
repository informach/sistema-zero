import { cenaReadyArt, svgDataUrl } from '@sistemazero/core/cena-art'
import { cenaIconColour } from '@sistemazero/core/cena-art/drawers'
import { CENA_ICONS, type CenaIcon } from '@sistemazero/core/cena-art/icons'
import type { ObjectiveSymbol, ProjectObjectiveKind } from '@sistemazero/core/learning'
import { type CorDeFuncao, type Icone, Ladrilho } from '@sistemazero/ui/kids'
import { Code2, Gamepad2, Lightbulb, Puzzle } from 'lucide-react'

const DO_JEITO: Readonly<Record<ProjectObjectiveKind, { icone: Icone; cor: CorDeFuncao }>> = {
  block: { icone: Puzzle, cor: 'roxo' },
  idea: { icone: Lightbulb, cor: 'laranja' },
  game: { icone: Gamepad2, cor: 'azul' },
  function: { icone: Code2, cor: 'teal' },
  script: { icone: Code2, cor: 'teal' },
}

function Figura({ simbolo }: { simbolo: ObjectiveSymbol }) {
  const arte = cenaReadyArt(simbolo)
  return arte ? (
    <img src={svgDataUrl(arte.svg)} alt="" draggable={false} />
  ) : simbolo in CENA_ICONS ? (
    <span
      className="kz-ladrilho"
      style={{ background: cenaIconColour(simbolo as CenaIcon) }}
      aria-hidden
    >
      <img src={CENA_ICONS[simbolo as CenaIcon]} alt="" draggable={false} />
    </span>
  ) : null
}

/**
 * O objetivo em figuras: o personagem e os desenhos dos blocos, iguais aos do Estúdio. Fora da Cena
 * Viva, um desenho só, do tipo de coisa que o objetivo pede.
 */
export function FigurasDoObjetivo({
  simbolos,
  jeito,
}: {
  simbolos?: readonly ObjectiveSymbol[]
  jeito: ProjectObjectiveKind
}) {
  if (!simbolos?.length) return <Ladrilho {...DO_JEITO[jeito]} />
  return simbolos.map((simbolo, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: a mesma figura pode aparecer duas vezes, e a ordem é fixa.
    <Figura key={i} simbolo={simbolo} />
  ))
}
