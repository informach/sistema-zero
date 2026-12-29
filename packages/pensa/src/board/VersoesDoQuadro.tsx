import {
  type PensaBoardDocument,
  type PensaBoardHistory,
  pensaBoardThumb,
} from '@sistemazero/core/pensa'
import { Botao, Escolhas, EsperaCurta, PainelDaFerramenta, quandoFoi } from '@sistemazero/ui/kids'
import { History, Undo2 } from 'lucide-react'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { contagem } from './tipos-de-registro'
import type { usePensaBoard } from './usePensaBoard'

/** O quadro visto de longe: só a forma dele, sem as palavras. */
export function QuadroDeLonge({ document }: { document: PensaBoardDocument }) {
  const miniatura = pensaBoardThumb(document)
  return miniatura ? <img className="pz-de-longe" src={miniatura} alt="" /> : null
}

/**
 * "Versões guardadas": as últimas gravações, a comparação com o quadro de agora e a volta. O botão
 * de voltar vem separado, porque ele fica no pé do painel ou da janela.
 */
export function useVersoesDoQuadro({
  agora,
  parada,
  listar,
  ler,
  aoVoltar,
}: {
  agora: PensaBoardDocument
  parada: boolean
  listar: () => Promise<PensaBoardHistory>
  ler: (revisao: number) => Promise<PensaBoardDocument>
  aoVoltar: (document: PensaBoardDocument) => void
}): { lista: ReactNode; voltar: ReactNode } {
  const [versoes, setVersoes] = useState<PensaBoardHistory | 'falhou' | null>(null)
  const [escolhida, setEscolhida] = useState<{
    revisao: number
    documento: PensaBoardDocument | 'falhou' | null
  } | null>(null)
  const aqui = useRef(true)
  const daVez = useRef({ listar, ler })
  daVez.current = { listar, ler }
  const buscar = useCallback(() => {
    setVersoes(null)
    daVez.current.listar().then(
      (lista) => aqui.current && setVersoes(lista),
      () => aqui.current && setVersoes('falhou'),
    )
  }, [])
  useEffect(() => {
    aqui.current = true
    buscar()
    return () => {
      aqui.current = false
    }
  }, [buscar])
  const escolher = (id: string) => {
    const revisao = Number(id)
    setEscolhida({ revisao, documento: null })
    const chegou = (documento: PensaBoardDocument | 'falhou') =>
      aqui.current &&
      setEscolhida((antes) => (antes?.revisao === revisao ? { revisao, documento } : antes))
    daVez.current.ler(revisao).then(chegou, () => chegou('falhou'))
  }
  const documento = escolhida?.documento
  const pronto = documento && documento !== 'falhou' ? documento : null
  const linha =
    versoes && versoes !== 'falhou'
      ? versoes.find((versao) => versao.revision === escolhida?.revisao)
      : undefined
  return {
    lista: (
      <>
        <p className="kz-apoio">As últimas 20 gravações ficam aqui. Voltar cria uma nova versão.</p>
        {versoes === null ? (
          <EsperaCurta>Procurando as versões</EsperaCurta>
        ) : versoes === 'falhou' ? (
          <div role="alert" className="pz-falhou">
            <p>As versões não abriram agora.</p>
            <Botao papel="denovo" onClick={buscar}>
              Tentar de novo
            </Botao>
          </div>
        ) : versoes.length ? (
          <Escolhas
            rotulo="Versões guardadas"
            emLinha
            colunas={1}
            escolhidas={escolhida ? [String(escolhida.revisao)] : []}
            onEscolher={escolher}
            opcoes={versoes.map(({ revision, updatedAt }) => ({
              id: String(revision),
              texto: `Versão ${revision}`,
              frase: quandoFoi(updatedAt, { hora: true }),
              figura: { icone: History, cor: 'azul' as const },
            }))}
          />
        ) : (
          <p className="kz-apoio">Ainda não há versões guardadas.</p>
        )}
        {escolhida ? (
          <div role="status" className="pz-versao">
            <b>{pronto?.title ?? `Versão ${escolhida.revisao}`}</b>
            {linha ? <span>{contagem(linha.nodeCount, linha.linkCount)}.</span> : null}
            <span>Agora: {contagem(agora.nodes.length, agora.links.length)}.</span>
            {pronto ? <QuadroDeLonge document={pronto} /> : null}
            {documento === 'falhou' ? <span>Esta versão não abriu agora.</span> : null}
          </div>
        ) : null}
      </>
    ),
    voltar: (
      <Botao
        papel="denovo"
        icone={Undo2}
        cheio
        disabled={parada || !pronto}
        onClick={() => pronto && aoVoltar(pronto)}
      >
        Voltar a esta versão
      </Botao>
    ),
  }
}

/** "Versões", no painel da ferramenta. */
export function PainelDasVersoes({
  estado,
  agora,
  parada,
  aoVoltar,
  onFechar,
}: {
  estado: ReturnType<typeof usePensaBoard>
  agora: PensaBoardDocument
  parada: boolean
  aoVoltar: (document: PensaBoardDocument) => void
  onFechar: () => void
}) {
  const { lista, voltar } = useVersoesDoQuadro({ ...versoesDe(estado), agora, parada, aoVoltar })
  return (
    <PainelDaFerramenta titulo="Versões guardadas" onFechar={onFechar} pe={voltar}>
      {lista}
    </PainelDaFerramenta>
  )
}

/** De onde vêm as versões do quadro aberto. O que nunca foi guardado não tem nenhuma. */
export const versoesDe = (estado: ReturnType<typeof usePensaBoard>) => ({
  listar: async () => (estado.board?.revision ? estado.history() : []),
  ler: async (revisao: number) => (await estado.version(revisao)).document,
})
