import type { AgeBand } from '@sistemazero/core/age-bands'
import { Botao, desde, Recado } from '@sistemazero/member-shell/components/kids'
import { Image } from 'lucide-react'
import Link from 'next/link'
import type { OQueVaiAoMural } from '@/lib/curso'
import { Familia } from '../moldura/familia'

/** As aulas terminaram e falta mostrar o que foi feito. Abre a aula do projeto. */
export function FaltaMostrar({
  faixa,
  coisa,
  href,
  conferindo,
}: {
  faixa: AgeBand
  coisa: OQueVaiAoMural
  href: string
  /** Não deu para saber se a publicação já chegou. */
  conferindo: boolean
}) {
  const [titulo, frase, acao] =
    faixa === 'faisca'
      ? [
          `Falta mostrar o seu ${coisa}!`,
          `Você terminou as aulas. Agora abra o ${coisa} e mostre para todo mundo.`,
          `Abrir o ${coisa}`,
        ]
      : faixa === 'explorador'
        ? [
            `Seu ${coisa} pode ir para o Mural`,
            `Abra o ${coisa} e toque em Compartilhar.`,
            `Mostrar meu ${coisa}`,
          ]
        : [
            `Falta mostrar o seu ${coisa}`,
            `Você terminou as aulas. Abra o ${coisa}, confira a sua versão e toque em Compartilhar.`,
            `Abrir o ${coisa}`,
          ]
  const espera = conferindo
    ? 'Se você acabou de compartilhar, espere um pouco: a confirmação já chega.'
    : null
  return (
    <div id="publicar" className="scroll-mt-20">
      <Recado
        titulo={titulo}
        pose="celebrating"
        figura={desde(faixa, 'arquiteto') ? undefined : <Familia arte="premio" faixa={faixa} />}
        ouvir={[`${titulo}.`, frase, espera ?? '']}
        acoes={
          <Botao papel="seguir" grande icone={Image} como={Link} href={href} prefetch={false}>
            {acao}
          </Botao>
        }
      >
        {frase}
        {espera ? <span className="mt-1 block">{espera}</span> : null}
      </Recado>
    </div>
  )
}
