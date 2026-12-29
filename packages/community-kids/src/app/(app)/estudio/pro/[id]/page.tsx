import { learnerToolsForSession } from '@sistemazero/member-shell/lib/learner-tools'
import { redirect } from 'next/navigation'
import { FerramentaForaDoAcesso } from '@/components/kids/ferramenta-fechada'
import { FerramentaNaoAbriu } from '@/components/kids/moldura/nao-abriu'
import { StudioProClient } from '@/components/kids/studio-pro-client'
import { ToolRouteRecado } from '@/components/kids/tool-route-recado'
import { toolInBand, toolOpensAtBand } from '@/lib/tool-opens-at'
import {
  checkCreativeToolsAccessReadonly,
  getGamificationReadonly,
  getStudioUnlocksReadonly,
} from '@/server/members'
import { getSession } from '@/server/session'
import { studioToolsForSession } from '@/server/studio-preview'
import { resolveStudioProAccess } from '@/server/studio-pro-access'
import { prepareStudioServices } from '@/server/studio-services'

export const dynamic = 'force-dynamic'

/** Não deu para conferir o acesso agora: é diferente de estar fechada para esta pessoa. */
const NAO_ABRIU = <ToolRouteRecado screen={<FerramentaNaoAbriu ferramenta="estudio" />} />

// Id de projeto = ULID/charset seguro do Studio (`/^[A-Za-z0-9_-]+$/`). Id fora disso
// nunca é um projeto real → volta pra lista sem tocar o storage.
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/

/**
 * Rota ISOLADA do modo Código (projeto PRO / WebContainer) do Estúdio Completo. É a
 * ÚNICA página do app com COOP/COEP + CSP relaxada (WASM) — escopados no `next.config`
 * — para o WebContainer bootar sem afrouxar a segurança do resto do app kids.
 *
 * Gate defensivo (URL direta): mesmo dos 3 estados do `/estudio` (indisponível /
 * bloqueado / ok) + **exige a capacidade PRO** da política persistida. Sem ela,
 * volta pro `/estudio`. O editor pesado só carrega no cliente (`StudioProClient`).
 */
export default async function EstudioProPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams?: Promise<{ missao?: string | string[]; embed?: string | string[] }>
}) {
  const { id } = await params
  const query = await searchParams
  const taskId =
    typeof query?.missao === 'string' && /^[0-9a-f-]{36}$/i.test(query.missao) ? query.missao : null
  if (!ID_RE.test(id)) redirect('/estudio')

  const readServices = prepareStudioServices()
  const [res, session, gam, unlocks] = await Promise.all([
    checkCreativeToolsAccessReadonly(),
    getSession(),
    getGamificationReadonly({ withRanking: true }).catch(() => null),
    getStudioUnlocksReadonly().catch(() => null),
  ])
  // Os recados rolam na própria caixa: a rota trava a altura na janela (ver `ToolRouteRecado`).
  if (res.status !== 200 || gam?.status !== 200) {
    return NAO_ABRIU
  }
  const learner = learnerToolsForSession(gam.body, session)
  if (!learner) return NAO_ABRIU
  const tools = await studioToolsForSession(learner, session)
  const access = resolveStudioProAccess({
    language: 'any',
    session,
    studioAccess: res.body?.access?.['estudio-completo'] === true,
    tools,
    blocks: unlocks?.status === 200 && unlocks.body ? unlocks.body.blocks : null,
  })
  if (
    !access.allowed &&
    (access.code === 'JOURNEY_UNAVAILABLE' || access.code === 'CURRICULUM_UNAVAILABLE')
  )
    return NAO_ABRIU
  if (!access.allowed && access.code === 'STUDIO_ACCESS_REQUIRED') {
    const opensAt = toolOpensAtBand('estudio-completo', tools)
    const earned = toolInBand('estudio-completo', tools)
    return (
      <ToolRouteRecado
        screen={<FerramentaForaDoAcesso ferramenta="estudio" opensAt={opensAt} earned={earned} />}
      />
    )
  }
  // A página é protegida pelo proxy, mas mantém o redirect defensivo para URL direta.
  if (!access.allowed) redirect('/estudio')
  const services = await readServices(session, learner, gam.body)

  return (
    <StudioProClient
      viewerId={session?.id ?? null}
      projectId={id}
      sonoraBand={tools.band ?? undefined}
      taskId={taskId}
      // Num quadro por cima do jogo (lacunas, 01/11/2026): ao sair, avisa o jogo.
      incorporadoNoArquipelago={query?.embed === 'arquipelago'}
      pintaOwned={res.body?.access?.pinta === true}
      // Virada, lote V6: onde as criações moram (a leitura de acesso diz só fora do legacy).
      creationSource={res.body?.creationSource}
      moldaOwned={res.body?.access?.molda === true}
      // A mesma view canônica já lida para Pro fornece a capacidade de IA,
      // separada das ferramentas e do currículo.
      {...services}
    />
  )
}
