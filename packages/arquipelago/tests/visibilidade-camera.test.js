import { expect, test } from 'bun:test'
import * as T from 'three'
import { instancias } from '../src/aventura/apresentacao/instancias'

function cenario(x, z, recortarSol = false) {
  const item = {
    x,
    y: 0,
    z,
    h: 1,
    w: 1,
    d: 1,
    dist: 300,
    m: new T.Matrix4().makeTranslation(x, 0, z),
    visible: true,
  }
  const grupo = { items: [item] }
  const geo = new T.BoxGeometry()
  const common = new T.MeshBasicMaterial()
  const v = instancias({
    batch: { alvo: grupo },
    files: { alvo: { frames: [geo] } },
    common,
    scene: new T.Scene(),
    perfis: [{ detalhe: 1 }],
  })
  v.montar()
  const cam = new T.PerspectiveCamera(60, 1, 0.1, 500)
  const atualizar = () => {
    v.atualizar(cam, {
      recortarSol,
      user: { x: 0, y: 0, z: 0 },
      yaw: 0,
      qualidade: 0,
      camDirty: false,
    })
    return grupo.mesh.count
  }
  return {
    cam,
    grupo,
    atualizar,
    limpar() {
      geo.dispose()
      common.dispose()
      grupo.mesh.dispose()
    },
  }
}
test('a projeção muda ao girar a tela mesmo quando o avatar fica parado', () => {
  const { cam, atualizar, limpar } = cenario(63, -80)
  try {
    expect(atualizar()).toBe(0)
    cam.aspect = 1.7
    cam.updateProjectionMatrix()
    expect(atualizar()).toBe(1)
    cam.aspect = 1
    cam.updateProjectionMatrix()
    expect(atualizar()).toBe(0)
    cam.rotation.z = Math.PI / 4
    expect(atualizar()).toBe(1)
  } finally {
    limpar()
  }
})
test('o descarte conserva a borda que entra na imagem antes do próximo recálculo', () => {
  const { cam, atualizar, limpar } = cenario(94, -150)
  try {
    atualizar()
    cam.rotation.y = -0.043
    const n = atualizar()
    const ponto = new T.Vector3(94, 0.5, -150).project(cam)
    expect(Math.abs(ponto.x)).toBeLessThan(1)
    expect(n).toBe(1)
    cam.rotation.y = 0.3
    expect(atualizar()).toBe(0)
  } finally {
    limpar()
  }
})

test('um objeto próximo atrás da câmera ainda projeta sombra e retorna após o giro', () => {
  const { cam, atualizar, limpar, grupo } = cenario(0, 8)
  try {
    expect(atualizar()).toBe(1)
    const m = grupo.mesh
    expect(m.castShadow).toBe(true)
    m.onBeforeRender(null, null, cam)
    expect(m.count).toBe(0)
    m.onAfterRender()
    expect(m.count).toBe(1)
    cam.rotation.y = Math.PI
    atualizar()
    m.onBeforeRender(null, null, cam)
    expect(m.count).toBe(1)
    m.onAfterRender()
  } finally {
    limpar()
  }
})

test('a poda do sol devolve a instância quando a câmera gira para ela', () => {
  const { cam, atualizar, limpar } = cenario(-12, 0, true)
  try {
    expect(atualizar()).toBe(0)
    cam.rotation.y = Math.PI / 2
    expect(atualizar()).toBe(1)
  } finally {
    limpar()
  }
})
