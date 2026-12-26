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
import { COPY } from '../../core/copy'
import { useMoldaApp } from '../appContext'
import {
  ARQUIVOS_DO_MOLDA,
  MAXIMO_EM_MB,
  type MotivoDaRecusa,
  type Trazido,
  trazerDoArquivo,
} from './ler-arquivo'

const NADA_MUDOU = 'Nada mudou na sua lista.'

/** O título e o próximo passo de cada recusa. */
const RECUSAS: Readonly<
  Record<Exclude<MotivoDaRecusa, 'sem-espaco'>, (entraram: number) => readonly [string, string]>
> = {
  'outro-arquivo': () => [
    'Este arquivo não é do Molda',
    `Escolha um arquivo que você baixou daqui. ${NADA_MUDOU}`,
  ],
  grande: () => [
    'Este arquivo é grande demais',
    `Escolha um arquivo de até ${MAXIMO_EM_MB} MB. ${NADA_MUDOU}`,
  ],
  'mais-de-uma': () => [
    'Este arquivo tem mais de uma galeria',
    `Escolha outro arquivo que você baixou daqui. ${NADA_MUDOU}`,
  ],
  partes: (entraram) => [
    'Uma parte não entrou',
    `${entraram === 1 ? 'Entrou 1 criação' : `Entraram ${entraram} criações`}. Guarde o arquivo e confira o espaço. O que já estava aqui continua guardado.`,
  ],
  'agora-nao': () => [
    'Não deu para trazer o arquivo agora',
    `${NADA_MUDOU} Tente de novo daqui a pouco.`,
  ],
}

/** "Trazer um arquivo", do Inventor em diante: vai direto ao arquivo e conta o que aconteceu. */
export function useTrazerUmModelo({
  faixa,
  avisar,
}: {
  faixa: AgeBand
  avisar: (aviso: AvisoDaGaleria) => void
}): { trazer: () => void; trazendo: boolean; janelas: ReactNode } {
  const { gallery } = useMoldaApp()
  const [trazendo, setTrazendo] = useState(false)
  const ocupado = useRef(false)
  const [recusado, setRecusado] = useState<Extract<Trazido, { ok: false }> | null>(null)
  const { escolher, campo } = useEscolherArquivo({
    nome: 'molda-backup',
    rotulo: COPY.gallery.importJson,
    aceita: ARQUIVOS_DO_MOLDA,
    onArquivo: async (arquivo) => {
      if (ocupado.current) return
      ocupado.current = true
      setTrazendo(true)
      const veio = await trazerDoArquivo(arquivo, gallery)
      ocupado.current = false
      setTrazendo(false)
      if (veio.ok) {
        const texto = COPY.gallery.imported(veio.entraram)
        avisar({ texto, fala: texto })
      } else setRecusado(veio)
    },
  })
  const fechar = () => setRecusado(null)
  const [titulo, frase] =
    recusado && recusado.motivo !== 'sem-espaco'
      ? RECUSAS[recusado.motivo](recusado.entraram)
      : ['', '']
  return {
    trazer: escolher,
    trazendo,
    janelas: (
      <>
        {campo}
        {recusado?.motivo === 'sem-espaco' ? (
          <JanelaCheia ferramenta="molda" faixa={faixa} aoEscolher={fechar} onFechar={fechar} />
        ) : recusado ? (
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
