import { Botao, Linha, Lista } from '@sistemazero/ui/kids'
import { JanelaDeTrazer, JanelaDoZappy, useEscolherArquivo } from '@sistemazero/ui/kids/galeria'
import { FolderOpen, Lightbulb, Play } from 'lucide-react'
import { type ReactNode, useRef, useState } from 'react'
import type {
  ImportProjectFileOptions,
  ProjetoTrazido,
} from '../../components/projects/importProjectFile'
import type { ImportRefusal } from '../../components/projects/importRefusal'
import { captureProjectStorageScope } from '../../state/projectStorageRuntime'
import { useSharedT } from '../../studio/shared-i18n'

const NADA_MUDOU = { crianca: 'Nada mudou nos seus jogos.', jovem: 'Nada mudou na sua lista.' }

/** O título e o próximo passo de cada recusa: com um adulto até o Explorador, sozinho depois. */
const RECUSAS: Readonly<Record<ImportRefusal, { titulo: string; crianca: string; jovem: string }>> =
  {
    'outro-arquivo': {
      titulo: 'Este arquivo não é um jogo do Estúdio',
      crianca: `${NADA_MUDOU.crianca} Peça para um adulto procurar o arquivo certo.`,
      jovem: `Escolha um arquivo que você baixou daqui. ${NADA_MUDOU.jovem}`,
    },
    'mais-novo': {
      titulo: 'Este jogo foi feito numa versão mais nova',
      crianca: 'Atualize a página e tente trazer de novo.',
      jovem: `Atualize a página e tente de novo. ${NADA_MUDOU.jovem}`,
    },
    grande: {
      titulo: 'Este arquivo é grande demais',
      crianca: `${NADA_MUDOU.crianca} Chame um adulto para ajudar.`,
      jovem: NADA_MUDOU.jovem,
    },
    blocos: {
      titulo: 'Falta uma parte deste arquivo',
      crianca: `${NADA_MUDOU.crianca} Peça para um adulto baixar o jogo de novo.`,
      jovem: `Ele usa blocos que o Estúdio daqui ainda não conhece. ${NADA_MUDOU.jovem}`,
    },
    partes: {
      titulo: 'Falta uma parte deste arquivo',
      crianca: `${NADA_MUDOU.crianca} Peça para um adulto baixar o jogo de novo.`,
      jovem: `Ele tem partes que o Estúdio daqui ainda não sabe abrir. ${NADA_MUDOU.jovem}`,
    },
    'agora-nao': {
      titulo: 'Não deu para trazer o jogo agora',
      crianca: `${NADA_MUDOU.crianca} Confira a internet e tente de novo.`,
      jovem: `${NADA_MUDOU.jovem} Tente de novo daqui a pouco.`,
    },
  }

/** O direito de trazer cada tipo de jogo, conferido pelo host a cada passo. */
export type QuemPodeTrazer = ReturnType<ImportProjectFileOptions['authority']> &
  Pick<ImportProjectFileOptions, 'allowedExtensions'>

/**
 * Trazer um jogo de um arquivo. Até o Explorador abre uma janela (soltar ou escolher, com um adulto);
 * depois, vai direto ao arquivo. O que ficou de fora é contado antes de o jogo abrir.
 */
export function useTrazerUmJogo({
  crianca,
  quemPode,
  aoChegar,
  fotoDoJogo,
  aoAbrir,
}: {
  crianca: boolean
  quemPode: QuemPodeTrazer
  aoChegar: (id: string) => void
  fotoDoJogo?: (id: string) => ReactNode
  aoAbrir: (id: string) => void
}): { trazer: () => void; janelas: ReactNode } {
  const t = useSharedT()
  const direito = useRef(quemPode)
  direito.current = quemPode
  const [aberta, setAberta] = useState(false)
  const [resultado, setResultado] = useState<ProjetoTrazido | null>(null)

  const abrir = (id: string) => {
    setResultado(null)
    // O jogo já foi gravado: um tropeço ao abrir não é recusa do arquivo.
    try {
      aoAbrir(id)
    } catch (erro) {
      console.warn('[studio] o jogo chegou, mas não abriu', erro)
    }
  }
  const receber = async (arquivo: File) => {
    // O escopo é lido antes da carga: trocar de conta no meio não grava no lugar errado.
    const scope = captureProjectStorageScope()
    let veio: ProjetoTrazido | null
    try {
      const { importProjectFile } = await import('../../components/projects/importProjectFile')
      veio = await importProjectFile(arquivo, {
        scope,
        authority: () => direito.current,
        allowedExtensions: direito.current.allowedExtensions,
        t,
      })
    } catch (erro) {
      console.warn('[studio] importação não carregou', erro)
      veio = { refused: 'agora-nao' }
    }
    // Sem resposta, a conta ou o direito mudou no meio: nada foi gravado e não há o que dizer.
    if (!veio) return
    setAberta(false)
    if ('projectId' in veio) {
      aoChegar(veio.projectId)
      if (!crianca && !veio.warnings.length) return abrir(veio.projectId)
    }
    setResultado(veio)
  }
  const { escolher, campo } = useEscolherArquivo({
    nome: 'project-import-file',
    rotulo: 'Trazer um jogo de um arquivo',
    aceita: 'application/json,.json',
    onArquivo: (arquivo) => void receber(arquivo),
  })
  const recusa = resultado && 'refused' in resultado ? RECUSAS[resultado.refused] : null
  return {
    trazer: crianca ? () => setAberta(true) : escolher,
    janelas: (
      <>
        {campo}
        {aberta ? (
          <JanelaDeTrazer
            titulo="Trazer um jogo"
            frase="Ele precisa ser um arquivo do Estúdio. Peça para um adulto ficar junto."
            escolher={escolher}
            onArquivo={(arquivo) => void receber(arquivo)}
            onFechar={() => setAberta(false)}
          />
        ) : null}
        {resultado && 'projectId' in resultado ? (
          <JanelaDoZappy
            titulo="O jogo chegou!"
            foto={fotoDoJogo?.(resultado.projectId)}
            somenteFoto
            frase={`Ele está nos seus jogos.${resultado.warnings.length ? ' Veja o que ficou de fora:' : ''}`}
            jeito="happy"
            onFechar={() => setResultado(null)}
            acoes={(fechar) => (
              <>
                <Botao
                  papel="seguir"
                  grande
                  icone={Play}
                  onClick={() => abrir(resultado.projectId)}
                >
                  Abrir o jogo
                </Botao>
                <Botao papel="outro" grande onClick={fechar}>
                  Ver depois
                </Botao>
              </>
            )}
          >
            {resultado.warnings.length ? (
              <Lista juntas>
                {resultado.warnings.map((aviso) => (
                  <Linha key={aviso} icone={Lightbulb} cor="amarelo" nome={aviso} />
                ))}
              </Lista>
            ) : null}
          </JanelaDoZappy>
        ) : null}
        {recusa ? (
          <JanelaDoZappy
            titulo={recusa.titulo}
            frase={crianca ? recusa.crianca : recusa.jovem}
            alerta
            onFechar={() => setResultado(null)}
            acoes={(fechar) => (
              <>
                <Botao
                  papel="denovo"
                  grande
                  icone={FolderOpen}
                  onClick={() => {
                    setResultado(null)
                    if (crianca) setAberta(true)
                    else escolher()
                  }}
                >
                  Escolher outro
                </Botao>
                <Botao papel="outro" grande onClick={fechar}>
                  {crianca ? 'Voltar aos jogos' : 'Agora não'}
                </Botao>
              </>
            )}
          />
        ) : null}
      </>
    ),
  }
}
