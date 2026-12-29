import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import {
  hasTool,
  learnerTools,
  learnerToolsForSession,
} from '@sistemazero/member-shell/lib/learner-tools'
import { isPrivilegedRole } from '@sistemazero/member-shell/lib/studio-tier'
import { studioExampleFilesBase } from '@sistemazero/member-shell/server/studio-example-files'
import { canShowPythonCreationForTools } from '@sistemazero/member-shell/server/studio-unlocks'
import {
  EstudioSemBlocos,
  FerramentaDeOutraFaixa,
  FerramentaForaDoAcesso,
} from '@/components/kids/ferramenta-fechada'
import { FerramentaNaoAbriu } from '@/components/kids/moldura/nao-abriu'
import { StudioFullClient } from '@/components/kids/studio-full-client'
import { ToolRouteRecado } from '@/components/kids/tool-route-recado'
import { toolInBand, toolOpensAtBand } from '@/lib/tool-opens-at'
import {
  checkCreativeToolsAccessReadonly,
  getGamificationReadonly,
  getStudioUnlocksReadonly,
} from '@/server/members'
import { childMayOpenRooms } from '@/server/multiplayer-kids'
import { getSession } from '@/server/session'
import { studioGate } from '@/server/studio-gate'
import { studioToolsForSession } from '@/server/studio-preview'
import { prepareStudioServices } from '@/server/studio-services'
import { vozDoNome } from '@/server/voz-do-nome'

export const dynamic = 'force-dynamic'

/** Não deu para conferir o acesso agora: é diferente de estar fechada para esta pessoa. */
const NAO_ABRIU = <ToolRouteRecado screen={<FerramentaNaoAbriu ferramenta="estudio" />} />

/**
 * Estúdio Completo — produto vendável (igual ao Mural/Clube): quem comprou acessa o
 * editor; quem não, vê o recado gentil. O gate é resolvido no SERVIDOR (sem acesso →
 * o editor pesado nem é carregado). `estudio-completo` = ref do produto (ver
 * `STUDIO_ACCESS_REF` no member-shell). Acesso resolve pela CONTA (o responsável compra).
 *
 * São 3 estados, NÃO 2: o members RESPONDEU (200) e não tem o produto → bloqueio real
 * (`FerramentaForaDoAcesso`, "peça a um responsável"); o gateway/token soluçou (status ≠ 200,
 * ex.: 502/401) → "tente de novo" (`FerramentaNaoAbriu`), pois mostrar "ainda não
 * liberado" a quem JÁ comprou, num erro transitório, mentiria que ela não tem acesso.
 */
export default async function EstudioPage({
  searchParams,
}: {
  searchParams: Promise<{ missao?: string; projeto?: string; ideia?: string }>
}) {
  const { missao, projeto, ideia } = await searchParams
  const readServices = prepareStudioServices()
  const [res, session, gam, unlocksRes] = await Promise.all([
    // ⚠️ Pede refs `estudio-completo,pinta,molda` numa ida SÓ: o gate segue sendo o
    // `estudio-completo`; a posse do PINTA liga o "Trazer do Pinta" e a do MOLDA o
    // "Trazer do Molda" no editor (produtos vendidos à parte — cross-app só com posse
    // dos dois lados).
    checkCreativeToolsAccessReadonly(),
    getSession(),
    // Política/earned do perfil → capacidades do editor. `withRanking:true` casa a chave do
    // React.cache com a da (app)/layout (dedup, sem ida extra). Best-effort.
    getGamificationReadonly({ withRanking: true }).catch(() => null),
    // Paleta pelo CURRÍCULO: bônus concluídos + cursos da jornada concluídos e publicados.
    // É a paleta INTEIRA (sem reserva), então falhar aqui é "indisponível", nunca "sem blocos".
    getStudioUnlocksReadonly().catch(() => null),
  ])
  // Os recados rolam na própria caixa: a rota trava a altura na janela (ver `ToolRouteRecado`).
  if (res.status !== 200) return NAO_ABRIU
  const hasAccess = res.body?.access?.['estudio-completo'] === true
  if (!hasAccess) {
    const lockedTools = gam?.status === 200 ? learnerTools(gam.body) : null
    const opensAt = toolOpensAtBand('estudio-completo', lockedTools)
    const earned = toolInBand('estudio-completo', lockedTools)
    return (
      <ToolRouteRecado
        screen={<FerramentaForaDoAcesso ferramenta="estudio" opensAt={opensAt} earned={earned} />}
      />
    )
  }
  const pintaOwned = res.body?.access?.pinta === true
  const moldaOwned = res.body?.access?.molda === true
  // Falha ao ler as ferramentas não pode virar Faísca: isso esconderia ferramentas de uma
  // criança que já as tem. Mantemos o mesmo estado honesto de indisponibilidade.
  if (gam?.status !== 200) return NAO_ABRIU
  const learner = learnerToolsForSession(gam.body, session)
  if (!learner) return NAO_ABRIU
  const tools = await studioToolsForSession(learner, session)
  // As ferramentas da faixa decidem livre/Ponte/Pro; a paleta vem do CURRÍCULO e os cursos
  // conquistados decidem os BLOCOS. O produto pode estar comprado pela conta, mas a criação
  // livre só começa com algum bloco conquistado. Dentro das aulas o Estúdio segue disponível.
  const gate = studioGate(tools, unlocksRes)
  if (gate.kind === 'unavailable') return NAO_ABRIU
  if (gate.kind === 'locked') {
    return (
      <ToolRouteRecado
        screen={
          gate.reason === 'no-blocks' ? (
            EstudioSemBlocos
          ) : (
            <FerramentaDeOutraFaixa
              ferramenta="estudio"
              opensAt={toolOpensAtBand('estudio-completo', tools)}
              moldaAberto={moldaOwned && hasTool(tools, 'molda')}
            />
          )
        }
      />
    )
  }
  const { tier } = gate
  // No Explorador, falar o nome do jogo não depende do Zappy.
  const [services, falaDoNome] = await Promise.all([
    readServices(session, learner, gam.body),
    vozDoNome(tools.band, session),
  ])
  // Exemplos prontos (vitrine + "Exemplos clássicos") aparecem SÓ p/ a EQUIPE
  // interna (superadmin/admin/staff), enquanto a usuária valida o catálogo — o
  // cliente segue sem eles. Deriva do PAPEL da conta, não do rank: uma criança
  // que chegou a Lenda (rank `god`) NÃO é equipe e continua sem exemplos.
  const showExamples = tools.catalog === 'all' && isPrivilegedRole(session?.role)
  return (
    <StudioFullClient
      viewerId={session?.id ?? null}
      {...services}
      voiceInputEnabled={services.voiceInputEnabled || falaDoNome}
      tier={tier}
      preferencesReadOnly={isReadonlyImpersonation(session)}
      showExamples={showExamples}
      // Laboratório do Multiplayer: só a equipe, pelo mesmo papel da conta.
      multiplayerLab={showExamples}
      // MP-45: a aba "Jogar junto" da criança (Multiplayer aberto para as famílias e a chave
      // "Abrir salas com os jogos que criou"). O servidor das salas decide de novo a cada sala.
      multiplayerRooms={childMayOpenRooms(session, gam.body) ? 'child' : undefined}
      exampleFilesBaseUrl={studioExampleFilesBase()}
      // A prévia da equipe (`tools` do Estúdio com `catalog: 'all'`) oferece Python sem conquista,
      // como o `free-options` dela já libera; quem aprende, pela conquista Python.
      showPythonCreation={canShowPythonCreationForTools(
        tools,
        unlocksRes?.status === 200 && unlocksRes.body ? unlocksRes.body.blocks : [],
      )}
      taskId={missao ?? null}
      initialProjectId={projeto ?? null}
      // "Fazer no Estúdio" do Pensa Faísca: o cliente só usa o quadro com o projeto dele.
      ideaBoardId={ideia ?? null}
      pintaOwned={pintaOwned}
      moldaOwned={moldaOwned}
      // Virada, lote V6: onde as criações moram (a leitura de acesso diz só fora do legacy).
      creationSource={res.body?.creationSource}
    />
  )
}
