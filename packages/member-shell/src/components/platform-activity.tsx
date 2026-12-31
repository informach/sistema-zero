import type { LearningAnswers } from '@sistemazero/core/learning'
import type { ComponentType } from 'react'

interface Props {
  answers: LearningAnswers
  onChange: (value: LearningAnswers) => void
}
const screens: Readonly<Record<string, ComponentType<Props>>> = {}
export function PlatformActivityView({ id, ...props }: Props & { id: string }) {
  const Screen = screens[id]
  return Screen ? <Screen {...props} /> : <p role="alert">Não foi possível abrir esta atividade.</p>
}
