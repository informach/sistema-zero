import type { AgeBand } from '@sistemazero/core/age-bands'
import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import { Botao, DuasVersoes, desde, Janela, quandoFoi } from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import { Check, Download } from 'lucide-react'
import { contagem } from './tipos-de-registro'
import { QuadroDeLonge } from './VersoesDoQuadro'

const quanto = ({ nodes, links }: PensaBoardDocument) => contagem(nodes.length, links.length)

/** O mesmo quadro mudou em outra janela: as duas edições lado a lado, e a escolha de uma. */
export function QuadroMudou({
  faixa,
  daqui,
  deLa,
  quando,
  guardadoEm,
  aoFicar,
  aoBaixar,
}: {
  faixa: AgeBand
  daqui: PensaBoardDocument
  deLa: PensaBoardDocument
  quando: string
  /** "Guardado na conta", ou "Guardado nesta prévia". */
  guardadoEm: string
  aoFicar: (comADaqui: boolean) => void
  aoBaixar: () => void
}) {
  const [titulo, frase] = desde(faixa, 'construtor')
    ? [
        'Este quadro mudou em outra janela',
        'Compare antes de continuar. Para não perder a sua, baixe uma cópia.',
      ]
    : ['Qual é o seu quadro?', 'Ele mudou em outra janela. Fique com um.']
  return (
    <Janela
      titulo={titulo}
      frase={frase}
      ouvir={<Dizer frases={[titulo, frase]} />}
      largura="larga"
      aEsquerda={false}
      alerta
      presa
      semX
      onFechar={() => {}}
      acoes={
        <Botao papel="outro" icone={Download} onClick={aoBaixar}>
          Baixar minha edição
        </Botao>
      }
    >
      <DuasVersoes
        versoes={[
          {
            nome: 'Sua edição',
            apoio: `agora · ${quanto(daqui)}`,
            foto: <QuadroDeLonge document={daqui} />,
            acao: (
              <Botao papel="projeto" icone={Check} cheio onClick={() => aoFicar(true)}>
                Ficar com este
              </Botao>
            ),
          },
          {
            nome: guardadoEm,
            apoio: `${quandoFoi(quando, { hora: true })} · ${quanto(deLa)}`,
            foto: <QuadroDeLonge document={deLa} />,
            acao: (
              <Botao papel="outro" icone={Check} cheio onClick={() => aoFicar(false)}>
                Ficar com este
              </Botao>
            ),
          },
        ]}
      />
    </Janela>
  )
}
