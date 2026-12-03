'use client'

import { createContext, useContext } from 'react'

/** Apenas referências do conteúdo já autorizado. Nenhum ator, licença ou estado de aprendizagem. */
const LessonContentLocation = createContext<Readonly<{
  courseSlug: string
  lessonId: string
}> | null>(null)
export const LessonContentLocationProvider = LessonContentLocation.Provider
export const useLessonContentLocation = () => useContext(LessonContentLocation)
