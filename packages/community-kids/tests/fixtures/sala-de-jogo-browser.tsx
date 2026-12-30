import { JanelaDoPedidoDeJogo } from '@sistemazero/member-shell/components/multiplayer-pedido'
import type { createRoomPlayer, RoomPlayerState } from '@sistemazero/studio/multiplayer-room'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { createRoot } from 'react-dom/client'
import { SalaDeJogo } from '../../src/components/kids/multiplayer/sala-de-jogo'

import {
  JanelaDaSala,
  TelaDaSala,
  TopoEstudio,
} from '../../src/components/kids/multiplayer/sala-pecas'

// Um nome sem espaços precisa caber tanto na lista de lugares como ao lado da reação.
const nome = 'PinguimDaFloresta'
const roomId = 'a0000000-0000-4000-8000-0000000000bb'
const buscar = async () =>
  Response.json({
    players: [
      { slot: 1, label: nome },
      { slot: 2, you: true },
    ],
    credit: nome,
  })

// Só a conexão e a partida são locais. O topo, os diálogos e os controles são do Kids.
const criarJogador: typeof createRoomPlayer = ({ onChange }) => {
  let state: RoomPlayerState = {
    phase: 'lobby',
    preparing: false,
    room: { roomId, generation: 1, code: 'SALA' },
    info: {
      version: 1,
      status: 'lobby',
      round: 1,
      minimumPlayers: 2,
      players: [1, 2],
      ready: [1],
      hostSlot: 1,
      you: { slot: 2, seatEpoch: 1 },
    },
    isHost: false,
    reconnecting: false,
    problem: null,
    invitation: null,
    requests: [],
    participants: [],
  }
  return {
    get state() {
      return state
    },
    enter: async () => onChange(state),
    ready() {
      if (!state.info) return
      state = {
        ...state,
        phase: 'playing',
        info: { ...state.info, status: 'running', ready: [1, 2] },
      }
      onChange(state)
    },
    start() {},
    end: async () => {},
    leave: async () => {},
    react: () => true,
    subscribeReactions: () => () => {},
  }
}

const root = document.getElementById('root')
if (!root) throw new Error('Raiz ausente')
const pedido = new URLSearchParams(location.search).get('pedido')
createRoot(root).render(
  <PecasDoKids>
    {pedido === 'convite' ? (
      <TelaDaSala topo={<TopoEstudio titulo="Convite" />}>
        <JanelaDaSala modal={false} titulo="Convite" icone={null}>
          <div className="h-[35rem]">Conteúdo alto</div>
          <a href="#voltar">Agora não</a>
        </JanelaDaSala>
      </TelaDaSala>
    ) : pedido === 'esperando-responsavel' ||
      pedido === 'esperando-sala' ||
      pedido === 'nao-deu' ? (
      <JanelaDoPedidoDeJogo
        janela={pedido}
        onBotao={() => {
          root.dataset.acionado = 'sim'
        }}
      />
    ) : (
      <SalaDeJogo roomId={roomId} generation={1} buscar={buscar} criarJogador={criarJogador} />
    )}
  </PecasDoKids>,
)
