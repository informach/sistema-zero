import { clsx } from 'clsx'
import type { CSSProperties, ReactNode } from 'react'
import { Figura } from './fala'
import { Ladrilho } from './ladrilho'
import type { CorDeFuncao } from './regua'
import { type Icone, tinta } from './tipos'

/**
 * O bloco do alto da página, com a arte ao lado: de onde a pessoa parou, a trilha de agora, o curso.
 * Um por página, e é nele que fica o botão amarelo. Até o Inventor é um bloco da cor do lugar; do
 * Arquiteto em diante, um cartão branco com as mesmas partes na mesma ordem.
 */
export function Destaque({
  id,
  cor = 'azul',
  sobre,
  figura,
  ouvir,
  placas,
  titulo,
  nivel: Titulo = 'h2',
  arte,
  posicao,
  children,
  acoes,
  className,
}: {
  /** O id do título, que dá nome ao bloco. */
  id: string
  cor?: CorDeFuncao
  /** A linha de cima: "Você parou bem aqui!", "Curso · aula 3 de 5". */
  sobre?: ReactNode
  /** O personagem no círculo branco, até o Inventor. */
  figura?: ReactNode
  ouvir?: ReactNode
  /** Os selos entre a linha de cima e o título. */
  placas?: ReactNode
  titulo: ReactNode
  nivel?: 'h1' | 'h2'
  /** O endereço da capa, ou uma figura pronta. Sem ela, o texto ocupa a linha inteira. */
  arte?: ReactNode
  /** Onde a capa é cortada, quando o meio não serve: "40% 62%". */
  posicao?: string
  /** As partes, a barra e a próxima parte. */
  children?: ReactNode
  acoes?: ReactNode
  className?: string
}) {
  return (
    <section
      aria-labelledby={id}
      data-com-arte={arte ? true : undefined}
      className={clsx('kz-destaque', className)}
      style={tinta(cor)}
    >
      <div className="kz-destaque__texto">
        {sobre || ouvir ? (
          <div className="kz-linha kz-destaque__sobre">
            {figura ? <Figura className="kz-destaque__figura">{figura}</Figura> : null}
            {sobre ? <p>{sobre}</p> : null}
            {ouvir}
          </div>
        ) : null}
        {placas ? <div className="kz-destaque__placas">{placas}</div> : null}
        <Titulo id={id} className="kz-secao kz-destaque__titulo">
          {titulo}
        </Titulo>
        {children}
        {acoes ? <div className="kz-destaque__acoes">{acoes}</div> : null}
      </div>
      {arte ? (
        <span className="kz-destaque__arte" aria-hidden>
          {typeof arte === 'string' ? (
            <img
              src={arte}
              alt=""
              style={posicao ? ({ objectPosition: posicao } as CSSProperties) : undefined}
            />
          ) : (
            arte
          )}
        </span>
      ) : null}
    </section>
  )
}

/**
 * Uma informação curta com o quadradinho do assunto, dentro de um cartão ou solta na página: a
 * próxima parte, a hipótese em aberto, o aviso de que a família acompanha. Não é um cartão e não
 * tem degrau; quando leva a um lugar, use a `Linha`.
 */
export function Nota({
  icone,
  cor,
  tingida = false,
  ouvir,
  className,
  children,
  ...resto
}: {
  icone: Icone
  cor: CorDeFuncao
  /** O fundo na cor do assunto, bem clara: solta na página. */
  tingida?: boolean
  ouvir?: ReactNode
  className?: string
  children: ReactNode
  'aria-label'?: string
}) {
  const Etiqueta = resto['aria-label'] ? 'section' : 'div'
  return (
    <Etiqueta
      {...resto}
      className={clsx('kz-nota', tingida && 'kz-nota--tingida', className)}
      style={tinta(cor)}
    >
      <Ladrilho icone={icone} cor={cor} />
      <div className="kz-nota__texto">{children}</div>
      {ouvir}
    </Etiqueta>
  )
}
