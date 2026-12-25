import { stripHelpMarkdown } from '@sistemazero/core/help'
import {
  HelpTutorialView,
  HelpVideo,
} from '@sistemazero/member-shell/components/help-tutorial-view'
import { renderMarkdown } from '@sistemazero/member-shell/lib/markdown'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PassosDaAjuda } from '@/components/kids/explorador/espaco/ajuda'
import { HelpToolNotice } from '@/components/kids/help/help-tool-notice'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { altoDoCaminho } from '@/components/kids/moldura/lugares'
import { AjudaNaoVeio } from '@/components/kids/moldura/nao-abriu'
import { HELP_NAV } from '@/components/kids/nav'
import { bandVisual } from '@/lib/band-visual'
import { resolveHelpReturn } from '@/lib/help-return'
import { getCreativeTools } from '@/server/creative-tools'
import { getHelpTutorialReadonly, listHelpTutorialsReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * Um tutorial do "Como fazer". Link ESTÁVEL (`/como-fazer/<slug>`), abrível de dentro de uma
 * aula (`?voltar=` allowlistado por `resolveHelpReturn`). Ler não marca progresso nenhum e
 * não libera ferramenta: o aviso da ferramenta é factual (`HelpToolNotice`), sem oferta.
 * O vídeo leva a marca d'água do perfil, como na aula (decisão da dona).
 */
export default async function TutorialPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ voltar?: string }>
}) {
  const [{ slug }, { voltar }] = await Promise.all([params, searchParams])
  const [tutorialRes, session, { presentationBand }] = await Promise.all([
    getHelpTutorialReadonly(slug),
    getSession(),
    getKidsPlatformContext(),
  ])
  const explorador = bandVisual(presentationBand) === 'explorador'
  const volta = resolveHelpReturn(voltar)
  const { voltar: paraAjuda } = altoDoCaminho(`${HELP_NAV.href}/${slug}`, presentationBand)
  const back = volta ?? paraAjuda

  if (tutorialRes.status === 404) notFound()
  if (tutorialRes.status !== 200 || !tutorialRes.body)
    return <AjudaNaoVeio titulo="Este exemplo não veio agora" />
  const tutorial = tutorialRes.body

  // A ferramenta do tutorial: a MESMA régua do menu, resolvida no servidor. Best-effort: sem
  // resposta, o aviso simplesmente não aparece. A lista
  // publicada dá o "Veja também" (título de verdade, e só o que a criança consegue abrir).
  const [tools, publicadosRes] = await Promise.all([
    tutorial.toolRef ? getCreativeTools().catch(() => null) : Promise.resolve(null),
    listHelpTutorialsReadonly().catch(() => null),
  ])
  // "Veja também" só com tutorial PUBLICADO: o admin escreve `related` à mão e pode apontar
  // para um rascunho ou um arquivado, e um chip que abre 404 é pior que chip nenhum.
  const publicados = new Map(
    (publicadosRes?.body?.tutorials ?? []).map((t) => [t.slug, t.title] as const),
  )
  const relatedItems = (tutorial.related ?? [])
    .filter((relatedSlug) => relatedSlug !== slug && publicados.has(relatedSlug))
    .map((relatedSlug) => ({
      slug: relatedSlug,
      label: publicados.get(relatedSlug) ?? relatedSlug,
      href: `/como-fazer/${encodeURIComponent(relatedSlug)}`,
    }))
  const tool = tutorial.toolRef ? tools?.tools.find((t) => t.id === tutorial.toolRef) : null
  const watermark = session?.id ? `Perfil ${session.id.slice(0, 8)}` : null

  const avisoDaFerramenta = tutorial.toolRef ? (
    <HelpToolNotice
      tool={tutorial.toolRef}
      state={tool?.state ?? null}
      opensAt={tool?.opensAt}
      studioCurriculum={tool?.studioCurriculum}
    />
  ) : null
  if (explorador)
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
        <PassosDaAjuda
          titulo={tutorial.title}
          resumo={tutorial.summary}
          voltar={back}
          tool={tutorial.toolRef ?? null}
          aviso={avisoDaFerramenta}
          video={
            tutorial.video ? (
              <div className="fx-carta p-3">
                <HelpVideo video={tutorial.video} watermark={watermark} />
              </div>
            ) : null
          }
          passos={(tutorial.steps ?? []).map((step) => ({
            id: step.id,
            titulo: step.title,
            corpo: renderMarkdown(step.body ?? ''),
            fala: stripHelpMarkdown(step.body ?? ''),
            figura: step.imageUrl ? { src: step.imageUrl, alt: step.imageAlt ?? '' } : null,
          }))}
          vejaTambem={relatedItems}
        />
      </KidsBand>
    )

  return (
    <>
      <KidsBand tone="creme">
        <AltoDaPagina titulo={tutorial.title} fala={[tutorial.title]} voltar={back} />
        {avisoDaFerramenta ? <div className="mt-5">{avisoDaFerramenta}</div> : null}
      </KidsBand>
      <KidsBand tone="branco">
        <article className="kids-card mx-auto max-w-3xl rounded-[1.75rem] bg-card px-5 py-6 md:px-8 md:py-8">
          <HelpTutorialView
            tutorial={tutorial}
            watermark={watermark}
            headingLevel={2}
            relatedItems={relatedItems}
          />
        </article>
        {volta ? (
          <p className="mt-6 flex justify-center">
            <Link
              href={volta.href}
              prefetch={false}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 font-bold text-primary-foreground text-sm shadow-[0_3px_0_color-mix(in_oklch,var(--primary)_55%,black)] transition-[transform,filter] hover:brightness-105 focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 active:translate-y-[2px]"
            >
              <ArrowLeft className="size-4" aria-hidden />
              {volta.label}
            </Link>
          </p>
        ) : null}
      </KidsBand>
    </>
  )
}
