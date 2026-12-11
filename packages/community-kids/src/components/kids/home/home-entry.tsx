import type { AgeBand } from '@sistemazero/core/age-bands'
import { kidsPlatformPresentation } from '@sistemazero/core/kids-platform'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import Link from 'next/link'
import type { homeModel } from '@/lib/home-model'
import { HomeRetry } from './home-retry'

export function HomeEntry({
  band,
  model,
}: {
  band: AgeBand | null
  model: ReturnType<typeof homeModel>
}) {
  const presentation = kidsPlatformPresentation(band)
  const young = band === 'faisca' || band === 'explorador'
  const { state, primary } = model
  const title =
    state === 'resume'
      ? presentation.resumeTitle
      : state === 'return'
        ? 'Escolha seu próximo passo'
        : state === 'review'
          ? 'O que você quer experimentar agora?'
          : state === 'unavailable'
            ? 'Escolha por onde seguir'
            : band === 'explorador'
              ? 'Escolha uma experiência para começar'
              : presentation.startTitle
  const label =
    primary?.href === '/criar#acervo'
      ? 'Ver acervo'
      : state === 'resume'
        ? 'Continuar'
        : primary?.kind === 'tool'
          ? 'Começar a criar'
          : state === 'review' && primary?.kind === 'track'
            ? 'Rever a trilha'
            : 'Conhecer a proposta'
  return (
    <section
      className="kids-carta my-6 flex flex-col gap-5 p-6 md:p-8"
      aria-labelledby="home-next-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="home-next-title" className="sz-display text-2xl md:text-3xl">
          {title}
        </h2>
        {young ? (
          <ZappyOuvirButton
            textos={[
              title,
              ...(primary ? [primary.title, primary.description ?? ''] : []),
              presentation.startDescription,
            ]}
          />
        ) : null}
      </div>
      {model.hasReadFailure ? (
        <div role="status" className="rounded-2xl bg-muted px-4 py-3">
          <p>
            Não conseguimos consultar todos os seus trabalhos agora. O que já foi carregado continua
            disponível abaixo.
          </p>
          <HomeRetry />
        </div>
      ) : null}
      {model.completedTrack ? (
        <p className="font-bold">
          Você concluiu a trilha {model.completedTrack.name}. Pode rever suas escolhas ou
          experimentar outra proposta.
        </p>
      ) : null}
      {primary ? (
        <div className="grid items-center gap-5 md:grid-cols-[minmax(0,1fr)_minmax(12rem,20rem)]">
          <div className="flex min-w-0 flex-col gap-4">
            <h3 className="sz-display break-words text-2xl">{primary.title}</h3>
            <p className="text-lg text-muted-foreground">
              {primary.description ?? presentation.startDescription}
            </p>
            <Link
              href={primary.href}
              prefetch={false}
              className="sz-btn-gradient inline-flex min-h-14 w-fit items-center px-7 text-lg"
            >
              {label}
            </Link>
            {state === 'resume' ? (
              <details className="text-muted-foreground">
                <summary className="min-h-11 cursor-pointer py-2 font-bold">
                  Relembrar por onde continuar
                </summary>
                <p>
                  Reabra {primary.title}. Consulte o exemplo ou o registro da etapa e escolha uma
                  próxima ação. Você pode pedir ajuda.
                </p>
              </details>
            ) : null}
          </div>
          {primary.coverImageUrl ? (
            <img
              src={primary.coverImageUrl}
              alt=""
              width={480}
              height={288}
              className="aspect-[5/3] w-full rounded-2xl object-cover"
            />
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-lg text-muted-foreground">
            {state === 'unavailable'
              ? 'Você pode tentar novamente ou abrir uma das partes da plataforma.'
              : 'Ainda não há uma proposta disponível aqui. Veja Aprender ou peça orientação à equipe.'}
          </p>
          <Link
            href="/trilhas"
            prefetch={false}
            className="sz-btn-gradient inline-flex min-h-14 w-fit items-center px-6"
          >
            Abrir Aprender
          </Link>
        </div>
      )}
      {model.alternatives.length ? (
        <nav aria-label="Outros trabalhos para retomar" className="grid gap-3 sm:grid-cols-2">
          {model.alternatives.slice(0, young ? 2 : 4).map((action) => (
            <Link
              key={action.href}
              href={action.href}
              prefetch={false}
              className="rounded-2xl bg-muted p-4 font-bold"
            >
              {action.title}
            </Link>
          ))}
        </nav>
      ) : null}
      <div className="flex flex-wrap gap-x-6 gap-y-2 border-t pt-4">
        <Link
          href="/criar"
          prefetch={false}
          className="inline-flex min-h-11 items-center font-bold underline"
        >
          Ver minhas criações e ferramentas
        </Link>
        <Link
          href="/como-fazer"
          prefetch={false}
          className="inline-flex min-h-11 items-center font-bold underline"
        >
          {presentation.helpLabel}
        </Link>
      </div>
      <p className="text-sm text-muted-foreground">
        Trabalhos que estão só neste aparelho ficam nas galerias das ferramentas.
      </p>
    </section>
  )
}
