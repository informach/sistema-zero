import Link from 'next/link'
import { packageLockHref } from '@/lib/package-lock'

/**
 * Leitura sem interação (20/10/2026): quem recebeu o presente adulto fica, depois dos 7 dias, com a
 * chave de visitante do Mural (`adult-mural-dos-criadores-visitante`). O hub devolve
 * `canInteract: false` e recusa comentário, reação e publicação com 403; a tela esconde esses
 * controles (como o Kids) e diz o que segue aberto, com a oferta de continuidade.
 */
export const MURAL_VISITOR_NOTE =
  'Você pode jogar os jogos do Mural. A assinatura também permite publicar, comentar e reagir.'

export function ReadOnlyNote({ origem }: { origem: 'mural' | 'community' }) {
  return (
    <p role="note" className="sz-soft flex flex-wrap items-center gap-x-3 gap-y-1 p-4">
      <span className="min-w-0 flex-1 basis-[16rem] text-muted-foreground">
        {origem === 'mural'
          ? MURAL_VISITOR_NOTE
          : 'Você pode ler as conversas e denunciar conteúdo inadequado. Com a assinatura, também pode fazer perguntas, responder e reagir.'}
      </span>
      <Link
        href={packageLockHref({ kind: origem })}
        prefetch={false}
        className="sz-link inline-flex min-h-11 items-center"
      >
        Conhecer a assinatura
      </Link>
    </p>
  )
}
