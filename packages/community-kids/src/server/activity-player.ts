import 'server-only'
import { createActivityPlayerRoutes } from '@sistemazero/member-shell/routes/activity-player'
import { createExamAnswerMediaRoutes } from '@sistemazero/member-shell/routes/exam-answer-media'
import { privateActivityStorage } from '@sistemazero/member-shell/server/activity-storage'
import { shell } from './shell-context'

/**
 * P1-11: player de atividades da criança (rotas finas em app/api). A dupla montada pelo
 * responsável mora no Sistema Zero Família.
 */
export const activityPlayer = createActivityPlayerRoutes({
  session: shell.session,
  gateway: shell.gateway.gatewayFetch,
  storage: privateActivityStorage,
})

/** O desenho e a fala da resposta explicada da prova (item c da 2ª fase da OBMEP do Inventor). */
export const examAnswerMedia = createExamAnswerMediaRoutes({ session: shell.session })
