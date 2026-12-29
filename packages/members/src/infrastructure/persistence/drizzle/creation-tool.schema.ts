import { pgSchema } from 'drizzle-orm/pg-core'

const members = pgSchema('members')

export const creationToolEnum = members.enum('creation_tool', [
  'studio',
  'pinta',
  'molda',
  'lesson-studio',
  'lesson-pinta',
  // O rascunho do bloco de Molda (29/11/2026), um item por bloco, como os dois de cima.
  'lesson-molda',
  'lesson-pensa',
  'sonora',
])
