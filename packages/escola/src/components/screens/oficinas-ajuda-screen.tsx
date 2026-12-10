import Link from 'next/link'
import { formatWhen } from '@/lib/escola-format'
import {
  helpAuthorText,
  helpStatusText,
  helpSummary,
  type SchoolWorkshopHelpConversationView,
  type SchoolWorkshopHelpItem,
} from '@/lib/school-workshop-help'
import { Chip, EmptyCard, ErrorCard, PageHead } from '../escola-ui'
import { HelpReply } from './oficinas-ajuda-reply'

const CRUMB = { href: '/oficinas', label: 'Oficinas' }
const PRIVACY =
  'A conversa é da criança: o responsável também a lê no Família, e a equipe do Sistema Zero acompanha.'

/** E-7: os pedidos de ajuda das crianças nas oficinas da pessoa. Estado sempre com texto. */
export function HelpListView({ items }: { items: SchoolWorkshopHelpItem[] | null }) {
  const now = new Date()
  return (
    <>
      <PageHead
        crumb={CRUMB}
        title="Pedidos de ajuda"
        subtitle="O que as crianças pedem com o botão de ajuda nos encontros das oficinas que você conduz ou ajuda."
      />
      {!items ? (
        <ErrorCard title="Os pedidos de ajuda não carregaram agora." />
      ) : items.length === 0 ? (
        <EmptyCard title="Nenhum pedido de ajuda" text={helpSummary(items)} />
      ) : (
        <section className="escola-card" aria-labelledby="ajuda-lista">
          <h2 id="ajuda-lista">{helpSummary(items)}</h2>
          <ul className="escola-list">
            {items.map((item) => (
              <li key={item.id} className="escola-line">
                <div>
                  <Link href={`/oficinas/ajuda/${item.id}`}>
                    <b>{item.learnerName}</b>
                  </Link>
                  <br />
                  <span className="escola-sm escola-sub">
                    {`${item.workshopTitle} · ${formatWhen(item.lastMessageAt, now)}`}
                  </span>
                </div>
                <Chip tone={item.unread ? 'brand' : 'mute'}>{helpStatusText(item)}</Chip>
              </li>
            ))}
          </ul>
          <p className="escola-sm escola-sub">{PRIVACY}</p>
        </section>
      )}
    </>
  )
}

/** E-7: a conversa de ajuda e a resposta da educadora. */
export function HelpConversationView({
  id,
  data,
}: {
  id: string
  data: SchoolWorkshopHelpConversationView | null
}) {
  if (!data)
    return (
      <>
        <PageHead
          crumb={{ href: '/oficinas/ajuda', label: 'Pedidos de ajuda' }}
          title="Pedido de ajuda"
        />
        <ErrorCard title="A conversa não carregou agora." />
      </>
    )
  const { conversation, messages } = data
  const now = new Date()
  return (
    <>
      <PageHead
        crumb={{ href: '/oficinas/ajuda', label: 'Pedidos de ajuda' }}
        title={conversation.learnerName}
        subtitle={`${conversation.workshopTitle} · ${helpStatusText(conversation)}`}
      />
      <section className="escola-card" aria-labelledby="ajuda-recados">
        <h2 id="ajuda-recados">Recados</h2>
        {data.nextCursor ? (
          <p className="escola-sm escola-sub">Aparecem os 50 recados mais recentes.</p>
        ) : null}
        <ul className="escola-list">
          {messages.map((message) => (
            <li key={message.id} className="escola-line">
              <div>
                <b>{helpAuthorText(message, conversation.learnerName)}</b>
                <span className="escola-sm escola-sub">{` · ${formatWhen(message.createdAt, now)}`}</span>
                <p style={{ whiteSpace: 'pre-wrap', margin: '4px 0 0' }}>{message.body}</p>
              </div>
            </li>
          ))}
        </ul>
        <HelpReply id={id} unread={conversation.unread} />
        <p className="escola-sm escola-sub">{PRIVACY}</p>
      </section>
    </>
  )
}
