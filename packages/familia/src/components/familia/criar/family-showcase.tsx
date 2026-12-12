import type { FamilyShowcaseItem } from '@sistemazero/core/family-membership'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { Gamepad2, Lock } from 'lucide-react'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import {
  type FamilyShowcaseState,
  familyShowcaseCaption,
  familyShowcaseGradient,
  familyShowcaseHref,
  familyShowcaseLockNote,
} from '@/lib/family-showcase'

export type MuralAudience = 'adultos' | 'familia'

/** `?aba=familia` abre "Da minha família"; qualquer outro valor é o Mural dos adultos. */
export function readMuralAudience(value: string | undefined): MuralAudience {
  return value === 'familia' ? 'familia' : 'adultos'
}

export const FAMILY_MURAL_HREF = `${FAMILIA_ROUTES.mural}?aba=familia`

/**
 * "De adultos | Da minha família" (proposta Família, tela "Criar jogos: Mural"). Links: o
 * endereço guarda a aba e o voltar do navegador funciona.
 */
export function MuralAudienceSwitch({ current }: { current: MuralAudience }) {
  const options: { key: MuralAudience; label: string; href: string }[] = [
    { key: 'adultos', label: 'De adultos', href: FAMILIA_ROUTES.mural },
    { key: 'familia', label: 'Da minha família', href: FAMILY_MURAL_HREF },
  ]
  return (
    <nav aria-label="De quem são os jogos" className="max-w-full overflow-x-auto">
      <ul className="m-0 flex w-max list-none gap-2 p-0">
        {options.map((option) => {
          const active = option.key === current
          return (
            <li key={option.key}>
              <Link
                href={option.href}
                prefetch={false}
                scroll={false}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-5 font-bold no-underline transition-colors',
                  active
                    ? 'bg-(--menu-ativo) text-(--menu-ativo-tinta)'
                    : 'text-foreground hover:bg-muted',
                )}
              >
                {option.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function FamilyShowcaseCard({
  item,
  kidsBase,
  now,
}: {
  item: FamilyShowcaseItem
  kidsBase: string | null
  now: Date
}) {
  const href = familyShowcaseHref(item, kidsBase)
  const external = item.authorKind === 'child'
  const body = (
    <>
      <div className="relative aspect-video overflow-hidden rounded-t-[inherit]">
        {item.coverImageUrl ? (
          <img src={item.coverImageUrl} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <div
            className={cn(
              'flex size-full items-center justify-center bg-linear-to-br text-white/85',
              familyShowcaseGradient(item.playId),
            )}
          >
            <Gamepad2 aria-hidden className="size-12" />
          </div>
        )}
        <span className="absolute top-2 left-2 rounded-full bg-card px-3 py-0.5 font-bold text-[0.85rem] text-foreground">
          {item.authorKind === 'adult' ? 'Adulto' : 'Criança'}
        </span>
      </div>
      <div className="flex flex-col gap-1 px-4 pt-3 pb-4">
        <h3 className="sz-h4 m-0 line-clamp-2 break-words">{item.title}</h3>
        <p className="m-0 text-muted-foreground text-sm">{familyShowcaseCaption(item, now)}</p>
        {external && href ? (
          <span className="sr-only">Abre o jogo no Kids em outra aba.</span>
        ) : null}
      </div>
    </>
  )
  const cardClass = 'sz-card flex h-full flex-col overflow-hidden p-0 text-foreground no-underline'
  if (!href) return <div className={cardClass}>{body}</div>
  if (external)
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener"
        className={cn(cardClass, 'transition-shadow hover:shadow-md')}
      >
        {body}
      </a>
    )
  return (
    <Link
      href={href}
      prefetch={false}
      className={cn(cardClass, 'transition-shadow hover:shadow-md')}
    >
      {body}
    </Link>
  )
}

/**
 * O corpo da aba "Da minha família": os jogos já publicados pelos adultos da família e pelas
 * crianças que o adulto acompanha, e o recado do cadeado. Sem hooks: quem lê é a página.
 */
export function FamilyShowcase({
  state,
  kidsBase,
  now = new Date(),
}: {
  state: FamilyShowcaseState
  kidsBase: string | null
  now?: Date
}) {
  if (state.kind === 'refused')
    return (
      <p role="status" className="sz-card m-0">
        Esta aba é só dos adultos da família.
      </p>
    )
  if (state.kind === 'unavailable')
    return (
      <p role="status" className="sz-card m-0">
        Não consegui carregar agora. Tente de novo.
      </p>
    )
  const { items } = state.view
  return (
    <section aria-labelledby="mural-familia-titulo" className="flex flex-col gap-5">
      <h2 id="mural-familia-titulo" className="sr-only">
        Jogos da minha família
      </h2>
      {items.length === 0 ? (
        <p className="sz-card m-0">
          {state.view.hasMore
            ? 'Há mais jogos para conferir. Carregue a próxima página.'
            : 'Ainda não há jogos publicados pela sua família. Quando alguém publicar um jogo no Mural, ele aparece aqui.'}
        </p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 gap-5 p-0 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <li key={`${item.authorKind}:${item.threadId}`}>
              <FamilyShowcaseCard item={item} kidsBase={kidsBase} now={now} />
            </li>
          ))}
        </ul>
      )}
      <p className="m-0 flex items-start gap-3 rounded-2xl bg-(--aviso-tint) px-4 py-3 text-(--aviso-texto)">
        <Lock aria-hidden className="mt-0.5 size-5 shrink-0" />
        <span>{familyShowcaseLockNote(items)}</span>
      </p>
    </section>
  )
}
