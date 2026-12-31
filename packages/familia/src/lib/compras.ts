import type { GrantSource } from '@sistemazero/core/access-rights'
import { familyGraceAccessEnd } from '@sistemazero/core/family-commerce'
import { confirmarHref } from '@/lib/confirmar'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { nomeDaCompra } from '@/lib/nome-da-compra'
import {
  type FamilySubscriptionItemView,
  type FamilySubscriptionsView,
  type MySubscriptionView,
  PAYMENT_KINDS,
  type PaymentKind,
} from '@/lib/types'

/**
 * Compras e assinatura da Mesa da família (lote 6, 16/12/2026, prancha `Compras`). Só regras puras
 * e tipos: os Client Components importam daqui sem levar `server/*`.
 */

/**
 * Ação sensível da assinatura que pediu login recente: a página reserva do "Confirme que é você"
 * volta para Compras (com JavaScript, o diálogo abre no lugar; Mesa da família, lote 7).
 */
export const CONFIRMAR_PARA_COMPRAS = confirmarHref(FAMILIA_ROUTES.compras, 'mudar-assinatura')

/** Quantas crianças a família usa, o teto do plano e os nomes (lidos no servidor). */
export type CriancasNoPlano = {
  usadas: number
  limite: number | null
  nomes: readonly string[]
}

/** As crianças da família para a tabela "De onde vem a vaga" (lidas no servidor). */
export type CriancaDaFamilia = { profileId: string; nome: string }

/**
 * Uma assinatura na tela: a da família (qualquer adulto atual vê) ou a própria antiga. `daFamilia`
 * escolhe as rotas de pausar e cancelar; `podeTrocarCartao` é só de quem paga.
 */
export type AssinaturaNaTela = Omit<MySubscriptionView, 'card'> & {
  /** `null` quando quem paga saiu da família (o payments não mostra o cartão): a tela não o cita. */
  card: MySubscriptionView['card'] | null
  daFamilia: boolean
  quemPaga: string | null
  minha: boolean
  podeTrocarCartao: boolean
}

/**
 * Junta a leitura da família com as assinaturas da própria conta: a da família vence (mesmo id) e
 * as antigas da conta seguem como antes (com a troca do cartão). Sem a família (`null`), só as da
 * conta.
 */
export function assinaturasNaTela(
  familia: FamilySubscriptionsView | null,
  proprias: readonly MySubscriptionView[],
): AssinaturaNaTela[] {
  const daFamilia = (familia?.items ?? []).map(
    (item: FamilySubscriptionItemView): AssinaturaNaTela => ({
      ...item,
      daFamilia: true,
      quemPaga: item.payerFirstName,
      minha: item.isMine,
      podeTrocarCartao: item.canManageCard,
    }),
  )
  const ids = new Set(daFamilia.map((item) => item.id))
  const resto = proprias
    .filter((item) => !ids.has(item.id))
    .map(
      (item): AssinaturaNaTela => ({
        ...item,
        daFamilia: false,
        quemPaga: null,
        minha: true,
        podeTrocarCartao: true,
      }),
    )
  return [...daFamilia, ...resto]
}

/**
 * A operadora pode ativar a recorrência antes de confirmar a primeira cobrança.
 * Só usamos esta distinção na apresentação. A liberação de acesso é do Members.
 */
export function primeiroCicloEmConferencia(
  sub: Pick<MySubscriptionView, 'status' | 'cyclesCompleted' | 'lastChargeAt' | 'billing'>,
): boolean {
  return (
    (sub.status === 'ACTIVE' || sub.billing?.firstChargePending === true) &&
    sub.cyclesCompleted === 0 &&
    !sub.lastChargeAt &&
    !sub.billing?.paidPeriod &&
    !sub.billing?.paidCycle
  )
}

/** A compra anual à vista não gera uma recorrência. A seção ainda exige gestão da
 * cobrança e o Funil valida o contrato da casa, o pagador e o limite antes de cotar. */
export function podeIncluirExtra(sub: AssinaturaNaTela | null, lotado?: boolean): boolean {
  if (lotado === false) return false
  if (!sub?.daFamilia) return lotado === true
  return Boolean(
    sub.status === 'ACTIVE' &&
      !sub.cancelRequestedAt &&
      sub.podeTrocarCartao &&
      !primeiroCicloEmConferencia(sub),
  )
}

/** A do destaque marinho: a primeira ativa (a da família primeiro), senão a primeira. */
export function assinaturaEmDestaque(
  assinaturas: readonly AssinaturaNaTela[],
): AssinaturaNaTela | null {
  return (
    assinaturas.find((item) => item.status === 'ACTIVE' && !primeiroCicloEmConferencia(item)) ??
    assinaturas.find(primeiroCicloEmConferencia) ??
    assinaturas[0] ??
    null
  )
}

/** Onde pausar e cancelar: a rota da família ou a da própria assinatura. */
export function rotaDaAssinatura(assinatura: Pick<AssinaturaNaTela, 'id' | 'daFamilia'>): string {
  const id = encodeURIComponent(assinatura.id)
  return assinatura.daFamilia
    ? `/api/payments/my/family-subscriptions/${id}`
    : `/api/payments/my/subscriptions/${id}`
}

/** "R$ 297" e "por mês" (o valor grande e a linha de baixo do destaque). */
export function periodoDaAssinatura(intervalMonths: number): string {
  if (intervalMonths === 1) return 'por mês'
  if (intervalMonths === 12) return 'por 12 meses'
  return `a cada ${intervalMonths} meses`
}

/** "Mariana e Rafael": os primeiros nomes dos adultos; sem o nome, "Você" para quem lê. */
export function nomesDosAdultos(adultos: FamilySubscriptionsView['adults']): string | null {
  const nomes = adultos
    .map((adulto) => adulto.firstName ?? (adulto.isYou ? 'Você' : null))
    .filter((nome): nome is string => Boolean(nome))
  return nomes.length ? juntarNomes(nomes) : null
}

/** "Theo", "Theo e Sofia", "Theo, Sofia e Lia". */
export function juntarNomes(nomes: readonly string[]): string {
  if (nomes.length <= 1) return nomes.join('')
  return `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`
}

/** "2 adultos" ou "1 adulto". */
export function quantosAdultos(n: number): string {
  return n === 1 ? '1 adulto' : `${n} adultos`
}

/** "2 de 2" (com o teto do plano) ou só "2". */
export function criancasNoPlanoTexto(criancas: CriancasNoPlano): string {
  return criancas.limite === null
    ? String(criancas.usadas)
    : `${criancas.usadas} de ${criancas.limite}`
}

/**
 * A frase da faixa embaixo das ações. Para quem paga, o outro adulto que também vê; para o outro
 * adulto, quem paga. Sem outro adulto (ou sem o nome), nada.
 */
export function fraseDosAdultos(
  familia: Pick<FamilySubscriptionsView, 'adults'>,
  assinatura: Pick<AssinaturaNaTela, 'podeTrocarCartao' | 'minha' | 'quemPaga'>,
): { destaque: string; resto: string } | null {
  const outro = familia.adults.find((adulto) => !adulto.isYou)
  if (!outro) return null
  if (assinatura.minha || assinatura.podeTrocarCartao)
    return outro.firstName
      ? {
          destaque: `${outro.firstName} também vê o que a família contratou`,
          resto:
            ' e pode pausar ou cancelar a renovação. Os dois recebem o aviso. A pausa não reativa a cobrança automaticamente.',
        }
      : {
          destaque: 'O outro adulto da casa também vê o que a família contratou',
          resto:
            ' e pode pausar ou cancelar a renovação. Os dois recebem o aviso. A pausa não reativa a cobrança automaticamente.',
        }
  return {
    destaque: `${assinatura.quemPaga ?? 'O outro adulto da casa'} paga a assinatura da família.`,
    resto:
      ' Você também pode pausar ou cancelar a renovação, e os dois recebem o aviso. Trocar o cartão fica com quem paga.',
  }
}

/** A recusa de pausar ou cancelar, na língua da família. `reauth` leva ao "Confirme que é você". */
export function erroDaAcao(
  acao: 'pausar' | 'cancelar',
  code: string | null,
): { texto: string; reauth: boolean } {
  if (code === 'PARENT_REAUTH_REQUIRED')
    return { texto: 'Por segurança, confirme que é você antes de continuar.', reauth: true }
  if (code === 'FAMILY_SUBSCRIPTION_ACTION_TAKEN')
    return {
      texto:
        'Outro adulto da família já pediu para pausar ou cancelar esta assinatura. Confira a situação dela aqui.',
      reauth: false,
    }
  if (code === 'FAMILY_BILLING_SCOPE_REQUIRED')
    return {
      texto: 'Esta conta não faz mais parte da família que contratou a assinatura.',
      reauth: false,
    }
  if (code === 'SUBSCRIPTION_CANCELLATION_PENDING')
    return {
      texto:
        acao === 'pausar'
          ? 'Pedido de pausa recebido. Estamos aguardando a confirmação da operadora; o lembrete já ficou guardado.'
          : 'Pedido de cancelamento recebido. Estamos aguardando a confirmação da operadora.',
      reauth: false,
    }
  if (acao === 'pausar' && code === 'SUBSCRIPTION_PAUSE_UNAVAILABLE')
    return {
      texto: 'A pausa vale para a assinatura mensal da família que está ativa.',
      reauth: false,
    }
  return {
    texto:
      acao === 'pausar'
        ? 'Não foi possível confirmar a pausa. Confira a situação da assinatura.'
        : 'Não foi possível confirmar o cancelamento. Confira a situação da assinatura.',
    reauth: false,
  }
}

/** Filtros de produtos vendidos na Família. As bibliotecas fazem parte da assinatura. */
export const FILTROS_DO_HISTORICO: readonly {
  id: string
  rotulo: string
  kind: PaymentKind | null
}[] = [
  { id: 'tudo', rotulo: 'Tudo', kind: null },
  { id: 'assinatura', rotulo: 'Assinatura', kind: 'subscription' },
  { id: 'cursos', rotulo: 'Cursos', kind: 'course' },
]

/** O nome da linha quando a compra não traz descrição (a do outro adulto vem na visão mínima). */
const COMPRA_POR_TIPO: Readonly<Record<PaymentKind, string>> = {
  subscription: 'Assinatura',
  course: 'Curso',
  library: 'Biblioteca',
  one_time: 'Compra',
}

export function descricaoDaCompra(compra: {
  description?: string | null
  kind?: PaymentKind
}): string {
  return compra.description != null
    ? nomeDaCompra(compra.description)
    : compra.kind
      ? COMPRA_POR_TIPO[compra.kind]
      : 'Compra'
}

/**
 * Só a compra de quem vê tem detalhe: a do outro adulto vem com `isMine: false` e o
 * `GET /payments/my/:id` dela é 404 (CLAUDE.md do member-shell, "A cobrança da família").
 */
export function compraTemDetalhe<T extends { isMine?: boolean }>(
  compra: T,
): compra is Exclude<T, { isMine: false }> {
  return compra.isMine !== false
}

export function enderecoDoHistorico(input: {
  limit: number
  offset: number
  kind: PaymentKind | null
  familia: boolean
}): string {
  const query = new URLSearchParams({ limit: String(input.limit), offset: String(input.offset) })
  if (input.kind && (PAYMENT_KINDS as readonly string[]).includes(input.kind))
    query.set('kind', input.kind)
  if (input.familia) query.set('scope', 'family')
  return `/api/payments/my?${query}`
}

/** "De onde vem" cada vaga (a fonte da vaga no Members). */
export const ORIGEM_DA_VAGA: Readonly<Record<GrantSource['kind'], string>> = {
  purchase: 'Compra da família',
  scholarship: 'Bolsa',
  manual: 'Liberação da equipe',
  legacy: 'Acesso anterior',
  work_continuity: 'Continuidade',
  institution_contract: 'Escola',
  institution_link: 'Escola',
}

/** Uma linha da tabela: a criança e cada vaga dela (a origem e, quando o Members manda, desde). */
export type VagaDaCrianca = {
  profileId: string
  nome: string
  vagas: readonly { origem: string; desde: string | null }[]
}

/** As vagas de uma criança, sem repetir a mesma origem e a mesma data. */
export function vagasDaCrianca(
  rows: readonly { source: Pick<GrantSource, 'kind'> & { id?: string }; startsAt?: string }[],
  trialId?: string,
): VagaDaCrianca['vagas'] {
  const vistas = new Set<string>()
  const vagas: { origem: string; desde: string | null }[] = []
  for (const row of rows) {
    const origem =
      trialId && row.source.kind === 'manual' && row.source.id === trialId
        ? '7 dias gratuitos'
        : (ORIGEM_DA_VAGA[row.source.kind] ?? 'Outra fonte')
    const desde = row.startsAt ?? null
    const chave = `${origem}|${desde}`
    if (vistas.has(chave)) continue
    vistas.add(chave)
    vagas.push({ origem, desde })
  }
  return vagas
}

/** "Criança extra: R$ 49,90 por mês ou R$ 539 por 12 meses. Cabem até 3." (o quadro do Core). */
export function precoDaExtra(board: { monthly: string; annual: string; max: number }): string {
  return `Cada criança a mais custa ${board.monthly} por mês ou ${board.annual} por 12 meses. Cabem até ${board.max}.`
}

/** As recusas de incluir a criança extra (409 do funil) que pedem só a frase do funil. */
export function erroDaExtra(code: string | null, message: string | null): string {
  if (code === 'PARENT_REAUTH_REQUIRED')
    return 'Por segurança, confirme que é você para incluir uma criança extra.'
  if (code?.startsWith('FAMILY_EXTRA_') && message) return message
  if (code === 'FAMILY_EXTRA_BILLING_ONLY')
    return 'Só quem paga a assinatura da família inclui uma criança extra.'
  if (code === 'FAMILY_EXTRA_LIMIT') return 'O pacote já tem o máximo de crianças extras.'
  if (code === 'FAMILY_EXTRA_QUOTE_EXPIRED') return 'O valor venceu. Confira o valor novo.'
  return message && message.length <= 200 ? message : 'Não deu para incluir agora. Tente de novo.'
}

/** O fim pago é comprovado. A ausência da próxima confirmação, por si só, não prova recusa. */
export function prazoDaRenovacao(sub: AssinaturaNaTela | null, agora: number) {
  const fim = sub?.billing?.paidPeriod?.endsAt
  if (
    !sub?.minha ||
    !sub.daFamilia ||
    sub.status !== 'ACTIVE' ||
    sub.cancelRequestedAt ||
    sub.intervalMonths !== 1 ||
    !fim ||
    !Number.isFinite(Date.parse(fim)) ||
    agora < Date.parse(fim)
  )
    return null
  const prazo = new Date(familyGraceAccessEnd(fim))
  return {
    encerrada: agora >= prazo.getTime(),
    data: new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      dateStyle: 'long',
      timeStyle: 'short',
    }).format(prazo),
  }
}

/** O recibo informa o período pago desta assinatura. Outros cursos podem ter vigência própria. */
type Ciclo = Pick<
  MySubscriptionView,
  | 'status'
  | 'billing'
  | 'cyclesCompleted'
  | 'pendingOperation'
  | 'lastChargeAt'
  | 'cancelRequestedAt'
>
export function fimDoCiclo(sub: Ciclo) {
  const fim = sub.billing?.paidPeriod?.endsAt
  if (!fim || !Number.isFinite(Date.parse(fim))) return null
  return {
    instante: Date.parse(fim),
    texto: `${new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: 'America/Sao_Paulo',
    }).format(new Date(fim))} (horário de Brasília)`,
  }
}

export function efeitoDaSaida(sub: Ciclo, agora: number) {
  const fim = fimDoCiclo(sub)
  if (!fim) return 'O período já pago fica preservado. Confira a validade em Compras.'
  if (fim.instante <= agora)
    return (
      'O período pago terminou em ' +
      fim.texto +
      '. Ao encerrar a renovação, o acesso desta assinatura pode terminar agora, mesmo durante a carência.'
    )
  return `O acesso vai até ${fim.texto}.`
}

/** Compras e o acesso direto à contratação consultam a mesma proteção. O Funil revalida a compra. */
export function impedimentoParaVoltar(items: readonly Ciclo[], agora: number) {
  if (
    items.some(
      (item) =>
        primeiroCicloEmConferencia(item) || item.status === 'PENDING' || item.pendingOperation,
    )
  )
    return 'Há uma operação em conferência. Acompanhe o resultado em Compras antes de assinar novamente.'
  if (items.some((item) => item.status === 'ACTIVE' && item.cancelRequestedAt))
    return 'A operadora ainda está confirmando o encerramento. Aguarde a atualização em Compras.'
  if (items.some((item) => item.status === 'ACTIVE'))
    return 'Sua família já tem uma assinatura ativa. Confira a renovação em Compras.'
  for (const item of items) {
    const fim = fimDoCiclo(item)
    if (fim && fim.instante > agora)
      return `O período já pago vai até ${fim.texto}. Você pode voltar a assinar depois dessa data.`
    if (!fim && item.cyclesCompleted > 0 && item.status === 'CANCELED')
      return 'Ainda não conseguimos confirmar o fim do período pago. Confira a assinatura em Compras ou peça ajuda antes de assinar novamente.'
  }
  return null
}
