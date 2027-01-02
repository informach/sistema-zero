import type { ToolGate } from '@sistemazero/core/course-tools'
import { createContext } from 'react'
import type { Suggestion } from '../course-tools/profiles'
export const GameGate = createContext<ToolGate | undefined>(undefined)
export const ChildSuggestions = createContext<Suggestion[]>([])

export const LessonLinks = createContext<{ viewer?: string; plan?: ToolGate; ids?: string[] }>({})
