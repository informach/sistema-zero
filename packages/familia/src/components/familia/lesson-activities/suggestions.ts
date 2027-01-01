import { createContext } from 'react'
import type { Suggestion } from '../course-tools/profiles'
export const ChildSuggestions = createContext<Suggestion[]>([])
