import { expect, test } from 'bun:test'
import { DirectionalLight, Group, PerspectiveCamera, Vector3 } from 'three'
import { poseDoAvatar } from '../src/aventura/apresentacao/pose'
import { apresentarPasseio } from '../src/aventura/parque/apresentar'
import { prepararCorpoVisual } from '../src/aventura/sessao/corpo-visual'
import { VistaDasIlhas } from '../src/aventura/sessao/estado-da-cena'
import { prepararRenderizacao } from '../src/aventura/sessao/renderizar'

test('a saída guiada não enterra os pés quando o movimento é reiniciado', () => {
  const user = { x: 93, y: 6.2, z: 35, angle: 0 }
  const visao = { hero: new Group(), shadow: new Group() }
  const mov = { molhado: true, nadando: true, trocaAgua: 1 }
  const ciclo = { time: 5, alpha: 1 }
  const avatar = { flutuacao: () => 1.02, alturaDaSola: () => -0.94 }
  const { apresentarCorpo } = prepararCorpoVisual({
    atividade: {},
    ciclo,
    descobertas: { plataforma: -1 },
    lugaresDaIlha: { projetos: {} },
    rotina: {},
    visao,
    editor: {},
    mov,
    pose: { ler: (u) => u },
    stepAnim() {},
    terrain: () => 6.2,
    user,
  })
  apresentarCorpo(avatar)
  expect(visao.hero.position.y).toBeCloseTo(7.22)
  Object.assign(mov, { molhado: false, nadando: false, trocaAgua: -1 })
  ciclo.time += 0.1
  apresentarCorpo(avatar)
  expect(visao.hero.position.y + avatar.alturaDaSola()).toBeCloseTo(6.2)
  expect(user.y).toBe(6.2)
  ciclo.time += 0.6
  apresentarCorpo(avatar)
  expect(visao.hero.position.y).toBe(6.2)
})

test('a água rasa usa a passada quando há deslocamento e repousa na borda', () => {
  const estado = {
    uso: null,
    ride: null,
    mission: false,
    editing: false,
    time: 2,
    trocaAgua: 0,
    nadando: false,
    molhado: true,
    deslocando: false,
    velocity: { x: 0, z: 2 },
  }
  expect(poseDoAvatar(estado)).toBe('parado_relaxado')
  expect(poseDoAvatar({ ...estado, deslocando: true })).toBe('andar_na_agua')
  expect(poseDoAvatar({ ...estado, trocaAgua: 1.8 })).toBe('parado_relaxado')
  expect(poseDoAvatar({ ...estado, nadando: true })).toBe('boiar')
  expect(poseDoAvatar({ ...estado, nadando: true, deslocando: true })).toBe('nadar')
  const foraDaAgua = { ...estado, molhado: false, trocaAgua: 2 }
  expect(poseDoAvatar(foraDaAgua)).toBe('sair_da_agua')
  expect(poseDoAvatar({ ...foraDaAgua, time: 2.37 })).toBeUndefined()
})

test('a sombra segue o primeiro passo, a inversão e a parada mesmo no perfil econômico', () => {
  const visao = new VistaDasIlhas()
  visao.hero = new Group()
  visao.sun = new DirectionalLight()
  const shadowMap = { needsUpdate: false }
  visao.renderer = { shadowMap, render() {} }
  const { renderizar } = prepararRenderizacao({
    atividade: {},
    ciclo: { ajustar: { custo: { sombra: 500 } } },
    lugaresDaIlha: { projetos: {} },
    visao,
    editor: {},
    mov: { yaw: 0 },
    sim: {},
    user: {},
    visibilidade: { distancia: () => 0, atualizar() {} },
  })
  for (const [t, x, movendo, atualizar] of [
    [0, 0, false, true],
    [16, 0.1, true, true],
    [32, -0.12, true, true],
    [48, -0.15, false, true],
    [64, -0.15, false, false],
  ]) {
    shadowMap.needsUpdate = false
    visao.hero.position.x = x
    renderizar(t, movendo, new PerspectiveCamera(), visao.hero.position)
    expect(shadowMap.needsUpdate).toBe(atualizar)
  }
})

test('a luneta olha para as atrações depois do telhado da torre oeste', () => {
  const cam = new PerspectiveCamera(47, 1.6, 0.09, 480)
  const hero = new Group()
  apresentarPasseio({
    ride: { type: 'mirante' },
    parque: { piso: 6.2 },
    hero,
    cam,
    opts: { reduce: false },
  })
  cam.updateMatrixWorld()
  expect(hero.visible).toBe(false)
  expect(cam.position.z).toBeGreaterThan(-89 + 3.84)
  const centro = new Vector3(72, 11, 16).project(cam)
  expect(Math.abs(centro.x)).toBeLessThan(0.02)
  expect(Math.abs(centro.y)).toBeLessThan(0.02)
})
