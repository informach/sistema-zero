import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import {
  FAMILY_PACKAGE_BOARD,
  FAMILY_PACKAGE_BOARD_TEXT,
  familyPackagePrice,
} from '@sistemazero/core/family-commerce'
import { CommercePurchaseButton } from '@sistemazero/member-shell/components/commerce/commerce-card'
import { accessText, money } from '@sistemazero/member-shell/components/commerce/commerce-copy'
import { ArrowLeft, Check, Lock, Play } from 'lucide-react'
import Link from 'next/link'
import { SemanaEmFamilia } from '@/components/familia/home/semana-em-familia'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { CourseBackLink } from '@/lib/package-lock'

const board = FAMILY_PACKAGE_BOARD_TEXT

/** O curso fechado, como o catálogo o descreve (a capa da prancha). */
export interface PackageLockCourse {
  /** Aulas publicadas (`lessonsCount`); `null` sem o dado (a capa diz só "Curso"). */
  lessonsCount: number | null
  /** Quem apresenta (`presenterName`, só nos cursos do adulto); `null` sem o dado. */
  presenterName: string | null
  coverImageUrl: string | null
}

export interface PackageLockViewProps {
  viewerId?: string
  /** O título pelo recurso que ficou fechado (curso, ferramenta, Mural, Comunidade ou geral). */
  title: string
  /** O nome do curso fechado, quando o cadeado é de um curso. */
  courseTitle: string | null
  /** A capa do curso (aulas, quem apresenta, imagem). Sem ela, só o quadro do pacote. */
  course?: PackageLockCourse | null
  /** A página de venda só deste curso (externa), quando ele tem oferta própria. */
  courseSalesUrl: string | null
  /** A linha do crédito do curso avulso (`creditLine`), ou nenhuma. */
  credit: string | null
  back: CourseBackLink
  /** O atalho "Mural do meu curso": avulso com o Mural incluído e aberto no hub. */
  muralShortcut: boolean
  /**
   * O curso à venda sozinho: a oferta de venda do curso (`salesOfferRef`), comprada aqui mesmo
   * pelo mini checkout. O curso para pais (#32, produto do Kids) e, desde o lote 6, o curso do
   * adulto. `null` sem compra própria (nunca preço inventado).
   */
  courseOffer?: {
    offer: CommerceCatalogOffer
    courseSlug: string
    firstQuestion?: string
    coverImageUrl: string | null
    /** O curso do adulto: o valor dele pode virar desconto na primeira cobrança do pacote. */
    creditoNoPacote?: boolean
  } | null
  /** Para onde "Ver planos e pagamento" leva (com `?de=` para "Voltar" voltar aqui). */
  assinarHref?: string
  /**
   * O primeiro nome do outro adulto da família, quando a leitura dos adultos deu certo ("para
   * você e para Rafael", sem artigo: o gênero do nome não é dado). Sem ele, "para o outro adulto
   * da casa".
   */
  outroAdulto?: string | null
}

/** "R$ 97 · acesso por 6 meses": o preço e o prazo da oferta. */
export function precoDoCursoSozinho(offer: CommerceCatalogOffer): string {
  if (offer.accessMode === 'lifetime' && offer.pricingMode === 'one_time')
    return `${money(offer.priceCents)} · acesso permanente`
  const acesso = accessText(offer)
  return acesso
    ? `${money(offer.priceCents)} · ${acesso.charAt(0).toLowerCase()}${acesso.slice(1)}`
    : money(offer.priceCents)
}

/**
 * O cadeado que mostra valor (proposta Família, Avulsos e cadeados; Mesa da família, lote 6,
 * prancha `Pacote`): a capa do curso com as aulas e quem apresenta, "Assinatura do Sistema Zero",
 * o que o pacote inclui, os preços (com a anual por mês), "Ver planos e pagamento" e "Voltar ao curso"
 * com "Cancelamento pela conta, quando quiser." e, se o curso também é vendido sozinho, "Só este
 * curso" com o preço e o prazo da oferta. O quadro é o MESMO das portas do funil
 * (`FAMILY_PACKAGE_BOARD_TEXT`, Core). Sem anúncio no meio da aula: esta página só abre quando a
 * pessoa toca num cadeado.
 */
export function PackageLockView({
  title,
  courseTitle,
  course = null,
  courseSalesUrl,
  credit,
  back,
  muralShortcut,
  courseOffer = null,
  viewerId,
  assinarHref = FAMILIA_ROUTES.assinar,
  outroAdulto = null,
}: PackageLockViewProps) {
  const [mensal, anual] = board.planos
  const comCurso = Boolean(courseTitle)
  const soEsteCurso =
    courseTitle && (courseOffer || courseSalesUrl) ? (
      <section aria-labelledby="curso-avulso" className="sz-card flex flex-col gap-2.5 p-6">
        <h2 id="curso-avulso" className="sz-h3">
          Prefere só este curso?
        </h2>
        <p className="text-[0.85rem] text-muted-foreground">
          {courseOffer?.creditoNoPacote
            ? 'Dá para comprar só este curso. Se assinar o pacote depois, o valor dele pode virar desconto na primeira cobrança, dentro do limite e do prazo do curso.'
            : 'Dá para comprar só este curso. Quem assina o pacote já tem este curso.'}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {courseOffer ? (
            <>
              <b>{precoDoCursoSozinho(courseOffer.offer)}</b>
              <CommercePurchaseButton
                origin={{ kind: 'offer', offerRef: courseOffer.offer.slug }}
                offer={courseOffer.offer}
                label={courseOffer.firstQuestion ? 'Comprar só este curso' : 'Só este curso'}
                place="curso-fechado"
                imageUrl={courseOffer.coverImageUrl ?? undefined}
                // O `Button` do `ui` (variante cheia): o contorno da prancha só com `!`.
                className="min-h-11 border! border-border! bg-card! px-4 font-bold! text-foreground! hover:bg-(--chao-2)!"
                next={{
                  href: `/cursos/${encodeURIComponent(courseOffer.courseSlug)}${courseOffer.firstQuestion ? '/comecar' : ''}`,
                  label: courseOffer.firstQuestion ? 'Começar a primeira aula' : 'Começar o curso',
                  text: courseOffer.firstQuestion ?? `${courseTitle} já está em Aprender.`,
                }}
              />
            </>
          ) : courseSalesUrl ? (
            <a
              href={courseSalesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sz-btn-outline min-h-11"
            >
              Conhecer a oferta do curso
              <span className="sr-only"> (abre em outra aba)</span>
            </a>
          ) : null}
        </div>
      </section>
    ) : null

  return (
    <div className="sz-page flex flex-col gap-6 pt-7 pb-16">
      <Link
        href={back.href}
        prefetch={false}
        className="sz-btn-quiet min-h-11 self-start px-0 text-[0.85rem]"
      >
        <ArrowLeft aria-hidden />
        {back.label}
      </Link>
      <div
        className={
          comCurso
            ? 'grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]'
            : 'mx-auto flex w-full max-w-[44rem] flex-col gap-7'
        }
      >
        {comCurso ? (
          <div className="flex min-w-0 flex-col gap-[1.1rem]">
            <div className="sz-capa sz-parte-comunidade min-h-[12.2rem] rounded-[20px] p-[1.45rem]">
              {course?.coverImageUrl ? <img src={course.coverImageUrl} alt="" /> : null}
              <div className="flex items-start justify-between gap-3">
                <span className="sz-kicker">
                  {course?.lessonsCount
                    ? `Curso · ${course.lessonsCount} ${course.lessonsCount === 1 ? 'aula' : 'aulas'}`
                    : 'Curso'}
                </span>
                {course?.presenterName ? (
                  <span
                    aria-hidden
                    className="grid size-16 flex-none place-items-center rounded-full bg-[color-mix(in_oklab,var(--pen-cartao)_18%,transparent)] font-black text-[1.4rem]"
                  >
                    {course.presenterName.trim().charAt(0).toUpperCase()}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-col gap-1.5">
                <h2 className="sz-h1-sm break-words">{courseTitle}</h2>
                {course?.presenterName ? (
                  <span className="text-[0.85rem]">com {course.presenterName}</span>
                ) : null}
              </div>
            </div>
            {soEsteCurso}
          </div>
        ) : null}

        <section
          aria-labelledby="pacote-titulo"
          className="sz-card sz-parte-conta flex min-w-0 flex-col gap-4 p-7 max-md:p-5"
        >
          <span className="flex items-center gap-2.5">
            <span className="sz-ico">
              <Lock aria-hidden />
            </span>
            <span className="sz-kicker text-(--parte-conta)">Assinatura do Sistema Zero</span>
          </span>
          <h1 id="pacote-titulo" className="sz-h1 text-[1.8rem]">
            {title}
          </h1>
          <p className="sz-lead">
            {comCurso
              ? `Com o pacote, este e todos os outros cursos abrem na hora, para você e ${outroAdulto ? `para ${outroAdulto}` : 'para o outro adulto da casa'}. E as crianças ganham o espaço delas no Kids.`
              : board.texto}
          </p>
          <ul aria-label="O que o pacote inclui" className="flex flex-col">
            {board.itensDoPacote.map((item) => (
              <li
                key={item.titulo}
                className="grid grid-cols-[1.55rem_minmax(0,1fr)] items-start gap-2.5 border-border border-b py-2.5"
              >
                <span className="grid size-[1.55rem] place-items-center rounded-full bg-(--ok-suave) text-(--ok)">
                  <Check aria-hidden className="size-4" />
                </span>
                <span className="flex flex-col">
                  <b>{item.titulo}</b>
                  <span className="text-[0.85rem] text-muted-foreground">{item.detalhe}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="sz-flat flex flex-wrap items-center justify-between gap-2.5 bg-(--parte-conta-suave) p-4">
            <div className="flex flex-col">
              <b className="font-black text-[1.35rem]">
                {mensal?.preco} {mensal?.periodo}
              </b>
              <span className="text-[0.85rem] text-muted-foreground">
                ou {anual?.preco} {anual?.periodo} ({board.anualPorMes})
              </span>
            </div>
            <span className="text-[0.85rem] text-muted-foreground">{criancaExtra()}</span>
          </div>
          {viewerId ? <SemanaEmFamilia local="pacote" viewerId={viewerId} /> : null}
          {credit ? (
            <p role="note" className="sz-soft m-0 p-4 font-bold text-[0.85rem]">
              {credit}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2.5">
            <Link href={assinarHref} prefetch={false} className="sz-btn min-h-[2.8rem]">
              Ver planos e pagamento
            </Link>
            <Link href={back.href} prefetch={false} className="sz-btn-outline min-h-[2.8rem]">
              {back.label}
            </Link>
          </div>
          <p className="text-[0.85rem] text-muted-foreground">
            Cancelamento pela conta, quando quiser. Sem telefonema. {board.aParte}
          </p>
        </section>
      </div>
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
            <span className="text-[0.85rem] text-muted-foreground">
              O Mural incluído no seu curso já está aberto para você.
            </span>
          </span>
        </Link>
      ) : null}
    </div>
  )
}

/** "Criança extra: R$ 49,90 por mês". */
function criancaExtra() {
  return `Criança extra: ${familyPackagePrice(FAMILY_PACKAGE_BOARD.extraChildren.monthlyCents)} por mês`
}
