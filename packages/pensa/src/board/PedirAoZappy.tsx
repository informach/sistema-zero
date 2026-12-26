import { PensaBoardHelpSchema, type PensaBoardNode } from '@sistemazero/core/pensa'
import { Balao, Botao, Campo, Desenho, PainelDaFerramenta, ZappyDaCasa } from '@sistemazero/ui/kids'
import { useExploradorHost } from '@sistemazero/ui/kids/galeria/host'
import { Sparkles } from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { PensaTransport } from '../core/types'
import { TIPOS } from './tipos-de-registro'
import type { usePensaBoard } from './usePensaBoard'

interface Sugestao {
  text: string
  nodeId: string
  revision: number
}

/** A conversa com o Zappy sobre uma ideia. Ela continua aqui com o painel fechado. */
export function usePedidoAoZappy(
  transport: PensaTransport,
  board: ReturnType<typeof usePensaBoard>['board'],
) {
  const [pergunta, setPergunta] = useState('')
  const [sugestao, setSugestao] = useState<Sugestao | null>(null)
  const [pedindo, setPedindo] = useState(false)
  const [falha, setFalha] = useState<string | null>(null)
  const aqui = useRef(true)
  useEffect(() => {
    aqui.current = true
    return () => {
      aqui.current = false
    }
  }, [])
  async function pedir(nodeId: string) {
    if (!board) return
    const { id, revision } = board
    setPedindo(true)
    setFalha(null)
    setSugestao(null)
    try {
      const resposta = PensaBoardHelpSchema.parse(
        await transport.request(`/boards/${id}/help`, {
          method: 'POST',
          body: { requestId: crypto.randomUUID(), nodeId, revision, question: pergunta },
        }),
      )
      if (aqui.current) setSugestao({ text: resposta.suggestion, nodeId, revision })
    } catch (error) {
      if (aqui.current)
        setFalha(error instanceof Error ? error.message : 'A ajuda não respondeu agora.')
    } finally {
      if (aqui.current) setPedindo(false)
    }
  }
  return {
    pergunta,
    setPergunta,
    sugestao,
    pedindo,
    falha,
    pedir,
    deixarDeLado: () => setSugestao(null),
  }
}

/** "Pedir uma ideia ao Zappy": a sugestão fica separada até a criança guardar. */
export function PedirAoZappy({
  node,
  pedido,
  parada,
  revisao,
  aoGuardar,
  onFechar,
}: {
  node: PensaBoardNode
  pedido: ReturnType<typeof usePedidoAoZappy>
  /** O quadro ainda está sendo guardado: o Zappy só lê o que já está na conta. */
  parada: boolean
  revisao: number
  aoGuardar: (texto: string) => void
  onFechar: () => void
}): ReactNode {
  const { ouvir } = useExploradorHost()
  const sugestao = pedido.sugestao?.nodeId === node.id ? pedido.sugestao : null
  return (
    <PainelDaFerramenta
      titulo="Pedir uma ideia ao Zappy"
      onFechar={onFechar}
      pe={
        sugestao ? (
          <>
            <Botao
              papel="terminar"
              cheio
              disabled={parada || sugestao.revision !== revisao}
              onClick={() => {
                aoGuardar(sugestao.text)
                pedido.deixarDeLado()
              }}
            >
              Guardar como outra possibilidade
            </Botao>
            <Botao papel="outro" cheio onClick={pedido.deixarDeLado}>
              Deixar de lado
            </Botao>
          </>
        ) : undefined
      }
    >
      <Campo
        linhas={3}
        rotulo="Sua pergunta"
        value={pedido.pergunta}
        maxLength={1000}
        disabled={pedido.pedindo}
        onChange={(e) => pedido.setPergunta(e.target.value)}
      />
      <Botao
        papel="outro"
        icone={Sparkles}
        ocupado={pedido.pedindo && 'Pensando…'}
        disabled={parada || !pedido.pergunta.trim()}
        onClick={() => void pedido.pedir(node.id)}
      >
        Pedir ajuda
      </Botao>
      {pedido.falha ? (
        <p role="alert" className="kz-campo__ajuda" data-erro="">
          {pedido.falha}
        </p>
      ) : null}
      {sugestao ? (
        <div role="status">
          <Balao
            quem={<ZappyDaCasa jeito="speaking" />}
            className="pz-sugestao"
            // A resposta não é uma frase da plataforma: só a voz do aparelho a lê.
            ouvir={ouvir?.({ textos: [sugestao.text], textoLivre: true, compacto: true })}
          >
            <small>
              <Desenho icone={TIPOS.alternative.icone} traco={2.5} />
              {TIPOS.alternative.nome}
            </small>
            {sugestao.text}
          </Balao>
        </div>
      ) : null}
      <p className="kz-apoio">
        Somente o texto desta ideia e sua pergunta serão enviados. A sugestão fica separada até você
        escolher guardá-la.
      </p>
    </PainelDaFerramenta>
  )
}
