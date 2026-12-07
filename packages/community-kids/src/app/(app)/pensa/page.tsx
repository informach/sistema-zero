import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import {
  aiChatAllowed,
  parentAllowsAiChat,
} from '@sistemazero/member-shell/lib/kids-journey-access'
import { hasTool, learnerTools } from '@sistemazero/member-shell/lib/learner-tools'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/voice-transcribe'
import { KidsBandLockedTool } from '@/components/kids/kids-band-locked-tool'
import { KidsLockedPensa } from '@/components/kids/kids-locked-pensa'
import { KidsPensaAiOff } from '@/components/kids/kids-pensa-ai-off'
import { KidsPensaUnavailable } from '@/components/kids/kids-pensa-unavailable'
import { PensaClient } from '@/components/kids/pensa-client'
import { ToolRouteRecado } from '@/components/kids/tool-route-recado'
import { getEnv } from '@/lib/env'
import { toolInBand, toolOpensAtBand } from '@/lib/tool-opens-at'
import { checkPensaAccessReadonly, getGamificationReadonly } from '@/server/members'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell'

export const dynamic = 'force-dynamic'

/**
 * Pensa — produto vendável (igual ao Estúdio Completo): quem tem o produto planeja
 * seus jogos aqui; quem não, vê o recado gentil. O gate é resolvido no SERVIDOR
 * (sem acesso → o app nem é carregado). `pensa` = ref do produto (ver
 * `PENSA_ACCESS_REF` no member-shell). Acesso resolve pela CONTA (o responsável compra).
 *
 * São 4 estados: indisponível, sem o produto, produto comprado mas jornada abaixo
 * de Inventor(a), e acesso completo. O gate também é reaplicado no BFF.
 */
export default async function PensaPage({
  searchParams,
}: {
  searchParams: Promise<{ plano?: string; ajuda?: string }>
}) {
  const { plano, ajuda } = await searchParams
  // `session.id` = o PERFIL ativo (kids) → o Modo Missão semeia/abre o projeto do
  // Estúdio no MESMO namespace do IndexedDB que o /estudio usa (fase R do Pensa).
  // A posse do PINTA (produto à parte) só liga o "Desenhar no Pinta" das missões:
  // best-effort — soluço na checagem degrada escondendo o botão, nunca trava a página.
  const [res, gam, session] = await Promise.all([
    checkPensaAccessReadonly(),
    getGamificationReadonly().catch(() => null),
    getSession(),
  ])
  // Os recados rolam na própria caixa: a rota trava a altura na janela (ver `ToolRouteRecado`).
  if (res.status !== 200) return <ToolRouteRecado screen={KidsPensaUnavailable} />
  const hasAccess = res.body?.access?.pensa === true
  if (!hasAccess) {
    const lockedTools = gam?.status === 200 ? learnerTools(gam.body) : null
    const opensAt = toolOpensAtBand('pensa', lockedTools)
    const earned = toolInBand('pensa', lockedTools)
    return <ToolRouteRecado screen={<KidsLockedPensa opensAt={opensAt} earned={earned} />} />
  }
  if (gam?.status !== 200) return <ToolRouteRecado screen={KidsPensaUnavailable} />
  // As ferramentas da faixa (Trilhas por faixa, T8); sem a leitura, indisponível.
  const tools = learnerTools(gam.body)
  if (!tools) return <ToolRouteRecado screen={KidsPensaUnavailable} />
  const pensaInBand = hasTool(tools, 'pensa') && hasTool(tools, 'ai')
  // Conversa com o Zappy desligada pelos pais ou pela regra do Zappy da escola (revisão da E6: a
  // mesma régua `aiChatAllowed` do servidor). O motivo é da família ou da escola, não uma faixa que
  // falta; os pais vêm primeiro, como na recusa do Members.
  if (!aiChatAllowed(gam.body) && pensaInBand)
    return (
      <ToolRouteRecado
        screen={
          parentAllowsAiChat(gam.body) ? (
            <KidsPensaAiOff schoolReason={gam.body?.schoolControls?.reason ?? 'indisponivel'} />
          ) : (
            KidsPensaAiOff
          )
        }
      />
    )
  if (!pensaInBand) {
    return (
      <ToolRouteRecado
        screen={<KidsBandLockedTool tool="pensa" opensAt={toolOpensAtBand('pensa', tools)} />}
      />
    )
  }
  // Contar a ideia falando (14/10/2026): a MESMA régua da aula e dos Recados (criança, sem sessão
  // de suporte, fala ligada no servidor, escolha dos pais relida no PRÓPRIO perfil). Decisão dela:
  // sem interruptor à parte para o texto que vai ao Zappy — é a dúvida da criança sobre o jogo
  // ("meu personagem não pulou"), o mesmo tipo de texto que ela já escreve à mão.
  const profile =
    session?.kids?.kind === 'student' && !session.act && isVoiceInputConfigured()
      ? await shell.auth.getMyProfileReadonly().catch(() => null)
      : null
  const perfilDaFala = profile?.status === 200 ? profile.body?.profile : null
  return (
    <PensaClient
      viewerId={session?.id}
      voiceEnabled={perfilDaFala?.id === session?.id && perfilDaFala?.voiceInputEnabled === true}
      narrationEnabled={Boolean(getEnv().ELEVENLABS_API_KEY)}
      initialProjectId={plano ?? null}
      initialHelpMissionId={ajuda ?? null}
      supportReadOnly={isReadonlyImpersonation(session)}
    />
  )
}
