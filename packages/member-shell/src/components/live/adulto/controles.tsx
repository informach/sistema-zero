import { Button, Dialog } from '@sistemazero/ui'
import {
  Camera,
  CameraOff,
  Hand,
  LifeBuoy,
  MessageCircle,
  Mic,
  MicOff,
  MonitorUp,
  Paperclip,
} from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { canShareLiveTab } from '../../../lib/live/device-errors'
import { LIVE_CAMERA_EFFECTS, type LiveCameraEffect } from '../../../lib/live/media-camera-effects'
import { type LiveMedia, Stream } from '../live-media-panel'
import { microphoneHint, teacherNameOf } from '../sala'
import type { PropsDosControles } from '../telas-da-sala'
import { useAlturaDaBarra, usePreviaDaCamera } from '../use-sala'

/** A barra da chamada: microfone, câmera, falar, ajuda, tela, conversa e materiais. */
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
  const canInteract = room.occurrence?.state === 'live' && room.supervision === 'present' && !stale
  const hint = onsite ? null : microphoneHint(room, media)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [shareSupported, setShareSupported] = useState(false)
  useEffect(() => setShareSupported(!onsite && canShareLiveTab()), [onsite])
  const turn = hint === 'É a sua vez de falar!'
  const who = teacherNameOf(room)
  // O pedido de ajuda tem retorno: enquanto ele está aceso, a barra diz que ele chegou.
  const helpNote = self?.helpAt
    ? `Seu pedido de ajuda chegou para ${who ?? 'quem conduz a turma'}.`
    : null
  const bar = useRef<HTMLDivElement>(null)
  useAlturaDaBarra(bar)
  return (
    <div
      ref={bar}
      className="sz-live-controls fixed inset-x-3 bottom-[calc(var(--sz-lesson-nav-height,0px)+0.5rem)] z-30 mx-auto max-w-5xl"
      data-live-controls
    >
      {hint || media.local.screen || helpNote ? (
        <p
          role="status"
          aria-live="polite"
          className={`mx-auto mb-2 w-fit rounded-full px-4 py-1.5 text-center font-bold text-sm shadow ${turn ? 'bg-[var(--aviso-tint,#fde68a)] text-[var(--aviso-texto,#1f2937)]' : 'bg-card text-foreground'}`}
        >
          {media.local.screen ? `${who ?? 'Quem conduz a turma'} está vendo esta aba. ` : ''}
          {helpNote ? `${helpNote} ` : ''}
          {hint ?? ''}
        </p>
      ) : null}
      <nav
        aria-label="Controles da sala"
        className="grid grid-cols-3 items-center gap-1 rounded-[1.25rem] border bg-card/95 p-1.5 shadow-xl backdrop-blur sm:flex sm:flex-wrap sm:justify-center sm:gap-2 sm:p-2.5"
      >
        {onsite ? null : (
          <>
            <BarButton
              active={Boolean(media.local.microphone)}
              disabled={busy || media.busy || !media.microphoneAllowed}
              onClick={() => void media.toggle('microphone')}
              icon={
                media.local.microphone ? <Mic className="size-5" /> : <MicOff className="size-5" />
              }
              label={media.local.microphone ? 'Desligar microfone' : 'Ligar microfone'}
              mid="Microfone"
              name={media.local.microphone ? 'Desligar o microfone' : 'Ligar o microfone'}
            />
            <BarButton
              active={Boolean(media.local.camera)}
              disabled={busy || media.busy || (!media.local.camera && !media.cameraAllowed)}
              onClick={() => (media.local.camera ? media.stop('camera') : setCameraOpen(true))}
              icon={
                media.local.camera ? (
                  <Camera className="size-5" />
                ) : (
                  <CameraOff className="size-5" />
                )
              }
              label={media.local.camera ? 'Desligar câmera' : 'Ligar câmera'}
              mid="Câmera"
              name={media.local.camera ? 'Desligar a câmera' : 'Ligar a câmera'}
            />
            <BarButton
              target="room-hand"
              active={Boolean(self?.handAt)}
              disabled={!canInteract || busy}
              onClick={() =>
                void perform('requests', { deviceId, kind: 'hand', raised: !self?.handAt })
              }
              icon={<Hand className="size-5" />}
              label={self?.handAt ? 'Baixar a mão' : 'Quero falar'}
            />
          </>
        )}
        <BarButton
          target="room-help"
          active={Boolean(self?.helpAt)}
          disabled={!canInteract || busy}
          onClick={() =>
            void perform('requests', { deviceId, kind: 'help', raised: !self?.helpAt })
          }
          icon={<LifeBuoy className="size-5" />}
          label={self?.helpAt ? 'Já consegui' : 'Pedir ajuda'}
          mid={self?.helpAt ? 'Já consegui' : 'Ajuda'}
        />
        {shareSupported ? (
          <BarButton
            active={Boolean(media.local.screen)}
            disabled={busy || media.busy || !media.available}
            onClick={() => void media.toggle('screen')}
            icon={<MonitorUp className="size-5" />}
            label={media.local.screen ? 'Parar de mostrar' : 'Mostrar tela'}
            mid="Tela"
            name={
              media.local.screen
                ? 'Parar de mostrar minha tela'
                : 'Mostrar minha tela a quem conduz a turma'
            }
          />
        ) : null}
        <span className="mx-0.5 hidden h-8 w-px bg-border sm:block" aria-hidden />
        <BarButton
          active={panel === 'chat'}
          onClick={() => onPanel(panel === 'chat' ? null : 'chat')}
          icon={<MessageCircle className="size-5" />}
          label="Conversa"
          mid="Conversa"
          name="Conversa da turma"
          badge={unread}
        />
        <BarButton
          active={panel === 'materials'}
          onClick={() => onPanel(panel === 'materials' ? null : 'materials')}
          icon={<Paperclip className="size-5" />}
          label="Materiais"
          mid="Materiais"
        />
      </nav>
      {onsite ? null : (
        <CameraPreview open={cameraOpen} onClose={() => setCameraOpen(false)} media={media} />
      )}
    </div>
  )
}

/**
 * Um botão da barra. No celular: ícone com uma palavra curta embaixo, para os sete caberem numa
 * linha só (com rótulos inteiros a barra virava quatro linhas por cima da professora).
 */
function BarButton({
  icon,
  label,
  mid,
  name,
  onClick,
  active = false,
  disabled = false,
  badge = 0,
  target,
}: {
  icon: ReactNode
  label: string
  /** O rótulo do celular, em letra legível (sem ele, o rótulo inteiro). */
  mid?: string
  /** O nome para o leitor de tela, quando o rótulo visível é curto demais para dizer o estado. */
  name?: string
  onClick(): void
  active?: boolean
  disabled?: boolean
  badge?: number
  target?: string
}) {
  return (
    <Button
      variant={active ? 'default' : 'outline'}
      aria-pressed={active}
      aria-label={name}
      disabled={disabled}
      onClick={onClick}
      data-live-target={target}
      className="relative h-auto min-h-12 min-w-12 flex-1 flex-col gap-0.5 px-1.5 py-1.5 sm:flex-none sm:flex-row sm:gap-2 sm:px-3.5"
    >
      {icon}
      {/* A comunidade adulta não usa letra menor que 17 px: no celular vai uma palavra legível. */}
      <span className="text-base leading-tight sm:hidden">{mid ?? label}</span>
      <span className="hidden sm:inline">{label}</span>
      {badge > 0 ? (
        <span className="absolute -top-1.5 -right-1.5 grid min-w-6 place-items-center rounded-full bg-destructive px-1.5 font-extrabold text-white text-xs">
          {badge}
          <span className="sr-only"> mensagens novas</span>
        </span>
      ) : null}
    </Button>
  )
}

/** "Só você está vendo": o fundo é escolhido antes de a turma ver a câmera. */
function CameraPreview({
  open,
  onClose,
  media,
}: {
  open: boolean
  onClose(): void
  media: LiveMedia
}) {
  const { preview, problem, sending, send } = usePreviaDaCamera(open, media, onClose)
  const { cameraEffect } = media
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Sua câmera"
      description="Só você está vendo. Escolha o fundo e, quando quiser, mostre para a turma."
    >
      <div className="space-y-4">
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
          {preview ? (
            <Stream
              bare
              muted
              stream={preview}
              title="Prévia da sua câmera"
              className="size-full object-cover"
            />
          ) : (
            <p className="grid size-full place-items-center p-4 text-center font-semibold text-white">
              {problem ?? 'Abrindo a câmera…'}
            </p>
          )}
        </div>
        <fieldset className="space-y-2">
          <legend className="font-bold">Fundo</legend>
          <div className="flex flex-wrap gap-2">
            {LIVE_CAMERA_EFFECTS.map((effect) => (
              <Button
                key={effect.value}
                variant={cameraEffect === effect.value ? 'default' : 'outline'}
                aria-pressed={cameraEffect === effect.value}
                className="min-h-11"
                onClick={() => media.setCameraEffect(effect.value as 'none' | LiveCameraEffect)}
              >
                {effect.label}
              </Button>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" className="min-h-11" onClick={onClose}>
            Agora não
          </Button>
          <Button className="min-h-11" disabled={!preview || sending} onClick={() => void send()}>
            Mostrar para a turma
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
