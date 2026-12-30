import {
  type Camera,
  type Object3D,
  PerspectiveCamera,
  type Scene,
  Vector3,
  type WebGLRenderer,
} from 'three'

// Só no inspetor, por ação explícita. Três imagens do MESMO passo, sem
// avançar o mixer, o relógio ou as restrições do brinquedo entre ângulos.
export function registrarPose(
  renderer: WebGLRenderer,
  cena: Scene,
  original: Camera,
  avatar: Object3D,
  passo: number,
  modo: string,
) {
  const folha = document.createElement('canvas')
  const lado = Math.min(640, renderer.domElement.width, renderer.domElement.height)
  if (!lado || !avatar.visible) return
  folha.width = 3 * lado
  folha.height = lado
  const ctx = folha.getContext('2d')
  if (!ctx) return
  const centro = avatar.getWorldPosition(new Vector3())
  centro.y += 0.78
  const quadril = avatar.getObjectByName('Hips')
  if (quadril) centro.y = quadril.getWorldPosition(new Vector3()).y + 0.19
  const frente = avatar.getWorldDirection(new Vector3())
  const angulo = Math.atan2(frente.x, frente.z)
  const vista = new PerspectiveCamera(
    42,
    renderer.domElement.width / renderer.domElement.height,
    2.1,
    85,
  )
  // Manter a mesma escala também em retrato.
  if (vista.aspect < 1) {
    vista.fov = (360 / Math.PI) * Math.atan(Math.tan((21 * Math.PI) / 180) / vista.aspect)
    vista.updateProjectionMatrix()
  }
  try {
    for (let i = 0; i < 3; i++) {
      const a = angulo + (i * Math.PI) / 2
      vista.position.copy(centro).add(new Vector3(Math.sin(a) * 3.7, 0.5, Math.cos(a) * 3.7))
      vista.lookAt(centro)
      renderer.render(cena, vista)
      const tela = renderer.domElement
      ctx.drawImage(
        tela,
        (tela.width - lado) / 2,
        (tela.height - lado) / 2,
        lado,
        lado,
        i * lado,
        0,
        lado,
        lado,
      )
    }
  } finally {
    renderer.render(cena, original)
  }
  let modelo = 'substituto'
  avatar.traverse((objeto) => {
    if (!avatar.userData.reserva && objeto.type === 'SkinnedMesh') modelo = 'personalizado'
  })
  const link = document.createElement('a')
  link.download = 'pose-' + modelo + '-' + modo + '-' + passo + '.png'
  link.href = folha.toDataURL()
  link.click()
}
