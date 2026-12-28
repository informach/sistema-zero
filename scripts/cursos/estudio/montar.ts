import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Cena, EDISVG_APP } from '../lib/edisvg'
import { cameraKeys, type Shot, trocaSeca } from './camera'
import { comRostos, ehRosto, emOrdem, rostos, silencios } from './expressoes'
import { art, read, save, sha, work } from './kit'
import { catalog, type Plan, pathSVG, prepare, recipe } from './receita'
import { reconcile } from './reconciliar'
import { mix } from './som'

const load = (s: string) => import(pathToFileURL(join(EDISVG_APP, s + '.ts')).href)
const { parseProject } = await load('src/shared/project')
const { serializeProject } = await load('src/shared/projectPolicy')
const { speakingTracks } = await load('src/shared/production')
const { mouths, armPose, pointAt, liftPath } = await load('../../packages/edi-motion/src/acting')
const { compileArtboard, renderEditorComposition } = await load('src/shared/components')
type Key = [number, number]

export async function montar(id: string, plan?: Plan, previousDir?: string) {
  if (!plan) {
    const e = catalog().find(
      (e) =>
        e.id === id ||
        e.c.clipe ===
          (
            {
              pais: 'video-a1-abertura',
              'faisca-1': 'computacao-faisca-a01-p01',
              'faisca-2': 'computacao-faisca-a01-p02',
              'arquiteto-1': 'olitef-arquiteto-fundamentos-a01-p01',
            } as Record<string, string>
          )[id],
    )
    if (!e) throw Error('Clipe fora do catálogo')
    const dest = join(work, id, 'filme')
    mkdirSync(dest, { recursive: true })
    plan = prepare(e, recipe.parse(JSON.parse(read(e.file))), dest, false)
  }
  const { out, profile } = plan
  const { at: _at, pcm, ...speech } = plan.voice
  const { duration } = speech
  const {
    curso: course,
    c: { clipe: clip, locutor: speaker },
  } = plan.e
  const title = (plan.draft ? 'Prévia · ' : '') + plan.e.c.titulo
  const fps = 30,
    frames = Math.round(duration * fps)
  const scene = new Cena({
    chave: clip,
    titulo: title,
    largura: 1920,
    altura: 1080,
    quadros: frames,
    fps,
  })
  const tracks = new Map<string, { id: string; prop: string; points: Map<number, number> }>()
  function key(target: string, prop: string, points: Key[]) {
    const ref = target + '.' + prop
    if (!tracks.has(ref)) tracks.set(ref, { id: target, prop, points: new Map() })
    for (const [s, n] of points)
      tracks.get(ref)!.points.set(Math.max(0, Math.min(frames, Math.round(fps * s))), n)
  }
  function show(target: string, start: number, end = duration, move = true, seca = false) {
    // Os quadros de uma troca no lugar aparecem e somem inteiros, sem transparência entre um e outro.
    if (seca) {
      for (const pontos of trocaSeca(start, end, duration, fps)) key(target, 'opacity', pontos)
      return
    }
    if (end - start < 0.42) throw Error('Peça curta demais para surgir e sumir: ' + target)
    if (start > 0) {
      key(target, 'opacity', [
        [0, 0],
        [start, 0],
        [start + 0.24, 100],
      ])
      if (move)
        key(target, 'y', [
          [0, 36],
          [start, 36],
          [start + 0.38, 0],
        ])
    }
    if (end < duration)
      key(target, 'opacity', [
        [end - 0.18, 100],
        [end, 0],
      ])
  }
  const handNodes = new Set<string>()
  const handsFor = (who: string, side: string) => {
    const shapes = ['point', 'present', 'alto', 'palma', 'open']
    if (side === 'd' && plan?.r.gestos.some((g) => g.ator === who && g.pose.startsWith('joinha-')))
      shapes.push('joinha-cima', 'joinha-baixo')
    if (side === 'd' && plan?.r.gestos.some((g) => g.ator === who && g.pose === 'dedos-andando'))
      shapes.push('passinhos')
    if (side === 'd') {
      for (const count of ['dois', 'tres', 'quatro'])
        if (plan?.r.gestos.some((g) => g.ator === who && g.pose === 'mostrar-' + count))
          shapes.push(count)
    }
    if (plan?.r.gestos.some((g) => g.ator === who && g.pose === 'telhado')) shapes.push('teto')
    return shapes
  }
  const cast: string[] = []
  function actor(who: string, x: number, y: number, s: number, start = 0, end = duration) {
    cast.push(who)
    let side = 'e'
    let source = read(join(art, 'prototipos', who + '.svg'))
    if (handsFor(who, 'd').includes('joinha-cima')) {
      // No sistema local da mão, y segue o antebraço e x aponta para o polegar.
      const anchor = /(<g data-hand-anatomy="d"[^>]*>)(?=<g data-hand="open">)/
      const skin = source.match(
        /data-hand-anatomy="d"[^>]*><g data-hand="open"><path [^>]*fill="(#[a-fA-F0-9]+)"/,
      )?.[1]
      if (!skin) throw Error('Confira a mão direita de ' + who)
      const thumb = (dir: string, flip: number) =>
        `<g data-hand="joinha-${dir}" style="display:none"><g transform="scale(${flip} 1)"><path d="M-8-5Q0-7 8-5C10 1 17 4 23 4C28 4 29 9 25 12C22 14 18 14 14 13L14 23Q14 29 8 28Q4 31 0 29Q-5 30-7 27Q-12 27-12 21L-12 10Q-12 6-8 2Z" fill="${skin}"/><path d="M8 28Q6 26 6 21M0 29L0 22M-7 27L-6 21M14 13Q11 13 8 12" fill="none" stroke="#a5583b" stroke-width="1.1" stroke-linecap="round" opacity=".64"/></g></g>`
      source = source.replace(anchor, '$1' + thumb('cima', 1) + thumb('baixo', -1))
    }
    if (
      handsFor(who, 'd').some((hand) =>
        ['passinhos', 'teto', 'dois', 'tres', 'quatro'].includes(hand),
      )
    ) {
      const skin = source.match(
        /data-hand-anatomy="d"[^>]*><g data-hand="open"><path [^>]*fill="(#[a-fA-F0-9]+)"/,
      )?.[1]
      if (!skin) throw Error('Sem pele de referência para as mãos de ' + who)
      source = source.replace(/<g data-hand-anatomy="([de])"[^>]*>/g, (tag, side) => {
        const hands = handsFor(who, side)
        if (hands.includes('teto'))
          tag += `<g data-hand="teto" style="display:none"><g transform="rotate(-13)"><path d="M-8-5H8L10 14L7 38Q6 43 2 43Q-1 46-4 42Q-7 42-8 37L-9 22Q-15 22-14 17L-10 8Z" fill="${skin}"/><path d="M-4 40L-4 23M2 41L2 22M-9 21L-6 14" fill="none" stroke="#ad654c" stroke-width="1.1" opacity=".7" stroke-linecap="round"/></g></g>`
        // A ponta do indicador e a do médio se separam. O polegar repousa nos dedos recolhidos.
        if (hands.includes('dois'))
          tag += `<g data-hand="dois" style="display:none"><path d="M-9-7H9L11 5Q17 11 12 21L18 39C19 45 12 47 10 41L3 25Q2 23 1 25L-3 43C-4 49-12 48-11 42L-8 25Q-13 28-15 23Q-19 23-18 16L-15 10Q-14 7-10 6Z" fill="${skin}"/><path d="M12 19Q13 14 8 13L-1 11Q-6 11-5 16L-1 19 4 20M-8 25Q-5 24-7 19L-9 15M-15 23Q-12 23-13 19L-14 15" stroke="#ac674b" stroke-width="1.15" stroke-linecap="round" fill="none" opacity=".76"/></g>`
        // Mesma palma de quatro. O mínimo fecha e o polegar o segura.
        if (hands.includes('tres'))
          tag += `<g data-hand="tres" style="display:none"><path d="M-9-7H9L12 9Q14 15 10 20L15 37C16 42 9 44 7 38L3 23L4 42C4 47-3 47-3 42L-4 23L-8 39C-9 44-16 42-15 37L-12 23Q-20 27-18 17L-15 11Q-14 7-10 5Z" fill="${skin}"/><path d="M11 9Q8 6-7 12C-12 14-10 20-5 19L4 17M-12 23Q-10 22-11 19L-13 15M-8 5Q-3 8 0 7" stroke="#ac674b" stroke-width="1.15" stroke-linecap="round" fill="none" opacity=".76"/></g>`
        if (hands.includes('quatro'))
          tag += `<g data-hand="quatro" style="display:none"><path d="M-9-7H9L12 9Q14 15 10 20L14 37C15 42 8 44 7 38L3 23L4 42C4 47-3 47-3 42L-4 23L-7 39C-8 44-15 43-14 38L-11 22L-16 33C-19 37-24 34-22 29L-15 13Q-11 4-9-7Z" fill="${skin}"/><path d="M11 9Q7 7-4 12C-10 15-6 20-1 19L7 17M-8 5Q-3 8 0 7" stroke="#ac674b" stroke-width="1.15" stroke-linecap="round" fill="none" opacity=".76"/></g>`
        if (hands.includes('passinhos'))
          tag += `<g data-hand="passinhos" style="display:none"><g transform="rotate(90)"><path d="M-6-11H10Q20-11 20 1V12Q21 19 16 19H0Q-4 20-6 16L-7 11Q-18 10-14 4Z" fill="${skin}"/><g data-part="passo-a"><path d="M-5 11H4L3 35Q2 41-3 39Q-6 38-6 35Z" fill="${skin}"/></g><g data-part="passo-b"><path d="M7 10H16L18 37Q17 42 13 41Q10 41 9 37Z" fill="${skin}"/></g><path d="M-9 10Q-3 10-1 5M3 20L5 15M7 20L6 15" fill="none" stroke="#ad654c" stroke-width="1.1" opacity=".7" stroke-linecap="round"/></g></g>`
        return tag
      })
    }
    if (plan?.r.gestos.some((g) => g.ator === who && g.pose === 'pular')) {
      // O corpo sobe e a sombra fica no chão: ela é a primeira elipse do personagem.
      const body = source.match(/<g[^>]*data-character[^>]*>\s*<ellipse[^>]*\/>/)?.[0]
      if (!body) throw Error('Sem sombra separada em ' + who)
      source = source.replace(body, () => body + '<g data-part="salto">')
      source = source.replace(/<\/g>(\s*<\/svg>)/, '</g></g>$1')
    }
    if (plan?.r.gestos.some((g) => g.ator === who && g.pose === 'passo-e-volta')) {
      // A sombra acompanha o centro de gravidade. As pernas giram em torno dos quadris.
      source = source
        .replace(/<svg[^>]*>/, '$&<g data-part="danca">')
        .replace('</svg>', '</g></svg>')
    }
    source = comRostos(
      source,
      who,
      plan?.r.gestos.filter((g) => g.ator === who).map((g) => g.pose) ?? [],
    )
    const svg = source
      .replace(/<g([^>]*)>/g, (a, attrs) => {
        const role = attrs.match(/data-part="([^"]+)"/)?.[1]
        const hand = attrs.match(/data-hand="([^"]+)"/)?.[1]
        if (role?.startsWith('braco-')) side = role.at(-1)
        const pupil = attrs.match(/data-pupil="([de])"/)?.[1]
        const eye = attrs.match(/data-eye="([de])"/)?.[1]
        const name =
          role ||
          (hand && hand + '-' + side) ||
          (pupil && 'pupila-' + pupil) ||
          (eye && 'olho-' + eye)
        return name ? '<g id="' + who + '-' + name + '"' + attrs + '>' : a
      })
      .replace(/\sdata-[a-z0-9-]+="[^"]*"/g, '')
      .replaceAll(' style="display:none"', ' opacity="0"')
    const node = scene.svg(who, svg, { x, y, escala: s, ancora: [240, 0] })
    show(node, start, end)
    return node
  }
  const shots: Shot[] = []
  const tracados: { name: string; start: number; span: number }[] = []
  type Alvo = { x: number; y: number }
  const gestures: {
    at: number
    pose: string
    actor: string
    aim?: Alvo
    seconds?: number
    mouthAfter?: number
  }[] = []
  const gesture = (
    t: number,
    pose: string,
    actor = speaker,
    aim?: Alvo,
    seconds?: number,
    mouthAfter?: number,
  ) =>
    gestures.push({
      at: t,
      pose,
      actor,
      aim,
      seconds,
      ...(mouthAfter === undefined ? {} : { mouthAfter }),
    })
  // A boca que a professora segura no silêncio, depois da palavra. A fala continua com a boca dela.
  const heldMouths: { from: number; to: number; pose: 'O' }[] = []
  const holdMouth = (t: number, seconds: number, pose: 'O') => {
    const end = t + seconds
    const spoken = speech.words.filter((w: any) => w.start < end && w.end > t).at(-1)
    const from = Math.ceil(Math.max(t, spoken?.end ?? t) * fps)
    const to = Math.round(end * fps)
    if (from >= to) throw Error('Não há silêncio para segurar a boca')
    heldMouths.push({ from, to, pose })
  }
  const flights: [number, number][] = []
  if (plan) {
    plan.compose({
      wings: (from, to) => flights.push([from, to]),
      actor,
      gesture,
      holdMouth,
      key,
      shots,
      draw(name, xml, x, y, s, start, end, deslizar = true, tracarS, seca) {
        const id = scene.svg(name, xml, { x, y, escala: s, ancora: [0, 0] })
        show(id, start, end, deslizar, seca)
        if (tracarS) tracados.push({ name, start, span: tracarS })
        return id
      },
    })
  }
  const project = JSON.parse(await scene.projeto())
  const anim = project.motion.animations[0],
    board = project.artboards[0]
  anim.mode = 'once'
  if (shots.length || plan) {
    const world = 'node-camera'
    board.scene.nodes = [
      {
        id: world,
        name: 'Câmera',
        tag: 'g',
        attrs: {},
        transform: { x: 0, y: 0, rotation: 0, sx: 1, sy: 1, px: 960, py: 540, opacity: 100 },
        children: board.scene.nodes,
      },
    ]
    for (const [prop, points] of cameraKeys(shots, fps, frames)) key(world, prop, points)
    const framed = new Set(shots.flatMap((s) => s.compor.flatMap((v) => v.ids)))
    const root = board.scene.nodes[0]
    root.children = root.children.map((child: any) => {
      if (!framed.has(child.name)) return child
      const id = 'node-enquadramento-' + child.name
      for (const [prop, points] of cameraKeys(shots, fps, frames, child.name)) key(id, prop, points)
      return {
        id,
        name: 'Plano · ' + child.name,
        tag: 'g',
        attrs: {},
        transform: { x: 0, y: 0, rotation: 0, sx: 1, sy: 1, px: 0, py: 0, opacity: 100 },
        children: [child],
      }
    })
    save(join(out, 'camera.json'), shots)
  }
  const nodes = new Map<string, any>()
  function walk(n: any) {
    nodes.set(n.name, n)
    n.children?.forEach(walk)
  }
  board.scene.nodes.forEach(walk)
  const node = (name: string) => {
    const n = nodes.get(name)
    if (!n) throw Error('Sem peça ' + name)
    return n
  }
  const rotors = new Set<string>()
  for (const part of plan?.r.pecas ?? []) {
    if (!part.giro) continue
    const rotor = node(part.id)
    const dims = read(pathSVG(part.arte))
      .match(/viewBox="([^"]+)"/)![1]!
      .split(/[ ,]+/)
      .map(Number)
    rotor.transform.px = part.x + (part.escala * dims[2]!) / 2
    rotor.transform.py = part.y + (part.escala * dims[3]!) / 2
    rotors.add(rotor.id)
  }
  // Segmentos em ordem de desenho. Cada um continua editável na linha do tempo.
  for (const { name, start, span } of tracados) {
    const parts = node(name).children
    if (!parts?.length || parts.some((n: any) => n.tag !== 'path'))
      throw Error('O traçado precisa de caminhos SVG em sequência em ' + name)
    const step = span / parts.length
    parts.forEach((n: any, i: number) => {
      const finish = start + step * (i + 1)
      key(n.id, 'opacity', [
        [Math.max(0, finish - Math.max(1 / fps, step)), 0],
        [finish, 100],
      ])
    })
  }
  for (const who of cast) {
    const body = node(who + '-corpo')
    const arms = body.children.filter((n: any) => n.name.startsWith(who + '-braco-'))
    body.children = body.children.filter((n: any) => !arms.includes(n))
    if (handsFor(who, 'd').includes('teto')) {
      // A elevação do ombro mantém as mangas na frente do cabelo.
      for (const arm of arms) {
        const [px, py] = arm.attrs.transform
          .match(/translate\(([^)]+)\)/)[1]
          .split(/[ ,]+/)
          .map(Number)
        const name = arm.name + '-alcance'
        const wrapper = {
          id: arm.id + '-alcance',
          name,
          tag: 'g',
          attrs: {},
          transform: { x: 0, y: 0, rotation: 0, sx: 1, sy: 1, px, py, opacity: 100 },
          children: [arm],
        }
        body.children.push(wrapper)
        nodes.set(name, wrapper)
      }
      continue
    }
    body.children.splice(
      body.children.findIndex((n: any) => n.name === who + '-cabeca'),
      0,
      ...arms,
    )
  }
  const mouthNodes = (actor: string) =>
    Object.fromEntries(
      mouths.map((p: string) => {
        const n = node(actor + '-boca-' + p)
        delete n.attrs.display
        delete n.attrs.opacity
        n.transform.opacity = p === 'rest' ? 100 : 0
        return [p, n.id]
      }),
    )
  if (nodes.has('zappy')) {
    mouthNodes('zappy')
    for (const [side, px, turn] of [
      ['d', 240, 18],
      ['e', 260, -18],
    ] as const) {
      const wing = node('zappy-asa-' + side)
      Object.assign(wing.transform, { px, py: 331 })
      for (const [from, to] of flights) {
        const beats: Key[] = [[from, 0]]
        for (let t = from + 0.13, i = 0; t < to - 0.13; t += 0.13, i++)
          beats.push([t, i % 2 ? -turn / 2 : turn])
        key(wing.id, 'rotation', [...beats, [to, 0]])
      }
    }
  }
  const targets = mouthNodes(speaker)
  const quiet = (t: number, span: number) =>
    plan.pauses.some((p) => !p.viva && t + span >= p.start && t - span <= p.end)
  const guestLines = plan.guests
  const guests = [...new Set(guestLines.map((g) => g.actor))].map((actor) => ({
    actor,
    targets: mouthNodes(actor),
    lines: guestLines.filter((g) => g.actor === actor).map(({ from, to }) => ({ from, to })),
  }))
  // Um `piscar` com `segundos` mantém os olhos fechados. O piscar automático espera esse trecho acabar.
  const closed = (who: string, t: number) =>
    gestures.some(
      (g) =>
        g.actor === who &&
        // Numa expressão curta, piscar esconderia justamente os olhos que a criança precisa ver.
        (g.pose === 'piscar' || (ehRosto(g.pose) && g.seconds! < 1.5)) &&
        g.seconds &&
        t > g.at - 0.3 &&
        t < g.at + g.seconds + 0.3,
    )
  for (const who of cast) {
    const eyes = node(who + '-olhos')
    eyes.transform.py = 0
    for (let s = 2.2 + cast.indexOf(who) * 0.57; s < duration; s += 3.7 + Math.sin(s)) {
      if (quiet(s, 0.12) || closed(who, s)) continue
      key(eyes.id, 'sy', [
        [s - 0.08, 1],
        [s, 0.07],
        [s + 0.1, 1],
      ])
    }
    for (const part of ['cabeca', 'cabelo-tras']) {
      const head = node(who + '-' + part)
      Object.assign(head.transform, { px: 240, py: 170 })
      for (let t = 1; t < duration; t += 5.4) {
        if (quiet(t, 0.55)) continue
        key(head.id, 'rotation', [
          [t - 0.5, 0],
          [t, 1.8],
          [t + 0.5, 0],
        ])
      }
    }
  }
  // O rosto muda de uma vez, no quadro da palavra. Na fala, só a boca volta a ser a da fala.
  const comRosto = new Map(
    cast.map((who) => [who, emOrdem(gestures.filter((g) => g.actor === who))]),
  )
  for (const [who, trechos] of comRosto) {
    if (!trechos.length) continue
    const falas = [
      ...(who === speaker
        ? speech.words
            .filter(
              (w: any) => !guestLines.some((g) => w.start * fps < g.to && w.end * fps > g.from),
            )
            .map((w: any) => ({ from: w.start - 0.04, to: w.end + 0.06 }))
        : []),
      ...guestLines
        .filter((g) => g.actor === who)
        .map((g) => ({ from: g.from / fps, to: g.to / fps })),
    ]
    const troca = (name: string, inicio: number, liga: Key[]) => {
      const n = node(name)
      handNodes.add(n.id)
      delete n.attrs.display
      delete n.attrs.opacity
      n.transform.opacity = inicio
      key(n.id, 'opacity', [[0, inicio], ...liga])
    }
    const janelas = trechos.map((v) => ({ ...v, livre: silencios(v, falas) }))
    troca(
      who + '-boca',
      100,
      janelas.flatMap((v) =>
        v.livre.flatMap(([a, b]): Key[] => [
          [a, 0],
          [b, 100],
        ]),
      ),
    )
    for (const pose of new Set(trechos.map((v) => v.pose))) {
      const daqui = janelas.filter((v) => v.pose === pose)
      const trocas = (v: [number, number][]) =>
        v.flatMap(([a, b]): Key[] => [
          [a, 100],
          [b, 0],
        ])
      troca(who + '-' + pose, 0, trocas(daqui.flatMap((v) => v.livre)))
      if (rostos[pose]!.palpebra)
        troca(who + '-' + pose + '-palpebra', 0, trocas(daqui.map((v) => [v.at, v.end])))
    }
    for (const [i, side] of (['e', 'd'] as const).entries()) {
      const brow = node(who + '-sobrancelha-' + side)
      Object.assign(brow.transform, { px: side === 'e' ? -38 : 38, py: -37 })
      const eye = node(who + '-olho-' + side)
      Object.assign(eye.transform, { px: side === 'e' ? -36 : 36, py: 0 })
      let antes = { y: 0, rotation: 0, olho: 1 }
      for (const v of trechos) {
        const r = rostos[v.pose]!
        const [y, graus] = r.sobrancelhas[i]!
        const novo = { y, rotation: side === 'e' ? graus : -graus, olho: r.olho ?? 1 }
        const anima = (id: string, prop: string, a: number, b: number, volta: number) => {
          if (a === b && b === volta) return
          key(id, prop, [
            [v.at - 0.1, a],
            [v.at + 0.03, b],
            ...(v.emenda
              ? []
              : ([
                  [v.end - 0.1, b],
                  [v.end + 0.03, volta],
                ] as Key[])),
          ])
        }
        anima(brow.id, 'y', antes.y, novo.y, 0)
        anima(brow.id, 'rotation', antes.rotation, novo.rotation, 0)
        for (const eixo of ['sx', 'sy']) anima(eye.id, eixo, antes.olho, novo.olho, 1)
        antes = v.emenda ? novo : { y: 0, rotation: 0, olho: 1 }
      }
    }
  }
  for (const event of gestures) {
    if (ehRosto(event.pose)) continue
    const t = event.at,
      who = event.actor,
      actorInfo = plan?.r.atores.find((a) => a.id === who)
    const end = Math.min(duration, t + (event.seconds ?? 1.3))
    if (!actorInfo) continue
    if (event.pose === 'piscar')
      key(node(who + '-olhos').id, 'sy', [
        [t - 0.09, 1],
        [t, 0.05],
        ...(event.seconds ? ([[t + event.seconds, 0.05]] as Key[]) : []),
        [t + (event.seconds ?? 0) + 0.115, 1],
      ])
    if (event.pose === 'passo-e-volta') {
      // Abre, junta, respira e inverte a perna que conduz o passo.
      const frames = (v: number[]): Key[] => v.map((x, i) => [t + (event.seconds! * i) / 10, x])
      const corpo = node(who + '-danca')
      // Com uma marca no chão, repete o passo lateral até ela e volta ao ponto inicial.
      if (event.aim) {
        const distance = (event.aim.x - actorInfo.x) / actorInfo.escala
        const dir = Math.sign(distance)
        const n = Math.max(1, Math.round(Math.abs(distance) / 116))
        const stride = (f: (step: number, phase: number, d: number) => number): Key[] => {
          const out: Key[] = []
          for (let i = 0; i <= 8 * n + 2; i++) {
            const back = i > 4 * n + 1,
              j = back ? 8 * n + 2 - i : Math.min(i, 4 * n)
            out.push([t + (event.seconds! * i) / (8 * n + 2), f(Math.floor(j / 4), j % 4, dir)])
          }
          return out
        }
        key(
          corpo.id,
          'x',
          stride((s, p) => ((s + [0, 0.18, 0.5, 0.82][p]!) * distance) / n),
        )
        key(
          corpo.id,
          'y',
          stride((s, p) => [0, 4, 6, 4][p]!),
        )
        for (const side of ['d', 'e']) {
          const leg = node(who + '-coxa-' + side)
          const xy = leg.attrs.transform
            .match(/translate\(([^)]+)\)/)[1]
            .split(/[ ,]+/)
            .map(Number)
          Object.assign(leg.transform, { px: xy[0], py: xy[1] })
          const leads = (side === 'd') === dir > 0
          key(
            leg.id,
            'rotation',
            stride((s, p, d) => d * (leads ? [0, -10, -11, -4] : [0, 4, 11, 10])[p]!),
          )
          key(
            leg.id,
            'sy',
            stride((s, p) => (p === (leads ? 1 : 3) ? 0.93 : 1)),
          )
        }
        continue
      }
      key(corpo.id, 'x', frames([0, 14, 46, 78, 92, 92, 78, 46, 14, 0, 0]))
      key(corpo.id, 'y', frames([0, 3, 5, 3, 0, 0, 3, 5, 3, 0, 0]))
      for (const lado of ['d', 'e']) {
        const sinal = lado === 'd' ? 1 : -1
        const coxa = node(who + '-coxa-' + lado)
        const quadril = coxa.attrs.transform?.match(/^translate\(([\d.]+) ([\d.]+)\)$/)
        if (!quadril) throw Error('Confira o pivô de ' + who + ' na perna ' + lado)
        coxa.transform.px = Number(quadril[1])
        coxa.transform.py = Number(quadril[2])
        key(
          coxa.id,
          'rotation',
          frames([
            0,
            sinal > 0 ? -8 : 3,
            -10 * sinal,
            sinal > 0 ? -3 : 8,
            0,
            0,
            sinal > 0 ? -3 : 8,
            -10 * sinal,
            sinal > 0 ? -8 : 3,
            0,
            0,
          ]),
        )
        key(
          coxa.id,
          'sy',
          frames(
            sinal > 0
              ? [1, 0.93, 1, 1, 1, 1, 1, 1, 0.93, 1, 1]
              : [1, 1, 1, 0.93, 1, 1, 0.93, 1, 1, 1, 1],
          ),
        )
      }
    }
    if (event.pose === 'pular') {
      // Parábola em trechos de dois quadros, como o pulo do gato: ninguém para no alto.
      const air = 0.5,
        steps = Math.round((air * fps) / 2)
      key(
        node(who + '-salto').id,
        'y',
        Array.from({ length: steps + 1 }, (_, i): Key => {
          const u = i / steps
          return [t - 0.05 + air * u, -56 * 4 * u * (1 - u)]
        }),
      )
    }
    for (const side of ['d', 'e']) {
      const animate = (id: string, prop: string, value: number) =>
        key(id, prop, [
          [t - 0.13, 0],
          [t, value],
          [Math.max(t, end - 0.15), value],
          [end, 0],
        ])
      if (event.aim && event.pose !== 'segurar-d') {
        const bearing = Math.atan2(
          event.aim.y - actorInfo.y - 135 * actorInfo.escala,
          event.aim.x - actorInfo.x,
        )
        const pupil = node(who + '-pupila-' + side)
        animate(pupil.id, 'x', Math.cos(bearing) * 4.2)
        animate(pupil.id, 'y', Math.sin(bearing) * 2.8)
      }
      const expression = (
        {
          surpresa: -6,
          pensar: side === 'e' ? -4 : 1.5,
          comemorar: -4,
          pular: -4,
          escuta: -2,
        } as Record<string, number>
      )[event.pose]
      const temRosto = comRosto.get(who)?.some((v) => v.at < end + 0.2 && v.end > t - 0.3)
      if (expression && !temRosto) animate(node(who + '-sobrancelha-' + side).id, 'y', expression)
    }
  }
  for (const person of cast)
    for (const side of ['d', 'e']) {
      const arm = node(person + '-braco-' + side),
        fore = node(person + '-antebraco-' + side)
      for (const part of [arm, fore]) {
        const xy = part.attrs.transform
          .match(/translate\(([^)]+)\)/)[1]
          .split(/[ ,]+/)
          .map(Number)
        Object.assign(part.transform, { px: xy[0], py: xy[1] })
      }
      const shapes = handsFor(person, side)
      for (const shape of shapes) {
        const n = node(person + '-' + shape + '-' + side)
        handNodes.add(n.id)
        delete n.attrs.display
        delete n.attrs.opacity
        n.transform.opacity = shape === 'open' ? 100 : 0
      }
      let prev = [0, 0]
      let roof = false
      let fromClap = false,
        fromLift = false
      for (const event of gestures.filter((e) => e.actor === person).sort((a, b) => a.at - b.at)) {
        const t = event.at
        if (
          ehRosto(event.pose) ||
          ['olhar', 'piscar', 'surpresa', 'pensar', 'passo-e-volta'].includes(event.pose)
        )
          continue
        if (event.pose === 'telhado' || roof) {
          const raise = !roof
          const sign = side === 'd' ? 1 : -1
          const lift = node(person + '-braco-' + side + '-alcance')
          const at = (s: number) => (raise ? t - 0.62 + s : t - s)
          const path = [
            [0, 0, 0, 1],
            [0.19, -66, -35, 1],
            [0.36, -116, -46, 1.1],
            [0.5, -142, -59, 1.29],
            [0.62, -153.45, -62.62, 1.37],
          ] as const
          for (const [i, part] of [arm, fore].entries()) {
            key(
              part.id,
              'rotation',
              path.map(([dt, up, low]): Key => [at(dt), sign * (i ? low : up)]),
            )
          }
          key(
            lift.id,
            'sy',
            path.map(([dt, , , scale]): Key => [at(dt), scale]),
          )
          for (const shape of shapes)
            key(node(person + '-' + shape + '-' + side).id, 'opacity', [
              [t - 0.62, shape === (raise ? 'open' : 'teto') ? 100 : 0],
              [t - (raise ? 0.46 : 0.16), shape === (raise ? 'teto' : 'open') ? 100 : 0],
            ])
          prev = raise ? [-153.45 * sign, -62.62 * sign] : [0, 0]
          roof = raise
          fromClap = fromLift = false
          continue
        }
        if (
          event.pose === 'segurar-d' ||
          event.pose === 'soltar-d' ||
          event.pose === 'encaixar-d'
        ) {
          if (side === 'e') continue
          const wrist = node(person + '-mao-d')
          if (event.pose === 'soltar-d') {
            key(wrist.id, 'opacity', [
              [t - 1 / fps, 0],
              [t, 100],
            ])
            for (const part of [arm, fore])
              key(part.id, 'rotation', [
                [t - 1 / fps, prev[part === arm ? 0 : 1]!],
                [t, 0],
              ])
            prev = [0, 0]
            continue
          }
          const a = plan!.r.atores.find((a) => a.id === person)!
          const dx = (event.aim!.x - a.x) / a.escala + 240 - arm.transform.px
          const dy = (event.aim!.y - a.y) / a.escala - arm.transform.py
          const touch = event.pose === 'encaixar-d'
          const angles = pointAt(
            dx,
            dy,
            fore.transform.py,
            wrist.transform.py || 84,
            touch ? -1 : 1,
          )
          if (!angles.reachable) throw Error('Objeto fora do alcance de ' + person)
          const target = [angles.shoulder + 10, angles.elbow - 5]
          for (const [i, part] of [arm, fore].entries())
            key(part.id, 'rotation', [
              [t - event.seconds!, prev[i]!],
              [t, target[i]!],
            ])
          if (touch) {
            for (const shape of shapes)
              key(node(person + '-' + shape + '-' + side).id, 'opacity', [
                [t, shape === 'open' ? 100 : 0],
              ])
          } else key(wrist.id, 'opacity', [[t, 0]])
          prev = target
          continue
        }
        if (event.pose === 'vestir-meia' || event.pose === 'calcar-tenis') {
          // Mímica de puxar o punho da meia e empurrar o pé para dentro do tênis.
          const sign = side === 'd' ? 1 : -1
          const pull = event.pose === 'vestir-meia'
          const heights = pull ? [124, 107, 59, 51] : [71, 94, 121, 115]
          const span = event.seconds! - 0.25
          const path = heights.map((y, j) => {
            const spread = pull ? [34, 38, 47, 48][j]! : [56, 53, 39, 34][j]!
            const aim = pointAt(240 + sign * spread - arm.transform.px, y, 89, 84, sign)
            return [aim.shoulder + 10 * sign, aim.elbow - 5 * sign]
          })
          for (const [i, part] of [arm, fore].entries()) {
            key(part.id, 'rotation', [
              [t - 0.22, prev[i]!],
              ...path.map((v, j): Key => [t + (span * j) / 3, v[i]!]),
            ])
            prev[i] = path.at(-1)![i]!
          }
          for (const shape of shapes)
            key(node(person + '-' + shape + '-' + side).id, 'opacity', [
              [t - 0.16, shape === 'open' ? 100 : 0],
            ])
          fromClap = fromLift = false
          continue
        }
        if (event.pose === 'pulo-com-a-mao') {
          // O braço voltado ao palco imita dois saltos. A mão sobe, avança e pousa.
          const actor = plan?.r.atores.find((a) => a.id === person)
          const active = side === ((actor?.x ?? 0) < 960 ? 'd' : 'e')
          const sign = side === 'd' ? -1 : 1
          const span = event.seconds! - 0.27
          const hops = Math.max(1, Math.round(span / 1.45))
          for (const [i, part] of [arm, fore].entries()) {
            const wave: Key[] = [[t - 0.22, prev[i]!]]
            for (let j = 0; j < hops; j++) {
              const start = t + (j * span) / hops
              const len = span / hops
              if (active) {
                wave.push(
                  [start, sign * (i ? 56 : 15)],
                  [start + len * 0.36, sign * (i ? 82 : 35)],
                  [start + len * 0.75, sign * (i ? 24 : 47)],
                )
              }
            }
            prev[i] = active ? sign * (i ? 56 : 15) : 0
            wave.push([t + span, prev[i]!])
            key(part.id, 'rotation', wave)
          }
          for (const shape of shapes)
            key(node(person + '-' + shape + '-' + side).id, 'opacity', [
              [t - 0.2, shape === 'open' ? 100 : 0],
            ])
          fromClap = fromLift = false
          continue
        }
        if (event.pose === 'bater-asas') {
          // Ombros abrem juntos. O antebraço acompanha com pequeno atraso.
          const span = event.seconds! - 0.27
          const beats = Math.max(1, Math.round(span / 0.81))
          const sign = side === 'd' ? 1 : -1
          for (const [i, part] of [arm, fore].entries()) {
            const wave: Key[] = [[t - 0.22, prev[i]!]]
            for (let j = 0; j <= 2 * beats; j++) {
              const angle = i ? (j % 2 ? -6 : -20) : j % 2 ? -37 : -87
              wave.push([t + (j * span) / (2 * beats) + i * 0.04, sign * angle])
            }
            key(part.id, 'rotation', wave)
            prev[i] = sign * (i ? -20 : -87)
          }
          for (const shape of shapes)
            key(node(person + '-' + shape + '-' + side).id, 'opacity', [
              [t - 0.21, shape === 'open' ? 100 : 0],
            ])
          fromClap = fromLift = false
          continue
        }
        // A mesma mão da palma, sustentada até a preparação para o repouso.
        const hold = event.pose === 'palmas-juntas' ? event.seconds! - 0.55 : 0
        const pose = armPose(
          hold
            ? 'palma'
            : event.pose === 'comemorar' || event.pose === 'pular'
              ? 'maos-ao-alto'
              : event.pose === 'mao-direita'
                ? 'repouso'
                : event.pose === 'dar-mao-d'
                  ? 'apontar-e'
                  : event.pose,
          side,
          arm.transform.px,
          person,
        )
        const lifting = ['maos-ao-alto', 'comemorar', 'pular'].includes(event.pose)
        const thumb = side === 'd' && event.pose.startsWith('joinha-')
        let hand = thumb ? event.pose : pose.hand
        let { shoulder, elbow } = pose
        if (event.pose === 'abracar') {
          // Cotovelos para fora, punhos escondidos atrás do brinquedo.
          shoulder = side === 'd' ? -11 : 11
          elbow = side === 'd' ? 106 : -106
          hand = 'open'
        }
        if (event.pose === 'bracos-abertos') {
          hand = 'alto'
          shoulder = side === 'd' ? -74 : 74
          elbow = side === 'd' ? -17 : 17
        }
        // “E agora?”: cotovelos junto do corpo e as duas mãos abertas para fora, por igual.
        if (event.pose === 'e-agora') {
          hand = 'alto'
          shoulder = side === 'd' ? -24 : 24
          elbow = side === 'd' ? -76 : 76
        }
        if (event.pose === 'dar-mao-' + side) {
          shoulder = side === 'd' ? -28 : 45
          elbow = side === 'd' ? -17 : 50
        }
        if (
          ['mao-pare', 'mostrar-dois', 'mostrar-tres', 'mostrar-quatro'].includes(event.pose) &&
          side === 'd'
        ) {
          hand = event.pose === 'mao-pare' ? 'alto' : event.pose.slice('mostrar-'.length)
          shoulder = -63
          elbow = -112
        }
        // A direita anatômica de quem está de frente fica à esquerda da tela.
        if (event.pose === 'mao-direita' && side === 'e') {
          hand = 'alto'
          shoulder = 63
          elbow = 112
        }
        if (event.pose === 'dedos-andando' && side === 'd') {
          hand = 'passinhos'
          shoulder = -43
          elbow = -42
          for (const [j, id] of ['passo-a', 'passo-b'].entries()) {
            const digit = node(person + '-' + id)
            Object.assign(digit.transform, { px: j ? 11 : 0, py: 13 })
            key(
              digit.id,
              'rotation',
              [0, 1, 2, 3, 4, 5, 6].map(
                (i): Key => [t + i * 0.14, i === 6 ? 0 : (i + j) % 2 ? 20 : -17],
              ),
            )
          }
        }
        if (thumb) {
          shoulder = event.pose === 'joinha-cima' ? -44 : -34
          elbow = -85 - shoulder
        }
        if (event.aim && hand === 'point' && plan) {
          const a = plan.r.atores.find((a) => a.id === person)!
          const dx = (event.aim.x - a.x) / a.escala + 240 - arm.transform.px
          const dy = (event.aim.y - a.y) / a.escala - arm.transform.py
          const sign = side === 'd' ? 1 : -1
          if (dx * sign <= 0) throw Error('Troque o lado do apontar para ' + person)
          const wrist = node(person + '-mao-' + side)
          const s = Number(wrist.attrs.transform.match(/scale\(([^)]+)\)/)?.[1] ?? 1)
          const lower = Number(wrist.attrs.transform.match(/translate\(0 ([^)]+)\)/)[1]) + 44 * s
          const tip = 8 * s * sign
          const angles = pointAt(dx, dy, fore.transform.py, Math.hypot(lower, tip), -sign)
          const rotation = (target: any) =>
            Number(target.attrs.transform.match(/rotate\(([^)]+)\)/)?.[1] ?? 0)
          shoulder = angles.shoulder - rotation(arm)
          elbow = angles.elbow - rotation(fore) + (Math.atan2(tip, lower) * 180) / Math.PI
        }
        const sign = side === 'd' ? 1 : -1
        const lift = pointAt(240 + sign * 56 - arm.transform.px, 48, 89, 84, sign)
        const ready = pointAt(240 + sign * 31 - arm.transform.px, 30, 89, 84, sign)
        const lifted = -(lift.shoulder + lift.elbow) * sign - 9
        // O som marca o quadro de contato. Use o mesmo quadro como origem
        // para a aproximação e a abertura, mesmo com a fala entre quadros.
        const clapFrame = Math.round(t * fps)
        const clapTime = (offset: number) => (clapFrame + offset) / fps
        if (fromClap && hand === 'open') {
          key(node(person + '-palma-' + side).id, 'rotation', [
            [t - 0.23, -(ready.shoulder + ready.elbow) * sign],
            [t - 0.12, lifted],
          ])
        }
        if (hand === 'palma') {
          const palm = node(person + '-palma-' + side)
          Object.assign(palm.transform, { px: 0, py: 0, rotation: pose.palmRotation })
          // A mão conserva a mesma orientação no espaço durante todo o arco.
          // A interpolação usa os mesmos quadros e pesos que os dois ossos.
          const spread = -(ready.shoulder + ready.elbow) * sign
          const angle = (r: number) => spread * (1 - r) + pose.palmRotation * r
          key(palm.id, 'rotation', [
            [t - 0.27, lifted],
            [clapTime(-4), spread],
            [clapTime(-2), angle(0.46)],
            [clapTime(-1), angle(0.76)],
            [t, pose.palmRotation],
            [t + hold + 0.13, pose.palmRotation],
            [clapTime(7) + hold, spread],
          ])
        } else if (['alto', 'dois', 'tres', 'quatro'].includes(hand)) {
          const palm = node(person + '-' + hand + '-' + side)
          Object.assign(palm.transform, { px: 0, py: 0 })
          key(palm.id, 'rotation', [
            [t - 0.18, 0],
            [t - 0.17, lifting ? 10 : sign * 24],
            [t, 0],
          ])
          key(palm.id, 'sx', [
            [t - 0.19, 1],
            [t - 0.17, 0.52],
            [t, 1],
          ])
        }
        for (const [i, part] of [arm, fore].entries()) {
          const target = i ? elbow : shoulder
          if (hand === 'palma') {
            const wide = i ? ready.elbow - 5 * sign : ready.shoulder + 10 * sign
            key(part.id, 'rotation', [
              [t - 0.41, prev[i]!],
              [t - 0.27, i ? lift.elbow - 5 * sign : lift.shoulder + 10 * sign],
              [clapTime(-4), wide],
              [clapTime(-2), wide * 0.54 + target * 0.46],
              [clapTime(-1), wide * 0.24 + target * 0.76],
              [t, target],
              [t + hold + 0.13, target],
              [clapTime(7) + hold, wide],
            ])
            if (i) elbow = wide
            else shoulder = wide
          } else if (fromClap && hand === 'open') {
            key(part.id, 'rotation', [
              [t - 0.23, prev[i]!],
              [t - 0.12, i ? lift.elbow - 5 * sign : lift.shoulder + 10 * sign],
              [t, target],
            ])
          } else if ((lifting && prev.every((n) => n === 0)) || (fromLift && hand === 'open')) {
            const path: Key[] = liftPath(person).map(
              ([upper, lower]: [number, number], idx: number) => [
                t - (lifting ? 7 - idx : idx) / fps,
                sign * (i ? upper - lower - 5 : 10 - upper),
              ],
            )
            path.push([lifting ? t : t - 7 / fps, lifting ? target : prev[i]!])
            key(part.id, 'rotation', path)
          } else
            key(part.id, 'rotation', [
              [t - 0.22, prev[i]!],
              [t, target],
            ])
        }
        prev = [shoulder, elbow]
        for (const shape of shapes) {
          const n = node(person + '-' + shape + '-' + side)
          delete n.attrs.display
          delete n.attrs.opacity
          if (!tracks.has(n.id + '.opacity'))
            key(n.id, 'opacity', [[0, shape === 'open' ? 100 : 0]])
          key(n.id, 'opacity', [
            [
              t -
                (hand === 'palma'
                  ? 0.27
                  : fromClap && hand === 'open'
                    ? 0.12
                    : ['alto', 'dois', 'tres', 'quatro'].includes(hand)
                      ? 0.16
                      : 0.06),
              shape === hand ? 100 : 0,
            ],
          ])
        }
        fromClap = hand === 'palma'
        fromLift = lifting
      }
    }
  for (const { id: targetId, prop: property, points } of tracks.values()) {
    const i = plan ? sha(targetId + '.' + property).slice(0, 16) : anim.tracks.length
    const keys = [...points]
      .sort(([a], [b]) => a - b)
      .map(([frame, value], j) => ({
        id: 'key-' + i + '-' + (plan ? frame : j),
        frame,
        value,
        easing:
          property === 'rotation' && rotors.has(targetId)
            ? 'linear'
            : property === 'opacity' && handNodes.has(targetId)
              ? 'hold'
              : { kind: 'cubic-bezier', points: [0.32, 0, 0.2, 1] },
      }))
    anim.tracks.push({ id: 'track-' + i, targetId, property, keys })
  }
  const file = join(out, clip + '.edisvg')
  const previous = existsSync(file) ? JSON.parse(read(file)).artboards[0].production : null
  const overrides = previous?.source === speech.source ? previous.overrides : heldMouths
  if (plan) {
    const cues = plan.sounds.sort((a, b) => a.quadro - b.quadro)
    save(join(out, 'sons.json'), cues)
    save(
      join(out, 'gestos.json'),
      gestures.map((g) => ({ ...g, quadro: Math.round(g.at * fps) })),
    )
    if (!plan.draft && cues.length) speech.audio = mix(pcm, cues, out)
  }
  board.production = {
    version: 1,
    profile,
    clip,
    speaker,
    course,
    animationId: anim.id,
    targets,
    ...(guests.length ? { guests } : {}),
    overrides,
    ...speech,
  }
  anim.tracks.push(...speakingTracks(board.production, fps, frames))
  let checked = parseProject(project)
  if (plan) {
    const baseline = serializeProject(checked)
    if (previousDir) {
      const base = JSON.parse(read(join(previousDir, 'base.json')))
      const current = parseProject(JSON.parse(read(join(previousDir, clip + '.edisvg'))))
      checked = parseProject(reconcile(base, current, checked))
    }
    writeFileSync(join(out, 'base.json'), baseline)
  }
  const xml = renderEditorComposition(compileArtboard(checked, board.id))
  const result = serializeProject(checked)
  if (existsSync(file) && read(file).trim() !== result.trim()) {
    const previousFile = join(out, clip + '-' + sha(read(file)).slice(0, 12) + '.anterior.edisvg')
    if (!existsSync(previousFile)) writeFileSync(previousFile, read(file), { flag: 'wx' })
  }
  writeFileSync(file, result)
  writeFileSync(join(out, 'cena.svg'), xml)
  save(join(out, 'origem.json'), {
    version: 1,
    source: 'edisvg',
    course,
    clip,
    duration,
    width: 1920,
    height: 1080,
    fps,
    media: { kind: 'full', video: 'aula.mp4', voice: 'embedded' },
  })
  console.log(clip, frames, 'quadros', anim.tracks.length, 'trilhas', result.length)
}
if (import.meta.main) for (const id of process.argv.slice(2)) await montar(id)
