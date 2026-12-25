import { stripHelpMarkdown } from '@sistemazero/core/help'
import { HelpVideo } from '@sistemazero/member-shell/components/help-tutorial-view'
import { Botao } from '@sistemazero/member-shell/components/kids'
import { renderMarkdown } from '@sistemazero/member-shell/lib/markdown'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { enderecoDoAssunto } from '@/components/kids/ajuda/enderecos'
import { Explicacao } from '@/components/kids/ajuda/explicacao'
import { sobreAFerramenta } from '@/components/kids/ajuda/ferramenta'
import { KidsBand } from '@/components/kids/kids-band'
import { AjudaNaoVeio } from '@/components/kids/moldura/nao-abriu'
import { voltarPara } from '@/components/kids/nav'
import { resolveHelpReturn } from '@/lib/help-return'
import { getCreativeTools } from '@/server/creative-tools'
import { getHelpTutorialReadonly, listHelpTutorialsReadonly } from '@/server/members'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * Uma explicação do "Como fazer". Link ESTÁVEL (`/como-fazer/<slug>`), abrível de dentro de uma
 * aula (`?voltar=` allowlistado por `resolveHelpReturn`). Ler não marca progresso nenhum e não
 * libera ferramenta. O vídeo leva a marca d'água do perfil, como na aula (decisão da dona).
 */
export default async function ExplicacaoPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ voltar?: string }>
}) {
  const [{ slug }, { voltar }] = await Promise.all([params, searchParams])
  const [resposta, session] = await Promise.all([getHelpTutorialReadonly(slug), getSession()])
  if (resposta.status === 404) notFound()
  if (resposta.status !== 200 || !resposta.body)
    return <AjudaNaoVeio titulo="Este exemplo não veio agora" />
  const tutorial = resposta.body
  const volta = resolveHelpReturn(voltar)

  // A ferramenta e o "Veja também" ajudam, mas não seguram a explicação quando não vêm.
  const [ferramentas, publicados] = await Promise.all([
    tutorial.toolRef ? getCreativeTools().catch(() => null) : null,
    listHelpTutorialsReadonly().catch(() => null),
  ])
  // Só tutorial PUBLICADO: o admin escreve `related` à mão e pode apontar para um rascunho, e um
  // cartão que abre 404 é pior que cartão nenhum.
  const porSlug = new Map((publicados?.body?.tutorials ?? []).map((t) => [t.slug, t] as const))
  const vejaTambem = (tutorial.related ?? []).flatMap((outro) =>
    outro === slug ? [] : (porSlug.get(outro) ?? []),
  )
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <Explicacao
        titulo={tutorial.title}
        resumo={tutorial.summary}
        voltar={
          volta ?? voltarPara(enderecoDoAssunto(tutorial.collectionSlug), tutorial.collectionTitle)
        }
        ferramenta={sobreAFerramenta(
          tutorial.toolRef,
          ferramentas?.tools.find(({ id }) => id === tutorial.toolRef),
        )}
        video={
          tutorial.video ? (
            <HelpVideo
              video={tutorial.video}
              watermark={session?.id ? `Perfil ${session.id.slice(0, 8)}` : null}
            />
          ) : null
        }
        passos={(tutorial.steps ?? []).map((passo) => ({
          id: passo.id,
          titulo: passo.title,
          corpo: passo.body ? renderMarkdown(passo.body) : null,
          fala: stripHelpMarkdown(passo.body ?? ''),
          figura: passo.imageUrl ? { src: passo.imageUrl, alt: passo.imageAlt ?? '' } : null,
        }))}
        vejaTambem={vejaTambem}
      />
      {volta ? (
        <Botao
          como={Link}
          papel="outro"
          icone={ArrowLeft}
          href={volta.href}
          prefetch={false}
          className="self-center"
        >
          {volta.label}
        </Botao>
      ) : null}
    </KidsBand>
  )
}
