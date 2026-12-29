import { clsx } from 'clsx'
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Move } from 'lucide-react'
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react'
import { Desenho } from './icone'
import { Ladrilho } from './ladrilho'
import { BotaoDeDesenho } from './quadrado'
import type { CorDeFuncao } from './regua'
import type { Icone } from './tipos'

/** As peças de quem escolhe roupa e móvel: `Meu personagem` e `Meu quarto`. */

const naGrade = (colunas: number) => ({ '--kz-colunas': colunas }) as CSSProperties

/** A moeda da plataforma com o número: quanto a pessoa tem e quanto uma peça custa. */
export function Moedas({
  quantas,
  semLimite = false,
  className,
}: {
  quantas: number
  /** A conta da equipe, que não gasta. */
  semLimite?: boolean
  className?: string
}) {
  return (
    <span
      role="img"
      aria-label={semLimite ? 'Moedas sem limite' : quantas === 1 ? '1 moeda' : `${quantas} moedas`}
      className={clsx('kz-moedas', className)}
    >
      <img src="/zappy/coin.webp" alt="" draggable={false} />
      {semLimite ? '∞' : quantas}
    </span>
  )
}

/**
 * As famílias de peças: Rosto, Cabelo, Roupa; Móveis, Enfeites, Luzes. Desenho em cima e palavra
 * embaixo, sempre os dois. A aberta ganha o contorno azul.
 */
export function Familias<T extends string>({
  rotulo,
  itens,
  aberta,
  onAbrir,
  colunas,
  grandes = false,
  className,
}: {
  rotulo: string
  /** `figura` no lugar do desenho: a miniatura de uma peça da família. */
  itens: readonly ({ id: T; nome: string; cor?: CorDeFuncao } & (
    | { icone: Icone; figura?: undefined }
    | { icone?: undefined; figura: ReactNode }
  ))[]
  aberta: T | null
  onAbrir: (id: T) => void
  colunas: 2 | 3 | 4 | 5
  /** Quando cada família abre uma tela: o desenho grande, na `cor` dela. */
  grandes?: boolean
  className?: string
}) {
  return (
    <fieldset
      aria-label={rotulo}
      data-grandes={grandes || undefined}
      className={clsx('kz-familias', className)}
      style={naGrade(colunas)}
    >
      {itens.map(({ id, nome, cor, icone, figura }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === aberta}
          onClick={() => onAbrir(id)}
          className="kz-carta kz-escolha kz-em-pe"
        >
          {icone ? (
            <Ladrilho icone={icone} cor={grandes && cor ? cor : id === aberta ? 'azul' : 'cinza'} />
          ) : (
            <span className="kz-familias__figura" aria-hidden>
              {figura}
            </span>
          )}
          <span>{nome}</span>
        </button>
      ))}
    </fieldset>
  )
}

/** As peças lado a lado. Dentro dela, só `PecaDaLoja`. */
export function Prateleira({
  rotulo,
  colunas,
  className,
  children,
}: {
  rotulo?: string
  colunas: 2 | 3 | 4
  className?: string
  children: ReactNode
}) {
  return (
    <ul
      aria-label={rotulo}
      className={clsx('kz-prateleira', className)}
      style={naGrade(colunas)}
      data-colunas={colunas}
    >
      {children}
    </ul>
  )
}

/** Uma roupa ou um móvel para escolher: a figura, o nome e se é da pessoa ou quanto custa. */
export function PecaDaLoja({
  nome,
  semNome = false,
  figura,
  estado,
  preco,
  escolhida = false,
  className,
  ...resto
}: {
  nome: string
  /** O nome fica só para o leitor de tela: no personagem, até o Explorador. */
  semNome?: boolean
  figura: ReactNode
  /** "Usando", "É seu", "No quarto". Sem ele (uma textura), só o nome. */
  estado?: string
  /** Só da peça que a pessoa ainda não tem. */
  preco?: number | null
  escolhida?: boolean
} & Omit<ComponentPropsWithoutRef<'button'>, 'children' | 'aria-label' | 'aria-pressed'>) {
  const custa = typeof preco === 'number'
  const falado = custa ? `custa ${preco} moedas` : estado
  return (
    <li>
      <button
        type="button"
        {...resto}
        aria-pressed={escolhida}
        aria-label={falado ? `${nome}, ${falado}` : nome}
        className={clsx('kz-carta kz-escolha kz-em-pe kz-peca', className)}
      >
        <span className="kz-peca__figura" aria-hidden>
          {figura}
        </span>
        {semNome ? null : <span className="kz-peca__nome">{nome}</span>}
        {falado ? (
          <span className="kz-peca__estado">{custa ? <Moedas quantas={preco} /> : estado}</span>
        ) : null}
      </button>
    </li>
  )
}

/** As cores e os tecidos, um quadrado para cada. O escolhido tem contorno e o desenho de certo. */
export function Amostras<T extends string>({
  rotulo,
  opcoes,
  escolhida,
  onEscolher,
  className,
  children,
}: {
  rotulo: string
  /** `fundo` é qualquer fundo do CSS. `clara` põe o certo em tinta escura. */
  opcoes: readonly { id: T; nome: string; fundo: string; clara?: boolean }[]
  escolhida: T | null
  onEscolher: (id: T) => void
  className?: string
  /** O que vem depois das amostras: "Outra cor". */
  children?: ReactNode
}) {
  return (
    <fieldset aria-label={rotulo} className={clsx('kz-amostras', className)}>
      {opcoes.map(({ id, nome, fundo, clara }) => (
        <button
          key={id}
          type="button"
          title={nome}
          aria-label={nome}
          aria-pressed={id === escolhida}
          data-clara={clara || undefined}
          onClick={() => onEscolher(id)}
          className="kz-amostra"
          style={{ background: fundo }}
        >
          {id === escolhida ? <Desenho icone={Check} traco={3.6} /> : null}
        </button>
      ))}
      {children}
    </fieldset>
  )
}

const SETAS = [
  { para: 'tras', rotulo: 'Para trás', icone: ChevronUp },
  { para: 'esquerda', rotulo: 'Para a esquerda', icone: ChevronLeft },
  { para: 'direita', rotulo: 'Para a direita', icone: ChevronRight },
  { para: 'frente', rotulo: 'Para a frente', icone: ChevronDown },
] as const

/** Anda com uma peça sem arrastar: quatro setas em cruz, um passo por toque. */
export function Setas({
  rotulo,
  onMover,
}: {
  /** "Mudar de lugar". */
  rotulo: string
  onMover: (para: (typeof SETAS)[number]['para']) => void
}) {
  return (
    <fieldset aria-label={rotulo} className="kz-setas">
      {SETAS.map(({ para, rotulo: nome, icone }) => (
        <BotaoDeDesenho
          key={para}
          rotulo={nome}
          icone={icone}
          style={{ gridArea: para }}
          onClick={() => onMover(para)}
        />
      ))}
      <Desenho icone={Move} />
    </fieldset>
  )
}

/**
 * A tela de montar, com a barra das ferramentas em cima: o que está sendo montado à esquerda e as
 * escolhas à direita. No tablet em pé e no celular as escolhas ficam embaixo, e o que está sendo
 * montado continua à vista. No celular a barra guarda só Voltar, Desfazer e o último botão: o nome,
 * as moedas e o Guardado vêm logo abaixo dela.
 */
export function MesaDeMontar({
  montando,
  barra,
  titulo,
  moedas,
  guardado,
  rotulo,
  fundo,
  cena,
  emCima,
  emBaixo,
  painel,
  rotuloDoPainel,
  pe,
  pePreso = false,
  children,
  className,
  ...resto
}: {
  montando: 'personagem' | 'quarto'
  /** A `BarraDoEditor`. */
  barra: ReactNode
  titulo: string
  moedas?: ReactNode
  guardado?: ReactNode
  /** O que está à vista: "O seu personagem". */
  rotulo: string
  /** A cor do chão, quando a pessoa a escolhe (o fundo da foto). */
  fundo?: string
  cena: ReactNode
  /** Por cima da cena, no alto: as paredes, a dica. */
  emCima?: ReactNode
  /**
   * Por cima da cena, embaixo: o aviso curto, girar, chegar perto. Dentro de um
   * `kz-montar__ferramentas`, os botões ficam só com o desenho no celular.
   */
  emBaixo?: ReactNode
  painel: ReactNode
  rotuloDoPainel: string
  /** Os botões do fim do painel. No tablet e no computador ficam sempre à vista. */
  pe?: ReactNode
  /** À vista também no celular: a pergunta da peça que a pessoa experimenta. */
  pePreso?: boolean
  /** As janelas. */
  children?: ReactNode
  className?: string
} & Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children' | 'className'>) {
  return (
    <div {...resto} className={clsx('kz-montar', className)} data-montando={montando}>
      <h1 className="kz-so-leitor">{titulo}</h1>
      {barra}
      <div className="kz-montar__mesa">
        <div className="kz-montar__alto">
          <span aria-hidden className="kz-secao">
            {titulo}
          </span>
          {moedas}
          {guardado ? <span className="kz-montar__guardado">{guardado}</span> : null}
        </div>
        <section
          aria-label={rotulo}
          className="kz-montar__palco"
          style={fundo ? ({ '--kz-chao': fundo } as CSSProperties) : undefined}
        >
          <div className="kz-montar__cena">{cena}</div>
          {emCima ? <div className="kz-montar__em-cima">{emCima}</div> : null}
          {emBaixo ? <div className="kz-montar__em-baixo">{emBaixo}</div> : null}
        </section>
        <section aria-label={rotuloDoPainel} className="kz-carta kz-montar__painel">
          {painel}
          {pe ? (
            <div className="kz-montar__pe" data-preso={pePreso || undefined}>
              {pe}
            </div>
          ) : null}
        </section>
      </div>
      {children}
    </div>
  )
}
