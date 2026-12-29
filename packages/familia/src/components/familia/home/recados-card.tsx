import Link from 'next/link'
import { FalhaParcial } from '@/components/familia/estados/falha-parcial'
import { FAMILIA_ROUTES, recadoHref } from '@/lib/familia-routes'
import type { HomeData } from '@/lib/home-data'
import { naDia } from '@/lib/inicio'
import { plainPreview } from '@/lib/plain-preview'
import { ROTULO_DO_ASSUNTO } from '@/lib/recados'

const LINK = 'inline-flex min-h-11 items-center self-start font-bold text-(--link) text-[0.85rem]'

/**
 * Recados no pé do Início (Mesa da família, lote 2; pranchas Inicio e InicioUmaCrianca). Com
 * recado novo: "N novo(s)" e o mais recente não lido, que abre a conversa. Sem novo: "Nada novo"
 * e de quem foi o último. A leitura que falhou diz "Não deu para ler agora", nunca "Nada novo".
 */
export function RecadosCard({ recados, now }: { recados: HomeData['recados']; now: Date }) {
  const threads = recados.threads.state === 'ok' ? recados.threads.value : null
  const unread =
    recados.unread.state === 'ok'
      ? recados.unread.value
      : threads
        ? threads.filter((thread) => thread.unread).length
        : null
  const novo = threads?.find((thread) => thread.unread) ?? null
  const ultimo = threads?.[0] ?? null
  return (
    <section aria-labelledby="recados-inicio" className="sz-card flex flex-col gap-2 p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 id="recados-inicio" className="sz-h3">
          Recados
        </h3>
        {threads === null ? null : unread && unread > 0 ? (
          <span className="sz-tag sz-tag-estrela">
            {unread} {unread === 1 ? 'novo' : 'novos'}
          </span>
        ) : unread === 0 ? (
          <span className="text-[0.85rem] text-muted-foreground">Nada novo</span>
        ) : null}
      </div>
      {threads === null ? <FalhaParcial parte="os recados" compacta /> : null}
      {novo ? (
        <Link
          href={recadoHref(novo.id)}
          prefetch={false}
          className="-mx-2 flex flex-col gap-0.5 rounded-[12px] p-2 text-foreground hover:bg-muted"
        >
          <span className="font-extrabold text-[0.85rem] text-muted-foreground">
            {ROTULO_DO_ASSUNTO[novo.contextType] ?? 'Recado'}
            {novo.lastMessageRole === 'teacher' ? ' · equipe' : ''}
          </span>
          <b className="line-clamp-2">{novo.title?.trim() || 'Conversa com a equipe'}</b>
          {novo.lastMessagePreview?.trim() ? (
            <span className="line-clamp-2 text-[0.85rem] text-muted-foreground">
              {plainPreview(novo.lastMessagePreview)}
            </span>
          ) : null}
          <span className="font-bold text-(--link) text-[0.9rem]">Ler a conversa</span>
        </Link>
      ) : threads && unread && unread > 0 ? (
        <span className="text-[0.85rem] text-muted-foreground">
          Abra os recados para ler o que chegou para você.
        </span>
      ) : ultimo ? (
        <span className="text-[0.85rem] text-muted-foreground">{ultimoFrase(ultimo, now)}</span>
      ) : threads ? (
        <span className="text-[0.85rem] text-muted-foreground">
          Na aula, use “Preciso de ajuda” para enviar sua dúvida. A resposta da equipe aparece em
          Recados.
        </span>
      ) : null}
      <Link href={FAMILIA_ROUTES.recados} prefetch={false} className={LINK}>
        Abrir recados
      </Link>
    </section>
  )
}

/** "O último foi da equipe, na sexta: “Sobre a aula do farol”." */
function ultimoFrase(
  thread: {
    lastMessageRole: 'student' | 'teacher' | null
    lastMessageAt: string
    title: string | null
  },
  now: Date,
): string {
  const quem = thread.lastMessageRole === 'student' ? 'seu' : 'da equipe'
  const quando = naDia(thread.lastMessageAt, now)
  const titulo = thread.title?.trim()
  return `O último foi ${quem}${quando ? `, ${quando}` : ''}${titulo ? `: “${titulo}”` : ''}.`
}
