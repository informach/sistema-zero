import { clsx } from 'clsx'
import { Check, RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { Figura } from './fala'
import { Desenho } from './icone'
import { Ladrilho } from './ladrilho'
import type { CorDeFuncao } from './regua'
import { type Icone, tinta } from './tipos'

/**
 * Ocupa o lugar do que não apareceu e diz o próximo passo: vazio, erro, fechado, sem internet. Se só
 * um pedaço da página falhou, o recado fica no lugar do pedaço.
 */
export function Recado({
  titulo,
  children,
  figura,
  ouvir,
  acoes,
  falha = false,
  daPagina,
  nivel: Titulo = daPagina ? 'h1' : 'h2',
  className,
}: {
  titulo: ReactNode
  /** Uma frase: o que houve, e que está tudo guardado. */
  children?: ReactNode
  /** O Zappy pensando, ou a figura do assunto. */
  figura?: ReactNode
  ouvir?: ReactNode
  acoes?: ReactNode
  /** Anuncia na hora. O vazio não interrompe. */
  falha?: boolean
  /** Ocupa a página inteira: a figura ganha um círculo na cor do lugar. */
  daPagina?: CorDeFuncao
  nivel?: 'h1' | 'h2' | 'h3'
  className?: string
}) {
  return (
    <section
      role={falha ? 'alert' : undefined}
      className={clsx('kz-carta kz-recado', daPagina && 'kz-recado--pagina', className)}
      style={daPagina && tinta(daPagina)}
    >
      {figura ? <Figura>{figura}</Figura> : null}
      <div className="kz-recado__texto">
        <div className="kz-linha">
          <Titulo className="kz-secao">{titulo}</Titulo>
          {ouvir}
        </div>
        {children ? <p>{children}</p> : null}
        {acoes ? <div className="kz-acoes">{acoes}</div> : null}
      </div>
    </section>
  )
}

/**
 * Mostra que algo está abrindo e o que é: a cena na cor do lugar, com o Zappy pensando e a figura
 * do que abre. Vai dentro da moldura da tela que está abrindo, já com o Voltar funcionando.
 */
export function Espera({
  titulo,
  children,
  zappy,
  icone,
  figura,
  cor = 'azul',
  acoes,
  className,
}: {
  /** "Abrindo o jogo" */
  titulo: ReactNode
  children?: ReactNode
  zappy: ReactNode
  icone?: Icone
  /** No lugar do ícone: a capa ou o símbolo da ferramenta. */
  figura?: ReactNode
  cor?: CorDeFuncao
  /** Depois de 8 segundos: "Está demorando um pouco", com um botão. */
  acoes?: ReactNode
  className?: string
}) {
  return (
    <section role="status" className={clsx('kz-carta kz-espera', className)} style={tinta(cor)}>
      <div className="kz-espera__cena">
        <Figura>{zappy}</Figura>
        {figura ?? (icone ? <Ladrilho icone={icone} cor={cor} /> : null)}
      </div>
      <h2 className="kz-secao">{titulo}</h2>
      {children ? <p>{children}</p> : null}
      <span className="kz-espera__anda" aria-hidden>
        <i />
        <i />
        <i />
      </span>
      {acoes ? <div className="kz-acoes">{acoes}</div> : null}
    </section>
  )
}

/** Conta que algo deu certo e some sozinho. Nunca para falha nem para pedir decisão. */
export function AvisoCurto({
  children,
  icone = Check,
  acao,
  className,
}: {
  children: ReactNode
  icone?: Icone
  /** No máximo uma: "Trazer de volta". */
  acao?: { nome: string; onClick: () => void }
  className?: string
}) {
  return (
    <span role="status" className={clsx('kz-aviso', className)}>
      <Desenho icone={icone} traco={3} />
      <span>{children}</span>
      {acao ? (
        <button type="button" onClick={acao.onClick}>
          {acao.nome}
        </button>
      ) : null}
    </span>
  )
}

/**
 * Diz se deu certo e qual é o próximo passo, no pé da tela. Muda a cor, o desenho e a palavra; a
 * que ainda não deu certo é amarela, nunca vermelha.
 */
export function FaixaDeResposta({
  certa,
  titulo = certa ? 'Isso!' : 'Quase!',
  children,
  ouvir,
  acao,
  className,
}: {
  certa: boolean
  titulo?: ReactNode
  /** A explicação: aparece do Construtor em diante. */
  children?: ReactNode
  ouvir?: ReactNode
  acao?: ReactNode
  className?: string
}) {
  return (
    <div
      role="status"
      data-resposta={certa ? 'certa' : 'quase'}
      className={clsx('kz-resposta', className)}
    >
      <span className="kz-resposta__bola">
        <Desenho icone={certa ? Check : RotateCcw} traco={3.2} />
      </span>
      <div className="kz-resposta__texto">
        <b className="kz-nome">{titulo}</b>
        {children ? <div className="kz-resposta__porque">{children}</div> : null}
      </div>
      {ouvir}
      {acao}
    </div>
  )
}
