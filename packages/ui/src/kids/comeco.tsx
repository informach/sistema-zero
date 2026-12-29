import type { AgeBand } from '@sistemazero/core/age-bands'
import { clsx } from 'clsx'
import { Pointer } from 'lucide-react'
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react'
import { Destaque } from './destaque'
import { Foto } from './foto'
import { Ladrilho } from './ladrilho'
import { type CorDeFuncao, desde } from './regua'
import { etiqueta, type Icone, tinta } from './tipos'

type PropsDoComeco<C extends ElementType> = {
  como?: C
  nome: string
  frase?: ReactNode
  icone: Icone
  cor: CorDeFuncao
  /** O que a pessoa vai fazer, desenhado. Várias figuras vão lado a lado. */
  arte: ReactNode
  /** O segundo começo da tela, em branco: "Mudar um pronto". */
  claro?: boolean
  className?: string
}

/**
 * O bloco grande para começar uma criação, na Faísca e no Explorador: Desenhar, Montar, Criar um
 * jogo, Começar do zero. A cor é a da ferramenta e a arte mostra o que vai acontecer. Leva a um
 * lugar (`como={Link}`) ou abre a escolha (botão).
 */
export function Comeco<C extends ElementType = 'button'>({
  como,
  nome,
  frase,
  icone,
  cor,
  arte,
  claro = false,
  className,
  ...resto
}: PropsDoComeco<C> &
  Omit<ComponentPropsWithoutRef<C>, keyof PropsDoComeco<ElementType> | 'children'>) {
  const Etiqueta = etiqueta(como, 'button')
  return (
    <Etiqueta
      {...(como ? {} : { type: 'button' })}
      {...resto}
      className={clsx('kz-comeco', claro && 'kz-carta kz-comeco--claro', className)}
      style={tinta(cor)}
    >
      <span className="kz-comeco__arte" aria-hidden>
        {arte}
      </span>
      <span className="kz-comeco__pe">
        <Ladrilho icone={icone} cor={claro ? cor : undefined} className="kz-comeco__icone" />
        <span className="kz-comeco__texto">
          <span className="kz-nome">{nome}</span>
          {frase ? <span className="kz-apoio">{frase}</span> : null}
        </span>
        <Ladrilho icone={Pointer} cor={claro ? cor : undefined} className="kz-comeco__mao" />
      </span>
    </Etiqueta>
  )
}

/**
 * A última criação, para voltar a ela com um toque: em Criar e no alto de cada galeria. Do Explorador
 * ao Inventor é o bloco na cor da ferramenta, com a arte ao lado; na Faísca e do Arquiteto em diante,
 * um cartão branco com a foto, o nome e o botão na mesma linha.
 */
export function ContinuarCriacao({
  faixa,
  id,
  cor,
  nome,
  frase,
  capa,
  figura,
  sobreAFoto,
  ouvir,
  acoes,
}: {
  faixa: AgeBand | null
  id: string
  cor: CorDeFuncao
  nome: string
  /** "Você mexeu nele hoje." A Faísca só ouve. */
  frase?: ReactNode
  capa: string | null | undefined
  /** De quando ainda não há capa: a imagem da ferramenta. */
  figura: ReactNode
  /** No canto da foto, quando ela vem em linha: o fone das músicas. */
  sobreAFoto?: ReactNode
  ouvir?: ReactNode
  acoes: ReactNode
}) {
  const emLinha = faixa === 'faisca' || (faixa !== null && desde(faixa, 'arquiteto'))
  if (!emLinha)
    return (
      <Destaque
        id={id}
        className="kz-continuar-na-cor"
        cor={cor}
        titulo={nome}
        ouvirTitulo={ouvir}
        arte={capa ?? <Foto src={null} figura={figura} />}
        acoes={acoes}
      >
        {frase ? <p>{frase}</p> : null}
      </Destaque>
    )
  const foto = <Foto src={capa} figura={figura} />
  return (
    <section aria-labelledby={id} className="kz-carta kz-continuar">
      {sobreAFoto ? (
        <div className="kz-com-tocar">
          {foto}
          {sobreAFoto}
        </div>
      ) : (
        foto
      )}
      <div className="kz-continuar__texto">
        <h2 id={id} className="kz-secao">
          {nome}
        </h2>
        {frase ? <p>{frase}</p> : null}
      </div>
      {ouvir}
      <div className="kz-acoes">{acoes}</div>
    </section>
  )
}
