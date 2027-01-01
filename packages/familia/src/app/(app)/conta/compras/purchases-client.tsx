'use client'

import {
  EXIT_REASON_LABELS,
  EXIT_REASONS,
  type ExitReason,
} from '@sistemazero/core/business-metrics'
import { familyPauseReminderAt } from '@sistemazero/core/family-commerce'
import {
  SubscriptionCardUpdate,
  SubscriptionChargeRetry,
  SubscriptionOperationNotice,
} from '@sistemazero/member-shell/components/billing/subscription-card-update'
import { useMySubscriptions } from '@sistemazero/member-shell/components/billing/use-my-subscriptions'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { Check, CreditCard, Pause, Receipt, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { use, useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import {
  CursosComprados,
  type HistoricoDeCursos,
} from '@/components/familia/account/compras/cursos-comprados'
import { useAssinaturaDaFamilia } from '@/components/familia/account/use-assinatura-da-familia'
import {
  ConfirmarLink,
  useConfirmarQueEVoce,
} from '@/components/familia/confirmar/confirmar-dialogo'
import { Carregando, FalhaParcial, Vazio } from '@/components/familia/estados'
import { apiGet, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import {
  type AssinaturaNaTela,
  assinaturaEmDestaque,
  assinaturasNaTela,
  CONFIRMAR_PARA_COMPRAS,
  type CriancasNoPlano,
  compraTemDetalhe,
  criancasNoPlanoTexto,
  descricaoDaCompra,
  efeitoDaSaida,
  enderecoDoHistorico,
  erroDaAcao,
  FILTROS_DO_HISTORICO,
  fimDoCiclo,
  fraseDosAdultos,
  impedimentoParaVoltar,
  juntarNomes,
  nomesDosAdultos,
  periodoDaAssinatura,
  prazoDaRenovacao,
  primeiroCicloEmConferencia,
  quantosAdultos,
  rotaDaAssinatura,
} from '@/lib/compras'
import { comebackSubscriptionId } from '@/lib/continuity'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { formatCentsStr, formatDate } from '@/lib/format'
import { PACKAGE_LOCK_PATH } from '@/lib/package-lock'
import {
  type FamilyPaymentSummaryView,
  type MySubscriptionView,
  nextChargeDate,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  type Paginated,
  type PaymentKind,
  type PaymentView,
  SUBSCRIPTION_STATUS_LABELS,
  type SubscriptionPauseReminderDays,
} from '@/lib/types'
import { useInterativo } from '@/lib/use-interativo'

const LIMIT = 20

/** Uma linha do histórico: a compra de quem vê, completa, ou a do outro adulto, na visão mínima. */
type LinhaDoHistorico = PaymentView | FamilyPaymentSummaryView

const dayPt = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
})

/** ISO → `dd/mm/aaaa` no horário de Brasília (ou "Sem data"). */
function formatDay(iso: string | null | undefined): string {
  if (!iso) return 'Sem data'
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? 'Sem data' : dayPt.format(date)
}

/**
 * A próxima cobrança pela regra do member-shell, que só lê o status, o pedido de cancelamento e o
 * agendamento. A assinatura da família pode vir sem cartão (quem paga saiu da família): o cartão
 * não entra na conta.
 */
function proximaCobranca(sub: AssinaturaNaTela): Date | null {
  return nextChargeDate({ ...sub, card: sub.card ?? CARTAO_QUE_NAO_SE_LE })
}
const CARTAO_QUE_NAO_SE_LE: MySubscriptionView['card'] = { brand: '', last4: '' }

/** "R$ 49,90 por mês", "R$ 478,80 por ano" ou "a cada N meses". */
function subscriptionPriceLabel(
  sub: Pick<MySubscriptionView, 'amountInCents' | 'intervalMonths'>,
): string {
  const price = formatCentsStr(sub.amountInCents)
  if (sub.intervalMonths === 1) return `${price} por mês`
  if (sub.intervalMonths === 12) return `${price} por ano`
  return `${price} a cada ${sub.intervalMonths} meses`
}

/** O selo do status, sempre com a palavra (nunca só a cor). */
const PAYMENT_CHIP: Record<string, string> = {
  PAID: 'sz-tag-ok',
  PENDING: 'sz-tag-atencao',
  FAILED: 'sz-tag-erro',
  REFUNDED: 'sz-tag-azul',
}

function PaymentStatusChip({ status }: { status: string }) {
  return (
    <span className={cn('sz-tag justify-self-start', PAYMENT_CHIP[status])}>
      {PAYMENT_STATUS_LABELS[status] ?? status}
    </span>
  )
}

function SubscriptionStatusChip({ sub }: { sub: AssinaturaNaTela }) {
  if (sub.status !== 'CANCELED' && primeiroCicloEmConferencia(sub))
    return <span className="sz-tag sz-tag-atencao">Pagamento em conferência</span>
  if (sub.status === 'ACTIVE' && sub.cancelRequestedAt)
    return <span className="sz-tag sz-tag-atencao">Encerramento em confirmação</span>
  if (sub.pause?.reminder && ['CANCELED', 'EXPIRED'].includes(sub.status))
    return <span className="sz-tag">Renovação pausada</span>
  const { status } = sub
  const label = SUBSCRIPTION_STATUS_LABELS[status] ?? status
  if (status === 'ACTIVE')
    return (
      <span className="sz-tag sz-tag-ok">
        <Check aria-hidden className="size-3.5" />
        {label}
      </span>
    )
  return <span className={cn('sz-tag', status === 'PENDING' && 'sz-tag-atencao')}>{label}</span>
}

/** O aviso de uma ação recusada; o login antigo leva ao "Confirme que é você". */
type AvisoDaAcao = { texto: string; reauth: boolean; ok?: boolean }

/**
 * "Sua assinatura" (Mesa da família, lote 6, prancha `Compras`): o destaque marinho com o valor, a
 * próxima cobrança e o final do cartão, os adultos e as crianças no plano; as três ações com a
 * consequência escrita embaixo (trocar o cartão só para quem paga) e a faixa de quem mais vê. Com
 * `lerFamilia`, lê também a assinatura da família (`/api/payments/my/family-subscriptions`):
 * qualquer adulto atual vê e pausa ou cancela a renovação pela rota da família. Sem família, as
 * assinaturas da própria conta, como antes. Some sem assinatura nenhuma.
 */
export function SubscriptionsSection({
  plano: consultaPlano,
  criancas = null,
  lerFamilia = false,
  onDestaque,
}: {
  plano?: Promise<'active' | 'none' | 'unknown'>
  /** Quantas crianças a família usa, o teto do plano e os nomes (lidos no servidor). */
  criancas?: CriancasNoPlano | null
  /** A conta adulta própria: lê a assinatura da família também. */
  lerFamilia?: boolean
  /** Avisa a página da assinatura em destaque (as crianças extras dependem dela). */
  onDestaque?: (destaque: AssinaturaNaTela | null) => void
} = {}) {
  const { subscriptions: subs, loading, error, refresh } = useMySubscriptions()
  const { leitura, ler } = useAssinaturaDaFamilia(lerFamilia)
  const load = useCallback(async () => {
    await Promise.all([refresh(), ler()])
  }, [refresh, ler])
  const [confirming, setConfirming] = useState<AssinaturaNaTela | null>(null)
  const [canceling, setCanceling] = useState(false)
  const [reason, setReason] = useState<ExitReason | ''>('')
  // Pausa mensal (proposta Família): cancela a próxima renovação e agenda o lembrete.
  const [pausing, setPausing] = useState<AssinaturaNaTela | null>(null)
  const [pauseDays, setPauseDays] = useState<SubscriptionPauseReminderDays>(30)
  const [sendingPause, setSendingPause] = useState(false)
  const [aviso, setAviso] = useState<AvisoDaAcao | null>(null)
  // Mesa da família, lote 7: o login recente abre o "Confirme que é você" por cima da tela;
  // confirmado, o aviso sai e a pessoa pausa ou cancela de novo (nada se repete sozinho).
  const confirmar = useConfirmarQueEVoce()
  const pedirConfirmacao = () =>
    confirmar.pedir({ tipo: 'mudar-assinatura' }, () =>
      setAviso((atual) => (atual?.reauth ? null : atual)),
    )

  const familia = leitura.kind === 'ok' ? leitura.view : null
  const assinaturas = assinaturasNaTela(familia, subs)
  const destaque = assinaturaEmDestaque(assinaturas)
  const [agora, setAgora] = useState(() => Date.now())
  const fimPago = destaque?.billing?.paidPeriod?.endsAt
  useEffect(() => {
    if (!fimPago) return
    const tick = () => setAgora(Date.now())
    tick()
    const timer = window.setInterval(tick, 30000)
    window.addEventListener('focus', tick)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', tick)
    }
  }, [fimPago])
  const prazo = prazoDaRenovacao(destaque, agora)
  const conferindo = destaque ? primeiroCicloEmConferencia(destaque) : false
  const prontas = !loading && leitura.kind !== 'lendo'
  // biome-ignore lint/correctness/useExhaustiveDependencies: o destaque é recriado a cada render; a página só precisa saber quando muda o que ela usa (id, estado e quem troca o cartão).
  useEffect(() => {
    if (prontas) onDestaque?.(destaque)
  }, [
    prontas,
    destaque?.id,
    destaque?.status,
    destaque?.podeTrocarCartao,
    destaque?.daFamilia,
    destaque?.cancelRequestedAt,
    conferindo,
    onDestaque,
  ])

  function abrirPausa(sub: AssinaturaNaTela) {
    setAgora(Date.now())
    setConfirming(null)
    setPauseDays(30)
    setPausing(sub)
  }
  function abrirCancelamento(sub: AssinaturaNaTela) {
    setAgora(Date.now())
    setReason('')
    setConfirming(sub)
  }

  async function pause(sub: AssinaturaNaTela) {
    setSendingPause(true)
    setAviso(null)
    try {
      const result = await apiSend<{ reminder?: { remindAt?: string } }>(
        `${rotaDaAssinatura(sub)}/pause`,
        'POST',
        { reminderDays: pauseDays },
      )
      // O lembrete conta do fim do período pago (ou do pedido, se esse fim já passou).
      const data = result?.reminder?.remindAt
      const texto = data
        ? 'Renovação pausada. Lembrete agendado para ' +
          formatDay(data) +
          '. A assinatura não volta sozinha.'
        : 'Pedido de pausa recebido. Confira o lembrete em Compras.'
      toast.success(texto)
      setAviso({ texto, reauth: false, ok: true })
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : null
      const erro = erroDaAcao('pausar', code)
      toast.error(erro.texto)
      setAviso(erro)
    } finally {
      setPausing(null)
      setSendingPause(false)
      await load()
    }
  }

  async function cancel(sub: AssinaturaNaTela) {
    setCanceling(true)
    setAviso(null)
    try {
      // O motivo é opcional: ajuda a equipe a entender as saídas, sem travar o cancelamento.
      await apiSend(rotaDaAssinatura(sub), 'DELETE', reason ? { reason } : {})
      const texto = primeiroCicloEmConferencia(sub)
        ? 'Renovação cancelada. Consulte a primeira cobrança no histórico.'
        : `Renovação cancelada. ${efeitoDaSaida(sub, Date.now())}`
      toast.success(texto)
      setAviso({ texto, reauth: false, ok: true })
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : null
      const erro = erroDaAcao('cancelar', code)
      toast.error(erro.texto)
      setAviso(erro)
    } finally {
      setConfirming(null)
      setCanceling(false)
      await load()
    }
  }

  if (loading || leitura.kind === 'lendo') return <p role="status">Consultando assinaturas…</p>
  if (error && !familia)
    return (
      <div role="alert" className="sz-card p-6">
        <FalhaParcial parte="as suas assinaturas" onTentar={() => void load()} />
      </div>
    )
  // Só a ausência de recorrência ou uma antiga encerrada pede a leitura adicional.
  // Uma mensalidade confirmada já tem os dados para mostrar e gerir a cobrança.
  const conferirPlano =
    lerFamilia && (!destaque || ['EXPIRED', 'CANCELED'].includes(destaque.status))
  const plano = conferirPlano && consultaPlano ? use(consultaPlano) : 'none'
  const falhaDoPlano =
    plano === 'unknown' ? (
      <div role="alert" className="sz-card p-6">
        <FalhaParcial parte="o plano atual da família" />
      </div>
    ) : null
  // O anual pago de uma vez dá acesso sem criar uma assinatura recorrente.
  if (plano === 'active')
    return (
      <section className="sz-card flex flex-col gap-3 p-5 md:p-7" aria-labelledby="plano-ativo">
        <h2 id="plano-ativo" className="sz-h2">
          Seu plano está ativo
        </h2>
        <p>
          Você já pode estudar, criar e participar da Comunidade. O Kids está incluído para quando
          quiser usar.
        </p>
        <Link
          href={FAMILIA_ROUTES.aprender}
          prefetch={false}
          className="sz-btn-outline self-start min-h-11"
        >
          Ir para Aprender
        </Link>
      </section>
    )
  if (!destaque && falhaDoPlano) return falhaDoPlano
  if (!destaque)
    return leitura.kind === 'falhou' ? (
      <div role="alert" className="sz-card p-6">
        <FalhaParcial parte="a assinatura da família" onTentar={() => void load()} />
      </div>
    ) : lerFamilia && !error && plano === 'none' ? (
      <section className="sz-card flex flex-col gap-3 p-5 md:p-7" aria-labelledby="conta-avulso">
        <h2 id="conta-avulso" className="sz-h2">
          Cursos avulsos e assinatura
        </h2>
        <p>
          Se você comprou um curso avulso, pode estudar em Aprender até o fim do prazo da compra. O
          curso não se renova automaticamente.
        </p>
        <p>
          Com a assinatura, você tem acesso a todos os cursos e ferramentas do Família. O Kids
          também está incluído, para quando fizer sentido na sua rotina.
        </p>
        {!familia || familia.callerCanManageBilling ? (
          <Link
            href={FAMILIA_ROUTES.assinar}
            prefetch={false}
            className="sz-btn-outline self-start min-h-11"
          >
            Conhecer os planos
          </Link>
        ) : null}
      </section>
    ) : null
  const comebackId = falhaDoPlano ? null : comebackSubscriptionId(subs)
  const outras = assinaturas.filter((item) => item.id !== destaque.id)
  const ativa = destaque.status === 'ACTIVE' && !destaque.cancelRequestedAt
  // Depois de confirmar o encerramento, a data do pedido continua no histórico.
  const aguardandoEncerramento = destaque.status === 'ACTIVE' && !!destaque.cancelRequestedAt
  const encerrada =
    destaque.daFamilia && ['CANCELED', 'EXPIRED'].includes(destaque.status) && !conferindo
  const impedimento = encerrada && familia ? impedimentoParaVoltar(familia.items, agora) : null
  const fim = fimDoCiclo(destaque)
  const aindaPago = fim && fim.instante > agora
  const next = conferindo || prazo ? null : proximaCobranca(destaque)
  const frase = familia && ativa && destaque.daFamilia ? fraseDosAdultos(familia, destaque) : null
  const adultos = familia && destaque.daFamilia ? nomesDosAdultos(familia.adults) : null
  const preco = formatCentsStr(destaque.amountInCents)
  const faixa = Boolean(frase || (ativa && destaque.daFamilia))
  // O pé só quando tem o que dizer; sem ele, "Atualizar assinaturas" vai para a faixa dos adultos.
  const rodape =
    leitura.kind === 'falhou' || outras.length > 0 || destaque.id === comebackId || !faixa
  const atualizar = (
    <button
      type="button"
      className="sz-btn-quiet min-h-11 self-start px-0 text-[0.85rem]"
      onClick={() => void load()}
    >
      Atualizar assinaturas
    </button>
  )

  return (
    <section aria-labelledby="compras-assinatura" className="sz-card overflow-hidden p-0">
      <div className="sz-palco flex flex-col gap-4 p-6 md:px-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="sz-kicker">Sua assinatura</p>
            <h2 id="compras-assinatura" className="sz-h2 break-words">
              {destaque.description ?? 'Assinatura'}
            </h2>
          </div>
          {prazo ? (
            <span className="sz-tag sz-tag-atencao">Renovação a confirmar</span>
          ) : (
            <SubscriptionStatusChip sub={destaque} />
          )}
        </div>
        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Numero valor={preco} rotulo={periodoDaAssinatura(destaque.intervalMonths)} />
          <Numero
            valor={
              aguardandoEncerramento
                ? 'Em confirmação'
                : next
                  ? dayPt.format(next)
                  : ativa
                    ? 'Data a confirmar'
                    : 'Sem nova cobrança'
            }
            rotulo={
              destaque.card
                ? next
                  ? `Próxima cobrança, no cartão final ${destaque.card.last4}`
                  : `Cartão final ${destaque.card.last4}`
                : next
                  ? 'Próxima cobrança'
                  : ''
            }
          />
          {adultos && familia ? (
            <Numero valor={quantosAdultos(familia.adults.length)} rotulo={adultos} />
          ) : null}
          {criancas && destaque.daFamilia && !conferindo && criancas.limite !== 0 ? (
            <Numero
              valor={criancasNoPlanoTexto(criancas)}
              rotulo={
                criancas.nomes.length
                  ? `Crianças no plano: ${juntarNomes(criancas.nomes)}`
                  : 'Crianças no plano'
              }
            />
          ) : null}
        </dl>
        {ativa && destaque.daFamilia && !prazo && !conferindo ? (
          <p className="text-(--texto-claro-2)">
            {criancas?.usadas
              ? 'Você pode retomar seus cursos em Aprender e acompanhar os perfis do Kids em Minha família.'
              : 'Você pode aproveitar os cursos e as ferramentas do Família mesmo sem criar um perfil no Kids.'}
          </p>
        ) : null}
      </div>

      {falhaDoPlano}
      {encerrada && (!falhaDoPlano || impedimento) ? (
        <section
          className="flex flex-col gap-3 border-b border-border p-6 md:px-7"
          aria-labelledby="volta-familia"
        >
          <h3 id="volta-familia" className="sz-h3">
            {aindaPago
              ? 'Aproveitem o período já pago'
              : impedimento
                ? 'Confira sua assinatura'
                : 'Querem continuar de onde pararam?'}
          </h3>
          <p>
            {impedimento ||
              'O histórico, os projetos e as conquistas da família continuam guardados. Para voltar ao Família e ao Kids, escolha um plano e confirme uma nova assinatura.'}
          </p>
          {destaque.pause?.reminder ? (
            <p>
              O lembrete para quem paga está agendado para{' '}
              <strong>{formatDay(destaque.pause.reminder.remindAt)}</strong>. Ele não reativa a
              assinatura nem gera cobrança.
            </p>
          ) : null}
          <p className="text-sm text-muted-foreground">
            Cursos comprados separadamente continuam disponíveis até o fim do prazo de cada compra.
          </p>
          <div className="flex flex-wrap gap-3">
            {!impedimento && familia?.callerCanManageBilling ? (
              <Link href={FAMILIA_ROUTES.assinar} prefetch={false} className="sz-btn min-h-11">
                Ver planos para voltar
              </Link>
            ) : null}
            {!impedimento && !familia?.callerCanManageBilling ? (
              <p>Para voltar, peça a quem cuida dos pagamentos da família que confira os planos.</p>
            ) : null}
            <Link
              href={FAMILIA_ROUTES.aprender}
              prefetch={false}
              className="sz-btn-outline min-h-11"
            >
              {aindaPago ? 'Continuar aprendendo' : 'Ver meus cursos'}
            </Link>
            {impedimento && !aindaPago ? (
              <Link href={FAMILIA_ROUTES.ajuda} className="sz-btn-quiet min-h-11">
                Pedir ajuda
              </Link>
            ) : null}
          </div>
        </section>
      ) : null}
      {ativa ||
      conferindo ||
      (destaque.pause?.reminder && !encerrada) ||
      aguardandoEncerramento ||
      destaque.pendingOperation ? (
        <div className="flex flex-col gap-3 p-6 md:px-7">
          {prazo ? (
            <div
              role="status"
              className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950"
            >
              <h3 className="font-semibold">
                {prazo.encerrada
                  ? 'A carência desta mensalidade terminou'
                  : 'Sua família está no período de carência'}
              </h3>
              <p>
                Ainda não temos a confirmação desta renovação.{' '}
                {prazo.encerrada ? 'O prazo terminou em ' : 'O acesso da assinatura continua até '}
                <strong>{prazo.data} (horário de Brasília)</strong>.
              </p>
              <p>
                {destaque.pendingOperation
                  ? 'Há uma solicitação em andamento. Aguarde a confirmação antes de tentar novamente.'
                  : 'No histórico, procure a mensalidade deste período. Se foi recusada, selecione “Conferir regularização”. Alterar o cartão sozinho não paga essa mensalidade.'}
              </p>
              <p>
                Se já pagou ou a cobrança está em análise, aguarde a confirmação e evite pagar de
                novo.
              </p>
              <div className="flex flex-wrap gap-4 font-semibold underline">
                <a href="#compras-historico">Ver histórico</a>
                <button type="button" onClick={() => void load()}>
                  Atualizar situação
                </button>
                <Link href={FAMILIA_ROUTES.ajuda}>Pedir ajuda</Link>
              </div>
            </div>
          ) : null}
          {conferindo ? (
            <div>
              <p role="status">
                {destaque.status === 'CANCELED'
                  ? 'A renovação foi cancelada. A primeira cobrança ainda está em análise. Acompanhe o resultado no histórico abaixo.'
                  : 'Ainda não recebemos a confirmação do primeiro pagamento. Acompanhe a cobrança no histórico abaixo antes de tentar assinar de novo.'}
              </p>
              <Link
                prefetch={false}
                className="sz-btn-quiet min-h-11"
                href="/ajuda?canal=financeiro#falar"
              >
                Preciso de ajuda com a cobrança
              </Link>
            </div>
          ) : null}
          <SubscriptionOperationNotice operation={destaque.pendingOperation} />
          {aguardandoEncerramento ? (
            <p role="status" className="text-muted-foreground">
              Pedido recebido. Aguarde a confirmação da operadora antes de tentar novamente.{' '}
              {destaque.pause?.reminder ? 'O lembrete já foi agendado.' : null}
            </p>
          ) : null}
          {destaque.pause?.reminder && !encerrada && !aguardandoEncerramento ? (
            <p role="status">
              Lembrete por e-mail em {formatDay(destaque.pause.reminder.remindAt)}. Nenhuma
              reativação automática.
            </p>
          ) : null}
          {ativa ? (
            <div className="grid gap-4 md:grid-cols-3">
              {destaque.podeTrocarCartao ? (
                <Acao texto="O cartão novo vale para as próximas cobranças desta assinatura.">
                  <SubscriptionCardUpdate
                    subscriptionId={destaque.id}
                    label="Trocar o cartão"
                    icon={<CreditCard aria-hidden className="size-4" />}
                    className={TROCAR_CARTAO_CLASSE}
                    onUpdated={() => void load()}
                  />
                </Acao>
              ) : null}
              {destaque.pause?.available && !conferindo ? (
                <Acao texto="Interrompe a renovação e agenda um lembrete. A volta depende de uma nova assinatura.">
                  <button
                    type="button"
                    className="sz-btn-outline min-h-11 w-full"
                    onClick={() => abrirPausa(destaque)}
                  >
                    <Pause aria-hidden className="size-4" />
                    Pausar
                  </button>
                </Acao>
              ) : null}
              <Acao
                texto={
                  conferindo
                    ? 'Interrompe as próximas cobranças. A primeira ainda está em conferência.'
                    : 'Interrompe as próximas renovações, sem agendar lembrete.'
                }
              >
                <button
                  type="button"
                  className="sz-btn-danger min-h-11 w-full"
                  onClick={() => abrirCancelamento(destaque)}
                >
                  Cancelar a renovação
                </button>
              </Acao>
            </div>
          ) : null}
          {aviso ? <AvisoDeAcao aviso={aviso} onConfirmar={pedirConfirmacao} /> : null}
        </div>
      ) : aviso ? (
        <div className="p-6 md:px-7">
          <AvisoDeAcao aviso={aviso} onConfirmar={pedirConfirmacao} />
        </div>
      ) : null}

      {faixa ? (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-border border-t bg-(--chao-2) px-6 py-4 md:px-7">
          {frase ? (
            <p className="flex min-w-0 flex-1 basis-[22rem] items-start gap-2.5 text-[0.85rem]">
              <ShieldCheck aria-hidden className="mt-0.5 size-5 flex-none text-(--parte-conta)" />
              <span>
                <b>{frase.destaque}</b>
                {frase.resto}
              </span>
            </p>
          ) : null}
          {ativa && destaque.daFamilia ? (
            <p className="text-[0.85rem] text-muted-foreground">
              Por segurança, podemos pedir que você confirme sua identidade antes de uma alteração.
            </p>
          ) : null}
          {rodape ? null : atualizar}
        </div>
      ) : null}

      {rodape ? (
        <div className="flex flex-col gap-3 border-border border-t p-6 md:px-7">
          {leitura.kind === 'falhou' ? (
            <p role="status" className="text-muted-foreground">
              Não deu para ler a assinatura da família agora; aparecem só as da sua conta.
            </p>
          ) : null}
          {outras.length ? (
            <>
              <h3 className="sz-h4">Outras assinaturas</h3>
              <ul className="flex flex-col gap-3">
                {outras.map((sub) => (
                  <OutraAssinatura
                    key={sub.id}
                    sub={sub}
                    comeback={sub.id === comebackId}
                    onPausar={() => {
                      setPauseDays(30)
                      setPausing(sub)
                    }}
                    onCancelar={() => abrirCancelamento(sub)}
                    onUpdated={() => void load()}
                  />
                ))}
              </ul>
            </>
          ) : null}
          {destaque.id === comebackId ? (
            // A antiga Comunidade adulta encerrada: a volta agora é o pacote da família.
            <Link href={PACKAGE_LOCK_PATH} prefetch={false} className="sz-btn min-h-11 self-start">
              Conhecer o pacote da família
            </Link>
          ) : null}
          {atualizar}
        </div>
      ) : null}

      {pausing ? (
        <Dialog
          open
          onClose={() => (sendingPause ? null : setPausing(null))}
          title="Pausar a assinatura?"
          description={pausing.description ?? undefined}
          footer={
            <div className="flex w-full flex-wrap justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setPausing(null)}
                disabled={sendingPause}
                className="max-sm:w-full"
              >
                Manter assinatura
              </Button>
              <Button
                onClick={() => void pause(pausing)}
                disabled={sendingPause}
                className="max-sm:w-full"
              >
                {sendingPause ? 'Pausando…' : 'Pausar'}
              </Button>
            </div>
          }
        >
          <p className="text-muted-foreground">
            A pausa interrompe as renovações. Quem paga recebe um lembrete por e-mail.{' '}
            <strong className="text-foreground">{efeitoDaSaida(pausing, agora)}</strong> O histórico
            e os projetos ficam guardados. Para voltar, você precisa confirmar uma nova assinatura.
            {pausing.daFamilia && familia && familia.adults.length > 1
              ? ' Os adultos da família recebem o aviso.'
              : ''}
          </p>
          <fieldset className="mt-4" disabled={sendingPause}>
            <legend className="font-medium">
              Quando enviar o lembrete?{' '}
              {(fimDoCiclo(pausing)?.instante ?? 0) > agora
                ? 'Contamos a partir do fim do período pago.'
                : 'Contamos a partir de hoje.'}
            </legend>
            {([30, 60] as const).map((days) => (
              <label key={days} className="mt-2 flex min-h-11 items-center gap-2">
                <input
                  type="radio"
                  name="pause-days"
                  value={days}
                  checked={pauseDays === days}
                  onChange={() => setPauseDays(days)}
                />
                {days} dias ·{' '}
                {formatDay(
                  familyPauseReminderAt({
                    paidEndsAt: pausing.billing?.paidPeriod?.endsAt ?? null,
                    requestedAt: new Date(agora).toISOString(),
                    days,
                  }),
                )}
              </label>
            ))}
          </fieldset>
        </Dialog>
      ) : null}

      {confirming ? (
        <Dialog
          open
          onClose={() => (canceling ? null : setConfirming(null))}
          title="Cancelar a renovação?"
          description={confirming.description ?? undefined}
          footer={
            // O rodapé do Dialog não quebra linha: no celular os dois botões descem um embaixo do outro.
            <div className="flex w-full flex-wrap justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setConfirming(null)}
                disabled={canceling}
                className="max-sm:w-full"
              >
                Manter assinatura
              </Button>
              <Button
                variant="destructive"
                onClick={() => void cancel(confirming)}
                disabled={canceling}
                className="max-sm:w-full"
              >
                {canceling ? 'Cancelando…' : 'Cancelar a renovação'}
              </Button>
            </div>
          }
        >
          <p className="text-muted-foreground">
            {primeiroCicloEmConferencia(confirming) ? (
              'O cancelamento interrompe as renovações. A primeira cobrança ainda está em conferência.'
            ) : (
              <>
                A renovação vai parar.{' '}
                <strong className="text-foreground">{efeitoDaSaida(confirming, agora)}</strong>
                {confirming.daFamilia
                  ? ' Os projetos ficam guardados. Cursos avulsos mantêm seus prazos.'
                  : null}
              </>
            )}
            {confirming.daFamilia && familia && familia.adults.length > 1
              ? ' Os adultos da família recebem o aviso.'
              : ''}
          </p>
          <label className="mt-4 block">
            <span className="block font-medium">Motivo da saída (opcional)</span>
            <select
              className="mt-1 min-h-11 w-full rounded-md border border-border bg-background p-2"
              value={reason}
              disabled={canceling}
              onChange={(event) => setReason(event.target.value as ExitReason | '')}
            >
              <option value="">Prefiro não dizer</option>
              {EXIT_REASONS.map((option) => (
                <option key={option} value={option}>
                  {EXIT_REASON_LABELS[option]}
                </option>
              ))}
            </select>
          </label>
          {confirming.daFamilia &&
          !primeiroCicloEmConferencia(confirming) &&
          reason &&
          reason !== 'outro' ? (
            <aside aria-live="polite" className="mt-4 rounded-xl bg-(--chao-2) p-4 text-sm">
              {reason === 'problema_tecnico' ? (
                <>
                  <p>
                    Se algo não funcionou, nossa equipe pode ajudar. Você também pode cancelar aqui
                    mesmo.
                  </p>
                  <Link
                    className="sz-btn-quiet min-h-11"
                    href={FAMILIA_ROUTES.ajuda}
                    target="_blank"
                    rel="noopener"
                  >
                    Abrir ajuda em outra aba
                  </Link>
                </>
              ) : reason === 'pouco_uso' || reason === 'perdeu_interesse' ? (
                <>
                  <p>
                    {reason === 'perdeu_interesse'
                      ? 'O Kids pode esperar. Sua formação no Família continua disponível com a assinatura.'
                      : 'Mesmo sem usar o Kids, você pode escolher uma aula para um desafio em casa.'}
                  </p>
                  <Link
                    href={FAMILIA_ROUTES.aprender}
                    target="_blank"
                    rel="noopener"
                    className="sz-btn-quiet min-h-11"
                  >
                    Ver cursos em outra aba
                  </Link>
                </>
              ) : confirming.pause?.available ? (
                <>
                  <p>
                    {reason === 'preco'
                      ? 'Se o orçamento apertou, pause e decida depois.'
                      : 'Sem tempo agora? A pausa inclui um lembrete.'}{' '}
                    Nada recomeça sozinho.
                  </p>
                  <button
                    type="button"
                    className="sz-btn-quiet min-h-11"
                    disabled={canceling}
                    onClick={() => abrirPausa(confirming)}
                  >
                    Ver opções de pausa
                  </button>
                </>
              ) : (
                <p>
                  Você pode cancelar a renovação agora e voltar quando fizer sentido. Uma nova
                  assinatura exige sua confirmação.
                </p>
              )}
            </aside>
          ) : null}
        </Dialog>
      ) : null}
      {confirmar.dialogo}
    </section>
  )
}

/** Um número do destaque: o valor grande em cima, o que ele é embaixo. */
function Numero({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-[14px] bg-(--carta) px-4 py-3.5">
      <dt className="order-2 text-[0.85rem] text-(--texto-claro-2)">{rotulo}</dt>
      <dd className="order-1 m-0 font-black text-[1.25rem] leading-tight">{valor}</dd>
    </div>
  )
}

/** Uma ação com a consequência escrita embaixo. */
/** O botão de trocar o cartão é o `Button` do ui (dentro do member-shell): as utilitárias dele
 * vencem a receita `.sz-btn-outline`, então o desenho da mesa entra por cima, com `!`. */
const TROCAR_CARTAO_CLASSE =
  'min-h-11! w-full gap-[0.45rem] rounded-[12px]! border-[1.5px]! border-(--linha-forte)! bg-(--pen-cartao)! px-4! font-extrabold! text-(--pen-tinta)! text-[0.85rem]! hover:border-(--pen-tinta-suave)!'

function Acao({ texto, children }: { texto: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      {children}
      <p className="text-[0.85rem] text-muted-foreground">{texto}</p>
    </div>
  )
}

function AvisoDeAcao({ aviso, onConfirmar }: { aviso: AvisoDaAcao; onConfirmar: () => void }) {
  return (
    <div
      role={aviso.ok ? 'status' : 'alert'}
      className="sz-flat flex flex-wrap items-center justify-between gap-3 p-4"
    >
      <p className="font-bold">{aviso.texto}</p>
      {aviso.reauth ? (
        <ConfirmarLink
          href={CONFIRMAR_PARA_COMPRAS}
          onAbrir={onConfirmar}
          className="sz-btn-outline min-h-11"
        />
      ) : null}
    </div>
  )
}

/** As outras assinaturas (uma antiga da conta, uma encerrada): a linha com as ações de sempre. */
function OutraAssinatura({
  sub,
  comeback,
  onPausar,
  onCancelar,
  onUpdated,
}: {
  sub: AssinaturaNaTela
  comeback: boolean
  onPausar: () => void
  onCancelar: () => void
  onUpdated: () => void
}) {
  const next = proximaCobranca(sub)
  const ativa = sub.status === 'ACTIVE' && !sub.cancelRequestedAt
  return (
    <li className="sz-flat flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
      <div className="flex min-w-0 flex-1 basis-[18rem] flex-col gap-1">
        <strong>{sub.description ?? 'Assinatura'}</strong>
        <p className="text-muted-foreground">
          <b className="text-foreground">{subscriptionPriceLabel(sub)}</b>
          {' · '}
          {sub.card ? `${sub.card.brand.toUpperCase()} •••• ${sub.card.last4}` : null}
          {next ? ` · próxima cobrança por volta de ${dayPt.format(next)}` : null}
          {sub.status === 'CANCELED' && sub.canceledAt
            ? ` · cancelada em ${formatDay(sub.canceledAt)}`
            : null}
        </p>
      </div>
      <SubscriptionStatusChip sub={sub} />
      <SubscriptionOperationNotice operation={sub.pendingOperation} />
      {sub.pause?.reminder ? (
        <p role="status" className="basis-full text-muted-foreground">
          Lembrete previsto para {formatDay(sub.pause.reminder.remindAt)}. A assinatura não volta
          sozinha.
        </p>
      ) : null}
      {ativa && sub.podeTrocarCartao ? (
        <SubscriptionCardUpdate
          subscriptionId={sub.id}
          label="Trocar o cartão"
          className="min-h-11"
          onUpdated={onUpdated}
        />
      ) : null}
      {ativa && sub.pause?.available && !primeiroCicloEmConferencia(sub) ? (
        <button type="button" className="sz-btn-outline min-h-11" onClick={onPausar}>
          Pausar
        </button>
      ) : null}
      {ativa ? (
        <button type="button" className="sz-btn-outline min-h-11" onClick={onCancelar}>
          Cancelar a renovação
        </button>
      ) : null}
      {comeback ? (
        <Link href={PACKAGE_LOCK_PATH} prefetch={false} className="sz-btn min-h-11">
          Conhecer o pacote da família
        </Link>
      ) : null}
    </li>
  )
}

/** O método na coluna estreita da tabela (o detalhe diz o nome inteiro). */
const METODO_CURTO: Record<string, string> = { CREDIT_CARD: 'Cartão' }

/** As colunas do histórico a partir do `lg` (com e sem "Quem pagou"). */
const COLUMNS_FAMILIA = 'xl:grid-cols-[5.5rem_minmax(0,1fr)_5.5rem_5rem_6rem_6rem_6.5rem]'
const COLUMNS_CONTA = 'xl:grid-cols-[5.5rem_minmax(0,1fr)_5rem_6rem_6rem_6.5rem]'

/**
 * "Histórico" (Mesa da família, lote 6, prancha `Compras`): os filtros por tipo (`kind`), a tabela
 * Data, Descrição, Quem pagou, Método, Status, Valor e "Ver detalhes", e as páginas. Com
 * `familia`, pede o histórico da família (`scope=family`, cada item com quem pagou); se a conta não
 * faz parte de uma família que vê a cobrança, cai no histórico da própria conta.
 */
export function PurchasesClient({
  historicoDeCursos,
  familia = false,
  onRegularizada,
  semRenovacao,
}: {
  familia?: boolean
  onRegularizada?: () => void
  historicoDeCursos?: HistoricoDeCursos
  semRenovacao?: string
} = {}) {
  const pronto = useInterativo()
  const [page, setPage] = useState<Paginated<LinhaDoHistorico> | null>(null)
  const [offset, setOffset] = useState(0)
  const [kind, setKind] = useState<PaymentKind | null>(null)
  const [daFamilia, setDaFamilia] = useState(familia)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState<PaymentView | null>(null)
  const seq = useRef(0)

  const load = useCallback(
    async (newOffset: number, newKind: PaymentKind | null, escopo: boolean) => {
      const mine = ++seq.current
      setLoading(true)
      try {
        let usado = escopo
        let data: Paginated<LinhaDoHistorico>
        try {
          data = await apiGet<Paginated<LinhaDoHistorico>>(
            enderecoDoHistorico({
              limit: LIMIT,
              offset: newOffset,
              kind: newKind,
              familia: escopo,
            }),
          )
        } catch (error) {
          const code = error && typeof error === 'object' && 'code' in error ? error.code : null
          if (
            !escopo ||
            (code !== 'FAMILY_BILLING_SCOPE_REQUIRED' && code !== 'OWN_ACCOUNT_REQUIRED')
          )
            throw error
          // Sem família que veja a cobrança: o histórico da própria conta, como antes.
          usado = false
          data = await apiGet<Paginated<LinhaDoHistorico>>(
            enderecoDoHistorico({ limit: LIMIT, offset: newOffset, kind: newKind, familia: false }),
          )
        }
        if (mine !== seq.current) return
        setPage(data)
        setOffset(newOffset)
        setKind(newKind)
        setDaFamilia(usado)
        setFailed(false)
      } catch {
        if (mine !== seq.current) return
        setFailed(true)
      } finally {
        if (mine === seq.current) setLoading(false)
      }
    },
    [],
  )

  useEffect(() => {
    void load(0, null, familia)
  }, [load, familia])

  const items = page?.items ?? []
  const total = page?.total ?? 0
  const columns = daFamilia ? COLUMNS_FAMILIA : COLUMNS_CONTA

  return (
    <section aria-labelledby="compras-historico" className="sz-card flex flex-col gap-4 p-6 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="compras-historico" className="sz-h3 scroll-mt-28">
          Histórico
        </h2>
        <div role="group" aria-label="Mostrar no histórico" className="flex flex-wrap gap-2">
          {!pronto && (
            <span role="status" className="text-sm">
              Preparando os filtros…
            </span>
          )}
          {FILTROS_DO_HISTORICO.map((filtro) => (
            <button
              key={filtro.id}
              type="button"
              className="sz-filtro min-h-11 text-[0.85rem]"
              aria-pressed={kind === filtro.kind}
              disabled={!pronto || (loading && kind === filtro.kind)}
              onClick={() => void load(0, filtro.kind, daFamilia)}
            >
              {filtro.rotulo}
            </button>
          ))}
        </div>
      </div>
      {loading && !page ? (
        <PurchasesSkeleton />
      ) : failed && !page ? (
        <FalhaParcial parte="o histórico" onTentar={() => void load(0, kind, familia)} />
      ) : items.length === 0 ? (
        <Vazio
          icone={Receipt}
          nivel="p"
          className="sz-flat p-5"
          titulo={kind ? 'Nenhuma compra deste tipo' : 'Nenhuma compra encontrada'}
          texto={
            daFamilia
              ? 'As compras dos adultos da família aparecem aqui.'
              : 'As compras feitas com o e-mail desta conta aparecem aqui.'
          }
        />
      ) : (
        <>
          {failed ? <FalhaParcial parte="esta parte do histórico" tentar={false} /> : null}
          <div aria-busy={loading || undefined}>
            <div
              aria-hidden
              className={cn(
                'hidden gap-4 border-border border-b px-3 pb-2.5 font-extrabold text-[0.72rem] text-muted-foreground uppercase tracking-[0.06em] xl:grid',
                columns,
              )}
            >
              <span>Data</span>
              <span>Descrição</span>
              {daFamilia ? <span>Quem pagou</span> : null}
              <span>Método</span>
              <span>Status</span>
              <span>Valor</span>
              <span className="sr-only">Ações</span>
            </div>
            <ul>
              {items.map((payment, index) => (
                <li key={payment.id} className={cn(index > 0 && 'border-border border-t')}>
                  <div
                    className={cn(
                      'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-3 py-3.5 xl:min-h-[3.4rem] xl:py-2 xl:text-[0.9rem]',
                      columns,
                    )}
                  >
                    <span className="text-muted-foreground max-xl:order-3 max-xl:col-span-2 max-xl:text-[0.9rem]">
                      {formatDay(payment.paidAt ?? payment.createdAt)}
                      <span className="xl:hidden">
                        {daFamilia && payment.payerFirstName ? ` · ${payment.payerFirstName}` : ''}
                        {' · '}
                        {PAYMENT_METHOD_LABELS[payment.method] ?? payment.method}
                        {' · '}
                        {formatCentsStr(payment.amountInCents)}
                      </span>
                    </span>
                    <span className="min-w-0 break-words max-xl:order-1 max-xl:font-bold">
                      {descricaoDaCompra(payment)}
                    </span>
                    {daFamilia ? (
                      <span className="max-xl:hidden">{payment.payerFirstName ?? ''}</span>
                    ) : null}
                    <span className="max-xl:hidden">
                      {METODO_CURTO[payment.method] ??
                        PAYMENT_METHOD_LABELS[payment.method] ??
                        payment.method}
                    </span>
                    <span className="max-xl:order-2">
                      <PaymentStatusChip status={payment.status} />
                    </span>
                    <span className="max-xl:hidden">{formatCentsStr(payment.amountInCents)}</span>
                    {compraTemDetalhe(payment) ? (
                      <button
                        type="button"
                        onClick={() => setSelected(payment)}
                        className="sz-link -my-2 min-h-11 justify-self-start py-2 text-left max-xl:order-4 max-xl:col-span-2"
                      >
                        Ver detalhes
                        <span className="sr-only"> de {descricaoDaCompra(payment)}</span>
                      </button>
                    ) : (
                      // A compra do outro adulto não tem detalhe para quem vê (o 404 do Payments).
                      <span aria-hidden className="max-xl:hidden" />
                    )}
                  </div>
                  {historicoDeCursos?.items.length && compraTemDetalhe(payment) ? (
                    <CursosComprados {...historicoDeCursos} payment={payment} />
                  ) : null}
                  {compraTemDetalhe(payment) &&
                  payment.status === 'FAILED' &&
                  payment.method === 'CREDIT_CARD' &&
                  payment.subscriptionId &&
                  payment.subscriptionId !== semRenovacao ? (
                    <div className="px-3 pb-4">
                      <SubscriptionChargeRetry
                        subscriptionId={payment.subscriptionId}
                        paymentId={payment.id}
                        onUpdated={() => {
                          toast.success(
                            'Pagamento confirmado. O cartão foi atualizado para as próximas renovações.',
                          )
                          onRegularizada?.()
                          void load(offset, kind, daFamilia)
                        }}
                      />
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-border border-t pt-4">
            <span className="text-[0.9rem] text-muted-foreground">
              {offset + 1} a {Math.min(offset + LIMIT, total)} de {total}{' '}
              {total === 1 ? 'compra' : 'compras'}
            </span>
            {total > LIMIT ? (
              <div className="flex gap-3">
                <button
                  type="button"
                  className="sz-btn-outline min-h-11"
                  disabled={loading || offset === 0}
                  onClick={() => void load(Math.max(0, offset - LIMIT), kind, daFamilia)}
                >
                  Anterior
                </button>
                <button
                  type="button"
                  className="sz-btn-outline min-h-11"
                  disabled={loading || offset + LIMIT >= total}
                  onClick={() => void load(offset + LIMIT, kind, daFamilia)}
                >
                  Próxima
                </button>
              </div>
            ) : null}
          </div>
        </>
      )}
      <PurchaseDetail payment={selected} onClose={() => setSelected(null)} />
    </section>
  )
}

function PurchaseDetail({
  payment,
  onClose,
}: {
  payment: PaymentView | null
  onClose: () => void
}) {
  if (!payment) return null
  return (
    <Dialog open onClose={onClose} title="Detalhes da compra" className="max-w-[38rem]">
      <dl className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-y-3">
        <DetailRow label="Descrição" value={<strong>{descricaoDaCompra(payment)}</strong>} />
        <DetailRow label="Valor" value={formatCentsStr(payment.amountInCents)} />
        {payment.payerFirstName ? (
          <DetailRow label="Quem pagou" value={payment.payerFirstName} />
        ) : null}
        <DetailRow label="Método" value={PAYMENT_METHOD_LABELS[payment.method] ?? payment.method} />
        <DetailRow label="Data" value={formatDate(payment.paidAt ?? payment.createdAt)} />
        <DetailRow label="Status" value={<PaymentStatusChip status={payment.status} />} />
        {payment.card ? (
          <DetailRow
            label="Cartão"
            value={`${payment.card.brand.toUpperCase()} •••• ${payment.card.last4} (${payment.card.installments}x)`}
          />
        ) : null}
        <DetailRow
          label="Identificador"
          value={<span className="break-all font-mono text-[0.9rem]">{payment.id}</span>}
        />
      </dl>
      {payment.boleto ? (
        <div className="sz-soft mt-5 flex flex-col gap-1.5 p-4">
          <p className="font-bold">Boleto</p>
          <p className="break-all font-mono text-[0.9rem]">{payment.boleto.digitableLine}</p>
          <a
            href={payment.boleto.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sz-link inline-flex min-h-11 items-center self-start"
          >
            Abrir PDF do boleto
          </a>
        </div>
      ) : null}
    </Dialog>
  )
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground max-sm:mt-2">{label}</dt>
      <dd className="min-w-0">{value}</dd>
    </>
  )
}

function PurchasesSkeleton() {
  return <Carregando forma="tabela" linhas={4} rotulo="Carregando as compras…" />
}
