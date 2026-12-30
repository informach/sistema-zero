import type { AgeBand } from '@sistemazero/core/age-bands'
import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import { Botao, DuasVersoes, desde, Janela, quandoFoi } from '@sistemazero/ui/kids'
import { Dizer } from '@sistemazero/ui/kids/galeria'
import { Check, Copy, Download } from 'lucide-react'
import { useState } from 'react'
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
  aoGuardarAmbas,
  aoBaixar,
}: {
  faixa: AgeBand
  daqui: PensaBoardDocument
  deLa: PensaBoardDocument
  quando: string
  /** "Guardado na conta", ou "Guardado nesta prévia". */
  guardadoEm: string
  aoGuardarAmbas?: () => Promise<boolean>
  aoFicar: (comADaqui: boolean) => void
  aoBaixar: () => void
}) {
  const [guardando, setGuardando] = useState(false)
  const [falhou, setFalhou] = useState(false)
  async function guardarAmbas() {
    if (guardando || !aoGuardarAmbas) return
    setGuardando(true)
    setFalhou(false)
    if (!(await aoGuardarAmbas())) {
      setGuardando(false)
      setFalhou(true)
    }
  }
  const [titulo, frase] = aoGuardarAmbas
    ? [
        'Duas versões do mesmo quadro',
        'O quadro também mudou em outra tela. Escolha “Guardar as duas” para continuar na sua cópia e manter a outra edição no original.',
      ]
    : desde(faixa, 'construtor')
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
        <>
          {aoGuardarAmbas ? (
            <Botao
              papel="projeto"
              icone={Copy}
              disabled={guardando}
              onClick={() => void guardarAmbas()}
            >
              {guardando ? 'Guardando…' : 'Guardar as duas'}
            </Botao>
          ) : null}
          <Botao papel="outro" icone={Download} onClick={aoBaixar}>
            Baixar minha edição
          </Botao>
        </>
      }
    >
      {falhou ? (
        <p role="alert">
          Não consegui confirmar a cópia. Tente de novo ou baixe sua edição antes de sair.
        </p>
      ) : null}
      <DuasVersoes
        versoes={[
          {
            nome: 'Sua edição',
            apoio: `agora · ${quanto(daqui)}`,
            foto: <QuadroDeLonge document={daqui} />,
            acao: (
              <Botao
                papel={aoGuardarAmbas ? 'outro' : 'projeto'}
                disabled={guardando}
                icone={Check}
                cheio
                onClick={() => aoFicar(true)}
              >
                {aoGuardarAmbas ? 'Usar só a minha' : 'Ficar com este'}
              </Botao>
            ),
          },
          {
            nome: guardadoEm,
            apoio: `${quandoFoi(quando, { hora: true })} · ${quanto(deLa)}`,
            foto: <QuadroDeLonge document={deLa} />,
            acao: (
              <Botao
                papel="outro"
                disabled={guardando}
                icone={Check}
                cheio
                onClick={() => aoFicar(false)}
              >
                {aoGuardarAmbas ? 'Usar só a da conta' : 'Ficar com este'}
              </Botao>
            ),
          },
        ]}
      />
    </Janela>
  )
}
