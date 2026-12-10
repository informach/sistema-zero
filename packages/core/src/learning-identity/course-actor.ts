import type { z } from 'zod'
import { LearningDeliveryActorSchema } from './delivery-actor'

/**
 * Origem HMAC da confirmação de material: o perfil (Study) ou a conta regular. A sessão parental
 * do Kids saiu na camada 3 do corte (06/12/2026); o responsável baixa pela conta, no Família.
 */
export const LearningCourseDeliveryActorSchema = LearningDeliveryActorSchema
export type LearningCourseDeliveryActor = z.infer<typeof LearningCourseDeliveryActorSchema>
