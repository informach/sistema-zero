import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { aiChatAllowed, schoolAllowsAiChat } from '@sistemazero/member-shell/lib/ai-chat-controls'
import {
  hasTool,
  learnerTools,
  learnerToolsForSession,
} from '@sistemazero/member-shell/lib/learner-tools'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/voice-transcribe'
import { FerramentaForaDoAcesso } from '@/components/kids/ferramenta-fechada'
import { FerramentaNaoAbriu } from '@/components/kids/moldura/nao-abriu'
import { PensaClient } from '@/components/kids/pensa-client'
import { ToolRouteRecado } from '@/components/kids/tool-route-recado'
import { getEnv } from '@/lib/env'
import { toolInBand, toolOpensAtBand } from '@/lib/tool-opens-at'
import {
  checkCreativeToolsAccessReadonly,
  checkPensaAccessReadonly,
  checkPintaAccessReadonly,
  getGamificationReadonly,
  getStudioUnlocksReadonly,
} from '@/server/members'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { studioGate } from '@/server/studio-gate'

export const dynamic = 'force-dynamic'

/** Não deu para conferir o acesso agora: é diferente de estar fechada para esta pessoa. */
const NAO_ABRIU = <ToolRouteRecado screen={<FerramentaNaoAbriu ferramenta="pensa" />} />

/** A licença abre os quadros manuais em todas as faixas. O planejador antigo e a ajuda
 * opcional conservam sua autorização de IA, idade e controles parentais próprios. */
export default async function PensaPage({
  searchParams,
}: {
  searchParams: Promise<{ plano?: string; ajuda?: string; quadro?: string; modo?: string }>
}) {
  const { plano, ajuda, quadro, modo } = await searchParams
  // `session.id` = o PERFIL ativo (kids) → o Modo Missão semeia/abre o projeto do
  // Estúdio no MESMO namespace do IndexedDB que o /estudio usa (fase R do Pensa).
  // A posse do PINTA (produto à parte) só liga o "Desenhar no Pinta" das missões:
  // best-effort — soluço na checagem degrada escondendo o botão, nunca trava a página.
  const [res, gam, session] = await Promise.all([
    checkPensaAccessReadonly(),
    getGamificationReadonly({ purpose: 'required' }).catch(() => null),
    getSession(),
  ])
  // Os recados rolam na própria caixa: a rota trava a altura na janela (ver `ToolRouteRecado`).
  if (res.status !== 200) return NAO_ABRIU
  const hasAccess = res.body?.access?.pensa === true
  if (!hasAccess) {
    const lockedTools = gam?.status === 200 ? learnerTools(gam.body) : null
    const opensAt = toolOpensAtBand('pensa', lockedTools)
    const earned = toolInBand('pensa', lockedTools)
    return (
      <ToolRouteRecado
        screen={<FerramentaForaDoAcesso ferramenta="pensa" opensAt={opensAt} earned={earned} />}
      />
    )
  }
  if (gam?.status !== 200) return NAO_ABRIU
  // As ferramentas da faixa (Trilhas por faixa, T8); sem a leitura, indisponível.
  const tools = learnerTools(gam.body)
  if (!tools) return NAO_ABRIU
  const comIa = hasTool(tools, 'pensa') && hasTool(tools, 'ai')
  const aiAllowed = comIa && aiChatAllowed(gam.body)
  // Só a faixa que teria a conversa conta que ela foi desligada, e por quem.
  const aiOff =
    comIa && !aiAllowed ? (schoolAllowsAiChat(gam.body) ? 'familia' : 'escola') : undefined
  // Contar a ideia falando (14/10/2026): a MESMA régua da aula e dos Recados (criança, sem sessão
  // de suporte, fala ligada no servidor, escolha dos pais relida no PRÓPRIO perfil). Decisão dela:
  // sem interruptor à parte para o texto que vai ao Zappy — é a dúvida da criança sobre o jogo
  // ("meu personagem não pulou"), o mesmo tipo de texto que ela já escreve à mão.
  const faiscaExtras =
    session?.id && !isReadonlyImpersonation(session) && learnerToolsForSession(gam.body, session)
  const [profile, studioIdeas, pintaDrawings] = await Promise.all([
    session?.kids?.kind === 'student' && !session.act && isVoiceInputConfigured()
      ? shell.auth.getMyProfileReadonly().catch(() => null)
      : null,
    faiscaExtras ? pensaStudioIdeasAccess(tools) : null,
    faiscaExtras ? pensaPintaDrawingsAccess(tools) : false,
  ])
  const perfilDaFala = profile?.status === 200 ? profile.body?.profile : null
  return (
    <PensaClient
      key={session?.id}
      band={tools.band}
      aiAllowed={aiAllowed}
      aiOff={aiOff}
      initialBoardId={quadro ?? null}
      initialPlanner={modo === 'planos'}
      viewerId={session?.id}
      voiceEnabled={perfilDaFala?.id === session?.id && perfilDaFala?.voiceInputEnabled === true}
      narrationEnabled={Boolean(getEnv().ELEVENLABS_API_KEY)}
      initialProjectId={plano ?? null}
      initialHelpMissionId={ajuda ?? null}
      supportReadOnly={isReadonlyImpersonation(session)}
      studioIdeas={studioIdeas !== null}
      studioCreationSource={studioIdeas?.creationSource}
      pintaDrawings={pintaDrawings}
    />
  )
}

/**
 * "Fazer no Estúdio" do quadro da Faísca: o Estúdio comprado e aberto para esta criança (a mesma
 * porta do `/estudio`) com a Cena Viva no jeito da faixa. Vale para a Faísca e o Explorador. Qualquer falha esconde o botão, nunca
 * trava o Pensa.
 */
async function pensaStudioIdeasAccess(tools: NonNullable<ReturnType<typeof learnerTools>>) {
  if ((tools.band !== 'faisca' && tools.band !== 'explorador') || !hasTool(tools, 'studio'))
    return null
  const [access, unlocks] = await Promise.all([
    checkCreativeToolsAccessReadonly().catch(() => null),
    getStudioUnlocksReadonly().catch(() => null),
  ])
  if (access?.status !== 200 || access.body?.access?.['estudio-completo'] !== true) return null
  // Durante a migração, a ausência no armazenamento antigo não prova que o jogo é novo.
  if (access.body.creationSource === 'migrating') return null
  const gate = studioGate(tools, unlocks)
  if (gate.kind !== 'open' || gate.tier.cenaViva !== tools.band) return null
  return { creationSource: access.body.creationSource }
}

/**
 * "Meus desenhos" do quadro da Faísca: o Pinta comprado e na faixa da criança. Qualquer falha
 * esconde a aba, nunca trava o Pensa.
 */
async function pensaPintaDrawingsAccess(tools: NonNullable<ReturnType<typeof learnerTools>>) {
  if (tools.band !== 'faisca' || !hasTool(tools, 'pinta')) return false
  const access = await checkPintaAccessReadonly().catch(() => null)
  return access?.status === 200 && access.body?.access?.pinta === true
}
