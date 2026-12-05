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

/**
 * Lote K (K1): a câmera lê o QR do crachá (`SZE1-…`). Liga só quando a criança pede, usa a câmera
 * de trás e desliga assim que acha um QR (ou quando a tela sai). Sem o leitor do navegador ou sem a
 * permissão, diz em texto e o código digitado continua valendo.
 */
export function BadgeCamera({ onQr }: { onQr: (value: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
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

  async function start() {
    const Detector = qrDetector()
    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      setState('unsupported')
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
