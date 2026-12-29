import { expect, test } from 'bun:test'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { EDISVG_APP } from '../lib/edisvg'
import { art, read } from './kit'
import { paths } from './producao'
import { catalog } from './receita'

const load = (s: string) =>
  import(pathToFileURL(join(EDISVG_APP, '../../packages/edi-motion/src/' + s + '.ts')).href)
const { armPose, liftPath } = await load('acting')
const { evaluateAnimation } = await load('index')
const rad = Math.PI / 180
const sweep = (px: number, u: number, l: number) => {
  const elbow = px + 89 * Math.sin(u * rad)
  return {
    elbow,
    wrist: elbow + 84 * Math.sin(l * rad),
    height: 89 * Math.cos(u * rad) + 84 * Math.cos(l * rad),
  }
}
test('O cotovelo e o punho levantados ficam fora dos cachos dos dois lados', () => {
  const names = JSON.parse(read(join(art, 'prototipos.json')))
    .assets.map((a: any) => a.id)
    .filter((s: string) => s !== 'zappy')
  expect(names.length).toBe(13)
  for (const name of names) {
    const svg = read(join(art, 'prototipos', name + '.svg'))
    const scale = Number(svg.match(/data-head-scale="([^"]+)"/)?.[1])
    for (const side of ['d', 'e']) {
      const x = Number(
        svg.match(new RegExp('data-part="braco-' + side + '"[^>]*data-shoulder-x="([^"]+)"'))?.[1],
      )
      const s = side === 'd' ? 1 : -1
      const pose = armPose('maos-ao-alto', side, x, name)
      const u = 10 - s * pose.shoulder,
        l = u - 5 - s * pose.elbow
      expect(l).toBe(166)
      const p = sweep(Math.abs(x - 240), u, l)
      expect(p.height).toBeLessThan(-90)
      expect(pose.hand).toBe('alto')
      const width =
        (name.startsWith('debinha') || name === 'debora'
          ? 121
          : name === 'helena' || name === 'vivi'
            ? 110
            : 85) * scale
      expect(p.elbow, name).toBeGreaterThan(width + 12)
      expect(p.wrist, name).toBeGreaterThan(width + 25)
      for (const [a, b] of liftPath(name)) {
        const m = sweep(Math.abs(x - 240), a, b)
        if (m.height < 0) expect(m.wrist, name).toBeGreaterThan(width + 18)
      }
    }
  }
})
for (const e of catalog().filter(
  (e) =>
    e.curso === 'computacao-faisca' &&
    (e.c.aula === 1 || e.c.clipe === 'computacao-faisca-a09-p02'),
)) {
  const folder = paths(e, false).folder
  test.skipIf(!folder)(e.id + ' · mãos ao alto na área do quadro, inclusive nas transições', () => {
    const spec = JSON.parse(read(e.file))
    const project = JSON.parse(read(join(folder!, e.c.clipe + '.edisvg')))
    const animation = project.motion.animations[0]
    const nodes = new Map()
    function walk(n: any) {
      nodes.set(n.name, n)
      n.children?.forEach(walk)
    }
    project.artboards[0].scene.nodes.forEach(walk)
    const events = JSON.parse(read(join(folder!, 'gestos.json'))).filter(
      (g: any) => g.pose === 'maos-ao-alto',
    )
    expect(events.length).toBeGreaterThan(0)
    for (const g of events) {
      const actor = spec.atores.find((v: any) => v.id === g.actor)
      for (let f = g.quadro - 7; f <= Math.round((g.at + g.seconds) * 30); f++) {
        const state = evaluateAnimation(animation, f)
        for (const side of ['d', 'e']) {
          const s = side === 'd' ? 1 : -1
          const get = (n: string) => nodes.get(g.actor + '-' + n + '-' + side)
          const arm = get('braco')
          const u = 10 - s * state.get(arm.id).rotation
          const l = u - 5 - s * state.get(get('antebraco').id).rotation
          const pose = sweep(s * (arm.transform.px - 240), u, l)
          const raised = state.get(get('alto').id).opacity === 100
          if (f === g.quadro)
            expect(pose.elbow).toBeGreaterThan(g.actor === 'debinha-crianca' ? 138 : 100)
          // Os extremos da silhueta correspondem às pontas dos dedos e à lateral do polegar.
          for (const [x, y] of raised
            ? [
                [-22, 30],
                [-4, 45],
                [12, 40],
                [23, 19],
              ]
            : [
                [-18, 14],
                [10, 30],
                [-4, 34],
              ]) {
            const scale = g.actor === 'helena' ? 1.2 : 1.14
            const hand = state.get(get(raised ? 'alto' : 'open').id)
            const angle = (l - (hand.rotation || 0)) * rad
            const edge =
              actor.x +
              s *
                actor.escala *
                (pose.wrist +
                  scale * (x! * Math.cos(angle) * (hand.sx ?? 1) + y! * Math.sin(angle)))
            expect(Math.min(edge, 1920 - edge), g.actor + ' · ' + f).toBeGreaterThan(0)
          }
        }
      }
    }
  })
}

for (const e of catalog().filter((e) => e.c.clipe === 'olitef-explorador-fundamentos-a05-p01')) {
  const folder = paths(e, false).folder
  test.skipIf(!folder)(
    'A metade de seis só aparece nas três mãos depois do tempo de resposta',
    () => {
      const projeto = JSON.parse(read(join(folder!, `${e.c.clipe}.edisvg`)))
      const animacao = projeto.motion.animations[0]
      const maos = new Map<string, string>()
      type No = { name: string; id: string; children?: No[] }
      function visitar(no: No) {
        if (no.name?.endsWith('-tres-d')) maos.set(no.name, no.id)
        no.children?.forEach(visitar)
      }
      projeto.artboards[0].scene.nodes.forEach(visitar)
      const gestos = JSON.parse(read(join(folder!, 'gestos.json'))).filter(
        (g: { pose: string }) => g.pose === 'mostrar-tres',
      )
      expect(gestos.map((g: { actor: string }) => g.actor).sort()).toEqual([
        'debinha-crianca',
        'dede-crianca',
        'helena',
      ])
      for (const g of gestos) {
        const id = maos.get(`${g.actor}-tres-d`)
        expect(id).toBeDefined()
        for (const delta of [-100, -70, -40, -10, 15, 40, 61]) {
          const valor = evaluateAnimation(animacao, g.quadro + delta).get(id)?.opacity
          expect(valor, `${g.actor} ${delta}`).toBe(delta < 0 ? 0 : 100)
        }
      }
    },
  )
}

const espelho = catalog().find((e) => e.id === 'matematica-olimpica-explorador/video-27-ideia')!
const pastaEspelho = paths(espelho, false).folder
test.skipIf(!pastaEspelho)('Espelho · mãos juntas e silenciosas durante a imitação', () => {
  const project = JSON.parse(read(join(pastaEspelho!, espelho.c.clipe + '.edisvg')))
  const clip = project.motion.animations[0]
  const nodes = new Map()
  function walk(n: any) {
    nodes.set(n.name, n)
    n.children?.forEach(walk)
  }
  project.artboards[0].scene.nodes.forEach(walk)
  const g = JSON.parse(read(join(pastaEspelho!, 'gestos.json'))).find(
    (e: any) => e.pose === 'palmas-juntas',
  )
  expect(g.seconds).toBeGreaterThan(3.5)
  const sons = JSON.parse(read(join(pastaEspelho!, 'sons.json')))
  expect(sons.some((e: any) => e.efeito === 'palma')).toBe(false)
  for (let frame = g.quadro; frame < (g.at + g.seconds - 0.44) * clip.fps; frame++) {
    const state = evaluateAnimation(clip, frame)
    for (const s of [-1, 1]) {
      const get = (name: string) => nodes.get([g.actor, name, s === 1 ? 'd' : 'e'].join('-'))
      const arm = get('braco')
      const upper = 10 - s * state.get(arm.id).rotation
      const lower = upper - 5 - s * state.get(get('antebraco').id).rotation
      const hand = state.get(get('palma').id)
      const pos = sweep(s * (arm.transform.px - 240), upper, lower)
      expect(hand.opacity).toBe(100)
      expect(hand.rotation).toBeCloseTo(lower, 3)
      expect(pos.wrist).toBeCloseTo(10, 3)
      expect(pos.height).toBeCloseTo(33, 3)
    }
  }
})
