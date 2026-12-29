import type { FunnelRepo, Lead } from '../db/repo'
import { isDesafioFunnel, parentsCourseOf } from '../funnels/registry'
import {
  computeFixedAccessExpiry,
  fixedAccessFromSnapshot,
  formatSaoPauloDateTime,
} from '../lib/access-period'
import { courseIntroduction } from '../lib/course-entry'
import type { GatewayClient, SendMessageInput } from '../lib/gateway-client'
import { splitName } from './fulfillment'
import { parsePurchasedOfferSnapshot } from './purchased-offer-snapshot'

export interface WelcomeEmailDeps {
  gateway: GatewayClient
  /** Base do app do aluno ADULTO (link de definir senha) — funil `pro/*`. */
  communityUrl: string
  /**
   * Base do app KIDS. Ignorada desde o corte da área dos pais (fase 2, 06/12/2026): o e-mail do
   * funil kids vai ao responsável, no Família. Sai junto com os chamadores na limpeza.
   */
  kidsCommunityUrl?: string
  /** One-shot atômico do welcome (claim) + liberação quando NADA foi emitido. */
  repo: Pick<FunnelRepo, 'claimWelcome' | 'releaseWelcome' | 'paymentContext'> &
    Partial<Pick<FunnelRepo, 'getLead'>>
  log?: (msg: string, meta?: Record<string, unknown>) => void
}

/**
 * Notificação pós-compra por E-MAIL e WHATSAPP, RAMIFICADA pelo tipo de comprador
 * (`buyerIsNew`, vindo do `created` do `ensure-buyer`). Roda após fulfill+grant.
 * - **NOVO** (`buyerIsNew === true`): boas-vindas com o link de DEFINIR a senha
 *   (1º acesso) — template `welcome` (`kids-welcome` no funil kids), link
 *   `…/redefinir-senha?token=` (token single-use; mesmo nos dois canais).
 * - **RECORRENTE** (`buyerIsNew === false`): já tem credenciais — NÃO recebe link
 *   de senha (seria confuso). Recebe um aviso de "novo acesso liberado" — template
 *   `new-access`, volta para Aprender (sem token); no funil kids, `kids-new-access` com
 *   link `…/minha-familia` do Família (a criança entra pelo computador autorizado).
 * `buyerIsNew` nulo = comprador ainda não registrado no IdP → nada a notificar.
 * As chaves `kids-*` caem na chave antiga se o Messaging ainda não as tiver
 * (`LEGACY_TEMPLATE_KEYS`).
 *
 * BEST-EFFORT deliberado: qualquer falha é logada e NUNCA lança — as mensagens não
 * são críticas para a concessão do acesso (o aluno tem "esqueci minha senha" como
 * fallback), então não força reentrega do webhook. Cada canal é INDEPENDENTE: a
 * falha de um não impede o outro. Idempotente no replay: `Idempotency-Key` POR
 * CANAL + tipo (`welcome-<leadId>` / `new-access-<leadId>` e os `-wa-` — o messaging
 * deduplica por consumer+chave; reusar a mesma chave devolveria a mensagem do 1º
 * canal em vez de enfileirar o 2º).
 *
 * ⚠️ ONE-SHOT ATÔMICO (`claimWelcome` → `welcome_sent_at`, full review 06/2026): a
 * notificação roda em DOIS caminhos (webhook E síncrono cartão/polling). No caso
 * NOVO, o auth CONSOME os tokens pendentes ao emitir um novo (1 vivo/usuário) — sem
 * o claim, a 2ª execução emitia um token novo (invalidando o do e-mail JÁ entregue)
 * e o messaging deduplicava o reenvio: o comprador clicava num LINK MORTO. Só a
 * execução que vence o claim envia; o claim só é liberado (`releaseWelcome`) se NADA
 * saiu (falha na emissão do token, caso NOVO) — depois de enviado, nunca. Cada
 * compra é um `lead` distinto, então o claim por-lead serve aos dois casos. (A
 * coluna/método mantêm o nome `welcome*` por compat do wiring, mas cobrem os dois.)
 */
export function makeSendWelcome(deps: WelcomeEmailDeps): (lead: Lead) => Promise<void> {
  return async (lead: Lead) => {
    // Sem e-mail não há canal primário; `buyerIsNew` nulo = ainda não registrado.
    if (!lead.email || lead.buyerIsNew == null) return
    // Repetição barata (lead fresco do chamador) — a corrida real é do claim.
    if (lead.welcomeSentAt) return
    try {
      const intro =
        process.env.RAILWAY_ENVIRONMENT_NAME === 'staging' ||
        (process.env.RAILWAY_ENVIRONMENT_NAME === 'production' &&
          process.env.FAMILY_COMMERCE_ENABLED === 'true')
          ? courseIntroduction(parentsCourseOf(lead.funnel)?.slug)
          : undefined
      if (
        intro &&
        (!lead.paidAt ||
          !(lead.membersGrantedAt || (await deps.repo.getLead?.(lead.id))?.membersGrantedAt))
      )
        return
      if (!(await deps.repo.claimWelcome(lead.id, new Date()))) return

      const { firstName } = splitName(lead.nome)
      // A chave do lead é `audience/produto`. O e-mail do funil kids vai ao responsável, e a área
      // dos pais mora no Família (corte, fase 2): os dois funis levam ao Família (`communityUrl`).
      const isKids = lead.funnel?.startsWith('kids/') === true
      const baseUrl = deps.communityUrl.replace(/\/+$/, '')
      let challengeAccess: { expiresAtLabel: string } | null = null
      try {
        challengeAccess = await resolveChallengeAccess(deps.repo, lead)
      } catch (error) {
        // O snapshot especializa a copy, mas não pode impedir a mensagem
        // genérica nem prender o claim se a leitura do histórico oscilar.
        deps.log?.('welcome.access_snapshot_failed', {
          leadId: lead.id,
          message: error instanceof Error ? error.message : String(error),
        })
      }

      let templateKey: string
      let link: string
      let keyPrefix: string
      let action = ''
      let guidance = ''
      let variables: Record<string, string>
      let fallbackKey: string | undefined
      const parentsCourse = parentsCourseOf(lead.funnel)
      if (parentsCourse) {
        // Curso PARA PAIS (10/12/2026): quem compra estuda no próprio Família (Para pais), sem criança
        // nem aparelho. Entra com o código do e-mail (a senha é opcional desde 15/11/2026), então
        // não há token de senha, novo ou recorrente. Antes saía o `kids-welcome` (Adicionar
        // criança, Autorizar aparelho), que nem citava o curso. No Família o curso para pais é
        // `/cursos/<slug>`; o link é a entrada com `next` (o proxy do Família não guarda o destino
        // ao mandar para o login, e `/login` com sessão já vai direto ao `next`, ver `login-next`).
        templateKey = 'parents-course-access'
        keyPrefix = 'parents-course-access'
        link = `${baseUrl}/login?next=${encodeURIComponent(`/cursos/${parentsCourse.slug}`)}`
        variables = { nome: firstName, curso: parentsCourse.title, link }
        // Messaging ainda sem a chave nova (deploys fora de ordem): o aviso de acesso sem token.
        fallbackKey = 'new-access'
        if (intro) {
          templateKey = 'parents-course-start'
          fallbackKey = 'parents-course-access'
          variables = {
            ...variables,
            aula: intro.first,
            pergunta: intro.question,
            orientacao: intro.intro,
            link: link + '%2Fcomecar',
          }
        }
      } else if (lead.buyerIsNew) {
        // Resolve o conteúdo por tipo de comprador. No NOVO, emite o token de senha
        // (e libera o claim se falhar — nada saiu). No RECORRENTE, não há token.
        const tokenRes = await deps.gateway.createPasswordToken(lead.email)
        const token = readToken(tokenRes.body)
        if (tokenRes.status !== 201 || !token) {
          deps.log?.('welcome.token_failed', { leadId: lead.id, status: tokenRes.status })
          // Sem token emitido NADA saiu → libera o claim p/ um caminho futuro tentar.
          await deps.repo.releaseWelcome(lead.id)
          return
        }
        templateKey = isKids ? 'kids-welcome' : 'welcome'
        link = `${baseUrl}/redefinir-senha?token=${encodeURIComponent(token)}`
        keyPrefix = 'welcome'
        action = 'Criar senha e entrar'
        // A conta nova nasce SEM perfil: primeiro "Adicionar uma criança" (Minha família, no Família),
        // depois o aparelho. O código gerado no Família é usado no Kids.
        guidance =
          'Crie sua senha e entre no Sistema Zero Família. Em Minha família, clique em Adicionar uma criança, preencha os dados e clique em Criar o perfil. Na página da criança, abra Limites e aparelhos e clique em Autorizar aparelho. Dê um nome ao aparelho, escolha o prazo e clique em Gerar código. No aparelho da criança, abra o Sistema Zero Kids. Se aparecerem perfis, toque em “Tenho um código”. Digite o código do aparelho e toque em “Entrar”. Depois disso ela entra pelo próprio perfil.'
        variables = { nome: firstName, link }
      } else {
        templateKey = isKids ? 'kids-new-access' : 'new-access'
        link = `${baseUrl}/login?next=${encodeURIComponent(isKids ? '/minha-familia' : '/aprender')}`
        keyPrefix = 'new-access'
        action = 'Abrir Minha família'
        guidance =
          'Entre no Sistema Zero Família com o código enviado ao seu e-mail ou com sua senha. Em Minha família, abra o perfil da criança ou escolha Adicionar uma criança. Em Limites e aparelhos, confira se o computador dela está liberado. No computador autorizado, ela entra pelo próprio perfil e começa o Desafio.'
        variables = { nome: firstName, link }
      }

      // Reserva do Desafio adulto: a chave genérica do mesmo comprador (`welcome` com o link de
      // senha, `new-access` com retorno a Aprender), se o Messaging ainda não tiver a chave nova.
      if (challengeAccess && isKids) {
        templateKey = 'challenge-access-approved'
        keyPrefix = 'challenge-access-approved'
        variables.expira_em = challengeAccess.expiresAtLabel
        variables.acao = action
        variables.orientacao = guidance
      } else if (challengeAccess) {
        // Desafio adulto (21/10/2026): a orientação está no texto do template; o botão muda com o
        // comprador.
        fallbackKey = templateKey
        templateKey = 'challenge-access-approved-adult'
        keyPrefix = 'challenge-access-approved'
        variables.expira_em = challengeAccess.expiresAtLabel
        variables.acao = lead.buyerIsNew ? 'Criar senha e entrar' : 'Entrar e abrir o Desafio'
      }

      await sendOne(
        deps,
        lead.id,
        {
          channel: 'email',
          templateKey,
          recipient: { name: firstName, email: lead.email },
          variables,
        },
        `${keyPrefix}-${lead.id}`,
        fallbackKey,
      )

      const phone = toWhatsAppPhone(lead.telefone)
      if (phone) {
        await sendOne(
          deps,
          lead.id,
          {
            channel: 'whatsapp',
            templateKey,
            recipient: { name: firstName, phone },
            variables: intro ? { nome: firstName, link, curso: variables.curso ?? '' } : variables,
          },
          `${keyPrefix}-wa-${lead.id}`,
          fallbackKey,
        )
      }
    } catch (err) {
      deps.log?.('welcome.error', {
        leadId: lead.id,
        message: err instanceof Error ? err.message : String(err),
      })
    }
  }
}

async function resolveChallengeAccess(
  repo: Pick<FunnelRepo, 'paymentContext'>,
  lead: Lead,
): Promise<{ expiresAtLabel: string } | null> {
  // Os dois Desafios: o Kids usa `challenge-access-approved` (Adicionar criança, Autorizar
  // aparelho) e o adulto `challenge-access-approved-adult` (21/10/2026), ambos com a data final.
  if (!isDesafioFunnel(lead.funnel) || !lead.paymentId || !lead.paidAt) {
    return null
  }
  const context = await repo.paymentContext(lead.paymentId)
  const snapshot = parsePurchasedOfferSnapshot(context?.offerSnapshot)
  const access = fixedAccessFromSnapshot(snapshot)
  if (!access) return null

  const expiresAt = computeFixedAccessExpiry(lead.paidAt, access)
  return {
    expiresAtLabel: formatSaoPauloDateTime(expiresAt),
  }
}

/**
 * Chaves que nasceram com o acesso infantil por aparelho (10/10/2026) → a chave que já existia.
 * Se o Funil subir antes de o Messaging semear a nova, o comprador recebe a antiga (com o MESMO
 * link de senha) em vez de ficar sem mensagem. Contrato conferido em
 * `tests/unit/message-templates-contract.test.ts` contra o seed do Messaging.
 */
export const LEGACY_TEMPLATE_KEYS: Readonly<Record<string, string>> = {
  'kids-welcome': 'welcome',
  'kids-new-access': 'new-access',
}

/** 404 `TEMPLATE_NOT_FOUND` do Messaging: a chave ainda não existe (ou está inativa) lá. */
function isTemplateNotFound(res: { status: number; body: unknown }): boolean {
  if (res.status !== 404 || !res.body || typeof res.body !== 'object') return false
  const error = (res.body as { error?: { code?: unknown } }).error
  return error?.code === 'TEMPLATE_NOT_FOUND'
}

/** Um envio por canal — best-effort: loga sucesso/falha e NUNCA lança. */
async function sendOne(
  deps: WelcomeEmailDeps,
  leadId: string,
  input: SendMessageInput,
  idempotencyKey: string,
  fallbackKey?: string,
): Promise<void> {
  try {
    let res = await deps.gateway.sendMessage(input, idempotencyKey)
    const legacy = LEGACY_TEMPLATE_KEYS[input.templateKey] ?? fallbackKey
    if (legacy && isTemplateNotFound(res)) {
      // A mesma Idempotency-Key serve: o Messaging recusa a chave ausente ANTES de gravar
      // a mensagem, então nada ficou registrado com ela.
      deps.log?.('welcome.template_fallback', {
        leadId,
        channel: input.channel,
        from: input.templateKey,
        to: legacy,
      })
      res = await deps.gateway.sendMessage({ ...input, templateKey: legacy }, idempotencyKey)
    }
    if (res.status !== 202 && res.status !== 200) {
      deps.log?.('welcome.send_failed', { leadId, channel: input.channel, status: res.status })
      return
    }
    deps.log?.('welcome.sent', { leadId, channel: input.channel })
  } catch (err) {
    deps.log?.('welcome.send_failed', {
      leadId,
      channel: input.channel,
      message: err instanceof Error ? err.message : String(err),
    })
  }
}

/**
 * Telefone do lead (BR: DDD+número, 10–11 dígitos — `ContactSchema`) no formato
 * internacional que a Evolution espera (`55` + DDD + número, só dígitos). Já com
 * DDI 55 → mantém; qualquer outra forma → `null` (sem WhatsApp; o e-mail segue
 * como canal primário).
 */
export function toWhatsAppPhone(tel: string | null): string | null {
  const digits = (tel ?? '').replace(/\D/g, '')
  if (digits.length === 10 || digits.length === 11) return `55${digits}`
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) return digits
  return null
}

function readToken(body: unknown): string | null {
  if (body && typeof body === 'object' && 'token' in body) {
    const token = (body as { token?: unknown }).token
    if (typeof token === 'string' && token.length > 0) return token
  }
  return null
}
