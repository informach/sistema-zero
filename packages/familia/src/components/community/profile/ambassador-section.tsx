'use client'

import { Spinner } from '@sistemazero/ui/spinner'
import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'sonner'
import { apiSend } from '@/lib/api'
import type { AmbassadorEnrollmentView } from '@/lib/types'
import { useInterativo } from '@/lib/use-interativo'

/** Os termos do agradecimento: ficam no ponto em que a pessoa se compromete (como no Kids). */
export const AMBASSADOR_TERMS =
  'É um agradecimento único por indicação que virar assinatura. Não é salário nem renda garantida e não cria vínculo com a plataforma.'

const SUPPORT_HREF = '/ajuda#falar'

// Só a conta adulta própria recebe o endereço privado. Os links públicos
// vêm do catálogo no painel, sem inferir disponibilidade pela conta.
export function AmbassadorSection({ initial }: { initial: AmbassadorEnrollmentView }) {
  const [view, setView] = useState(initial)
  const pronto = useInterativo()
  const [enrolling, setEnrolling] = useState(false)

  async function enroll() {
    if (enrolling) return
    setEnrolling(true)
    try {
      const res = await apiSend<AmbassadorEnrollmentView>('/api/embaixador', 'POST')
      setView(res)
      // Só o cadastro NOVO dispara o e-mail do link; prometer um e-mail que não sai deixaria a
      // pessoa esperando.
      if (res.emailPending) {
        toast.success(
          res.linkEmailSent
            ? 'Já existe um cadastro de embaixador com o seu e-mail. Acabamos de reenviar o link da página para lá.'
            : 'Já existe um cadastro de embaixador com o seu e-mail, mas o envio falhou agora. Fale com a gente pelo Atendimento.',
        )
      } else if (res.created) {
        toast.success(
          res.linkEmailSent
            ? 'Sua página está pronta. O e-mail com o link foi encaminhado, e você também pode abrir pelo link abaixo.'
            : 'Sua página está pronta, mas o e-mail com o link não foi encaminhado agora. Você pode abrir pelo link abaixo.',
        )
      } else {
        toast.success(
          'Sua página de embaixador já estava pronta. Abra o painel para indicar a assinatura ou um curso.',
        )
      }
    } catch {
      toast.error('Não foi possível concluir agora. Tente de novo em instantes.')
    } finally {
      setEnrolling(false)
    }
  }

  const {
    amountCents,
    annualAmountCents,
    windowDays,
    pendingCount = 0,
    eligibleCount = 0,
    paidCount = 0,
  } = view.bonus ?? {}
  const ambassador = view.enrolled ? view.ambassador : undefined
  const paused = view.enrolled && view.ambassador?.status !== 'active'
  const needsPixKey = eligibleCount > 0 && ambassador?.pixKeySet === false
  const terms = (
    <p className="text-[0.9rem] leading-relaxed">
      Quando alguém faz a primeira assinatura pelo seu link, você pode receber um bônus por Pix
      {typeof amountCents === 'number' && typeof annualAmountCents === 'number' ? (
        <strong>
          {' '}
          de até {formatBrlCents(amountCents)} no mensal ou {formatBrlCents(annualAmountCents)} no
          anual
        </strong>
      ) : null}
      . O valor depende do pagamento do plano base e passa por conferência após a garantia. O curso
      avulso, sozinho, não gera bônus. Se a pessoa começar por ele, precisa assinar com o mesmo
      e-mail{windowDays ? ` em até ${windowDays} dias` : ' dentro do prazo da indicação'}.
    </p>
  )
  return (
    <section
      id="indicacoes"
      aria-labelledby="perfil-indicacoes"
      className="sz-card relative flex scroll-mt-28 flex-col gap-3 p-6 md:p-7"
    >
      {/* O endereço antigo (`/conta#embaixador`) ainda chega aqui. */}
      <span id="embaixador" aria-hidden="true" className="absolute top-0 scroll-mt-28" />
      <h2 id="perfil-indicacoes" className="sz-h3">
        Indicações
      </h2>
      {paused ? (
        <p className="text-[0.85rem] text-muted-foreground">
          Sua página de indicações está pausada no momento, então os links de indicação não
          funcionam. Se quiser reativar, fale com a gente pelo{' '}
          <Link href={SUPPORT_HREF} prefetch={false} className="sz-link">
            Atendimento
          </Link>
          .
        </p>
      ) : ambassador ? (
        <>
          <p>
            Escolha a assinatura ou um curso no painel e compartilhe o link da indicação. Guarde o
            endereço do painel só para você.
          </p>
          {terms}
          {view.bonus ? (
            <dl className="grid gap-3 sm:grid-cols-3">
              {(
                [
                  ['Em análise', pendingCount],
                  ['Liberados', eligibleCount],
                  ['Pagos', paidCount],
                ] as const
              ).map(([label, n]) => (
                <div key={label} className="sz-soft p-3">
                  <dt className="text-[0.85rem]">{label}</dt>
                  <dd className="text-xl font-bold">{n}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </>
      ) : view.emailPending ? (
        // Já existe embaixador com este e-mail: por segurança o link vai para a CAIXA do dono
        // (a plataforma não verifica e-mail), então aqui não aparece link nenhum.
        <p className="text-[0.85rem] text-muted-foreground">
          Já existe um cadastro de embaixador com o seu e-mail. Por segurança, o link da página vai
          sempre por e-mail: procure a mensagem com o link da sua página de embaixador. Se não
          chegar, fale com a gente pelo{' '}
          <Link href={SUPPORT_HREF} prefetch={false} className="sz-link">
            Atendimento
          </Link>
          .
        </p>
      ) : (
        <>
          <p>
            Conhece alguém que gostaria de aprender com o Sistema Zero? Indique a assinatura pela
            página do Família, do Kids ou do Sistema Zero. Se a pessoa quer começar por um assunto
            específico, indique um curso avulso.
          </p>
          {terms}
        </>
      )}

      {ambassador && !paused ? (
        <>
          {needsPixKey ? (
            <p role="status" className="sz-soft p-3 text-[0.85rem] text-foreground">
              Falta a sua chave Pix. Cadastre a chave na seção Bônus do painel para a equipe poder
              fazer o pagamento.
            </p>
          ) : null}
          <a
            href={ambassador.pageUrl}
            target="_blank"
            rel="noreferrer"
            className="sz-btn inline-flex min-h-11 h-auto whitespace-normal max-w-full items-center self-start"
          >
            Abrir meu painel de embaixador
            <span className="sr-only"> (abre em outra aba)</span>
          </a>
        </>
      ) : !view.enrolled && !view.emailPending ? (
        <>
          <p className="text-[0.85rem] text-muted-foreground">{AMBASSADOR_TERMS}</p>
          <button
            type="button"
            className="sz-btn min-h-11 h-auto whitespace-normal max-w-full self-start"
            onClick={() => void enroll()}
            disabled={!pronto || enrolling}
            aria-busy={!pronto || enrolling}
          >
            {enrolling ? <Spinner /> : null}
            {enrolling ? 'Cadastrando…' : 'Quero ser embaixador(a)'}
          </button>
        </>
      ) : null}
    </section>
  )
}

function formatBrlCents(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
