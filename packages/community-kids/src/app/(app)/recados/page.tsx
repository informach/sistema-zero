import { redirect } from 'next/navigation'
import { ExploradorRecados } from '@/components/kids/explorador/convivio-recados'
import { FaiscaPedacoNaoVeio } from '@/components/kids/faisca/faisca-estados'
import { HomeRetry } from '@/components/kids/home/home-retry'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsSectionHeader } from '@/components/kids/kids-section-header'
import { KidsStepCard } from '@/components/kids/kids-step-card'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { NumerosDaPagina } from '@/components/kids/moldura/numeros-da-pagina'
import { bandVisual } from '@/lib/band-visual'
import { figurasDosRecados } from '@/server/convivio'
import { listTeacherThreadsReadonly } from '@/server/members'
import { messageVoiceFor } from '@/server/message-voice'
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
  const [voice, res, platform] = await Promise.all([
    messageVoiceFor(session),
    listTeacherThreadsReadonly(),
    getKidsPlatformContext(),
  ])
  const young = platform.presentationBand === 'faisca' || platform.presentationBand === 'explorador'
  const threads = res.status === 200 ? (res.body?.threads ?? []) : []
  const visual = bandVisual(platform.presentationBand)
  if (visual === 'explorador')
    // Os Recados próprios do Explorador (24/12/2026): o pedido de ajuda e o "Algo me incomodou" têm
    // página, e cada recado mostra a figura do que ele fala.
    return (
      <ExploradorRecados
        numerosDoAlto={<NumerosDaPagina />}
        recados={res.status === 200 ? threads : null}
        proxima={res.status === 200 ? (res.body?.nextCursor ?? null) : null}
        figuras={await figurasDosRecados(threads)}
      />
    )
  const frase = young
    ? 'A equipe fala com você aqui. Abra uma conversa para ver a resposta.'
    : 'Suas dúvidas e conversas com a equipe ficam guardadas aqui.'
  const alto = (
    <AltoDaPagina
      titulo="Recados"
      frase={frase}
      fala={['Recados', frase]}
      numeros={<NumerosDaPagina />}
    />
  )
  if (visual) {
    // Os Recados no jeito da faixa (redesenho por faixa, 11/12/2026): o topo da faixa, o pedido de
    // ajuda em botões grandes, as conversas em cartões e o "como funciona" em três passos.
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
        {alto}
        <HelpCenter voiceViewerId={voice ? session.id : null} visual={visual} />
        {res.status === 200 ? (
          <RecadosClient
            initialThreads={threads}
            initialNextCursor={res.body?.nextCursor ?? null}
            visual={visual}
          />
        ) : visual === 'faisca' ? (
          // Estados da Faísca (16/12/2026): o cartão com o Zappy e um botão de verdade.
          <FaiscaPedacoNaoVeio titulo="Seus recados não vieram agora." ouvir />
        ) : (
          <div role="status" className="fx-carta-plana flex flex-col items-start gap-3 p-5">
            <p className="font-bold">Não conseguimos abrir seus recados agora.</p>
            <HomeRetry />
          </div>
        )}
        {visual === 'faisca' ? null : (
          <section
            aria-labelledby="como-funciona-heading"
            className="fx-carta-plana flex flex-col gap-4 p-5 md:p-6"
          >
            <h2 id="como-funciona-heading" className="sz-display text-2xl">
              Como funciona um recado
            </h2>
            <ol className="m-0 grid list-none gap-4 p-0 md:grid-cols-3">
              {PASSOS.map((passo, i) => (
                <li key={passo.title} className="flex gap-3">
                  <span
                    aria-hidden
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-(--sz-action) font-black text-lg text-white"
                  >
                    {i + 1}
                  </span>
                  <span className="flex flex-col gap-1">
                    <b className="text-lg">{passo.title}</b>
                    <span className="font-bold text-(--sz-ink-muted)">{passo.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </KidsBand>
    )
  }
  return (
    <>
      <KidsBand tone="creme">{alto}</KidsBand>
      <KidsBand tone="ceu">
        <HelpCenter voiceViewerId={voice ? session.id : null} />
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
