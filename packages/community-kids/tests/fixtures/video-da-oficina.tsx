import { TELAS_DO_KIDS } from '@sistemazero/member-shell/components/live/kids/index'
import type { StageModel } from '@sistemazero/member-shell/components/live/live-stage'

/** Só no navegador de teste. O próprio Chromium produz os vídeos, sem pedir câmera ou microfone. */
export function transmitirNaProva() {
  const Palco = TELAS_DO_KIDS.Palco
  const remote: StageModel['remote'] = {}
  function filmar(id: string, cor: string, role: 'teacher' | 'learner', demo = false) {
    const quadro = document.createElement('canvas')
    quadro.width = 640
    quadro.height = 360
    const ctx = quadro.getContext('2d')!
    const stream = quadro.captureStream(5)
    const desenhar = () => {
      ctx.fillStyle = cor
      ctx.fillRect(0, 0, 640, 360)
      ctx.fillStyle = 'white'
      ctx.font = 'bold 32px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(id, 320, 175)
      ctx.fillRect(220, 202, 20 + ((Date.now() / 20) % 180), 6)
    }
    desenhar()
    window.setInterval(desenhar, 200)
    remote[id] = {
      publication: {
        id,
        actorId: role === 'teacher' ? 'docente' : id,
        role,
        kind: demo ? 'demo' : 'camera',
        simulcast: false,
        displayName: id,
      },
      stream,
    }
  }
  filmar('Demonstração', '#294067', 'teacher', true)
  filmar('Professora', '#007454', 'teacher')
  for (const nome of ['Ana', 'Rui', 'Lia', 'Leo']) filmar(nome, '#504098', 'learner')
  TELAS_DO_KIDS.Palco = ({ model }) => (
    <Palco
      model={{
        ...model,
        remote,
        teacherName: 'Professora da oficina de programação',
        recordingState: 'recording',
        sessionReady: true,
        supervised: true,
        label: (p) => p.id,
      }}
    />
  )
}
