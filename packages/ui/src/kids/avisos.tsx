import { clsx } from 'clsx'
import { Check, Cloud, RotateCcw } from 'lucide-react'
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react'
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
  figuraEhZappy = true,
  ouvir,
  acoes,
  falha = false,
  daPagina,
  nivel: Titulo = typeof daPagina === 'string' ? 'h1' : 'h2',
  className,
}: {
  titulo: ReactNode
  /** Uma frase: o que houve, e que está tudo guardado. */
  children?: ReactNode
  /** O Zappy pensando, ou a figura do assunto. */
  figura?: ReactNode
  /** O Zappy no tamanho da faixa. Uma cena da família traz a medida dela. */
  figuraEhZappy?: boolean
  ouvir?: ReactNode
  acoes?: ReactNode
  /** Anuncia na hora. O vazio não interrompe. */
  falha?: boolean
  /** Ocupa a página inteira. Com a cor do lugar, a figura fica grande, num círculo dessa cor. */
  daPagina?: boolean | CorDeFuncao
  nivel?: 'h1' | 'h2' | 'h3'
  className?: string
}) {
  const cor = typeof daPagina === 'string' ? daPagina : null
  return (
    <section
      role={falha ? 'alert' : undefined}
      className={clsx(
        'kz-carta kz-recado',
        daPagina && 'kz-recado--pagina',
        cor && 'kz-recado--com-cor',
        className,
      )}
      style={cor ? tinta(cor) : undefined}
    >
      {figura && figuraEhZappy ? <Figura>{figura}</Figura> : figura}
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

/** Os três pontinhos que pulam, na cor do lugar. */
function Pontinhos() {
  return (
    <span className="kz-pontos" aria-hidden>
      <i />
      <i />
      <i />
    </span>
  )
}

/** Só o movimento da espera: os pontinhos ou, do Arquiteto em diante, a linha que anda. */
export function Andamento({ rotulo }: { rotulo: string }) {
  return (
    <span role="status" aria-label={rotulo} className="kz-andamento">
      <Pontinhos />
      <span className="kz-espera__linha" aria-hidden />
    </span>
  )
}

/**
 * Mostra que algo está abrindo e o que é: a cena na cor do lugar, com o Zappy pensando e a figura
 * do que abre. Vai dentro da moldura da tela que está abrindo, já com o Voltar funcionando. Da
 * Faísca ao Inventor, a cena é grande e tem pontinhos; do Arquiteto em diante é a mesma cena num
 * cartão menor, com uma linha que anda.
 */
export function Espera({
  titulo,
  children,
  zappy,
  icone,
  figura,
  partes,
  cor = 'azul',
  ouvir,
  acoes,
  dentro = false,
  jaVista = false,
  className,
}: {
  /** "Abrindo o jogo" */
  titulo: ReactNode
  children?: ReactNode
  zappy: ReactNode
  icone?: Icone
  /** No lugar do ícone: a capa, ou o desenho do que abre. */
  figura?: ReactNode
  /** A aula: as partes dela, que acendem uma por uma embaixo do Zappy. */
  partes?: readonly Icone[]
  cor?: CorDeFuncao
  ouvir?: ReactNode
  /** Depois de 8 segundos: a cena fica e entram os botões, no lugar dos pontinhos. */
  acoes?: ReactNode
  /** Dentro de um cartão que já existe: a cena mais baixa e sem outro cartão em volta. */
  dentro?: boolean
  /** Outra espera estava aqui agora mesmo: esta entra sem sumir por 0,4 segundo. */
  jaVista?: boolean
  className?: string
}) {
  return (
    <section
      role="status"
      aria-busy
      className={clsx('kz-espera', dentro ? 'kz-espera--dentro' : 'kz-carta', className)}
      style={tinta(cor)}
      data-espera={acoes ? 'demorando' : 'esperando'}
      data-ja-vista={jaVista || undefined}
    >
      <div className={clsx('kz-espera__cena', partes && 'kz-espera__cena--aula')}>
        <Figura>{zappy}</Figura>
        {partes ? (
          <span className="kz-espera__partes" aria-hidden>
            {partes.map((parte, vez) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: as partes não mudam de ordem.
                key={vez}
                style={{ '--kz-vez': vez } as CSSProperties}
              >
                <Desenho icone={parte} />
              </span>
            ))}
          </span>
        ) : figura ? (
          <span className="kz-espera__figura" aria-hidden>
            {figura}
          </span>
        ) : icone ? (
          <Ladrilho icone={icone} cor={cor} />
        ) : null}
      </div>
      <div className="kz-espera__titulo">
        <h2 className="kz-secao">{titulo}</h2>
        {acoes ? null : <Pontinhos />}
        {ouvir}
      </div>
      {children ? <p>{children}</p> : null}
      {acoes ? (
        <div className="kz-acoes">{acoes}</div>
      ) : (
        <span className="kz-espera__linha" aria-hidden />
      )}
    </section>
  )
}

/** Um pedaço pequeno que espera ao lado do que já está na tela: a frase e os pontinhos. */
export function EsperaCurta({
  children,
  zappy,
  cor = 'azul',
  className,
}: {
  children: ReactNode
  zappy?: ReactNode
  cor?: CorDeFuncao
  className?: string
}) {
  return (
    <span
      role="status"
      aria-busy
      data-espera="curta"
      className={clsx('kz-espera-curta', className)}
      style={tinta(cor)}
    >
      {zappy ? <Figura>{zappy}</Figura> : null}
      <b>{children}</b>
      <Pontinhos />
    </span>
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
  acao?: { nome: string } & Omit<ComponentPropsWithoutRef<'button'>, 'children'>
  className?: string
}) {
  const { nome, ...liga } = acao ?? {}
  return (
    <span role="status" className={clsx('kz-aviso', className)}>
      <Desenho icone={icone} traco={3} />
      <span>{children}</span>
      {nome ? (
        <button type="button" {...liga}>
          {nome}
        </button>
      ) : null}
    </span>
  )
}

/**
 * Uma ação que não deu certo, dita ali mesmo: dentro da janela ou do cartão, em cima do botão que
 * tenta de novo. É amarelo, nunca vermelho. Quando é a tela que não veio, use o `Recado`.
 */
export function AvisoDeFalha({
  children,
  className,
}: {
  /** O que houve e o que continua guardado: "Não deu para enviar agora. O texto continua aqui." */
  children: ReactNode
  className?: string
}) {
  return (
    <p role="alert" className={clsx('kz-falha', className)}>
      <Desenho icone={Cloud} />
      <span>{children}</span>
    </p>
  )
}

/**
 * O recado que ocupa o lugar do jogo, dentro de uma ferramenta: aperte Rodar, o jogo parou, travou,
 * não abriu. O trabalho continua à vista ao lado, por isso não é janela.
 */
export function AvisoNoPalco({
  titulo,
  urgente = false,
  figura,
  ouvir,
  acoes,
  children,
  depois,
}: {
  titulo: ReactNode
  /** Em cima do título: o play grande do jogo parado. */
  figura?: ReactNode
  /** O leitor de tela conta na hora. */
  urgente?: boolean
  ouvir?: ReactNode
  /** A principal vem primeiro. */
  acoes?: ReactNode
  children?: ReactNode
  /** O que fica embaixo dos botões, dobrado: "O que o computador disse". */
  depois?: ReactNode
}) {
  return (
    <div role={urgente ? 'alert' : 'status'} className="kz-no-palco">
      <div>
        {figura}
        <p className="kz-nome">{titulo}</p>
        {children ? <p>{children}</p> : null}
        {acoes || ouvir ? (
          <div className="kz-no-palco__acoes">
            {acoes}
            {ouvir}
          </div>
        ) : null}
        {depois}
      </div>
    </div>
  )
}

/**
 * O que a pessoa precisa saber do próprio trabalho, sem parar o que está fazendo: foi enviado, mudou
 * depois de enviar, não guardou, está igual ao começo. Fica ali mesmo, com um ladrilho, a frase e no
 * máximo dois botões.
 */
export function Lembrete({
  icone,
  tom = 'lembrar',
  urgente = false,
  ouvir,
  acoes,
  className,
  children,
}: {
  icone: Icone
  /** `lembrar` é amarelo, `feito` é verde e `mudou` é azul. */
  tom?: 'lembrar' | 'feito' | 'mudou'
  /** Não deu certo agora: o leitor de tela conta na hora. */
  urgente?: boolean
  ouvir?: ReactNode
  acoes?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <div
      role={urgente ? 'alert' : 'status'}
      data-tom={tom}
      className={clsx('kz-lembrete', className)}
    >
      <Ladrilho icone={icone} cor={DO_LEMBRETE[tom]} />
      <p>{children}</p>
      {ouvir}
      {acoes}
    </div>
  )
}

const DO_LEMBRETE = { lembrar: 'amarelo', feito: 'verde', mudou: 'azul' } as const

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
