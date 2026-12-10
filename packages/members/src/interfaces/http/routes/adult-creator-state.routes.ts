import { Elysia, t } from 'elysia'
import type { ToolAccessService } from '../../../application/creator-tools/tool-access.service'
import type { AdultProfileService } from '../../../application/profiles/adult-profile.service'
import { assertInternalCaller } from '../auth'

/**
 * S2S Hub → members (nenhuma rota da borda expõe este endpoint). O estado de criador da conta
 * adulta para a publicação na Mostra: as ferramentas da faixa Realizador ∪ o que a conta já tinha
 * ganhado (lote FA, `ToolAccessService`) e a escolha de aparecer. O nome público é o apelido do
 * Auth, lido pelo Hub.
 */
export function adultCreatorStateRoutes(deps: {
  tools: Pick<ToolAccessService, 'capabilitiesOf'>
  profiles: Pick<AdultProfileService, 'read'>
  internalToken?: string
}) {
  return new Elysia({ name: 'adult-creator-state' })
    .onTransform(({ headers }) =>
      assertInternalCaller(headers['x-internal-token'], deps.internalToken),
    )
    .get(
      '/members/internal/adult-creator-state',
      async ({ query }) => {
        const [capabilities, identity] = await Promise.all([
          deps.tools.capabilitiesOf({ kind: 'adult', userId: query.userId }),
          deps.profiles.read(query.userId),
        ])
        return {
          audience: 'adult' as const,
          capabilities: [...capabilities],
          // Só a escolha de aparecer: o nome público é o apelido do Auth, e o Hub valida o objeto
          // estrito (um campo a mais derrubaria a publicação adulta).
          identity: { publicEnabled: identity.publicEnabled },
        }
      },
      { query: t.Object({ userId: t.String({ format: 'uuid' }) }) },
    )
}
