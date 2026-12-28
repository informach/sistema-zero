import { Botao, Cartao, Grade, Ladrilho, Recado } from '@sistemazero/member-shell/components/kids'
import { CalendarDays, Video } from 'lucide-react'
import Link from 'next/link'
import { KidsAvatar } from '../kids-avatar'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { Familia } from '../moldura/familia'
import { Parte } from '../moldura/parte'
import { voltarPara } from '../nav'
import { Lembrete } from './comunidade'

const FRASE = 'Quem faz a oficina ao vivo com você.'

export interface Turma {
  nome: string
  colegas: readonly { profileId: string; firstName?: string | null }[]
  /** "sábado, 15:00", já no horário de quem lê; `null` sem encontro marcado. */
  proximo: { quando: string; titulo: string | null } | null
}

/** Nossa turma, do Arquiteto: a turma da oficina ao vivo, o próximo encontro e os colegas. */
export function NossaTurma({ turma }: { turma: Turma | null }) {
  const alto = (
    <AltoDaPagina
      titulo="Nossa turma"
      frase={FRASE}
      fala={['Nossa turma.', FRASE]}
      voltar={voltarPara('/comunidade')}
    />
  )
  const oficinas = (rotulo: string) => (
    <Botao como={Link} papel="seguir" grande icone={CalendarDays} href="/oficinas" prefetch={false}>
      {rotulo}
    </Botao>
  )
  if (!turma) {
    const titulo = 'Sua turma é a da oficina ao vivo'
    const frase = 'Entre numa oficina para criar junto com colegas.'
    return (
      <>
        {alto}
        <Recado
          daPagina
          titulo={titulo}
          figura={<Familia arte="brincar" faixa="arquiteto" />}
          ouvir={[`${titulo}.`, frase]}
          acoes={oficinas('Ver as oficinas')}
        >
          {frase}
        </Recado>
      </>
    )
  }
  const { nome, colegas, proximo } = turma
  return (
    <>
      {alto}
      <Cartao
        como="section"
        cor="teal"
        aria-labelledby="turma-nome"
        className="flex flex-wrap items-center gap-[calc(var(--fx-vao)*.8)]"
      >
        <Ladrilho icone={Video} className="[--kz-lado:calc(var(--fx-ladrilho)*1.6)]" />
        <div className="min-w-0 flex-[1_1_15rem]">
          <h2 id="turma-nome" className="kz-secao m-0">
            {nome}
          </h2>
          <p className="m-0">
            {proximo ? `Próximo encontro: ${proximo.quando}` : 'Sem encontro marcado agora'}
          </p>
          {proximo?.titulo ? <p className="m-0">{proximo.titulo}</p> : null}
        </div>
        {oficinas('Ver a oficina')}
      </Cartao>
      {colegas.length ? (
        <Parte id="turma-colegas" titulo="Colegas">
          <Grade className="max-sm:grid-cols-2 sm:max-lg:grid-cols-4 lg:grid-cols-6">
            {colegas.map(({ profileId, firstName }) => {
              const colega = firstName ?? 'Colega'
              return (
                <Cartao
                  como="li"
                  key={profileId}
                  className="flex flex-col items-center gap-2 text-center"
                >
                  <KidsAvatar name={colega} label={`Personagem de ${colega}`} size="lg" />
                  <b className="kz-nome max-w-full truncate">{colega}</b>
                </Cartao>
              )
            })}
          </Grade>
          <Lembrete>Aqui aparece só o primeiro nome de cada um.</Lembrete>
        </Parte>
      ) : (
        <Cartao className="font-extrabold">
          Por enquanto você é a única pessoa da turma por aqui.
        </Cartao>
      )}
    </>
  )
}
