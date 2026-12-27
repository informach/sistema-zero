import type { ActivityInteractionFigure } from '@sistemazero/core/activity-interactions'
import { DESENHOS_ANO } from './ano'
import { DESENHOS_ARQUITETO_CANGURU_B } from './arquiteto-canguru-b'
import { DESENHOS_ARQUITETO_CANGURU_C } from './arquiteto-canguru-c'
import { DESENHOS_ARQUITETO_FASE1 } from './arquiteto-fase1'
import { DESENHOS_ARQUITETO_FASE2 } from './arquiteto-fase2'
import { DESENHOS_CANGURU } from './canguru'
import { DESENHOS_CONSTRUTOR_ANO } from './construtor-ano'
import { DESENHOS_CONSTRUTOR_CANGURU_E } from './construtor-canguru-e'
import { DESENHOS_CONSTRUTOR_CANGURU_P } from './construtor-canguru-p'
import { DESENHOS_CONSTRUTOR_FASE1 } from './construtor-fase1'
import { DESENHOS_CONSTRUTOR_FASE2 } from './construtor-fase2'
import { DESENHOS_FASE1 } from './fase1'
import { DESENHOS_FASE2 } from './fase2'
import { DESENHOS_INVENTOR_CANGURU_B } from './inventor-canguru-b'
import { DESENHOS_INVENTOR_CANGURU_E } from './inventor-canguru-e'
import { DESENHOS_INVENTOR_FASE1 } from './inventor-fase1'
import { DESENHOS_INVENTOR_FASE2 } from './inventor-fase2'
import { DESENHOS_REALIZADOR_BASE } from './realizador-base'
import { DESENHOS_REALIZADOR_INTERMEDIARIA } from './realizador-intermediaria'
import { DESENHOS_VISIONARIO_CANGURU_J } from './visionario-canguru-j'
import { DESENHOS_VISIONARIO_CANGURU_S } from './visionario-canguru-s'
import { DESENHOS_VISIONARIO_FASE1 } from './visionario-fase1'
import { DESENHOS_VISIONARIO_FASE2 } from './visionario-fase2'

export { AlternativaDesenho } from './formas'

export const DESENHOS_DO_EXPLORADOR = {
  ...DESENHOS_FASE1,
  ...DESENHOS_FASE2,
  ...DESENHOS_CANGURU,
  ...DESENHOS_ANO,
  ...DESENHOS_CONSTRUTOR_FASE1,
  ...DESENHOS_CONSTRUTOR_FASE2,
  ...DESENHOS_CONSTRUTOR_CANGURU_P,
  ...DESENHOS_CONSTRUTOR_CANGURU_E,
  ...DESENHOS_CONSTRUTOR_ANO,
  ...DESENHOS_INVENTOR_FASE1,
  ...DESENHOS_INVENTOR_FASE2,
  ...DESENHOS_INVENTOR_CANGURU_E,
  ...DESENHOS_INVENTOR_CANGURU_B,
  ...DESENHOS_ARQUITETO_FASE1,
  ...DESENHOS_ARQUITETO_FASE2,
  ...DESENHOS_ARQUITETO_CANGURU_B,
  ...DESENHOS_ARQUITETO_CANGURU_C,
  ...DESENHOS_VISIONARIO_FASE1,
  ...DESENHOS_VISIONARIO_FASE2,
  ...DESENHOS_VISIONARIO_CANGURU_J,
  ...DESENHOS_VISIONARIO_CANGURU_S,
  ...DESENHOS_REALIZADOR_BASE,
  ...DESENHOS_REALIZADOR_INTERMEDIARIA,
}

type FiguraDoExplorador = Extract<ActivityInteractionFigure, { kind: 'explorador' }>

/** A figura da questão (520 × 300), descrita em texto para quem não vê o desenho. */
export function ExploradorFigura({
  figure,
  className,
}: Readonly<{ figure: FiguraDoExplorador; className?: string }>) {
  const Desenho = DESENHOS_DO_EXPLORADOR[figure.desenho]
  return (
    <svg
      viewBox="0 0 520 300"
      role="img"
      aria-label={figure.description}
      className={className}
      style={{ display: 'block', width: '100%', height: '100%' }}
    >
      {Desenho ? (
        <Desenho v={figure.valores} />
      ) : (
        <text x={260} y={150} textAnchor="middle" fontSize={22} fill="#46536e">
          {figure.title}
        </text>
      )}
    </svg>
  )
}
