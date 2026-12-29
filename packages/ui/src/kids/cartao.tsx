import { clsx } from 'clsx'
import { ChevronRight, Ellipsis, Pointer } from 'lucide-react'
import type { ComponentPropsWithoutRef, CSSProperties, ElementType, ReactNode } from 'react'
import { Desenho } from './icone'
import { Ladrilho } from './ladrilho'
import { BotaoDeDesenho } from './quadrado'
import type { CorDeFuncao } from './regua'
import { etiqueta, type Icone, tinta } from './tipos'

/**
 * Cartões do mesmo tipo lado a lado. No celular, um por linha; no tablet e no computador, quantos
 * a tela pedir.
 */
export function Grade({
  colunas = 3,
  noTablet = 2,
  className,
  children,
}: {
  colunas?: 1 | 2 | 3 | 4
  noTablet?: 1 | 2 | 3
  className?: string
  /** Cada um num `<li>`. */
  children: ReactNode
}) {
  return (
    <ul
      className={clsx('kz-grade', className)}
      style={{ '--kz-colunas': colunas, '--kz-no-tablet': noTablet } as CSSProperties}
    >
      {children}
    </ul>
  )
}

/** Junta tudo o que é de um assunto. Nunca um cartão dentro de outro. */
export function Cartao<C extends ElementType = 'div'>({
  como,
  cor,
  solto = false,
  className,
  children,
  ...resto
}: {
  como?: C
  /** O cartão de destaque, na cor do lugar: o espaço de uma pessoa, a trilha de agora. */
  cor?: CorDeFuncao
  /** Sem o respiro de dentro: para foto, tabela ou lista que encosta na borda. */
  solto?: boolean
  className?: string
  children?: ReactNode
} & Omit<ComponentPropsWithoutRef<C>, 'como' | 'cor' | 'solto' | 'className' | 'children'>) {
  const Etiqueta = etiqueta(como, 'div')
  return (
    <Etiqueta
      {...resto}
      {...(cor ? { style: tinta(cor) } : {})}
      className={clsx('kz-carta', !solto && 'kz-carta--cheia', cor && 'kz-carta--cor', className)}
    >
      {children}
    </Etiqueta>
  )
}

/**
 * O atalho grande que leva a um lugar (Criar, Meu espaço, Comunidade). Na Faísca é um bloco da cor
 * do lugar com a arte grande; nas outras, cartão branco com o quadrado colorido. `cheia` é o bloco
 * de cor em todas as faixas, para escolher um assunto.
 */
export function Porta<C extends ElementType = 'a'>({
  como,
  nome,
  frase,
  icone,
  cor,
  arte,
  comMao = false,
  cheia = false,
  className,
  ...resto
}: {
  como?: C
  nome: string
  /** Do Explorador em diante: "12 criações". */
  frase?: ReactNode
  icone: Icone
  cor: CorDeFuncao
  /** A arte da Faísca, no lugar do quadrado. */
  arte?: ReactNode
  /** No Início da Faísca: o nome embaixo da arte, com a mão. No celular, uma faixa por porta. */
  comMao?: boolean
  /** Cor cheia nas sete faixas, com o desenho num quadrado branco e sem a seta. */
  cheia?: boolean
  className?: string
} & Omit<
  ComponentPropsWithoutRef<C>,
  | 'como'
  | 'nome'
  | 'frase'
  | 'icone'
  | 'cor'
  | 'arte'
  | 'comMao'
  | 'cheia'
  | 'className'
  | 'children'
>) {
  const Etiqueta = etiqueta(como, 'a')
  // Com a mão no quadrado, o desenho do lugar passa para o lugar da arte.
  const emCima = arte ?? (comMao ? <Ladrilho icone={icone} cor={cor} /> : null)
  return (
    <Etiqueta
      {...resto}
      className={clsx(
        'kz-carta kz-porta',
        comMao && 'kz-porta--mao',
        cheia && 'kz-porta--cheia',
        className,
      )}
      style={tinta(cor)}
    >
      {emCima ? (
        <span className="kz-porta__arte" aria-hidden>
          {emCima}
        </span>
      ) : null}
      <Ladrilho icone={comMao ? Pointer : icone} cor={cor} />
      <span className="kz-porta__texto">
        <span className="kz-nome">{nome}</span>
        {frase ? <span className="kz-apoio">{frase}</span> : null}
      </span>
      <span className="kz-porta__seta kz-linha" aria-hidden>
        <Desenho icone={ChevronRight} traco={3} />
      </span>
    </Etiqueta>
  )
}

/**
 * Um jogo, um desenho, um modelo ou um plano, com a arte em primeiro lugar. O cartão abre pela
 * foto; não existe um "Abrir" repetido dentro dele.
 */
export function CartaoDeCriacao({
  nome,
  campo,
  quando,
  tipo,
  corDoTipo = 'noite',
  foto,
  sobreAFoto,
  abrir,
  opcoes,
  quem,
  lado,
  acoes,
  children,
  className,
}: {
  nome: string
  /** No lugar do nome enquanto ele muda. */
  campo?: ReactNode
  /** "ontem", "há 3 dias" ou "de Dedé". */
  quando?: ReactNode
  tipo?: string
  corDoTipo?: CorDeFuncao
  /** O link ou botão que abre, com a foto dentro. */
  abrir: (foto: ReactNode, classe: string, rotulo: string) => ReactNode
  foto: ReactNode
  /** Um botão no canto da foto, fora do que abre: o fone das músicas. */
  sobreAFoto?: ReactNode
  /** Abre o menu "Mais opções". */
  opcoes?: { aberto?: boolean; onAbrir: () => void }
  /** No Mural: o rosto de quem fez, antes do nome. */
  quem?: ReactNode
  /** O que vai ao lado do nome (o Ouvir da Faísca). */
  lado?: ReactNode
  /** A fileira de baixo: Jogar e o Gostei. */
  acoes?: ReactNode
  children?: ReactNode
  className?: string
}) {
  const capa = abrir(
    <>
      {foto}
      {tipo ? (
        <span className="kz-criacao__tipo" style={tinta(corDoTipo)}>
          {tipo}
        </span>
      ) : null}
    </>,
    'kz-criacao__foto',
    `Abrir ${nome}`,
  )
  return (
    <article className={clsx('kz-carta kz-criacao', className)}>
      {sobreAFoto ? (
        <div className="kz-com-tocar">
          {capa}
          {sobreAFoto}
        </div>
      ) : (
        capa
      )}
      <div className="kz-criacao__pe">
        {quem}
        <div className="kz-criacao__texto">
          {campo ?? <h3 className="kz-nome">{nome}</h3>}
          {quando && !campo ? <p className="kz-apoio">{quando}</p> : null}
        </div>
        {lado}
        {opcoes ? (
          <BotaoDeDesenho
            menor
            icone={Ellipsis}
            rotulo={`Mais opções de ${nome}`}
            aria-haspopup="menu"
            aria-expanded={opcoes.aberto ?? false}
            onClick={opcoes.onAbrir}
          />
        ) : null}
      </div>
      {children}
      {acoes ? <div className="kz-criacao__acoes">{acoes}</div> : null}
    </article>
  )
}
