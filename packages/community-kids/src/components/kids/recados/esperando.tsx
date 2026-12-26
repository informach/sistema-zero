'use client'

import {
  AvisoDeFalha,
  Botao,
  Cartao,
  Ladrilho,
  Lista,
} from '@sistemazero/member-shell/components/kids'
import { Cloud, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/api'
import { OuvirTexto } from '../convivio/quem-fez'
import { useCrianca } from '../moldura/faixa'
import { NaoAbriu } from '../moldura/nao-abriu'
import { Parte } from '../moldura/parte'
import type { PedidoDeAjuda, RespostaDoPedido } from './pedido'

const NAO_FOI = 'Não foi ainda. Está guardado aqui.'
type Aviso = { falha: boolean; texto: string } | null

/** Os pedidos que o servidor guardou e ainda não entregou à equipe. */
export function usePedidosGuardados() {
  const router = useRouter()
  const [pedidos, setPedidos] = useState<readonly PedidoDeAjuda[]>([])
  const [mudando, setMudando] = useState<string | null>(null)
  const [aviso, setAviso] = useState<Aviso>(null)
  const [naoVieram, setNaoVieram] = useState(false)
  const ler = useCallback(async () => {
    try {
      const pagina = await apiGet<{ requests: PedidoDeAjuda[] }>('/api/members/help-requests')
      setPedidos(
        pagina.requests.filter(({ state }) => state === 'route_pending' || state === 'delivering'),
      )
      setNaoVieram(false)
    } catch {
      setNaoVieram(true)
    }
  }, [])
  useEffect(() => {
    void ler()
  }, [ler])

  async function mudar(pedido: PedidoDeAjuda, acao: 'retry' | 'cancel') {
    if (mudando) return
    setMudando(pedido.id)
    setAviso(null)
    try {
      const { state } = await apiSend<RespostaDoPedido>(
        `/api/members/help-requests/${pedido.id}/${acao}`,
        'POST',
        { expectedVersion: pedido.version },
      )
      const texto =
        state === 'delivered'
          ? 'Seu pedido foi! A equipe responde aqui em Recados.'
          : acao === 'cancel'
            ? 'Pronto, não vai ser enviado.'
            : NAO_FOI
      setAviso({ falha: false, texto })
      if (state === 'delivered') router.refresh()
    } catch {
      setAviso({ falha: true, texto: 'Não deu agora. O pedido continua guardado aqui.' })
    }
    setMudando(null)
    await ler()
  }
  return { pedidos, mudando, aviso, naoVieram, ler, mudar }
}

/** "Esperando para enviar": o que a pessoa pediu fica no alto até ir. */
export function PedidosEsperando({
  pedidos,
  mudando,
  aviso,
  naoVieram,
  ler,
  mudar,
}: ReturnType<typeof usePedidosGuardados>) {
  const crianca = useCrianca()
  if (naoVieram)
    return (
      <NaoAbriu
        titulo="Seus pedidos guardados não vieram agora"
        frase="Eles continuam guardados."
        tentarDeNovo={() => void ler()}
      />
    )
  if (pedidos.length === 0 && !aviso) return null
  return (
    <Parte
      id="recados-esperando"
      titulo="Esperando para enviar"
      ouvir={crianca ? ['Esperando para enviar.', NAO_FOI] : null}
    >
      {aviso?.falha ? <AvisoDeFalha>{aviso.texto}</AvisoDeFalha> : null}
      {aviso && !aviso.falha ? (
        <Cartao>
          <p role="status" className="m-0">
            {aviso.texto}
          </p>
        </Cartao>
      ) : null}
      <Lista>
        {pedidos.map((pedido) => {
          const texto = pedido.body?.trim() || pedido.title
          return (
            <Cartao
              key={pedido.id}
              como="li"
              className="flex flex-wrap items-center gap-[calc(var(--fx-vao)*.6)]"
            >
              <Ladrilho icone={Cloud} cor="laranja" />
              <div className="min-w-0 flex-[1_1_14rem]">
                <p className="kz-nome m-0 line-clamp-2 [overflow-wrap:anywhere]">“{texto}”</p>
                <p className="kz-apoio m-0">
                  {pedido.state === 'delivering' ? 'Enviando' : NAO_FOI}
                </p>
              </div>
              {crianca ? <OuvirTexto texto={texto} rotulo="Ouvir o pedido" /> : null}
              {pedido.state === 'route_pending' ? (
                <div className="flex flex-wrap gap-3">
                  <Botao
                    papel="denovo"
                    disabled={mudando !== null}
                    ocupado={mudando === pedido.id && 'Enviando'}
                    onClick={() => void mudar(pedido, 'retry')}
                  >
                    Enviar de novo
                  </Botao>
                  <Botao
                    papel="outro"
                    icone={X}
                    disabled={mudando !== null}
                    onClick={() => void mudar(pedido, 'cancel')}
                  >
                    Não enviar
                  </Botao>
                </div>
              ) : null}
            </Cartao>
          )
        })}
      </Lista>
    </Parte>
  )
}
