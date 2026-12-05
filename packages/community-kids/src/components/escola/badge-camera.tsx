'use client'

import { Camera } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

type CameraState = 'idle' | 'starting' | 'on' | 'unsupported' | 'denied'

interface DetectedCode {
  rawValue: string
}
interface QrDetector {
  detect(source: HTMLVideoElement): Promise<DetectedCode[]>
}
type QrDetectorCtor = new (options: { formats: string[] }) => QrDetector

/** O leitor de QR do navegador (`BarcodeDetector`); sem ele, o tablet só aceita o código digitado. */
function qrDetector(): QrDetectorCtor | null {
  const ctor = (globalThis as { BarcodeDetector?: QrDetectorCtor }).BarcodeDetector
  return typeof ctor === 'function' ? ctor : null
}

type PolicyIntrospection = { allowsFeature?: (feature: string) => boolean }

/**
 * A `Permissions-Policy` deste documento deixa a câmera? `null` quando o navegador não diz (só o
 * Chromium responde, e é nele que o leitor de QR existe).
 */
function cameraAllowedByPolicy(): boolean | null {
  const doc = document as Document & {
    permissionsPolicy?: PolicyIntrospection
    featurePolicy?: PolicyIntrospection
  }
  const policy = doc.permissionsPolicy ?? doc.featurePolicy
  if (typeof policy?.allowsFeature !== 'function') return null
  try {
    return policy.allowsFeature('camera')
  } catch {
    return null
  }
}

/** A marca do endereço que diz que a página já carregou de novo por causa da câmera. */
const CAMERA_RELOAD_PARAM = 'camera'

/**
 * Carrega a página de novo uma vez (a marca no endereço impede a segunda). Devolve `false` quando
 * já carregou.
 */
function reloadOnceForCamera(reloadPage: (href: string) => void): boolean {
  const url = new URL(window.location.href)
  if (url.searchParams.has(CAMERA_RELOAD_PARAM)) return false
  url.searchParams.set(CAMERA_RELOAD_PARAM, '1')
  reloadPage(url.toString())
  return true
}

/**
 * Lote K (K1): a câmera lê o QR do crachá (`SZE1-…`). Liga só quando a criança pede, usa a câmera
 * de trás e desliga assim que acha um QR (ou quando a tela sai). Sem o leitor do navegador ou sem a
 * permissão, diz em texto e o código digitado continua valendo.
 *
 * Revisão do K: a `Permissions-Policy` vale por documento. Quem chega ao crachá sem carregar a
 * página (a sessão acabou e um link do tablet caiu aqui) fica com a política da página anterior,
 * sem câmera. Então, com a câmera bloqueada pela política, a página carrega de novo uma vez (já
 * com a política daqui); se ainda bloquear, diz em texto.
 */
export function BadgeCamera({
  onQr,
  reloadPage = (href: string) => window.location.replace(href),
}: {
  onQr: (value: string) => void
  /** Existe para o teste; a página carrega de novo de verdade. */
  reloadPage?: (href: string) => void
}) {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const reload = useRef(reloadPage)
  reload.current = reloadPage
  const [state, setState] = useState<CameraState>('idle')

  function stop() {
    for (const track of stream.current?.getTracks() ?? []) track.stop()
    stream.current = null
  }
  // A câmera desliga quando a tela sai (o colega seguinte nunca encontra a câmera ligada).
  useEffect(
    () => () => {
      for (const track of stream.current?.getTracks() ?? []) track.stop()
      stream.current = null
    },
    [],
  )
  // Chegou com a política de outra página: carrega de novo antes de a criança tocar em "Usar a câmera".
  useEffect(() => {
    if (!qrDetector() || !navigator.mediaDevices?.getUserMedia) return
    if (cameraAllowedByPolicy() === false) reloadOnceForCamera(reload.current)
  }, [])

  async function start() {
    const Detector = qrDetector()
    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      setState('unsupported')
      return
    }
    if (cameraAllowedByPolicy() === false) {
      if (!reloadOnceForCamera(reload.current)) setState('denied')
      return
    }
    setState('starting')
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      })
    } catch {
      setState('denied')
      return
    }
    const element = video.current
    if (!element) return stop()
    element.srcObject = stream.current
    await element.play().catch(() => {})
    setState('on')
    const detector = new Detector({ formats: ['qr_code'] })
    const scan = async () => {
      if (!stream.current) return
      const found = await detector.detect(element).catch(() => [])
      const qr = found.find((code) => code.rawValue.trim().toUpperCase().startsWith('SZE1-'))
      if (qr) {
        stop()
        setState('idle')
        onQr(qr.rawValue.trim())
        return
      }
      window.setTimeout(() => void scan(), 300)
    }
    void scan()
  }

  return (
    <div className="flex min-h-72 flex-col items-center justify-center gap-4 rounded-3xl bg-(--menu) p-6 text-center text-(--menu-texto)">
      <video
        ref={video}
        muted
        playsInline
        aria-label="Câmera esperando o código do crachá"
        className={state === 'on' ? 'max-h-72 w-full rounded-2xl object-cover' : 'hidden'}
      />
      {state === 'on' ? (
        <p className="font-bold text-white">Coloque o código do crachá na frente da câmera</p>
      ) : (
        <>
          <div
            aria-hidden
            className="size-40 rounded-3xl border-(--sz-kids-amarelo) border-[5px] border-dashed"
          />
          {state === 'unsupported' ? (
            <p className="font-bold text-white">
              Este tablet não lê o código pela câmera. Digite o código do crachá.
            </p>
          ) : state === 'denied' ? (
            <p className="font-bold text-white">
              O tablet não deixou usar a câmera. Digite o código do crachá.
            </p>
          ) : (
            <button
              type="button"
              onClick={() => void start()}
              disabled={state === 'starting'}
              className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-(--sz-kids-amarelo) px-5 font-bold text-(--sz-kids-navy)"
            >
              <Camera className="size-5" aria-hidden />
              {state === 'starting' ? 'Abrindo a câmera' : 'Usar a câmera'}
            </button>
          )}
        </>
      )}
    </div>
  )
}
