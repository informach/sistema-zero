import {
  Cartao,
  Ladrilho,
  Recolhivel,
  Selo,
  TituloDaParte,
  VerMais,
} from '@sistemazero/member-shell/components/kids'
import {
  groupDrawersByFamily,
  type StudioDrawer,
} from '@sistemazero/member-shell/server/studio-unlocks'
import Link from 'next/link'
import { iconeDaGaveta, nomeDaGaveta } from '@/lib/gaveta-visual'
import { ToolArt } from '../tool-art'

const gavetas = (n: number) => (n === 1 ? '1 gaveta' : `${n} gavetas`)
const blocos = (n: number) => (n === 1 ? '1 bloco' : `${n} blocos`)

interface Props {
  gavetas: readonly StudioDrawer[]
  /** O Estúdio livre está aberto para esta pessoa: só então há o caminho para ele. */
  abreOEstudio: boolean
}

const AbrirOEstudio = () => (
  <VerMais como={Link} href="/estudio" prefetch={false}>
    Abrir o Estúdio
  </VerMais>
)

/**
 * As gavetas de blocos que a pessoa conquistou nos cursos, por família: nomes de gaveta se repetem
 * entre famílias ("Som" existe em quatro), então soltas elas não se distinguem. Sem nenhuma, a parte
 * não aparece.
 */
export function MinhasFerramentas({ gavetas: lista, abreOEstudio }: Props) {
  if (!lista.length) return null
  const total = lista.reduce((soma, gaveta) => soma + gaveta.count, 0)
  return (
    <Cartao como="section" aria-labelledby="minhas-ferramentas" className="kz-ferramentas">
      <div className="kz-ferramentas__alto">
        <ToolArt tool="estudio-completo" className="size-16" />
        <div>
          <h2 id="minhas-ferramentas" className="kz-secao">
            Minhas ferramentas
          </h2>
          <p className="kz-apoio">
            Você conquistou {gavetas(lista.length)} com {blocos(total)} no seu Estúdio.
          </p>
        </div>
        {abreOEstudio ? <AbrirOEstudio /> : null}
      </div>
      <ul>
        {groupDrawersByFamily(lista).map((familia, i) => (
          <li key={familia.family}>
            {/* A mais cheia já vem aberta. */}
            <Recolhivel
              titulo={nomeDaGaveta(familia.family)}
              conta={`${gavetas(familia.drawerCount)}, ${blocos(familia.blockCount)}`}
              aberto={i === 0}
            >
              <ul>
                {familia.drawers.map((gaveta) => (
                  <li key={gaveta.key}>
                    {nomeDaGaveta(gaveta.label)}
                    <Selo tipo="lembrete">{gaveta.count}</Selo>
                  </li>
                ))}
              </ul>
            </Recolhivel>
          </li>
        ))}
      </ul>
    </Cartao>
  )
}

/** Na Faísca: só o desenho de cada gaveta, sem contagem. */
export function MinhasGavetas({ gavetas: lista, abreOEstudio }: Props) {
  if (!lista.length) return null
  return (
    <Cartao como="section" aria-labelledby="minhas-gavetas" className="kz-ferramentas">
      <div className="kz-ferramentas__alto">
        <ToolArt tool="estudio-completo" className="size-16" />
        <div>
          <TituloDaParte
            id="minhas-gavetas"
            ouvir={['Minhas gavetas de blocos', 'São os blocos que você já ganhou nas aulas.']}
          >
            Minhas gavetas de blocos
          </TituloDaParte>
          <ul className="kz-ferramentas__gavetas">
            {lista.map((gaveta) => (
              <li key={gaveta.key}>
                <Ladrilho icone={iconeDaGaveta(gaveta.label)} />
                <span className="sr-only">{nomeDaGaveta(gaveta.label)}</span>
              </li>
            ))}
          </ul>
        </div>
        {abreOEstudio ? <AbrirOEstudio /> : null}
      </div>
    </Cartao>
  )
}
