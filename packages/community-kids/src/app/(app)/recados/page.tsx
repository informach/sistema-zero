import { Mail } from 'lucide-react'
import { redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { KidsSectionHeader } from '@/components/kids/kids-section-header'
import { KidsStepCard } from '@/components/kids/kids-step-card'
import { backToSection } from '@/components/kids/nav'
import { listTeacherThreadsReadonly } from '@/server/members'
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
  const res = await listTeacherThreadsReadonly()
  const threads = res.status === 200 ? (res.body?.threads ?? []) : []
  return (
    <>
      <KidsBand tone="creme">
        <KidsPageHeader
          back={backToSection('/recados')}
          eyebrow="Comunidade"
          eyebrowIcon={Mail}
          title="Recados da equipe"
          subtitle="De vez em quando a equipe deixa um recado para você aqui."
        />
      </KidsBand>
      <KidsBand tone="ceu">
        <HelpCenter />
        <RecadosClient initialThreads={threads} initialNextOffset={res.body?.nextOffset ?? null} />
      </KidsBand>
      <KidsBand tone="lilas">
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
      </KidsBand>
    </>
  )
}
