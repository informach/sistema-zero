import type { AgeBand } from '@sistemazero/core/age-bands'
import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import { Botao, desde, Janela, quandoFoi } from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import { Check, Download } from 'lucide-react'
import type { ReactNode } from 'react'
import { contagem } from './tipos-de-registro'
import { QuadroDeLonge } from './VersoesDoQuadro'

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
      <div className="pz-dois-quadros">
        <UmDosQuadros nome="Sua edição" quando="agora" document={daqui}>
          <Botao papel="projeto" icone={Check} cheio onClick={() => aoFicar(true)}>
            Ficar com este
          </Botao>
        </UmDosQuadros>
        <UmDosQuadros nome={guardadoEm} quando={quandoFoi(quando, { hora: true })} document={deLa}>
          <Botao papel="outro" icone={Check} cheio onClick={() => aoFicar(false)}>
            Ficar com este
          </Botao>
        </UmDosQuadros>
      </div>
    </Janela>
  )
}

function UmDosQuadros({
  nome,
  quando,
  document,
  children,
}: {
  nome: string
  quando: string
  document: PensaBoardDocument
  children: ReactNode
}) {
  return (
    <section aria-label={nome}>
      <QuadroDeLonge document={document} />
      <h3 className="kz-nome">{nome}</h3>
      <p className="kz-apoio">
        {quando} · {contagem(document.nodes.length, document.links.length)}
      </p>
      {children}
    </section>
  )
}
