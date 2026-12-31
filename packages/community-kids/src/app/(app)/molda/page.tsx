import { getEnv } from '@sistemazero/member-shell/lib/env'
import {
  hasTool,
  learnerTools,
  moldaToolAccessFromTools,
} from '@sistemazero/member-shell/lib/learner-tools'
import {
  FerramentaDeOutraFaixa,
  FerramentaForaDoAcesso,
} from '@/components/kids/ferramenta-fechada'
import { MoldaClient } from '@/components/kids/molda-client'
import { FerramentaNaoAbriu } from '@/components/kids/moldura/nao-abriu'
import { ToolRouteRecado } from '@/components/kids/tool-route-recado'
import { canOpenPensaStudioTask } from '@/lib/pensa-capabilities'
import { toolInBand, toolOpensAtBand } from '@/lib/tool-opens-at'
import { inventorHostExtras } from '@/server/inventor-host'
import {
  checkCenariosAccessReadonly,
  checkMoldaAccessReadonly,
  checkPintaAccessReadonly,
  getGamificationReadonly,
  getStudioUnlocksReadonly,
} from '@/server/members'
import { getSession } from '@/server/session'
import { vozDoNome } from '@/server/voz-do-nome'

export const dynamic = 'force-dynamic'

/** Não deu para conferir o acesso agora: é diferente de estar fechada para esta pessoa. */
const NAO_ABRIU = <ToolRouteRecado screen={<FerramentaNaoAbriu ferramenta="molda" />} />

/**
 * Molda — produto vendável (igual ao Pinta): a oficina 3D onde a criança monta
 * modelos low poly, pinta texturas e cria céus 360° para os jogos 3D do Estúdio.
 * O gate é resolvido no SERVIDOR (sem acesso → o app nem carrega); os DADOS são
 * locais ao navegador (IndexedDB por perfil) — zero backend próprio.
 *
 * São 4 estados: indisponível, sem o produto, produto comprado mas jornada abaixo
 * do Explorador(a) de Mundos, e acesso completo. A mesma ida também resolve o Estúdio
 * (`studioOwned` do adapter: atalho e dica do "Trazer do Molda").
 *
 * O seed abre no Explorador(a) de Mundos; a configuração publicada decide quando cada
 * perfil ganha a capacidade. Produto, paleta e criação salva permanecem independentes.
 *
 * As faixas vêm das capacidades canônicas do perfil. A equipe usa a prévia própria do
 * Members, sem posto virtual; a inspeção pedagógica da política pertence ao Admin.
 */
export default async function MoldaPage() {
  const session = await getSession()
  const [res, gam, unlocksRes, cenarios] = await Promise.all([
    checkMoldaAccessReadonly(),
    getGamificationReadonly({ purpose: 'required' }).catch(() => null),
    // Só decide o "Levar ao Estúdio": sem bloco conquistado o Estúdio livre está trancado.
    getStudioUnlocksReadonly().catch(() => null),
    // O atalho da oficina de cenários: só para quem o members abre (hoje, a equipe).
    checkCenariosAccessReadonly().catch(() => null),
  ])
  // Os recados rolam na própria caixa: a rota trava a altura na janela (ver `ToolRouteRecado`).
  if (res.status !== 200) return NAO_ABRIU
  const hasAccess = res.body?.access?.molda === true
  if (!hasAccess) {
    const lockedTools = gam?.status === 200 ? learnerTools(gam.body) : null
    const opensAt = toolOpensAtBand('molda', lockedTools)
    const earned = toolInBand('molda', lockedTools)
    return (
      <ToolRouteRecado
        screen={<FerramentaForaDoAcesso ferramenta="molda" opensAt={opensAt} earned={earned} />}
      />
    )
  }
  if (gam?.status !== 200) return NAO_ABRIU
  // As ferramentas da faixa (Trilhas por faixa, T8); sem a leitura, indisponível.
  const tools = learnerTools(gam.body)
  if (!tools) return NAO_ABRIU
  if (!hasTool(tools, 'molda')) {
    return (
      <ToolRouteRecado
        screen={
          <FerramentaDeOutraFaixa ferramenta="molda" opensAt={toolOpensAtBand('molda', tools)} />
        }
      />
    )
  }
  const studioAvailable = canOpenPensaStudioTask({
    studioProductOwned: res.body?.access?.['estudio-completo'] === true,
    tools,
    unlocks: unlocksRes,
  })
  const toolAccess = moldaToolAccessFromTools(tools)
  // A tela do Inventor: o "Falar" do Registro e a autoria pelo apelido (só na faixa Inventor).
  // No Explorador, a mesma fala dá o nome, e o Pinta é a saída de quando o 3D não abre no aparelho.
  const explorador = tools.band === 'explorador'
  const [inventor, falaDoNome, pinta] = await Promise.all([
    inventorHostExtras(tools.band, session),
    vozDoNome(tools.band, session),
    explorador && hasTool(tools, 'pinta') ? checkPintaAccessReadonly().catch(() => null) : null,
  ])
  return (
    <MoldaClient
      band={tools.band}
      voiceInputEnabled={inventor.voiceInputEnabled || falaDoNome}
      authorNickname={inventor.authorNickname}
      key={session?.id ?? 'local'}
      viewerId={session?.id ?? null}
      studioAvailable={studioAvailable}
      pintaAvailable={pinta?.status === 200 && pinta.body?.access?.pinta === true}
      cenariosAvailable={cenarios?.status === 200 && cenarios.body?.aberto === true}
      toolAccess={toolAccess ?? null}
      narrationEnabled={Boolean(getEnv().ELEVENLABS_API_KEY)}
      // Virada, lote V6: onde as criações moram (a leitura de acesso diz só fora do legacy).
      creationSource={res.body?.creationSource}
    />
  )
}
