import { type Matrix4, Vector3 } from 'three'
import type { Ponto } from '../sistemas/cipo'
import type { CorpoQueEmpurra } from '../sistemas/cordas'
import { CORPO } from '../sistemas/corpo'
export function criarPoseDoCorpo() {
  /** Onde a corda passa no corpo, já girado (conta do desenho no cipó, sem alocar no quadro). */
  const noCorpo = new Vector3()
  /** Onde o corpo está no desenho deste quadro (suavizado entre dois passos da física). */
  const centroDesenhado = new Vector3()
  /** O corpo desenhado que as cordas enxergam (reescrito a cada quadro). */
  const corpoDesenhado: CorpoQueEmpurra = {
    de: { x: 0, y: 0, z: 0 },
    ate: { x: 0, y: 0, z: 0 },
    raio: CORPO.desenho.raio,
    cabeca: { x: 0, y: 0, z: 0 },
    raioDaCabeca: CORPO.desenho.raioDaCabeca,
  }
  /** O ponto no meio do corpo a `altura` dos pés, no mundo (o desenho é filho do corpo em `centro`). */
  function noMundo(saida: Ponto, altura: number, desenho: Matrix4, centro: Ponto): void {
    noCorpo.set(0, altura, 0).applyMatrix4(desenho)
    saida.x = centro.x + noCorpo.x
    saida.y = centro.y + noCorpo.y
    saida.z = centro.z + noCorpo.z
  }

  return { noCorpo, centroDesenhado, corpoDesenhado, noMundo }
}

/** Conserva a fração original a 60 Hz e o mesmo decaimento por segundo em outras telas. */
export function pesoVisual(fracaoA60Hz: number, segundos: number) {
  return 1 - (1 - fracaoA60Hz) ** (60 * segundos)
}
