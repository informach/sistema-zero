import { test } from 'bun:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import { Quaternion, Vector3 } from 'three'
import { dinamica, medirForcas, precisaCCD } from './fixtures/dinamica-das-ilhas'

await R.init()
const g = dinamica.agua.gravidade
type Caixa = (massa: number | undefined, x: number, y: number, z: number, l?: number) => R.RigidBody
type Fixo = (x: number, y: number, z: number, l: number, a: number, p: number) => R.Collider
function mundo(id: string, experimento: (mundo: R.World, caixa: Caixa, fixo: Fixo) => void) {
  test(id, () => {
    const mundo = new R.World({ x: 0, y: -g, z: 0 })
    mundo.timestep = 1 / 60
    const caixa: Caixa = (massa = dinamica.caixa.massaKg, x, y, z, l = 0.5) => {
      const config = dinamica.caixa
      const corpo = mundo.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(x, y, z)
          .setLinearDamping(config.amortecimentoLinear)
          .setAngularDamping(config.amortecimentoAngular)
          .setCanSleep(config.podeDormir),
      )
      mundo.createCollider(
        R.ColliderDesc.cuboid(l / 2, l / 2, l / 2)
          .setMass(massa)
          .setFriction(config.atrito)
          .setRestitution(config.restituicao),
        corpo,
      )
      return corpo
    }
    const fixo: Fixo = (x, y, z, l, a, p) =>
      mundo.createCollider(R.ColliderDesc.cuboid(l / 2, a / 2, p / 2).setTranslation(x, y, z))
    try {
      experimento(mundo, caixa, fixo)
    } finally {
      mundo.free()
    }
  })
}
for (const espessura of [0.05, 0.1, 0.2])
  for (const velocidade of [12, 65])
    mundo('F02 parede ' + espessura + ' m a ' + velocidade + ' m/s', (w, caixa, fixo) => {
      fixo(0, 0, 0, espessura, 4, 5)
      const b = caixa(1, -0.55, 1, 0, 0.09)
      b.enableCcd(precisaCCD(velocidade, espessura, w.timestep))
      b.setLinvel({ x: velocidade, y: 0, z: 0 }, true)
      for (let j = 0; j < 20; j++) {
        w.step()
        assert(b.translation().x < 0)
      }
    })
mundo('F10 impulso igual, massas de 1 e 5 kg', (w, caixa) => {
  const a = caixa(1, 0, 2, 0),
    b = caixa(5, 0, 2, 2)
  w.step()
  for (const o of [a, b]) o.applyImpulse({ x: 5, y: 0, z: 0 }, true)
  assert(Math.abs(a.linvel().x / b.linvel().x - 5) < 0.001)
})
mundo('F11 vão de 80 cm e peça de 120 cm', (w, _caixa, fixo) => {
  for (const i of [-1, 1]) fixo(i * 1.4, 1, 0, 2, 3, 0.12)
  w.step()
  const p = { x: 0, y: 1, z: -2 },
    d = { x: 0, y: 0, z: 4 }
  const testa = (a: number) =>
    w.castShape(
      p,
      { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) },
      d,
      new R.Cuboid(0.6, 0.2, 0.18),
      0.01,
      1,
      true,
    )
  assert(testa(0))
  assert(!testa(Math.PI / 2))
})
mundo('F12 cinco caixas em repouso por 30 s', (w, caixa, fixo) => {
  fixo(0, -0.5, 0, 12, 1, 12)
  const caixas = Array.from({ length: 5 }, (_, i) => caixa(1, 0, 0.25 + i * 0.51, 0))
  for (let n = 0; n < 1800; n++) w.step()
  for (const [i, o] of caixas.entries()) {
    const p = o.translation()
    assert(Math.abs(p.y - 0.25 - i * 0.5) < 0.04 && Math.hypot(p.x, p.z) < 0.03)
    assert(Math.abs(o.linvel().y) < 0.001)
  }
})
// Cubo de 1 m³. Cada coluna representa 1/4 do volume. A velocidade
// local inclui o movimento angular do casco em torno do centro de massa.
function flutuar(corpo: R.RigidBody, correnteX = 0) {
  const { densidade, gravidade, arrasto, limiteMS2 } = dinamica.agua
  const orientacao = new Quaternion().copy(corpo.rotation())
  corpo.resetForces(true)
  corpo.resetTorques(true)
  for (const x of [-0.4, 0.4])
    for (const z of [-0.4, 0.4]) {
      const ponto = new Vector3(x, 0, z).applyQuaternion(orientacao).add(corpo.translation())
      const volume = Math.max(0, Math.min(1, 0.5 - ponto.y)) / 4
      const velocidade = corpo.velocityAtPoint(ponto)
      const forca = new Vector3(correnteX, 0, 0).sub(velocidade).multiplyScalar(arrasto)
      forca.y += gravidade
      forca.multiplyScalar(densidade * volume).clampLength(0, (corpo.mass() * limiteMS2) / 4)
      corpo.addForceAtPoint(forca, ponto, true)
    }
}

mundo('F13 torque restaurador e arrasto relativo sem acumular forças', (w, caixa) => {
  const o = caixa(650, 0, -0.15, 0, 1)
  o.setRotation(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.25), true)
  flutuar(o)
  const torque = o.userTorque().z
  assert(torque < 0)
  flutuar(o)
  assert.equal(o.userTorque().z, torque)
  w.step()
  assert(o.angvel().z < 0)
  const b = caixa(650, 4, -0.15, 0, 1)
  for (const vx of [0, 1, 2, 90]) {
    b.setLinvel({ x: vx, y: 0, z: 0 }, true)
    flutuar(b, 1)
    const forca = b.userForce()
    assert.equal(Math.sign(forca.x), Math.sign(1 - vx))
    assert(Math.hypot(forca.x, forca.y, forca.z) <= b.mass() * dinamica.agua.limiteMS2 + 0.01)
  }
})

for (const densidade of [0.65, 1.2])
  mundo(densidade < 1 ? 'F13 empuxo a 65%' : 'F14 corpo a 120%', (w, caixa, fixo) => {
    fixo(0, -3.5, 0, 12, 1, 12)
    const o = caixa(densidade * dinamica.agua.densidade, 0, 1, 0, 1)
    o.setEnabledRotations(false, false, false, true)
    for (let n = 0; n < 1800; n++) {
      flutuar(o)
      w.step()
    }
    assert(Math.abs(o.translation().y - (densidade < 1 ? -0.15 : -2.5)) < 0.025)
  })

for (const atrito of [0.05, 0.8]) {
  mundo('F12 atrito, interrupção e retomada • ' + atrito, (w, caixa, fixo) => {
    const piso = fixo(0, -0.5, 0, 80, 1, 4)
    piso.setFriction(atrito)
    const a = caixa(2, 0, 0.25, 0)
    a.collider(0).setFriction(atrito)
    a.lockRotations(true, true)
    a.setLinvel({ x: 4, y: 0, z: 0 }, true)
    for (let i = 0; i < 60; i++) w.step()
    const x = a.translation().x
    assert(atrito > 0.5 ? x < 1.3 : x > 3)
    const foto = w.takeSnapshot()
    const outro = R.World.restoreSnapshot(foto)
    try {
      const b = outro.getRigidBody(a.handle)
      for (let i = 0; i < 180; i++) {
        w.step()
        outro.step()
      }
      assert(Math.abs(a.translation().x - b.translation().x) < 1e-4)
      assert(Math.abs(b.translation().y - 0.25) < 0.01)
      if (atrito > 0.5) assert(b.isSleeping())
    } finally {
      outro.free()
    }
  })
}

mundo('F08 F16 junta com carga, impulso e remoção no fim do passo', (w, caixa) => {
  const zero = { x: 0, y: 0, z: 0 }
  const teto = w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0, 5, 0))
  const banco = caixa(3, 0, 3, 0)
  const junta = w.createImpulseJoint(
    R.JointData.spherical(zero, { x: 0, y: 2, z: 0 }),
    teto,
    banco,
    true,
  )
  w.step()
  banco.applyImpulse({ x: 4, y: 0, z: 0 }, true)
  for (let i = 0; i < 180; i++) {
    w.step()
    const p = banco.translation()
    assert(Math.abs(Math.hypot(p.x, p.y - 5, p.z) - 2) < 0.02)
  }
  w.removeImpulseJoint(junta, true)
  assert(!junta.isValid())
  const altura = banco.translation().y
  for (let i = 0; i < 60; i++) w.step()
  assert(banco.translation().y < altura - 1)
  w.removeRigidBody(banco)
  w.step()
  assert(!banco.isValid())
})

mundo('F10 força contínua não reaparece ao retomarmos o movimento', (w, caixa) => {
  const b = caixa(2, 0, 10, 0)
  w.step()
  b.addForce({ x: 4, y: 0, z: 0 }, true)
  for (let i = 0; i < 30; i++) w.step()
  const v = b.linvel().x
  b.resetForces(true)
  for (let i = 0; i < 90; i++) w.step()
  assert(Math.abs(v - 1) < 0.001 && Math.abs(b.linvel().x - v) < 0.001)
})

mundo('F10 o inspetor da bancada lê massa e força resultante em SI', (w, caixa) => {
  const b = caixa(2, 0, 4, 0)
  w.step()
  b.addForce({ x: 4, y: 20, z: 0 }, true)
  const leitura = medirForcas(b, w.gravity)
  assert.equal(leitura.massaKg, 2)
  assert.equal(leitura.resultanteN.x, 4)
  assert(Math.abs(leitura.resultanteN.y - 0.38) < 1e-5)
  b.resetForces(true)
  assert.equal(medirForcas(b, w.gravity).resultanteN.x, 0)
})
