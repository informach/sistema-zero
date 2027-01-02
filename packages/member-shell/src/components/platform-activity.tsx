import type { LearningAnswers } from '@sistemazero/core/learning'
import { type ComponentType, createContext, useContext } from 'react'

export interface PlatformActivityProps {
  courseSlug: string
  lessonId: string
  blockId: string
  preview: boolean
  instructions: string
  answers: LearningAnswers
  onChange: (value: LearningAnswers) => void
}
export type PlatformActivityScreens = Readonly<Record<string, ComponentType<PlatformActivityProps>>>

export const PlatformScreens = createContext<PlatformActivityScreens>({})
export function PlatformActivityView({
  id,
  screens,
  ...props
}: PlatformActivityProps & { id: string; screens?: PlatformActivityScreens }) {
  const registry = useContext(PlatformScreens)
  const Screen = (screens ?? registry)[id]
  return Screen ? <Screen {...props} /> : <p role="alert">Não foi possível abrir esta atividade.</p>
}
