'use client'

import {
  BookOpen,
  Camera,
  CameraOff,
  Hand,
  LifeBuoy,
  type LucideIcon,
  MessageCircle,
  Mic,
  MicOff,
  Monitor,
  MonitorOff,
} from 'lucide-react'
import { type ComponentPropsWithoutRef, useEffect, useRef, useState } from 'react'
import { canShareLiveTab } from '../../../lib/live/device-errors'
import { LIVE_CAMERA_EFFECTS, type LiveCameraEffect } from '../../../lib/live/media-camera-effects'
import {
  Botao,
  Cartao,
  Contagem,
  type CorDeFuncao,
  Escolhas,
  ItemDoMenu,
  Janela,
  Ladrilho,
} from '../../kids'
import { type LiveMedia, Stream } from '../live-media-panel'
import { microphoneHint, teacherNameOf } from '../sala'
import type { PropsDosControles } from '../telas-da-sala'
import { useAlturaDaBarra, usePreviaDaCamera } from '../use-sala'

/**
 * A barra da chamada, no pé da sala: cada controle tem o desenho e o nome escrito. O que está ligado
 * fica verde.
 */
export function Controles({
  room,
  onsite,
  media,
  busy,
  stale,
  perform,
  deviceId,
  panel,
  unread,
  onPanel,
}: PropsDosControles) {
  const self = media.self
  const pode = room.occurrence?.state === 'live' && room.supervision === 'present' && !stale
  const [cameraAberta, setCameraAberta] = useState(false)
  const [mostraATela, setMostraATela] = useState(false)
  useEffect(() => setMostraATela(!onsite && canShareLiveTab()), [onsite])
  const barra = useRef<HTMLDivElement>(null)
  useAlturaDaBarra(barra)
  const { microphone, camera, screen } = media.local
  const pedir = (kind: 'hand' | 'help', raised: boolean) =>
    void perform('requests', { deviceId, kind, raised })
  return (
    // `-mb-2`: a barra encosta no rodapé da aula (o tema soma meio rem embaixo dela).
    <div ref={barra} className="sz-live-controls fixed inset-x-0 z-30 -mb-2" data-live-controls>
      <Aviso room={room} media={media} onsite={onsite} />
      <nav
        aria-label="Controles da sala"
        className="kz-menu kz-menu--barra flex justify-center px-0.5 py-1 sm:gap-3 sm:px-1"
      >
        {onsite ? null : (
          <>
            <Controle
              icone={microphone ? Mic : MicOff}
              cor={microphone ? 'verde' : 'cinza'}
              nome="Microfone"
              curto="Mic."
              aria-label={microphone ? 'Desligar o microfone' : 'Ligar o microfone'}
              aria-pressed={Boolean(microphone)}
              disabled={busy || media.busy || !media.microphoneAllowed}
              onClick={() => void media.toggle('microphone')}
            />
            <Controle
              icone={camera ? Camera : CameraOff}
              cor={camera ? 'verde' : 'cinza'}
              nome="Câmera"
              aria-label={camera ? 'Desligar a câmera' : 'Ligar a câmera'}
              aria-pressed={Boolean(camera)}
              disabled={busy || media.busy || (!camera && !media.cameraAllowed)}
              onClick={() => (camera ? media.stop('camera') : setCameraAberta(true))}
            />
            <Controle
              data-live-target="room-hand"
              icone={Hand}
              cor={self?.handAt ? 'verde' : 'azul'}
              nome={self?.handAt ? 'Baixar a mão' : 'Quero falar'}
              aria-pressed={Boolean(self?.handAt)}
              disabled={!pode || busy}
              onClick={() => pedir('hand', !self?.handAt)}
            />
          </>
        )}
        <Controle
          data-live-target="room-help"
          icone={LifeBuoy}
          cor={self?.helpAt ? 'verde' : 'amarelo'}
          nome={self?.helpAt ? 'Já consegui' : 'Pedir ajuda'}
          aria-pressed={Boolean(self?.helpAt)}
          disabled={!pode || busy}
          onClick={() => pedir('help', !self?.helpAt)}
        />
        {mostraATela ? (
          <Controle
            icone={screen ? MonitorOff : Monitor}
            cor={screen ? 'verde' : 'cinza'}
            nome={screen ? 'Parar de mostrar' : 'Mostrar tela'}
            aria-label={
              screen ? 'Parar de mostrar minha tela' : 'Mostrar tela a quem conduz a turma'
            }
            aria-pressed={Boolean(screen)}
            disabled={busy || media.busy || !media.available}
            onClick={() => void media.toggle('screen')}
          />
        ) : null}
        <Controle
          icone={MessageCircle}
          cor="azul"
          nome="Conversa"
          curto="Chat"
          aria-label={
            unread
              ? `Conversa da turma, ${unread} ${unread === 1 ? 'mensagem nova' : 'mensagens novas'}`
              : 'Conversa da turma'
          }
          novas={unread}
          aria-expanded={panel === 'chat'}
          onClick={() => onPanel(panel === 'chat' ? null : 'chat')}
        />
        <Controle
          icone={BookOpen}
          cor="cinza"
          nome="Materiais"
          curto="Itens"
          aria-expanded={panel === 'materials'}
          onClick={() => onPanel(panel === 'materials' ? null : 'materials')}
        />
      </nav>
      {cameraAberta ? <SuaCamera media={media} onFechar={() => setCameraAberta(false)} /> : null}
    </div>
  )
}

function Controle({
  icone,
  cor,
  nome,
  curto,
  novas = 0,
  ...resto
}: {
  icone: LucideIcon
  cor: CorDeFuncao
  nome: string
  curto?: string
  /** As mensagens que chegaram com a conversa fechada. */
  novas?: number
} & Omit<ComponentPropsWithoutRef<'button'>, 'children' | 'className'>) {
  return (
    <ItemDoMenu
      aria-label={nome}
      {...resto}
      como="button"
      className="sm:max-w-28"
      figura={
        <span className="relative">
          <Ladrilho icone={icone} cor={cor} />
          <span className="absolute -top-2 -right-3">
            <Contagem quantos={novas} />
          </span>
        </span>
      }
    >
      {curto ? (
        <>
          <span className="max-[22.5rem]:hidden">{nome}</span>
          <span className="min-[22.5rem]:hidden">{curto}</span>
        </>
      ) : (
        nome
      )}
    </ItemDoMenu>
  )
}

/** Uma frase em cima da barra: é a sua vez, por que o microfone está fechado, o pedido chegou. */
function Aviso({ room, media, onsite }: Pick<PropsDosControles, 'room' | 'media' | 'onsite'>) {
  const quem = teacherNameOf(room)
  const microfone = onsite ? null : microphoneHint(room, media)
  const frases = [
    media.local.screen ? `${quem ?? 'Quem conduz a turma'} está vendo esta aba.` : null,
    media.self?.helpAt ? `Seu pedido de ajuda chegou para ${quem ?? 'quem conduz a turma'}.` : null,
    microfone,
  ].filter(Boolean)
  if (!frases.length) return null
  const vez = microfone === 'É a sua vez de falar!'
  return (
    <div role="status" className="mb-2 flex justify-center px-3">
      <Cartao className="flex w-fit items-center gap-3 px-4 py-2 font-extrabold">
        <Ladrilho
          icone={vez ? Hand : media.self?.helpAt ? LifeBuoy : media.local.screen ? Monitor : Mic}
          cor={vez ? 'verde' : media.self?.helpAt ? 'amarelo' : 'azul'}
        />
        <span>{frases.join(' ')}</span>
      </Cartao>
    </div>
  )
}

/** "Só você está vendo": o fundo é escolhido antes de a turma ver a câmera. */
function SuaCamera({ media, onFechar }: { media: LiveMedia; onFechar(): void }) {
  const { preview, problem, sending, send } = usePreviaDaCamera(true, media, onFechar)
  return (
    <Janela
      titulo="Sua câmera"
      frase="Só você está vendo. Escolha o fundo e, quando quiser, mostre para a turma."
      ouvir={null}
      largura="larga"
      onFechar={onFechar}
      acoes={(fechar) => (
        <>
          <Botao
            papel="seguir"
            icone={Camera}
            disabled={!preview}
            ocupado={sending && 'Mostrando'}
            onClick={() => void send()}
          >
            Mostrar para a turma
          </Botao>
          <Botao papel="outro" onClick={fechar}>
            Agora não
          </Botao>
        </>
      )}
    >
      <div className="aspect-video w-full overflow-hidden rounded-(--fx-raio) bg-(--menu)">
        {preview ? (
          <Stream
            bare
            muted
            stream={preview}
            title="Prévia da sua câmera"
            className="size-full object-cover"
          />
        ) : (
          <p
            role="status"
            className="m-0 grid size-full place-items-center p-4 text-center font-extrabold text-white"
          >
            {problem ?? 'Abrindo a câmera.'}
          </p>
        )}
      </div>
      <Escolhas
        rotulo="Fundo"
        ladoALado
        opcoes={LIVE_CAMERA_EFFECTS.map(({ value, label }) => ({ id: value, texto: label }))}
        escolhidas={[media.cameraEffect]}
        onEscolher={(id) => media.setCameraEffect(id as 'none' | LiveCameraEffect)}
      />
    </Janela>
  )
}
