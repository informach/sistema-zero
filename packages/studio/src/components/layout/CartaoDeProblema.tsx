import { BotaoDePainel, Desenho, type Icone, usePecasDoKids } from '@sistemazero/ui/kids'
import { Puzzle, TriangleAlert, X } from 'lucide-react'
import type { JSX, ReactNode } from 'react'
import { cn } from '#ui'
import { useT } from '../../studio/i18n'

type TomDoProblema = 'falha' | 'aviso' | 'neutro'

export interface AcaoDoProblema {
  nome: string
  /** O nome para o leitor de tela, quando o visível é curto demais. */
  rotulo?: string
  /** O desenho do botão no Kids. */
  icone: Icone
  /** O desenho do botão nos outros apps, quando ele tem um. */
  antigo?: ReactNode
  principal?: boolean
  desligada?: boolean
  onClick: () => void
}

const DESENHO: Record<TomDoProblema, Icone> = { falha: X, aviso: TriangleAlert, neutro: Puzzle }
const COR_ANTIGA: Record<TomDoProblema, string> = {
  falha: 'text-sz-error',
  aviso: 'text-sz-warn',
  neutro: 'text-sz-fg-soft',
}

/**
 * Um problema da gaveta de baixo: o que aconteceu, o que dá para fazer e, dobrado, o que o
 * computador disse. No Kids segue a prancha: o desenho à esquerda e as ações numa linha.
 */
export function CartaoDeProblema({
  tom,
  titulo,
  children,
  leve = false,
  acoes = [],
  tecnico,
  alto,
}: {
  tom: TomDoProblema
  titulo: string
  children: ReactNode
  /** Nos outros apps: a frase sem negrito. */
  leve?: boolean
  acoes?: AcaoDoProblema[]
  tecnico?: string | null
  /** Nos outros apps, no lugar do título: o arquivo, a linha e a gravidade. */
  alto?: ReactNode
}): JSX.Element {
  const t = useT()
  const kids = usePecasDoKids()
  const disse = tecnico ? (
    <details className={kids ? 'sz-problema__disse' : 'text-xs'}>
      <summary className={kids ? undefined : 'cursor-pointer text-sz-fg-soft'}>
        {t('stage.error.technical')}
      </summary>
      <pre className="m-0 whitespace-pre-wrap break-words">{tecnico}</pre>
    </details>
  ) : null

  if (kids)
    return (
      <article className="sz-problema" data-tom={tom}>
        <span className="sz-problema__sinal">
          <Desenho icone={DESENHO[tom]} />
        </span>
        <div className="sz-problema__texto">
          <b>{titulo}</b>
          <p>{children}</p>
          {acoes.length || disse ? (
            <div className="sz-problema__acoes">
              {acoes.map(({ nome, rotulo, icone, desligada, onClick }) => (
                <BotaoDePainel
                  key={nome}
                  icone={icone}
                  aria-label={rotulo}
                  disabled={desligada}
                  onClick={onClick}
                >
                  {nome}
                </BotaoDePainel>
              ))}
              {disse}
            </div>
          ) : null}
        </div>
      </article>
    )

  return (
    <article className="sz-pro-card flex flex-col gap-2 p-3 text-sm">
      {alto ?? <p className={cn('m-0 text-xs font-bold', COR_ANTIGA[tom])}>{titulo}</p>}
      <p className={cn('m-0 leading-snug', !leve && 'font-bold')}>{children}</p>
      {acoes.length ? (
        <div className="flex flex-wrap gap-2">
          {acoes.map(({ nome, rotulo, antigo, principal, desligada, onClick }) => (
            <button
              key={nome}
              type="button"
              aria-label={rotulo}
              className={cn('sz-pro-btn sz-pro-btn--sm', principal && 'sz-pro-btn--primary')}
              disabled={desligada}
              onClick={onClick}
            >
              {antigo}
              {nome}
            </button>
          ))}
        </div>
      ) : null}
      {disse}
    </article>
  )
}
