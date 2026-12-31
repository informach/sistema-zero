import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { getEnv } from '@sistemazero/member-shell/lib/env'
import {
  hasTool,
  learnerTools,
  pintaAllowToolsFromTools,
} from '@sistemazero/member-shell/lib/learner-tools'
import { newDrawingSizeFromGamification } from '@sistemazero/member-shell/lib/pinta-paper-size'
import {
  FerramentaDeOutraFaixa,
  FerramentaForaDoAcesso,
} from '@/components/kids/ferramenta-fechada'
import { FerramentaNaoAbriu } from '@/components/kids/moldura/nao-abriu'
import { PintaClient } from '@/components/kids/pinta-client'
import { ToolRouteRecado } from '@/components/kids/tool-route-recado'
import { canOpenPensaStudioTask } from '@/lib/pensa-capabilities'
import { toolInBand, toolOpensAtBand } from '@/lib/tool-opens-at'
import { inventorHostExtras } from '@/server/inventor-host'
import {
  checkPintaAccessReadonly,
  getGamificationReadonly,
  getStudioUnlocksReadonly,
} from '@/server/members'
import { getSession } from '@/server/session'
import { vozDoNome } from '@/server/voz-do-nome'

export const dynamic = 'force-dynamic'

/** Não deu para conferir o acesso agora: é diferente de estar fechada para esta pessoa. */
const NAO_ABRIU = <ToolRouteRecado screen={<FerramentaNaoAbriu ferramenta="pinta" />} />

/**
 * Pinta — produto vendável (igual ao Estúdio Completo/Pensa): a criança desenha os
 * assets dos jogos (personagens com animações, cenários, peças) e manda pro Estúdio.
 * O gate é resolvido no SERVIDOR (sem acesso → o app nem carrega); os DADOS são
 * locais ao navegador (IndexedDB por perfil) — zero backend próprio.
 *
 * São 4 estados: indisponível, sem o produto, produto comprado mas jornada abaixo
 * de Construtor(a), e acesso completo. A mesma ida também resolve o Estúdio.
 *
 * ⚠️ O Pinta abre junto com o Estúdio livre (Construtor(a)), NÃO com o Pensa/Zappy
 * (Inventor(a)): desenhar não chama IA, então não há custo por uso a adiar.
 */
export default async function PintaPage() {
  // `session.id` = o PERFIL ativo (kids) → a galeria do Pinta e a biblioteca
  // "Meus desenhos" do Estúdio usam o MESMO namespace do IndexedDB do /estudio.
  const [res, session, gam, unlocksRes] = await Promise.all([
    checkPintaAccessReadonly(),
    getSession(),
    getGamificationReadonly({ purpose: 'required' }).catch(() => null),
    // Só decide o "Levar ao Estúdio": sem bloco conquistado o Estúdio livre está trancado.
    getStudioUnlocksReadonly().catch(() => null),
  ])
  // Os recados rolam na própria caixa: a rota trava a altura na janela (ver `ToolRouteRecado`).
  if (res.status !== 200) return NAO_ABRIU
  const hasAccess = res.body?.access?.pinta === true
  if (!hasAccess) {
    const lockedTools = gam?.status === 200 ? learnerTools(gam.body) : null
    const opensAt = toolOpensAtBand('pinta', lockedTools)
    const earned = toolInBand('pinta', lockedTools)
    return (
      <ToolRouteRecado
        screen={<FerramentaForaDoAcesso ferramenta="pinta" opensAt={opensAt} earned={earned} />}
      />
    )
  }
  if (gam?.status !== 200) return NAO_ABRIU
  // As ferramentas da faixa (Trilhas por faixa, T8); sem a leitura, indisponível.
  const tools = learnerTools(gam.body)
  if (!tools) return NAO_ABRIU
  if (!hasTool(tools, 'pinta')) {
    return (
      <ToolRouteRecado
        screen={
          <FerramentaDeOutraFaixa ferramenta="pinta" opensAt={toolOpensAtBand('pinta', tools)} />
        }
      />
    )
  }
  const studioAvailable = canOpenPensaStudioTask({
    studioProductOwned: res.body?.access?.['estudio-completo'] === true,
    tools,
    unlocks: unlocksRes,
  })
  // A tela do Inventor: o "Falar" do Registro e a autoria pelo apelido (só na faixa Inventor).
  // No Explorador, a mesma fala dá o nome do desenho.
  const [inventor, falaDoNome] = await Promise.all([
    inventorHostExtras(tools.band, session),
    vozDoNome(tools.band, session),
  ])
  return (
    <PintaClient
      band={tools.band}
      voiceInputEnabled={inventor.voiceInputEnabled || falaDoNome}
      authorNickname={inventor.authorNickname}
      viewerId={session?.id ?? null}
      studioAvailable={studioAvailable}
      allowPensaSketch={
        tools.band === 'faisca' && Boolean(session?.id) && !isReadonlyImpersonation(session)
      }
      narrationEnabled={Boolean(getEnv().ELEVENLABS_API_KEY)}
      // O Pinta essencial nas faixas sem o Pinta completo (Faísca e Explorador).
      allowTools={pintaAllowToolsFromTools(tools)}
      // Virada, lote V6: onde as criações moram (a leitura de acesso diz só fora do legacy).
      creationSource={res.body?.creationSource}
      // O selo "Imagem" do Meu acervo do Construtor: a imagem baixada fica registrada na conta.
      recordImageExports
      // A folha nova do tamanho que o responsável escolheu na aba Criações do Família (16/12/2026).
      newDrawingSize={newDrawingSizeFromGamification(gam.body)}
    />
  )
}
