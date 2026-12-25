import { clsx } from 'clsx'
import { Check, RotateCcw } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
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
  nivel: Titulo = 'h2',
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
  nivel?: 'h1' | 'h2' | 'h3'
  className?: string
}) {
  return (
    <section role={falha ? 'alert' : undefined} className={clsx('kz-carta kz-recado', className)}>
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

/** O papel picado fica dos lados, no alto e no pé: nunca atrás do texto. */
const PAPEIS = Array.from({ length: 90 }, (_, i) => ({
  y: ((i * 137) % 860) / 8.6,
  estilo: {
    left: `${((i * 191) % 1400) / 14.4}%`,
    top: `${((i * 137) % 860) / 8.8}%`,
    rotate: `${(i * 31) % 180}deg`,
    '--kz-lado': `${10 + (i % 3) * 5}px`,
  } as CSSProperties,
})).filter(({ estilo, y }) => {
  const x = Number.parseFloat(String(estilo.left))
  return x < 22 || x > 76 || y < 7 || y > 94
})

/**
 * Comemora o que é raro, em tela cheia: curso completo, trilha completa, faixa nova, ferramenta
 * nova, aniversário. Do Arquiteto em diante, um cartão com o resumo do que a pessoa fez.
 */
export function Festa({
  titulo,
  children,
  figura,
  ouvir,
  resumo,
  acoes,
  cor = 'verde',
  className,
}: {
  titulo: ReactNode
  children?: ReactNode
  figura: ReactNode
  ouvir?: ReactNode
  /** O que ganhou ou o que fez. */
  resumo?: ReactNode
  acoes: ReactNode
  cor?: CorDeFuncao
  className?: string
}) {
  return (
    <section className={clsx('kz-festa', className)} style={tinta(cor)}>
      {PAPEIS.map((papel) => (
        <i
          key={`${papel.estilo.left} ${papel.estilo.top}`}
          aria-hidden
          className="kz-festa__papel"
          style={papel.estilo}
        />
      ))}
      <div className="kz-festa__miolo">
        <Figura>{figura}</Figura>
        <div className="kz-linha">
          <h1 className="kz-titulo">{titulo}</h1>
          {ouvir}
        </div>
        {children ? <p>{children}</p> : null}
        {resumo}
        <div className="kz-acoes">{acoes}</div>
      </div>
    </section>
  )
}

/** Vira a tela da criança em um recado grande, que o adulto lê de longe. Até o Inventor. */
export function TelaDoAdulto({
  titulo = 'Um adulto, por favor!',
  children,
  acoes,
  className,
}: {
  titulo?: ReactNode
  /** O que o adulto precisa fazer. */
  children: ReactNode
  acoes: ReactNode
  className?: string
}) {
  return (
    <section className={clsx('kz-adulto', className)}>
      <h2 className="kz-titulo">{titulo}</h2>
      <p>{children}</p>
      <div className="kz-acoes">{acoes}</div>
    </section>
  )
}
