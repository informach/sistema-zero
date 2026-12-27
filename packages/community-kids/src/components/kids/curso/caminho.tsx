import Link from '@/components/kids/learning-link'
import type { AulaDoCurso, ModuloDoCurso } from '@/lib/curso'
import { TrailUnitBody } from '../trail-unit-body'
import { Percurso } from '../trilha/percurso'
import { SeloDaEtapa } from '../trilha/selo-da-etapa'

const DITO: Record<AulaDoCurso['estado'], string> = {
  feita: 'feita',
  agora: 'aula de agora',
  depois: 'disponível',
  // Descreve, não manda: a aula anterior pode ainda não dar para concluir.
  trancada: 'abre depois da anterior',
}

/** As aulas de um módulo no mesmo caminho da trilha, com um selo por aula. */
export function CaminhoDasAulas({
  modulo,
  raiz,
  chamada,
}: {
  modulo: ModuloDoCurso
  raiz: string
  chamada: 'Começar' | 'Continuar'
}) {
  return (
    <TrailUnitBody src={modulo.animacao} preferredSide={modulo.numero % 2 === 1 ? 'left' : 'right'}>
      <Percurso
        rotulo={`Aulas de ${modulo.titulo}`}
        comBalao={modulo.aulas[0]?.estado === 'agora'}
        paradas={modulo.aulas.map((aula) => ({
          chave: aula.id,
          conteudo: (nomeAEsquerda) => (
            <Aula aula={aula} raiz={raiz} chamada={chamada} nomeAEsquerda={nomeAEsquerda} />
          ),
        }))}
      />
    </TrailUnitBody>
  )
}

function Aula({
  aula,
  raiz,
  chamada,
  nomeAEsquerda,
}: {
  aula: AulaDoCurso
  raiz: string
  chamada: string
  nomeAEsquerda: boolean
}) {
  const agora = aula.estado === 'agora'
  const dentro = (
    <>
      <SeloDaEtapa
        item={{ title: aula.titulo, kind: 'activity', done: aula.estado === 'feita' }}
        agora={agora}
        trancada={aula.estado === 'trancada'}
        chamada={chamada}
      />
      <span
        data-trail-obstacle
        data-agora={agora || undefined}
        data-lado={nomeAEsquerda ? 'esquerda' : 'direita'}
        className="kz-parada-nome"
      >
        {aula.titulo}
        <span className="sr-only">, {DITO[aula.estado]}</span>
      </span>
    </>
  )
  return aula.estado === 'trancada' ? (
    <div className="kz-parada-toque">{dentro}</div>
  ) : (
    <Link
      href={`${raiz}/${encodeURIComponent(aula.id)}`}
      prefetch={false}
      aria-current={agora ? 'step' : undefined}
      className="kz-parada-toque"
    >
      {dentro}
    </Link>
  )
}
