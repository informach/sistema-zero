import { type PensaBoardDocument, PensaBoardDocumentSchema } from '@sistemazero/core/pensa'
import { Botao, useChamarAdulto } from '@sistemazero/ui/kids'
import { JanelaDeTrazer, JanelaDoZappy, useEscolherArquivo } from '@sistemazero/ui/kids/galeria'
import { FolderOpen } from 'lucide-react'
import { type ReactNode, useState } from 'react'

/** O maior arquivo de quadro que o Pensa lê. */
const MAXIMO = 2_100_000

type Janela = 'escolher' | 'outro-arquivo' | 'grande'

/**
 * "Abrir cópia de um quadro": até o Explorador, numa janela e com um adulto por perto; do Construtor
 * em diante, direto no arquivo.
 */
export function useTrazerUmaIdeia({
  crianca,
  aoTrazer,
}: {
  crianca: boolean
  aoTrazer: (quadro: PensaBoardDocument) => void
}): { trazer: () => void; janelas: ReactNode } {
  const [janela, setJanela] = useState<Janela | null>(null)
  const chamarAdulto = useChamarAdulto()
  const ler = async (arquivo: File) => {
    if (arquivo.size > MAXIMO) {
      setJanela('grande')
      return
    }
    let quadro: PensaBoardDocument
    try {
      quadro = PensaBoardDocumentSchema.parse(JSON.parse(await arquivo.text()))
    } catch {
      setJanela('outro-arquivo')
      return
    }
    setJanela(null)
    aoTrazer(quadro)
  }
  const { escolher, campo } = useEscolherArquivo({
    nome: 'pensa-quadro',
    rotulo: crianca ? 'Arquivo da ideia' : 'Abrir cópia de um quadro',
    aceita: 'application/json,.json',
    onArquivo: (arquivo) => void ler(arquivo),
  })
  const fechar = () => setJanela(null)
  const continuam = crianca ? 'Suas ideias continuam iguais.' : 'Nada mudou na sua lista.'
  return {
    trazer: crianca ? () => setJanela('escolher') : escolher,
    janelas: (
      <>
        {campo}
        {janela === 'escolher' ? (
          <JanelaDeTrazer
            titulo="Trazer uma ideia"
            frase="Ela precisa ser uma cópia feita no Pensa. Peça para um adulto ficar junto."
            escolher={escolher}
            onArquivo={(arquivo) => void ler(arquivo)}
            onFechar={fechar}
          />
        ) : janela ? (
          <JanelaDoZappy
            alerta
            titulo={
              janela === 'grande'
                ? 'Este arquivo é grande demais'
                : crianca
                  ? 'Este arquivo não é uma ideia do Pensa'
                  : 'Este arquivo não é um quadro do Pensa'
            }
            frase={
              janela === 'grande'
                ? `Escolha um quadro de até 2 MB. ${continuam}`
                : crianca
                  ? `${continuam} Chame um adulto para achar o arquivo certo.`
                  : `Escolha um arquivo que você baixou daqui. ${continuam}`
            }
            onFechar={fechar}
            acoes={(sair) => (
              <>
                <Botao papel="denovo" grande icone={FolderOpen} onClick={escolher}>
                  Escolher outro
                </Botao>
                {(crianca && chamarAdulto?.({})) || (
                  <Botao papel="outro" grande onClick={sair}>
                    Agora não
                  </Botao>
                )}
              </>
            )}
          />
        ) : null}
      </>
    ),
  }
}
