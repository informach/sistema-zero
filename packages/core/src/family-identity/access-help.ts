import { z } from 'zod'
export const accessTopics = {
  pinta: 'usar o Pinta',
  molda: 'usar o Molda',
  pensa: 'usar o Pensa',
  studio: 'usar o Estúdio',
  sonora: 'usar o Sonora',
  course: 'abrir um curso',
  library: 'entrar em uma biblioteca',
  activity: 'fazer uma atividade',
} as const
export type AccessTopic = keyof typeof accessTopics
export const topicSchema = z.enum(Object.keys(accessTopics) as [AccessTopic, ...AccessTopic[]])
export const askAccessSchema = z.strictObject({
  topic: topicSchema,
  binding: z.string().regex(/^[0-9a-f]{64}$/),
})
export const replyAccessSchema = z.strictObject({
  id: z.uuid(),
  decision: z.enum(['later', 'checked']),
})
export type HelpStatus = {
  state: 'ready' | 'pending' | 'later' | 'checked' | 'unavailable'
  recipient?: string
  binding?: string
}
export type FamilyAccessMessage = {
  id: string
  profileId: string
  name: string
  familyId: string
  topic: AccessTopic
  createdAt: string
}
