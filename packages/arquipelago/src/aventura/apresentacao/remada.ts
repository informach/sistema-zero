import { type Object3D, Quaternion, Vector3 } from 'three'

// O braço gira no ombro e o antebraço no cotovelo. O último segmento
// termina no encaixe do acessório, que fica dentro da palma, após o pulso.
function braco(ossos: ReadonlyMap<string, Object3D>, lado: 'Left' | 'Right') {
  const ombro = ossos.get(lado + 'Arm'),
    cotovelo = ossos.get(lado + 'ForeArm'),
    mao = ossos.get(lado + 'HandProp')
  if (!ombro || !cotovelo || !mao) return
  const qOmbro = new Quaternion(),
    qCotovelo = new Quaternion()
  const origem = new Vector3(),
    junta = new Vector3(),
    palma = new Vector3()
  const direcao = new Vector3(),
    polo = new Vector3(),
    eixo = new Vector3(),
    destino = new Vector3()
  const giro = new Quaternion(),
    pai = new Quaternion()
  const apontar = (osso: Object3D, de: Vector3, ate: Vector3) => {
    if (!osso.parent) return
    osso.parent.getWorldQuaternion(pai).invert()
    giro.setFromUnitVectors(
      de.normalize().applyQuaternion(pai),
      ate.normalize().applyQuaternion(pai),
    )
    osso.quaternion.premultiply(giro)
  }
  let aplicado = false
  return {
    restaurar() {
      if (!aplicado) return
      ombro.quaternion.copy(qOmbro)
      cotovelo.quaternion.copy(qCotovelo)
      aplicado = false
    },
    segurar(alvo: Vector3, corpo: Object3D) {
      this.restaurar()
      qOmbro.copy(ombro.quaternion)
      qCotovelo.copy(cotovelo.quaternion)
      ombro.getWorldPosition(origem)
      cotovelo.getWorldPosition(junta)
      mao.getWorldPosition(palma)
      const a = origem.distanceTo(junta),
        b = junta.distanceTo(palma)
      if (a < 1e-5 || b < 1e-5) return
      direcao.subVectors(alvo, origem)
      const distancia = direcao.length()
      if (distancia < 1e-5) return
      direcao.divideScalar(distancia)
      const d = Math.min(a + b, Math.max(Math.abs(a - b), distancia))
      const x = (d * d + a * a - b * b) / (2 * d)
      // Manter o cotovelo para fora e para baixo mesmo ao fazer a curva.
      polo.set(lado === 'Left' ? 1 : -1, -1, -0.42).transformDirection(corpo.matrixWorld)
      polo.addScaledVector(direcao, -polo.dot(direcao)).normalize()
      destino
        .copy(direcao)
        .multiplyScalar(x)
        .addScaledVector(polo, Math.sqrt(Math.max(0, a * a - x * x)))
      apontar(ombro, eixo.subVectors(junta, origem), destino)
      cotovelo.getWorldPosition(junta)
      mao.getWorldPosition(palma)
      apontar(cotovelo, eixo.subVectors(palma, junta), destino.subVectors(alvo, junta))
      aplicado = true
    },
  }
}

export function maosDaCanoa(ossos: ReadonlyMap<string, Object3D>, corpo: Object3D) {
  const alto = braco(ossos, 'Left'),
    baixo = braco(ossos, 'Right')
  return {
    restaurar() {
      alto?.restaurar()
      baixo?.restaurar()
    },
    segurar(empunhadura: Vector3, haste: Vector3) {
      corpo.updateWorldMatrix(true, false)
      alto?.segurar(empunhadura, corpo)
      baixo?.segurar(haste, corpo)
    },
  }
}

// O modelo mede 1,5691 m no eixo Z, com a pá em -Z e o centro a 5 cm
// da base. O cabo alongado alcança a água sem cruzar a borda da canoa.
export function montarRemo(remo: Object3D) {
  const alto = new Vector3(),
    baixo = new Vector3(),
    direcao = new Vector3(),
    frente = new Vector3(0, 0, -1)
  const ponto = new Vector3()
  remo.scale.z *= 1.32
  const alcance = 0.75 * remo.scale.z
  return (
    tempo: number,
    velocidade: number,
    reduzir: boolean,
    maos?: ReturnType<typeof maosDaCanoa>,
  ) => {
    const forca = reduzir ? 0 : Math.min(1, Math.max(0, velocidade) / 1.5)
    const curso = Math.cos(tempo * 4) * forca
    const mergulho = Math.sin(tempo * 4) * forca
    alto.set(0.074, 1.04, -1.114 - 0.01 * curso)
    direcao.set(0.8, -0.44 - 0.17 * mergulho, -0.21 * curso).normalize()
    remo.quaternion.setFromUnitVectors(frente, direcao)
    remo.position.copy(alto).addScaledVector(direcao, alcance)
    remo.position.sub(ponto.set(0, 0.05 * remo.scale.y, 0).applyQuaternion(remo.quaternion))
    if (maos && remo.parent) {
      baixo.copy(alto).addScaledVector(direcao, 0.263)
      remo.parent.updateWorldMatrix(true, false)
      maos.segurar(
        alto.applyMatrix4(remo.parent.matrixWorld),
        baixo.applyMatrix4(remo.parent.matrixWorld),
      )
    }
  }
}
