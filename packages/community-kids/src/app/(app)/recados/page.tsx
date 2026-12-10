import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Mail } from 'lucide-react'
import { redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { KidsSectionHeader } from '@/components/kids/kids-section-header'
import { KidsStepCard } from '@/components/kids/kids-step-card'
import { backToSection } from '@/components/kids/nav'
import { listTeacherThreadsReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'
import { HelpCenter } from './help-center'
import { RecadosClient } from './recados-client'

export const dynamic = 'force-dynamic'

/** Como um recado nasce e volta. Três passos, na ordem em que acontecem. */
const PASSOS = [
  {
    title: 'Você envia um projeto ou uma dúvida',
    text: 'Pode ser um projeto enviado do Estúdio, um jogo publicado no Mural, uma pergunta na aula ou o botão Preciso de ajuda.',
  },
  {
    title: 'A equipe olha com calma',
    text: 'Ela joga o que você fez, lê o que você escreveu e responde por aqui.',
  },
  {
    title: 'A conversa continua',
    text: 'Você pode responder de volta quantas vezes quiser. Cada recado guarda a conversa inteira.',
  },
]

/**
 * Caixa de entrada dos "Recados da equipe" (canal de retorno), no desenho da
 * tela-modelo (11/09/2026): creme, azul-claro e lilás. Server Component: busca as
 * conversas do aluno (readonly, sem refresh de cookie) e entrega ao client.
 */
export default async function RecadosPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  const [res, platform] = await Promise.all([
    listTeacherThreadsReadonly(),
    getKidsPlatformContext(),
  ])
  const young = platform.presentationBand === 'faisca' || platform.presentationBand === 'explorador'
  const threads = res.status === 200 ? (res.body?.threads ?? []) : []
  return (
    <>
      <KidsBand tone="creme">
        <KidsPageHeader
          back={backToSection('/recados')}
          eyebrow="Comunidade"
          eyebrowIcon={Mail}
          title="Recados da equipe"
          subtitle={
            young
              ? 'Veja a resposta da equipe. Você pode ouvir, responder e pedir ajuda de novo.'
              : 'Suas dúvidas, devolutivas e conversas com a equipe ficam guardadas aqui.'
          }
          actions={
            <ZappyOuvirButton
              textos={[
                'Recados da equipe',
                'Abra uma conversa para ver a resposta. Você pode pedir ajuda de novo.',
              ]}
            />
          }
        />
      </KidsBand>
      <KidsBand tone="ceu">
        <HelpCenter />
        {res.status === 200 ? (
          <RecadosClient
            initialThreads={threads}
            initialNextCursor={res.body?.nextCursor ?? null}
          />
        ) : (
          <p role="status">
            Não conseguimos consultar seus recados agora. Abra esta página novamente para tentar de
            novo.
          </p>
        )}
      </KidsBand>
      <KidsBand tone="lilas">
        <details open={!young}>
          <summary className="min-h-11 cursor-pointer font-bold">Como usar os Recados</summary>
          <section aria-labelledby="como-funciona-heading">
            <KidsSectionHeader
              id="como-funciona-heading"
              title="Como funciona um recado"
              subtitle="Nada se perde: todo recado da equipe fica guardado nesta página."
            />
            <ol className="grid gap-5 md:grid-cols-3">
              {PASSOS.map((passo, i) => (
                <li key={passo.title} className="flex">
                  <KidsStepCard step={i + 1} title={passo.title} className="w-full">
                    {passo.text}
                  </KidsStepCard>
                </li>
              ))}
            </ol>
          </section>
        </details>
      </KidsBand>
    </>
  )
}
