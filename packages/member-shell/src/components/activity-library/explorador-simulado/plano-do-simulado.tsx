// `.tsx` por causa do export `./components/*` do pacote (como o `modelo.tsx`).
import {
  type ActivityAssessmentPlan,
  type ActivityAssessmentPlanInput,
  ActivityAssessmentPlanSchema,
} from '@sistemazero/core/activity-learning'
import { sessionFetch } from '../../../lib/session-fetch'

/**
 * O plano da prova do Arquiteto (a estratégia, a meta por trecho e se a criança mostra o processo
 * ao adulto), guardado à parte da resposta: `GET|PUT <base>/tentativas/<tentativa>/plano`. A casca
 * recebe isto pronto (os testes passam um falso); sem ele, o plano fica só na tela.
 */
export type PlanoDoSimulado = Readonly<{
  ler: () => Promise<ActivityAssessmentPlan>
  gravar: (input: ActivityAssessmentPlanInput) => Promise<ActivityAssessmentPlan>
}>

type Buscar = (url: string, init?: RequestInit) => Promise<Response>

async function lerPlano(resposta: Response): Promise<ActivityAssessmentPlan> {
  const body = (await resposta.json().catch(() => null)) as unknown
  if (!resposta.ok) throw new Error('Não deu para guardar o plano agora.')
  return ActivityAssessmentPlanSchema.parse(body)
}

/** O plano pela rota da criança (`/api/bibliotecas` no Kids), com a sessão do documento. */
export function planoDoSimulado({
  base,
  attemptId,
  buscar = sessionFetch,
}: Readonly<{ base: string; attemptId: string; buscar?: Buscar }>): PlanoDoSimulado {
  const url = `${base}/tentativas/${encodeURIComponent(attemptId)}/plano`
  return {
    ler: async () => lerPlano(await buscar(url, { cache: 'no-store' })),
    gravar: async (input) =>
      lerPlano(
        await buscar(url, {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(input),
        }),
      ),
  }
}
