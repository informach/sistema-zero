import type { AgeBand } from '@sistemazero/core/age-bands'
import { Botao } from '@sistemazero/ui/kids'
import {
  type AvisoDaGaleria,
  JanelaCheia,
  JanelaDoZappy,
  useEscolherArquivo,
} from '@sistemazero/ui/kids/galeria'
import { FolderOpen } from 'lucide-react'
import { type ReactNode, useRef, useState } from 'react'
import { usePintaApp } from '../appContext'
import {
  ARQUIVOS_DO_PINTA,
  MAXIMO_EM_MB,
  type MotivoDaRecusa,
  trazerDoArquivo,
} from './ler-arquivo'

const NADA_MUDOU = 'Nada mudou na sua lista.'

/** O título e o próximo passo de cada recusa. */
const RECUSAS: Readonly<
  Record<Exclude<MotivoDaRecusa, 'sem-espaco'>, readonly [titulo: string, frase: string]>
> = {
  'outro-arquivo': [
    'Este arquivo não é do Pinta',
    `Escolha um arquivo que você baixou daqui. ${NADA_MUDOU}`,
  ],
  grande: [
    'Este arquivo é grande demais',
    `Escolha um arquivo de até ${MAXIMO_EM_MB} MB. ${NADA_MUDOU}`,
  ],
  'mais-de-uma': [
    'Este arquivo tem mais de uma galeria',
    `Escolha outro arquivo que você baixou daqui. ${NADA_MUDOU}`,
  ],
  'sem-pecas': [
    'Faltam as peças deste mapa',
    `Escolha um arquivo que tenha o mapa e as peças dele. ${NADA_MUDOU}`,
  ],
  'agora-nao': [
    'Não deu para trazer o arquivo agora',
    `${NADA_MUDOU} Tente de novo daqui a pouco.`,
  ],
}

/** "Trazer um arquivo", do Inventor em diante: vai direto ao arquivo e conta o que aconteceu. */
export function useTrazerUmDesenho({
  faixa,
  avisar,
}: {
  faixa: AgeBand
  avisar: (aviso: AvisoDaGaleria) => void
}): { trazer: () => void; trazendo: boolean; janelas: ReactNode } {
  const { gallery, persistence } = usePintaApp()
  const [trazendo, setTrazendo] = useState(false)
  const ocupado = useRef(false)
  const [motivo, setMotivo] = useState<MotivoDaRecusa | null>(null)
  const { escolher, campo } = useEscolherArquivo({
    nome: 'pinta-backup',
    rotulo: 'Trazer um arquivo',
    aceita: ARQUIVOS_DO_PINTA,
    onArquivo: async (arquivo) => {
      if (ocupado.current) return
      ocupado.current = true
      setTrazendo(true)
      const veio = await trazerDoArquivo(arquivo, gallery, persistence)
      ocupado.current = false
      setTrazendo(false)
      if (veio.ok) avisar({ texto: veio.texto, fala: veio.texto })
      else setMotivo(veio.motivo)
    },
  })
  const fechar = () => setMotivo(null)
  const [titulo, frase] = motivo && motivo !== 'sem-espaco' ? RECUSAS[motivo] : ['', '']
  return {
    trazer: escolher,
    trazendo,
    janelas: (
      <>
        {campo}
        {motivo === 'sem-espaco' ? (
          <JanelaCheia ferramenta="pinta" faixa={faixa} aoEscolher={fechar} onFechar={fechar} />
        ) : motivo ? (
          <JanelaDoZappy
            titulo={titulo}
            frase={frase}
            alerta
            onFechar={fechar}
            acoes={(sair) => (
              <>
                <Botao
                  papel="denovo"
                  grande
                  icone={FolderOpen}
                  onClick={() => {
                    fechar()
                    escolher()
                  }}
                >
                  Escolher outro
                </Botao>
                <Botao papel="outro" grande onClick={sair}>
                  Agora não
                </Botao>
              </>
            )}
          />
        ) : null}
      </>
    ),
  }
}
