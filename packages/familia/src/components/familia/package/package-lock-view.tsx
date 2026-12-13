import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import { FAMILY_PACKAGE_BOARD_TEXT } from '@sistemazero/core/family-commerce'
import { CommercePurchaseButton } from '@sistemazero/member-shell/components/commerce/commerce-card'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { ArrowRight, Check, Lock, Play } from 'lucide-react'
import { PageBand, PageBody } from '@/components/community/page'
import type { CourseBackLink } from '@/lib/package-lock'

const board = FAMILY_PACKAGE_BOARD_TEXT

export interface PackageLockViewProps {
  /** O título pelo recurso que ficou fechado (curso, ferramenta, Mural, Comunidade ou geral). */
  title: string
  /** O nome do curso fechado, quando o cadeado é de um curso. */
  courseTitle: string | null
  /** A página de venda só deste curso (externa), quando ele tem oferta própria. */
  courseSalesUrl: string | null
  /** A linha do crédito do curso avulso (`creditLine`), ou nenhuma. */
  credit: string | null
  back: CourseBackLink
  /** O atalho "Mural do meu curso": avulso com o Mural incluído e aberto no hub. */
  muralShortcut: boolean
  /**
   * O curso para pais à venda sozinho (#32): a oferta de venda do curso (`salesOfferRef`), comprada
   * aqui mesmo pelo mini checkout. `null` sem compra própria.
   */
  courseOffer?: {
    offer: CommerceCatalogOffer
    courseSlug: string
    coverImageUrl: string | null
  } | null
}

/**
 * O cadeado que mostra valor (proposta Família, Avulsos e cadeados): o pacote e o crédito
 * elegível, "um botão para a assinatura e outro para voltar ao curso", o cancelamento pela conta
 * dito ali mesmo e, se o avulso inclui o Mural, o atalho direto "Mural do meu curso". O quadro é o
 * MESMO das portas do funil (`FAMILY_PACKAGE_BOARD_TEXT`, Core). Sem anúncio no meio da aula: esta
 * página só abre quando a pessoa toca num cadeado.
 */
export function PackageLockView({
  title,
  courseTitle,
  courseSalesUrl,
  credit,
  back,
  muralShortcut,
  courseOffer = null,
}: PackageLockViewProps) {
  return (
    <>
      <PageBand kicker="Pacote da família" title={title} lead={courseTitle ?? board.texto} />
      <PageBody className="gap-6 pt-7">
        <section aria-labelledby="pacote-quadro" className="sz-card flex flex-col gap-5 p-6 md:p-8">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="inline-flex size-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground"
            >
              <Lock className="size-5" />
            </span>
            <h2 id="pacote-quadro" className="sz-h3">
              {board.titulo}
            </h2>
          </div>
          {courseTitle ? <p className="m-0 text-muted-foreground">{board.texto}</p> : null}
          <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
            {board.planos.map((plan) => (
              <li key={plan.plano} className="sz-soft flex flex-col gap-1 p-4">
                <span className="font-bold">{plan.nome}</span>
                <span>
                  <strong className="font-(family-name:--font-display) text-[1.6rem]">
                    {plan.preco}
                  </strong>{' '}
                  <span className="text-muted-foreground">{plan.periodo}</span>
                </span>
                <span className="text-[0.9rem] text-muted-foreground">{plan.nota}</span>
              </li>
            ))}
          </ul>
          <p className="m-0 font-bold">{board.quem}</p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {board.inclui.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check aria-hidden className="mt-1 size-4 flex-none text-(--pen-ok-texto)" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="m-0 text-[0.9rem] text-muted-foreground">
            {board.extras} {board.aParte}
          </p>
          {credit ? (
            <p role="note" className="sz-soft m-0 p-4 font-bold">
              {credit}
            </p>
          ) : null}
          <p className="m-0 text-[0.9rem] text-muted-foreground">
            Na assinatura mensal, você interrompe a renovação pela Conta e mantém o período já pago.
            O plano de 12 meses termina sem cobrança automática; para continuar, você aceita de
            novo. Para uma saída antes do fim, consulte a Ajuda. {board.arrependimento}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/conta/assinar" prefetch={false} className="sz-btn">
              Assinar o pacote
              <ArrowRight aria-hidden />
            </Link>
            <Link href={back.href} prefetch={false} className="sz-btn-outline">
              {back.label}
            </Link>
          </div>
        </section>
        {courseOffer && courseTitle ? (
          <section
            aria-labelledby="curso-avulso"
            className="sz-card flex flex-col items-start gap-3 p-6"
          >
            <h2 id="curso-avulso" className="sz-h3">
              Só este curso
            </h2>
            <p className="m-0 text-muted-foreground">
              {courseTitle} sem assinar o pacote. Quem assina o pacote já tem este curso.
            </p>
            <CommercePurchaseButton
              origin={{ kind: 'offer', offerRef: courseOffer.offer.slug }}
              offer={courseOffer.offer}
              label="Comprar este curso"
              place="curso-fechado"
              imageUrl={courseOffer.coverImageUrl ?? undefined}
              className="sz-btn"
              next={{
                href: `/cursos/${encodeURIComponent(courseOffer.courseSlug)}`,
                label: 'Começar o curso',
                text: `${courseTitle} já está em Aprender, na prateleira Cursos para você.`,
              }}
            />
          </section>
        ) : null}
        {muralShortcut || courseSalesUrl ? (
          <section aria-label="Outros caminhos" className="flex flex-col gap-3">
            {muralShortcut ? (
              // "Não enviar a pessoa à assinatura para exercer esse direito."
              <Link
                href="/comunidade/mural"
                prefetch={false}
                className="sz-card-sm flex items-center gap-3 p-5 text-foreground no-underline hover:border-(--link)"
              >
                <Play aria-hidden className="size-5 flex-none text-(--link)" />
                <span className="flex flex-col">
                  <strong>Mural do meu curso</strong>
                  <span className="text-[0.9rem] text-muted-foreground">
                    O Mural incluído no seu curso já está aberto para você.
                  </span>
                </span>
              </Link>
            ) : null}
            {courseSalesUrl ? (
              <p className="m-0 text-[0.9rem] text-muted-foreground">
                Prefere só este curso?{' '}
                <a
                  href={courseSalesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sz-link"
                >
                  Conhecer a oferta do curso
                  <span className="sr-only"> (abre em outra aba)</span>
                </a>
              </p>
            ) : null}
          </section>
        ) : null}
      </PageBody>
    </>
  )
}
