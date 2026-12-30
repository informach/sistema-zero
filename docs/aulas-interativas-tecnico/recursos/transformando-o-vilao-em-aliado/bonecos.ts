/**
 * As poses paradas da família na apostila: o mesmo elenco e as mesmas expressões dos vídeos.
 * Lê a lista de poses do stdin e devolve os desenhos, já recortados.
 */
import { resolve } from 'node:path'
import { comRostos, ehRosto, rostos } from '../../../../scripts/cursos/estudio/expressoes'

type Pose = {
  quem: string
  /** Uma das expressões do estúdio (`cara-feliz`) ou a boca de quem fala (`A`, `E`, `O`). */
  rosto?: string
  fala?: string
  /** Para onde olha: de -7 a 7 na horizontal e na vertical. */
  olhar?: [number, number]
  /** Ombro e cotovelo em graus, e a mão: open, present, point, alto ou palma. */
  esquerda?: [number, number, string]
  direita?: [number, number, string]
  /** O recorte do desenho: x, y, largura e altura. */
  recorte?: [number, number, number, number]
}
const elenco = resolve(import.meta.dir, '../../../../art/aulas/flat-2d/prototipos')
const poses = (await Bun.stdin.json()) as Record<string, Pose>
const saida: Record<string, string> = {}

/** Troca o grupo inteiro que começa em `marca`; `troca` recebe a abertura e o miolo. */
function grupo(svg: string, marca: string, troca: (abre: string, miolo: string) => string) {
  const inicio = svg.indexOf(marca)
  if (inicio < 0) throw Error(`Não achei ${marca}`)
  const abre = svg.lastIndexOf('<g', inicio)
  const fimDaTag = svg.indexOf('>', inicio) + 1
  let fundo = 1
  let i = fimDaTag
  while (fundo) {
    const abriu = svg.indexOf('<g', i)
    const fechou = svg.indexOf('</g>', i)
    if (abriu >= 0 && abriu < fechou) {
      fundo++
      i = abriu + 2
    } else {
      fundo--
      i = fechou + 4
    }
  }
  return (
    svg.slice(0, abre) + troca(svg.slice(abre, fimDaTag), svg.slice(fimDaTag, i - 4)) + svg.slice(i)
  )
}
const some = () => ''
const mostra = (abre: string, miolo: string) =>
  `${abre.replace(' style="display:none"', '')}${miolo}</g>`

for (const [nome, pose] of Object.entries(poses)) {
  let svg = await Bun.file(resolve(elenco, `${pose.quem}.svg`)).text()
  const cara = pose.rosto && ehRosto(pose.rosto) ? pose.rosto : undefined
  if (cara) svg = comRostos(svg, pose.quem, [cara])
  // A boca: a da fala, a da expressão ou a de descanso.
  const boca = pose.fala ?? (cara ? '' : 'rest')
  for (const v of ['rest', 'MBP', 'A', 'E', 'I', 'O', 'U', 'FV', 'L', 'SZ'])
    svg = grupo(svg, `data-viseme="${v}"`, v === boca ? mostra : some)
  if (cara) {
    svg = grupo(svg, `data-part="${cara}"`, pose.fala ? some : mostra)
    if (rostos[cara]!.palpebra) svg = grupo(svg, `data-part="${cara}-palpebra"`, mostra)
    rostos[cara]!.sobrancelhas.forEach(([sobe, graus], i) => {
      const lado = i ? 'd' : 'e'
      const giro = i ? -graus : graus
      svg = svg.replace(
        `<g data-part="sobrancelha-${lado}"`,
        `<g data-part="sobrancelha-${lado}" transform="translate(0 ${sobe}) rotate(${giro} ${i ? 38 : -38} -40)"`,
      )
    })
  }
  if (pose.olhar)
    for (const lado of ['e', 'd'])
      svg = svg.replace(
        `<g data-pupil="${lado}"`,
        `<g transform="translate(${pose.olhar.join(' ')})" data-pupil="${lado}"`,
      )
  for (const [lado, braco] of [
    ['e', pose.esquerda],
    ['d', pose.direita],
  ] as const) {
    const [ombro, cotovelo, mao] = braco ?? [lado === 'e' ? 10 : -10, lado === 'e' ? -5 : 5, 'open']
    svg = grupo(svg, `data-part="braco-${lado}"`, (abre, miolo) => {
      let dentro = miolo.replace(
        /(data-part="antebraco-.") transform="(translate\([^)]*\)) rotate\([^)]*\)"/,
        `$1 transform="$2 rotate(${cotovelo})"`,
      )
      for (const tipo of ['open', 'present', 'point', 'alto', 'palma'])
        dentro = grupo(dentro, `data-hand="${tipo}"`, tipo === mao ? mostra : some)
      return `${abre.replace(/rotate\([^)]*\)/, `rotate(${ombro})`)}${dentro}</g>`
    })
  }
  const [x, y, w, h] = pose.recorte ?? [0, 0, 480, 760]
  saida[nome] = svg
    .replace(/<title[\s\S]*?<\/title>/, '')
    .replace(/<desc[\s\S]*?<\/desc>/, '')
    .replace(/(role|aria-labelledby)="[^"]*"/g, '')
    .replace(/viewBox="[^"]*" width="[^"]*" height="[^"]*"/, `viewBox="${x} ${y} ${w} ${h}"`)
    .replaceAll(`${pose.quem}-olho`, `${nome}-olho`)
}
process.stdout.write(JSON.stringify(saida))
